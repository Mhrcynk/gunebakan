/**
 * Günün güneşi yan uygulamalarda: Bugün'deki güneşin aynısı (src/components/Sky.tsx), iş bitince çıkan kutuda durur.
 * Günebakan her açılışta bugün bir şey isteyen zincirleri (chains.ts, dayParts) dock/v1 kaydına yazar: gunes { g: gün, hepsi: [kimlikler], acik: [daha yapılmayanlar] }.
 * Yan uygulama işini bitirince kendi zincirini düşer. Bugün izinli ya da oturmuş zincirde ve o gün Günebakan açılmadıysa güneş çizilmez.
 * Testi dock.test.ts içinde.
 */
import { iki } from './dil.js';
import { halkaSvg } from './halka.js';

/** Kayıttan bugünün hâli: { n, t, gunes } ya da null. gunes, bu zincir düşülmüş yeni kayıttır. Günebakan'ın daha görmediği yeni zincirde sayı bilinmez */
export const gunesHesap = (gunes, zincir, bugun) => {
  if (!gunes || gunes.g !== bugun || !Array.isArray(gunes.hepsi) || !Array.isArray(gunes.acik) || !gunes.hepsi.includes(zincir)) return null;
  const acik = gunes.acik.filter((id) => id !== zincir);
  return { n: gunes.hepsi.length - acik.length, t: gunes.hepsi.length, gunes: { ...gunes, acik } };
};
/** İşaretin altına yazılan söz */
export const gunesYazi = ({ n, t }) => (n >= t ? iki('Bugünün güneşi doğdu', 'Today’s sun is up') : iki(`Bugün ${t - n} iş daha var`, `${t - n} more today`));

/** Bugün'deki gibi ufuktan yükselen güneş (Sky.tsx): iş bittikçe yükselir, hepsi bitince bütün ışınları açılır. Çift sayısı sky.ts, pairsOf ile aynıdır */
export const isinCifti = (pay) => (pay >= 1 ? 8 : Math.min(7, Math.round(pay * 8)));
export const gunesSvg = ({ n, t }) => {
  const pay = t ? n / t : 1;
  const r = 30;
  const y = 92 - pay * r * 0.93;
  const isin = Array.from({ length: isinCifti(pay) * 2 }, (_, i) => {
    const cift = Math.floor(i / 2);
    const a = -Math.PI / 2 + (i % 2 ? 1 : -1) * (cift + 0.5) * (Math.PI / 8);
    const nokta = (k) => `${(60 + Math.cos(a) * r * k).toFixed(1)} ${(y + Math.sin(a) * r * k).toFixed(1)}`;
    return `<path d="M${nokta(1.34)}L${nokta(cift % 2 ? 1.55 : 1.7)}"/>`;
  }).join('');
  const halka = halkaSvg([1, 1, 1, 1], { renk: 'var(--g-sun)', acik: 'var(--g-tint)', tarama: 'var(--g-hatch)' });
  const boy = (332 / 135) * r;
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="var(--g-ink)" stroke-width="4.4" stroke-linecap="round">${isin}</g>${halka.replace('<svg ', `<svg x="${60 - boy / 2}" y="${(y - boy / 2).toFixed(1)}" width="${boy.toFixed(1)}" height="${boy.toFixed(1)}" `)}<path d="M0 92C24 87 44 97 64 92S104 87 120 92V120H0Z" fill="var(--gunesZemin,var(--g-white))"/><path d="M3 92C24 87 44 97 64 92S102 87 117 92" fill="none" stroke="var(--g-ink)" stroke-width="5" stroke-linecap="round"/></svg>`;
};
