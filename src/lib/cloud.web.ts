import { dil } from '../../ortak/dil';
import type { Cloud } from './cloud';
import { cloudConfig } from './cloudConfig';
import { GONE, ownPart, Tree } from './cloudDoc';
import { eraseTies } from './eraseTies';
import type { SisterNotes } from './sisters';
import type { Bond, GroupDoc } from './together';

/** Google, hesap silmeden önce son 5 dakikada girilmiş olmasını ister */
const FRESH = 4 * 60_000;

export const openCloud = async (): Promise<Cloud | null> => {
  if (!cloudConfig) return null;
  // Ana ekran bunu beklemez: hepsi tek parça hâlinde sonradan iner
  const { initializeApp, auth, fs, entry } = await import('./firebase.web');
  const app = initializeApp(cloudConfig);
  const user = auth.getAuth(app);
  user.languageCode = dil();
  // iPhone'da ana ekran simgesinden girişte pencere açılmaz, Google'a gidip dönülür (ortak/giris.mjs)
  let failed: unknown = null;
  await entry.donusuBitir(user, 'gunebakan').catch((e) => (failed = e));
  // İnternet yokken yapılanlar tarayıcıda bekler, bağlantı gelince gider
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  const doc = (uid: string) => fs.doc(db, 'kullanicilar', uid);
  const encode = (t: Tree): Tree =>
    Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v === GONE ? fs.deleteField() : typeof v === 'object' && v !== null && !Array.isArray(v) ? encode(v as Tree) : v]));
  const bond = (kod: string) => fs.doc(db, 'arkadaslik', kod);
  const group = (kod: string) => fs.doc(db, 'birlikte', kod);
  /** Süre bulutta zaman damgası, uygulamada milisaniye */
  const back = <T,>(d: Tree | undefined): T | null => (d ? ({ ...d, bitis: (d.bitis as { toMillis: () => number }).toMillis() } as T) : null);
  const time = (ms: number) => fs.Timestamp.fromMillis(ms);
  const put = async (ref: ReturnType<typeof bond>, d: { bitis: number }) => {
    // İnternet yokken gönderilmiş gibi görünmesin
    await fs.getDocFromServer(ref);
    await fs.setDoc(ref, { ...d, bitis: time(d.bitis) });
  };
  const own = (name: string, field: string, uid: string) => fs.query(fs.collection(db, name), fs.where(field, 'array-contains', uid));
  const leave = (kod: string, uid: string, starter?: string) =>
    starter
      ? fs.updateDoc(group(kod), new fs.FieldPath('k', uid), fs.deleteField(), 'kisiler', fs.arrayRemove(uid), 'acan', starter)
      : fs.updateDoc(group(kod), new fs.FieldPath('k', uid), fs.deleteField(), 'kisiler', fs.arrayRemove(uid));
  return {
    onAccount: (handle) => auth.onAuthStateChanged(user, (u) => handle(u ? { uid: u.uid, email: u.email ?? '', name: u.displayName ?? '', photo: u.photoURL ?? '' } : null)),
    newCode: () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join(''),
    bonds: {
      watch: (uid, on, onError) =>
        fs.onSnapshot(
          own('arkadaslik', 'kisiler', uid),
          (snap) => {
            // Çevrimdışıyken boş liste "bilinmiyor" demektir
            if (snap.empty && snap.metadata.fromCache) return;
            on(Object.fromEntries(snap.docs.map((d) => [d.id, back<Bond>(d.data() as Tree)!])));
          },
          (e) => onError(e.code),
        ),
      read: async (kod) => back<Bond>((await fs.getDocFromServer(bond(kod))).data() as Tree | undefined),
      create: (kod, b) => put(bond(kod), b),
      join: (kod, uid, me, ilk) => fs.updateDoc(bond(kod), new fs.FieldPath('k', uid), me, 'kisiler', fs.arrayUnion(uid), 'ilk', ilk),
      write: (kod, uid, me) => fs.updateDoc(bond(kod), new fs.FieldPath('k', uid), me),
      remove: (kod) => fs.deleteDoc(bond(kod)),
    },
    groups: {
      watch: (kod, on, onError) =>
        fs.onSnapshot(
          group(kod),
          (snap) => {
            if (snap.exists()) on(back<GroupDoc>(snap.data() as Tree));
            else if (!snap.metadata.fromCache) on(null);
          },
          (e) => onError(e.code),
        ),
      calls: (uid, on) =>
        fs.onSnapshot(
          own('birlikte', 'cagrilan', uid),
          (snap) => on(Object.fromEntries(snap.docs.map((d) => [d.id, back<GroupDoc>(d.data() as Tree)!]))),
          (e) => console.warn('Çağrılar okunamadı', e.code),
        ),
      read: async (kod) => back<GroupDoc>((await fs.getDocFromServer(group(kod))).data() as Tree | undefined),
      create: (kod, p) => put(group(kod), p),
      call: async (kod, uids) => {
        await fs.getDocFromServer(group(kod));
        await fs.updateDoc(group(kod), { cagrilan: fs.arrayUnion(...uids) });
      },
      uncall: (kod, uid) => fs.updateDoc(group(kod), { cagrilan: fs.arrayRemove(uid) }),
      open: (kod, until) => fs.updateDoc(group(kod), { bitis: time(until) }),
      join: (kod, uid, side) => fs.updateDoc(group(kod), new fs.FieldPath('k', uid), side, 'kisiler', fs.arrayUnion(uid), 'cagrilan', fs.arrayRemove(uid)),
      write: (kod, uid, side) => fs.updateDoc(group(kod), new fs.FieldPath('k', uid), side),
      ray: (kod, uid, isin) => fs.updateDoc(group(kod), new fs.FieldPath('k', uid, 'isin'), isin),
      aim: (kod, aim) => fs.updateDoc(group(kod), { uc: aim }),
      did: (kod, key, done) => fs.updateDoc(group(kod), 'uc', null, new fs.FieldPath('yapilan', key), done),
      leave,
      remove: (kod) => fs.deleteDoc(group(kod)),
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
            const all = snap.data() as Tree & { anahtar?: string; cihazlar?: Record<string, { dil?: string }>; yan?: SisterNotes };
            onExtra({ key: all.anahtar ?? '', devices: Object.keys(all.cihazlar ?? {}), english: Object.entries(all.cihazlar ?? {}).filter(([, d]) => d.dil === 'en').map(([k]) => k), sisters: all.yan ?? {} });
            onTree(ownPart(all));
          }          else if (!snap.metadata.fromCache) onTree({});
        },
        (e) => onError(e.code),
      ),
    saveDevice: (uid, device, sub) =>
      fs.setDoc(
        doc(uid),
        { cihazlar: { [device]: sub === null ? fs.deleteField() : { abone: sub, dilim: Intl.DateTimeFormat().resolvedOptions().timeZone, dil: dil() } } },
        { merge: true },
      ),
    saveLang: (uid, device) => fs.setDoc(doc(uid), { cihazlar: { [device]: { dil: dil() } } }, { merge: true }),
    askSister: (uid, id, ask) => fs.setDoc(doc(uid), { yan: { [id]: { istek: ask } } }, { merge: true }),
    send: (uid, patch) => fs.setDoc(doc(uid), encode(patch), { merge: true }),
    erase: async (uid, groups) => {
      const now = () => user.currentUser;
      // İnternet yokken silme sıraya girip sonradan kendiliğinden çalışmasın
      const mine = (await fs.getDocFromServer(doc(uid))).data() as { chains?: Record<string, { ortak?: { kod?: string } }> } | undefined;
      if (Date.now() - Date.parse(now()?.metadata.lastSignInTime ?? '') > FRESH) await entry.girisYap(user, 'gunebakan');
      if (now()?.uid !== uid) throw Object.assign(new Error('baska hesap'), { code: 'giris/baska-hesap' });
      // Arkadaşlarda ad ve resim kalmasın
      const codes = async (name: string, field: string) => (await fs.getDocsFromServer(own(name, field, uid))).docs.map((d) => d.id);
      // Bu cihazda olmayan zincirlerin ortak kaydı da hesaptan okunur
      const inAccount = Object.values(mine?.chains ?? {}).flatMap((c) => c?.ortak?.kod ?? []);
      await eraseTies(uid, [...groups, ...inAccount], {
        bonds: () => codes('arkadaslik', 'kisiler'),
        calls: () => codes('birlikte', 'cagrilan'),
        removeBond: (kod) => fs.deleteDoc(bond(kod)),
        refuse: (kod) => fs.updateDoc(group(kod), { cagrilan: fs.arrayRemove(uid) }),
        group: async (kod) => ((await fs.getDocFromServer(group(kod))).data() as GroupDoc | undefined) ?? null,
        leave: (kod, next) => leave(kod, uid, next),
        removeGroup: (kod) => fs.deleteDoc(group(kod)),
      });
      await fs.deleteDoc(doc(uid));
      await auth.deleteUser(now()!);
      await fs.terminate(db).then(() => fs.clearIndexedDbPersistence(db)).catch(() => {});
    },
  };
};
