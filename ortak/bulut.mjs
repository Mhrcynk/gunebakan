/**
 * Yan uygulamaların ortak bulut katmanı. Günebakan ile aynı Firebase projesi, aynı kullanıcı belgesi ve aynı oturum:
 * birinde girilen hesap ötekilerde de açıktır, çıkış da ortaktır.
 *
 * Belge: kullanicilar/{uid}
 *   chains        Günebakan'ın zincirleri
 *   <uygulama>    yan uygulamanın kendi kaydı
 *   yan.<uygulama>  Günebakan'da gösterilen özet: { zincir, haftalar: { pazartesi: 'o hafta ne yapıldı' } }
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut, updateCurrentUser } from 'firebase/auth';
import { deleteField, doc, FieldPath, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore/lite';

import { cloudConfig } from '../src/lib/cloudConfig';
import * as bag from './bag.js';
import { donusuBitir, girisYap } from './giris.mjs';

/** eskiAd: uygulamanın ayrı oturum tuttuğu dönemdeki adı */
export const kur = (uygulama, eskiAd) => {
  const app = initializeApp(cloudConfig);
  const auth = getAuth(app);
  auth.languageCode = 'tr';
  const db = getFirestore(app);
  const belge = (uid) => doc(db, 'kullanicilar', uid);
  const yaz = (uid, v) => setDoc(belge(uid), v, { merge: true });

  /** Eskiden ayrı duran oturum varsa ortak oturuma taşınır */
  const tasi = async () => {
    await auth.authStateReady();
    if (!eskiAd) return;
    const eski = getAuth(initializeApp(cloudConfig, eskiAd));
    await eski.authStateReady();
    if (!eski.currentUser) return;
    if (!auth.currentUser) await updateCurrentUser(auth, eski.currentUser);
    await signOut(eski);
  };
  const donus = donusuBitir(auth, uygulama);
  const hazir = donus.then(() => tasi(), () => {}).catch(() => {});

  return {
    ...bag,
    /** f(null) yalnızca oturumun gerçekten kapalı olduğu anlaşılınca çağrılır */
    dinle: (f) => hazir.then(() => onAuthStateChanged(auth, (u) => f(u ? { uid: u.uid, eposta: u.email || '' } : null))),
    giris: () => girisYap(auth, uygulama),
    /** Ana ekran simgesinden yapılan girişte Google'dan dönüş */
    donus,
    cikis: () => signOut(auth),
    oku: async (uid) => {
      const s = await getDoc(belge(uid));
      const d = s.exists() ? s.data() : {};
      return { kayit: d[uygulama] || null, zincirler: Object.values(d.chains || {}).filter((c) => c && c.id && c.name && c.start), ozet: (d.yan || {})[uygulama] || null };
    },
    yaz: (uid, agac) => yaz(uid, { [uygulama]: agac }),
    /** gunler: gün -> 1 işaretle, 0 işareti kaldır */
    isaretle: (uid, zincir, gunler) => yaz(uid, { chains: { [zincir]: { days: Object.fromEntries(Object.entries(gunler).map(([g, v]) => [g, v ? 1 : deleteField()])) } } }),
    zincirAc: (uid, zincir) => yaz(uid, { chains: { [zincir.id]: zincir } }),
    /** Yarına bir satır: zincirde tek satır durur, eskisinin yerine geçer */
    satirYaz: (uid, zincir, gun, metin) => updateDoc(belge(uid), new FieldPath('chains', zincir, 'next'), { [gun]: metin }),
    baslat: (uid, zincir, bas) => yaz(uid, { chains: { [zincir]: { start: bas } } }),
    ozetYaz: (uid, ozet) => yaz(uid, { yan: { [uygulama]: ozet } }),
  };
};
