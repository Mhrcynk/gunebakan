/**
 * Uygulamanın dili: 'tr' ya da 'en'. Dört uygulama ve bildirim göndericisi aynı dosyayı kullanır.
 * Metin yazıldığı yerde iki dilde durur: iki('Bugün', 'Today'). Açılışta bir kez hesaplanan liste yazılmaz, işlev yazılır:
 * gönderici aynı turda iki dilde konuşur (dilIle).
 * Seçim bu cihazda durur ('dil/v1'). Seçilmediyse: kaydı olan eski kullanıcı Türkçe kalır, yeni gelende telefonun diline bakılır.
 */
export const YER = 'dil/v1';
/** @type {'tr' | 'en'} */
let simdiki = 'tr';
export const dil = () => simdiki;
/** @param {string | null | undefined} d */
export const dilKur = (d) => { simdiki = d === 'en' ? 'en' : 'tr'; };
/**
 * Kısa süre başka dilde: gönderici her cihaza kendi dilinde yazar. is beklemeden biter (async değil)
 * @template T
 * @param {string | null | undefined} d
 * @param {() => T} is
 * @returns {T}
 */
export const dilIle = (d, is) => {
  const once = simdiki;
  dilKur(d);
  try {
    return is();
  } finally {
    simdiki = once;
  }
};
/**
 * eskiKullanici: bu cihazda kaydı var. telefon: navigator.languages
 * @param {string | null | undefined} secim
 * @param {boolean} eskiKullanici
 * @param {readonly string[] | undefined} telefon
 */
export const dilBul = (secim, eskiKullanici, telefon) => {
  if (secim === 'tr' || secim === 'en') return secim;
  if (eskiKullanici) return 'tr';
  const ilk = String((telefon && telefon[0]) || 'tr').toLowerCase();
  return ilk === 'tr' || ilk.startsWith('tr-') ? 'tr' : 'en';
};
/** @template T @param {T} tr @param {T} en @returns {T} */
export const iki = (tr, en) => (simdiki === 'en' ? en : tr);

/** Dört uygulamanın bu cihazdaki kayıtları: biri varsa eski kullanıcıdır */
const KAYITLAR = ['zincir/v1', 'gecer/v1', 'ingilizce/v1', 'kitap/v1', 'spor/v1', 'dock/v1', 'yan/v1'];
// Tarayıcıda dosya okunur okunmaz belli olur. İlk seferinde yazılır, sonradan telefonun dili ya da kayıt değişse de dil kendiliğinden değişmez
if (typeof document !== 'undefined' && typeof navigator !== 'undefined') {
  let secim = null;
  let eski = false;
  try {
    secim = localStorage.getItem(YER);
    eski = KAYITLAR.some((k) => localStorage.getItem(k));
  } catch (e) {
    // Kayıt tutulamayan sekmede telefonun dili geçerlidir
  }
  dilKur(dilBul(secim, eski, navigator.languages));
  try {
    if (secim !== simdiki) localStorage.setItem(YER, simdiki);
  } catch (e) {
    // Sonraki açılışta yeniden bakılır
  }
}
/**
 * Tarayıcıda dili değiştirir. Metinler açılışta kurulduğu için sayfa bir kez yenilenir
 * @param {'tr' | 'en'} d
 */
export const dilSec = (d) => {
  if (d === simdiki) return;
  try {
    localStorage.setItem(YER, d);
  } catch (e) {
    return;
  }
  location.reload();
};

// ---- sayı ----
/**
 * İngilizce çoğul: cogul(1, 'day') "1 day", cogul(4, 'day') "4 days", cogul(2, 'glass', 'glasses'). 0 da çoğuldur
 * @param {number} n
 * @param {string} tek
 * @param {string} [cok]
 */
export const cogul = (n, tek, cok = `${tek}s`) => `${sayi(n)} ${n === 1 ? tek : cok}`;
/**
 * 1250 -> "1.250" ya da "1,250"; 1.5 -> "1,5" ya da "1.5"
 * @param {number} n
 */
export const sayi = (n) => n.toLocaleString(simdiki === 'en' ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 });
/**
 * 2 -> "2nd". Yalnızca İngilizcede
 * @param {number} n
 */
export const kacinci = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;

// ---- harf ----
const yerel = () => (simdiki === 'en' ? 'en' : 'tr');
/**
 * @param {string} s
 * @returns {string}
 */
export const kucult = (s) => s.toLocaleLowerCase(yerel());
/**
 * @param {string} s
 * @returns {string}
 */
export const buyut = (s) => s.toLocaleUpperCase(yerel());
/**
 * Cümlenin yalnızca ilk harfi
 * @param {string} s
 * @returns {string}
 */
export const basHarf = (s) => s.charAt(0).toLocaleUpperCase(yerel()) + s.slice(1);

// ---- tarih: gün, UTC gece yarısıdır (milisaniye) ----
const AY = { tr: 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' '), en: 'January February March April May June July August September October November December'.split(' ') };
const GUN = { tr: 'Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi Pazar'.split(' '), en: 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ') };
const KISA = { tr: 'Pzt Sal Çar Per Cum Cmt Paz'.split(' '), en: 'Mon Tue Wed Thu Fri Sat Sun'.split(' ') };
const EK = ['ta', 'ta', 'ta', 'da', 'ta', 'da', 'da', 'ta', 'de', 'de', 'da', 'ta'];
/** @param {number} g */
const t = (g) => new Date(g);
/** @param {number} g */
const ayi = (g) => t(g).getUTCMonth();
/** @param {number} g */
const gunu = (g) => t(g).getUTCDate();
/** @param {number} g */
const sirasi = (g) => (t(g).getUTCDay() + 6) % 7;
export const aylar = () => AY[simdiki];
/** 0 pazartesi. Hafta iki dilde de pazartesi başlar: halka ve ortak hafta buna bağlı */
export const gunler = () => GUN[simdiki];
export const kisaGunler = () => KISA[simdiki];
/**
 * "7 Nisan" ya da "April 7"
 * @param {number} g
 * @returns {string}
 */
export const gunYaz = (g) => (simdiki === 'en' ? `${AY.en[ayi(g)]} ${gunu(g)}` : `${gunu(g)} ${AY.tr[ayi(g)]}`);
/**
 * "7 Nisan’da" ya da "on April 7"
 * @param {number} g
 * @returns {string}
 */
export const gundeYaz = (g) => (simdiki === 'en' ? `on ${gunYaz(g)}` : `${gunYaz(g)}’${EK[ayi(g)]}`);
/**
 * "7 Nisan Çarşamba" ya da "Wednesday, April 7"
 * @param {number} g
 * @returns {string}
 */
export const uzunGun = (g) => (simdiki === 'en' ? `${GUN.en[sirasi(g)]}, ${gunYaz(g)}` : `${gunYaz(g)} ${GUN.tr[sirasi(g)]}`);
/**
 * "5 – 11 Nisan", "29 Mart – 4 Nisan"; "April 5 – 11", "March 29 – April 4"
 * @param {number} a
 * @param {number} b
 * @returns {string}
 */
export const aralik = (a, b) => {
  const ayni = ayi(a) === ayi(b) && t(a).getUTCFullYear() === t(b).getUTCFullYear();
  if (!ayni) return `${gunYaz(a)} – ${gunYaz(b)}`;
  return simdiki === 'en' ? `${gunYaz(a)} – ${gunu(b)}` : `${gunu(a)} – ${gunYaz(b)}`;
};

/**
 * "Elif, Deniz ve Mert" ya da "Elif, Deniz and Mert"
 * @param {string[]} l
 * @returns {string}
 */
export const vele = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} ${iki('ve', 'and')} ${l[l.length - 1]}`);
/**
 * "7 Nis" ya da "Apr 7"
 * @param {number} g
 * @returns {string}
 */
export const kisaGun = (g) => (simdiki === 'en' ? `${AY.en[ayi(g)].slice(0, 3)} ${gunu(g)}` : `${gunu(g)} ${AY.tr[ayi(g)].slice(0, 3)}`);
/**
 * Dar yere sığan aralık: "29 Mar – 4 Nis" ya da "Mar 29 – Apr 4"
 * @param {number} a
 * @param {number} b
 * @returns {string}
 */
export const kisaAralik = (a, b) => {
  if (ayi(a) === ayi(b) && t(a).getUTCFullYear() === t(b).getUTCFullYear()) return aralik(a, b);
  return `${kisaGun(a)} – ${kisaGun(b)}`;
};
