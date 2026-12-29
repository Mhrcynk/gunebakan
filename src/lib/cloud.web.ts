import type { Cloud } from './cloud';
import { cloudConfig } from './cloudConfig';
import { GONE, ownPart, Tree } from './cloudDoc';
import type { SisterNotes } from './sisters';
import type { Pair } from './together';

/** Google, hesap silmeden önce son 5 dakikada girilmiş olmasını ister */
const FRESH = 4 * 60_000;

export const openCloud = async (): Promise<Cloud | null> => {
  if (!cloudConfig) return null;
  const [{ initializeApp }, auth, fs, entry] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore'), import('../../ortak/giris.mjs')]);
  const app = initializeApp(cloudConfig);
  const user = auth.getAuth(app);
  user.languageCode = 'tr';
  // iPhone'da ana ekran simgesinden girişte pencere açılmaz, Google'a gidip dönülür (ortak/giris.mjs)
  let failed: unknown = null;
  await entry.donusuBitir(user, 'gunebakan').catch((e) => (failed = e));
  // İnternet yokken yapılanlar tarayıcıda bekler, bağlantı gelince gider
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  const doc = (uid: string) => fs.doc(db, 'kullanicilar', uid);
  const encode = (t: Tree): Tree =>
    Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v === GONE ? fs.deleteField() : typeof v === 'object' && v !== null && !Array.isArray(v) ? encode(v as Tree) : v]));
  const pair = (kod: string) => fs.doc(db, 'birlikte', kod);
  const toPair = (d: Tree | undefined): Pair | null => (d ? ({ ...d, bitis: (d.bitis as { toMillis: () => number }).toMillis() } as Pair) : null);
  return {
    onAccount: (handle) => auth.onAuthStateChanged(user, (u) => handle(u ? { uid: u.uid, email: u.email ?? '', name: u.displayName ?? '', photo: u.photoURL ?? '' } : null)),
    pairs: {
      watch: (kod, on) =>
        fs.onSnapshot(
          pair(kod),
          (snap) => {
            if (snap.exists()) on(toPair(snap.data() as Tree));
            else if (!snap.metadata.fromCache) on(null);
          },
          // Kurallar yayımlanmadıysa ya da kod başkasına geçtiyse zincir kendi başına sürer
          (e) => console.warn('Ortak kayıt okunamadı', e.code),
        ),
      read: async (kod) => toPair((await fs.getDocFromServer(pair(kod))).data() as Tree | undefined),
      create: async (kod, p) => {
        // İnternet yokken davet açılmış gibi görünmesin
        await fs.getDocFromServer(pair(kod));
        await fs.setDoc(pair(kod), { ...p, bitis: fs.Timestamp.fromMillis(p.bitis) });
      },
      join: (kod, uid, side, ilk) => fs.updateDoc(pair(kod), new fs.FieldPath('k', uid), side, 'kisiler', fs.arrayUnion(uid), 'ilk', ilk),
      write: (kod, uid, side) => fs.updateDoc(pair(kod), new fs.FieldPath('k', uid), side),
      remove: (kod) => fs.deleteDoc(pair(kod)),
      newCode: () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join(''),
    },
    failed,
    signIn: async () => {
      await entry.girisYap(user, 'gunebakan');
    },
    signOut: () => auth.signOut(user),
    watch: (uid, onTree, onError, onExtra) =>
      fs.onSnapshot(
        doc(uid),
        (snap) => {
          // Çevrimdışıyken "kayıt yok" cevabı yalnızca bilinmiyor demektir
          if (snap.exists()) {
            const all = snap.data() as Tree & { anahtar?: string; cihazlar?: Record<string, unknown>; yan?: SisterNotes };
            onExtra({ key: all.anahtar ?? '', devices: Object.keys(all.cihazlar ?? {}), sisters: all.yan ?? {} });
            onTree(ownPart(all));
          }          else if (!snap.metadata.fromCache) onTree({});
        },
        (e) => onError(e.code),
      ),
    saveDevice: (uid, device, sub) =>
      fs.setDoc(
        doc(uid),
        { cihazlar: { [device]: sub === null ? fs.deleteField() : { abone: sub, dilim: Intl.DateTimeFormat().resolvedOptions().timeZone } } },
        { merge: true },
      ),
    send: (uid, patch) => fs.setDoc(doc(uid), encode(patch), { merge: true }),
    erase: async (uid, pairs) => {
      const now = () => user.currentUser;
      // İnternet yokken silme sıraya girip sonradan kendiliğinden çalışmasın
      await fs.getDocFromServer(doc(uid));
      if (Date.now() - Date.parse(now()?.metadata.lastSignInTime ?? '') > FRESH) await entry.girisYap(user, 'gunebakan');
      if (now()?.uid !== uid) throw Object.assign(new Error('baska hesap'), { code: 'giris/baska-hesap' });
      // Arkadaşlarda ad ve resim kalmasın
      await Promise.all(pairs.map((kod) => fs.deleteDoc(pair(kod)).catch(() => {})));
      await fs.deleteDoc(doc(uid));
      await auth.deleteUser(now()!);
      await fs.terminate(db).then(() => fs.clearIndexedDbPersistence(db)).catch(() => {});
    },
  };
};
