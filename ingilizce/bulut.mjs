/**
 * Dile Gel'in Google girişi. Günebakan ile aynı Firebase projesi ve aynı kullanıcı belgesi:
 * kullanicilar/{uid}.ingilizce. Oturumu ayrıdır (dilegel), buradan çıkmak Günebakan'dan çıkarmaz.
 * Derleme: npm run build:ingilizce
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from 'firebase/firestore/lite';

import { donusuBitir, girisYap } from '../ortak/giris.mjs';
import { cloudConfig } from '../src/lib/cloudConfig';

const app = initializeApp(cloudConfig, 'dilegel');
const auth = getAuth(app);
auth.languageCode = 'tr';
const db = getFirestore(app);
const belge = (uid) => doc(db, 'kullanicilar', uid);

window.DileGelBulut = {
  dinle: (f) => onAuthStateChanged(auth, (u) => f(u ? { uid: u.uid, eposta: u.email || '' } : null)),
  giris: () => girisYap(auth, 'ingilizce'),
  /** Ana ekran simgesinden yapılan girişte Google'dan dönüş */
  donus: donusuBitir(auth, 'ingilizce'),
  cikis: () => signOut(auth),
  /** ingilizce: bu uygulamanın kaydı, zincirler: Günebakan'daki zincirler (yalnızca okunur) */
  oku: async (uid) => {
    const s = await getDoc(belge(uid));
    const d = s.exists() ? s.data() : {};
    return { ingilizce: d.ingilizce || null, zincirler: Object.values(d.chains || {}).filter((c) => c && c.id && c.name) };
  },
  yaz: (uid, agac) => setDoc(belge(uid), { ingilizce: agac }, { merge: true }),
  isaretle: (uid, zincir, gunler) => setDoc(belge(uid), { chains: { [zincir]: { days: Object.fromEntries(gunler.map((g) => [g, 1])) } } }, { merge: true }),
};
window.dispatchEvent(new Event('bulut-hazir'));
