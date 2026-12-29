/**
 * Yan uygulamaların ortak bulut katmanı. Günebakan ile aynı Firebase projesi, aynı kullanıcı belgesi ve aynı oturum:
 * birinde girilen hesap ötekilerde de açıktır, çıkış da ortaktır.
 *
 * Belge: kullanicilar/{uid}
 *   chains        Günebakan'ın zincirleri
 *   <uygulama>    yan uygulamanın kendi kaydı
 *   profil        seçilen ad ve resim, yalnızca okunur (ortak/profil.js)
 *   dock          alttaki dockta gizlenen uygulamalar, yalnızca okunur
 *   yan.<uygulama>  Günebakan'da gösterilen özet: { zincir, haftalar: { pazartesi: 'o hafta ne yapıldı' } }
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut, updateCurrentUser } from 'firebase/auth';
import { deleteField, doc, FieldPath, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore/lite';

import { cloudConfig } from '../src/lib/cloudConfig';
import * as bag from './bag.js';
import * as profil from './profil.js';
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

  const Dock = window.Dock;
  const bugun = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  /** Zincir bir arkadaşla yürüyorsa günler ortak kayda da yazılır, arkadaşı Günebakan'ın açılmasını beklemez */
  const arkadasa = async (uid, bagKod, gunler) => {
    const ref = doc(db, 'birlikte', bagKod);
    const s = await getDoc(ref);
    if (!s.exists() || !s.data().kisiler.includes(uid)) return;
    const [ilk, ...kalan] = Object.entries(gunler).filter(([g]) => g >= s.data().ilk).map(([g, v]) => [new FieldPath('k', uid, 'gunler', g), v ? 1 : deleteField()]);
    if (ilk) await updateDoc(ref, ...ilk, ...kalan.flat());
  };

  return {
    ...bag,
    ...profil,
    /** f(null) yalnızca oturumun gerçekten kapalı olduğu anlaşılınca çağrılır */
    dinle: (f) => hazir.then(() => onAuthStateChanged(auth, (u) => f(u ? { uid: u.uid, eposta: u.email || '', ad: u.displayName || '', resim: u.photoURL || '' } : null))),
    giris: () => girisYap(auth, uygulama),
    /** Ana ekran simgesinden yapılan girişte Google'dan dönüş */
    donus,
    cikis: async () => {
      await signOut(auth);
      Dock.dockSakla(null);
    },
    oku: async (uid) => {
      const s = await getDoc(belge(uid));
      const d = s.exists() ? s.data() : {};
      const zincirler = Object.values(d.chains || {}).filter((c) => c && c.id && c.name && c.start);
      Dock.dockSakla({ veri: Dock.dockVerisi(zincirler, d.yan, bugun()), ayar: d.dock || null });
      return { profil: d.profil || null, kayit: d[uygulama] || null, zincirler, ozet: (d.yan || {})[uygulama] || null };
    },
    yaz: (uid, agac) => yaz(uid, { [uygulama]: agac }),
    /** gunler: gün -> 1 işaretle, 0 işareti kaldır */
    isaretle: async (uid, zincir, gunler, arkadas) => {
      await yaz(uid, { chains: { [zincir]: { days: Object.fromEntries(Object.entries(gunler).map(([g, v]) => [g, v ? 1 : deleteField()])) } } });
      Dock.dockIsle(uygulama, gunler, bugun());
      // Olmazsa kayıt kaybolmaz: Günebakan açılınca kendi tarafını yeniden gönderir
      if (arkadas && arkadas.kod) await arkadasa(uid, arkadas.kod, gunler).catch(() => {});
    },
    zincirAc: (uid, zincir) => yaz(uid, { chains: { [zincir.id]: zincir } }),
    /** Yarına bir satır: zincirde tek satır durur, eskisinin yerine geçer */
    satirYaz: (uid, zincir, gun, metin) => updateDoc(belge(uid), new FieldPath('chains', zincir, 'next'), { [gun]: metin }),
    baslat: (uid, zincir, bas) => yaz(uid, { chains: { [zincir]: { start: bas } } }),
    /** Zincirin ortak kaydı: { ben, onun, ad, resim }. Arkadaş yoksa null */
    birlikteOku: async (uid, kod) => {
      const s = await getDoc(doc(db, 'birlikte', kod));
      const d = s.exists() ? s.data() : null;
      const o = d && d.kisiler.includes(uid) && d.kisiler.find((k) => k !== uid);
      return o && d.k[o] ? { ben: d.k[uid][uygulama] || null, onun: d.k[o][uygulama] || null, ...profil.kimlik(d.k[o], null) } : null;
    },
    birlikteYaz: (uid, kod, v) => updateDoc(doc(db, 'birlikte', kod), new FieldPath('k', uid, uygulama), v),
    ozetYaz: (uid, ozet) => yaz(uid, { yan: { [uygulama]: ozet } }),
  };
};
