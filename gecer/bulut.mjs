/**
 * Geçer'in Google girişi. Günebakan ile aynı Firebase projesi ve aynı kullanıcı belgesi:
 * kullanicilar/{uid}.gecer. Oturumu ayrıdır (gecer), buradan çıkmak Günebakan'dan çıkarmaz.
 * Derleme: npm run build:gecer
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { deleteField, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore/lite';

import { donusuBitir, girisYap } from '../ortak/giris.mjs';
import { cloudConfig } from '../src/lib/cloudConfig';

const app = initializeApp(cloudConfig, 'gecer');
const auth = getAuth(app);
auth.languageCode = 'tr';
const db = getFirestore(app);
const belge = (uid) => doc(db, 'kullanicilar', uid);

window.GecerBulut = {
  dinle: (f) => onAuthStateChanged(auth, (u) => f(u ? { uid: u.uid, eposta: u.email || '' } : null)),
  giris: () => girisYap(auth, 'gecer'),
  /** Ana ekran simgesinden yapılan girişte Google'dan dönüş */
  donus: donusuBitir(auth, 'gecer'),
  cikis: () => signOut(auth),
  /** gecer: bu uygulamanın kaydı, zincirler: Günebakan'daki zincirler (yalnızca okunur) */
  oku: async (uid) => {
    const s = await getDoc(belge(uid));
    const d = s.exists() ? s.data() : {};
    return { gecer: d.gecer || null, zincirler: Object.values(d.chains || {}).filter((c) => c && c.id && c.name) };
  },
  yaz: (uid, agac) => setDoc(belge(uid), { gecer: agac }, { merge: true }),
  /** gunler: gün -> 1 işaretle, 0 işareti kaldır */
  isaretle: (uid, zincir, gunler) => setDoc(belge(uid), { chains: { [zincir]: { days: Object.fromEntries(Object.entries(gunler).map(([g, v]) => [g, v ? 1 : deleteField()])) } } }, { merge: true }),
};
window.dispatchEvent(new Event('bulut-hazir'));
