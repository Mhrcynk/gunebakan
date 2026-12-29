/** Yan uygulama ile Günebakan'daki zinciri arasındaki bağ. Ekran ve ağ bilmez, testi yan.test.ts içinde. */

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

/** Zaten uygun bir zinciri varsa yenisi açılmaz */
export const uygunZincir = (zincirler, uygulama, { birakma, kalip }) =>
  zincirler.find((c) => c.id === zincirKimligi(uygulama)) ||
  zincirler.find((c) => !c.archived && !!c.quit === !!birakma && kalip.test(c.name.toLocaleLowerCase('tr'))) ||
  null;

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

/** O haftanın halkasında kaç parça var. Günebakan'daki goalOf ile aynı sonuç, pazartesi ISO tarihiyle */
export const haftaHedefi = (zincir, pazartesi) => {
  const gun = (g) => Math.round(Date.parse(`${g}T00:00:00Z`) / 864e5);
  const pzt = (n) => n - ((n + 3) % 7);
  let hedef = zincir.goal;
  let sinir = Infinity;
  for (const g of Object.keys(zincir.past || {})) if (g > pazartesi && gun(g) < sinir) [sinir, hedef] = [gun(g), zincir.past[g]];
  const bas = gun(zincir.start);
  return Math.min(hedef, pzt(bas) === gun(pazartesi) ? 7 - (bas - pzt(bas)) : 7);
};
