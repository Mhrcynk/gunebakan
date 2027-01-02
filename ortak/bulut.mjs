/**
 * Yan uygulamaların ortak bulut katmanı. Günebakan ile aynı Firebase projesi, aynı kullanıcı belgesi ve aynı oturum:
 * birinde girilen hesap ötekilerde de açıktır, çıkış da ortaktır.
 *
 * Belge: kullanicilar/{uid}
 *   chains        Günebakan'ın zincirleri
 *   cumleler      haftanın cümleleri, yalnızca okunur (ortak/soz.js)
 *   izin          izin günleri, iş günü zincirlerinin hepsine işlenir (ortak/isgunu.js), yalnızca okunur
 *   <uygulama>    yan uygulamanın kendi kaydı
 *   profil        seçilen ad ve resim, yalnızca okunur (ortak/profil.js)
 *   yan.<uygulama>  Günebakan'da gösterilen özet: { zincir, haftalar: { pazartesi: 'o hafta ne yapıldı' }, en: { haftalar } İngilizcesi, sozler: Kitap Oku'nun alıntıları (soz.js) }
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut, updateCurrentUser } from 'firebase/auth';
import { deleteField, doc, FieldPath, getDoc, getFirestore, setDoc, updateDoc } from 'firebase/firestore/lite';

import { cloudConfig } from '../src/lib/cloudConfig';
import * as bag from './bag.js';
import { dil } from './dil.js';
import * as profil from './profil.js';
import { donusuBitir, girisYap } from './giris.mjs';

/** eskiAd: uygulamanın ayrı oturum tuttuğu dönemdeki adı */
export const kur = (uygulama, eskiAd) => {
  const app = initializeApp(cloudConfig);
  const auth = getAuth(app);
  auth.languageCode = dil();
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

  /** Zincir bir arkadaşla yürüyorsa günler ortak kayda da yazılır, arkadaşı Günebakan'ın açılmasını beklemez */
  const arkadasa = async (uid, bagKod, gunler) => {
    const ref = doc(db, 'birlikte', bagKod);
    const s = await getDoc(ref);
    if (!s.exists() || !s.data().kisiler.includes(uid)) return;
    // Zincire sonradan katıldıysa kendi haftasından öncesi paylaşılmaz
    const bas = s.data().k[uid].gir || s.data().ilk;
    const [ilk, ...kalan] = Object.entries(gunler).filter(([g]) => g >= bas).map(([g, v]) => [new FieldPath('k', uid, 'gunler', g), v ? 1 : deleteField()]);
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
      // Günebakan bunu görünce kendi kaydını da bu cihazdan kaldırır (sisterBox.web.ts, leftWith)
      const uid = auth.currentUser && auth.currentUser.uid;
      if (uid) localStorage.setItem('cikis/v1', uid);
      try {
        await signOut(auth);
      } catch (e) {
        localStorage.removeItem('cikis/v1');
        throw e;
      }
      Dock.dockSakla(null);
    },
    oku: async (uid) => {
      const s = await getDoc(belge(uid));
      const d = s.exists() ? s.data() : {};
      const zincirler = bag.izinle(Object.values(d.chains || {}).filter((c) => c && c.id && c.name && c.start), d.izin);
      Dock.dockSakla({ hesap: true });
      return { profil: d.profil || null, kayit: d[uygulama] || null, zincirler, ozet: (d.yan || {})[uygulama] || null, yan: d.yan || {}, cumleler: d.cumleler || {} };
    },
    yaz: (uid, agac) => yaz(uid, { [uygulama]: agac }),
    /** gunler: gün -> 1 işaretle, 0 işareti kaldır. donus: dönüş halkasının değişikliği (donusFarki) */
    isaretle: async (uid, zincir, gunler, arkadas, donus) => {
      const alan = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v || deleteField()]));
      await yaz(uid, { chains: { [zincir]: { days: alan(gunler), ...(donus ? { donus: alan(donus) } : null) } } });
      // Olmazsa kayıt kaybolmaz: Günebakan açılınca kendi tarafını yeniden gönderir
      if (arkadas && arkadas.kod) await arkadasa(uid, arkadas.kod, gunler).catch(() => {});
    },
    zincirAc: (uid, zincir) => yaz(uid, { chains: { [zincir.id]: zincir } }),
    /** Yarına bir satır: zincirde tek satır durur, eskisinin yerine geçer */
    satirYaz: (uid, zincir, gun, metin) => updateDoc(belge(uid), new FieldPath('chains', zincir, 'next'), { [gun]: metin }),
    baslat: (uid, zincir, bas) => yaz(uid, { chains: { [zincir]: { start: bas } } }),
    ozetYaz: (uid, ozet) => yaz(uid, { yan: { [uygulama]: ozet } }),
  };
};
