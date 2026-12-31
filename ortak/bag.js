/** Yan uygulama ile Günebakan'daki zinciri arasındaki bağ. Ekran ve ağ bilmez, testi yan.test.ts içinde. */
import { donusFarki, donusle, istenen as istenenGun } from './donus.js';
import { haftaGunu, isHaftasi, kapali } from './isgunu.js';

export { donusFarki };

const GUN = 864e5;
const gunu = (g) => Date.parse(`${g}T00:00:00Z`);
const iso = (g) => new Date(g).toISOString().slice(0, 10);
const pazartesisi = (g) => g - ((new Date(g).getUTCDay() + 6) % 7) * GUN;

/** Yan uygulamanın kendi açtığı zincirin kimliği. Sabittir: iki cihaz aynı anda açsa da tek zincir olur */
export const zincirKimligi = (uygulama) => `yan-${uygulama}`;

/** Günebakan'ın beklediği biçimde boş zincir (src/state/model.ts, 'add') */
export const yeniZincir = ({ uygulama, ad, birakma, hafta, saat, bas }) => ({
  id: zincirKimligi(uygulama),
  name: ad,
  ...(birakma ? { quit: true } : null),
  time: saat,
  why: '',
  titles: {},
  goal: hafta,
  start: bas,
  weeks: null,
  days: {},
  notes: {},
  next: {},
  lines: {},
  archived: false,
});

/**
 * Günebakan'da yapılan değişiklikleri bulur.
 * zincir: oradaki zincir, bilinen: son eşitlemede orada işaretli olan günler (ilk seferde null),
 * bekleyen: buradan gönderilecek günler, kendi: gün -> 1 | 0 | null, bas ve bugun: sayılan aralık.
 * al: buraya işlenecek günler (1 işaretli, null işareti kalkmış). Buradan gönderilecek gün her zaman öndedir,
 * burada "içtim" gibi açıkça 0 denmiş güne dokunulmaz.
 */
export const gelenler = ({ zincir, bilinen, bekleyen, kendi, bas, bugun }) => {
  const orada = zincir.days || {};
  const al = {};
  for (const g of Object.keys(orada)) if (orada[g] && g >= bas && g <= bugun && !(g in bekleyen) && !(bilinen && bilinen[g]) && kendi(g) === null) al[g] = 1;
  for (const g of Object.keys(bilinen || {})) if (!orada[g] && !(g in bekleyen) && kendi(g) === 1) al[g] = null;
  return al;
};
/**
 * Gönderimden sonra zincirde işaretli olan günler
 * @returns {Record<string, number>}
 */
export const sonrasi = (zincir, giden) => {
  /** @type {Record<string, number>} */
  const o = {};
  for (const g of Object.keys(zincir.days || {})) if (zincir.days[g]) o[g] = 1;
  for (const g of Object.keys(giden)) {
    if (giden[g]) o[g] = 1;
    else delete o[g];
  }
  return o;
};

/** Hesaptaki izinler zincirin yanına konur, iş günü hesabı ikisini birlikte ister (Günebakan'da withLeave) */
export const izinle = (zincirler, izin) => zincirler.map((c) => (c.is ? { ...c, izin: izin || {} } : c));
/** O gün zincirden isteniyor mu: iş günü zincirine hafta sonu, tatil ve izin günü yazılmaz */
export const istenir = (zincir, gun) => !kapali(zincir, gunu(gun));

const istenen = (zincir, pazartesi) => istenenGun(zincir, gunu(pazartesi));
/** O haftanın halkasında kaç parça var, dinlenen haftada 0. Günebakan'daki goalOf ile aynı sonuç, pazartesi ISO tarihiyle */
export const haftaHedefi = (zincir, pazartesi) => Math.min(istenen(zincir, pazartesi), haftaGunu(zincir, gunu(pazartesi)));

/** Yan uygulamanın kapalı günleri kaç hafta sonrasına kadar bildiği: internet olmasa da halkası doğru çizilsin */
const ILERI = 8;
/**
 * Yan uygulamada duran zincir bilgisi. İş günü zincirinde hafta: istenen gün, kapali: istenmeyen günler (1, zincirde yine de işaretliyse 2).
 * donus: aradan dönülen bu haftanın kısa halkası, pazartesi -> parça
 * @returns {{ id: string, ad: string, hafta: number, bas: string, donus?: Record<string, number>, kapali?: Record<string, 1 | 2> }}
 */
export const zincirBilgisi = (asil, bugun) => {
  const pzt = pazartesisi(gunu(bugun));
  const kisa = (donusle(asil, gunu(bugun)).donus || {})[iso(pzt)];
  const { donus: _donus, ...zincir } = asil;
  const bilgi = { id: zincir.id, ad: zincir.name, hafta: haftaHedefi(zincir, iso(pzt)), bas: zincir.start, ...(kisa ? { donus: { [iso(pzt)]: kisa } } : null) };
  if (!zincir.is) return bilgi;
  /** @type {Record<string, 1 | 2>} */
  const kapaliGunler = {};
  for (let g = pzt - 7 * GUN; g < pzt + ILERI * 7 * GUN; g += GUN) if (kapali(zincir, g)) kapaliGunler[iso(g)] = zincir.days && zincir.days[iso(g)] ? 2 : 1;
  return isHaftasi(zincir, pzt) || Object.keys(kapaliGunler).length ? { ...bilgi, hafta: istenen(zincir, iso(pzt)), kapali: kapaliGunler } : bilgi;
};
