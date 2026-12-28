import type { Cloud } from './cloud';
import { cloudConfig } from './cloudConfig';
import { GONE, ownPart, Tree } from './cloudDoc';

export const openCloud = async (): Promise<Cloud | null> => {
  if (!cloudConfig) return null;
  const [{ initializeApp }, auth, fs] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
  const app = initializeApp(cloudConfig);
  const user = auth.getAuth(app);
  user.languageCode = 'tr';
  // İnternet yokken yapılanlar tarayıcıda bekler, bağlantı gelince gider
  const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
  const doc = (uid: string) => fs.doc(db, 'kullanicilar', uid);
  const encode = (t: Tree): Tree =>
    Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v === GONE ? fs.deleteField() : typeof v === 'object' && v !== null && !Array.isArray(v) ? encode(v as Tree) : v]));
  return {
    onAccount: (handle) => auth.onAuthStateChanged(user, (u) => handle(u ? { uid: u.uid, email: u.email ?? '' } : null)),
    signIn: async () => {
      const google = new auth.GoogleAuthProvider();
      google.setCustomParameters({ prompt: 'select_account' });
      await auth.signInWithPopup(user, google);
    },
    signOut: () => auth.signOut(user),
    watch: (uid, onTree, onError, onExtra) =>
      fs.onSnapshot(
        doc(uid),
        (snap) => {
          // Çevrimdışıyken "kayıt yok" cevabı yalnızca bilinmiyor demektir
          if (snap.exists()) {
            const all = snap.data() as Tree & { anahtar?: string; cihazlar?: Record<string, unknown> };
            onExtra({ key: all.anahtar ?? '', devices: Object.keys(all.cihazlar ?? {}) });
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
  };
};
