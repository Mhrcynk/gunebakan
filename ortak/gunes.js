/**
 * Günün güneşi yan uygulamalarda: Bugün'deki güneşin aynısı (src/components/DaySun.tsx), iş bitince çıkan kutuda durur.
 * Günebakan her açılışta bugün mutlaka yapılması gereken zincirleri (chains.ts, mustParts) dock/v1 kaydına yazar: gunes { g: gün, hepsi: [kimlikler], acik: [daha yapılmayanlar] }.
 * Yan uygulama işini bitirince kendi zincirini düşer. Bugün boş geçebilecek zincirde ve o gün Günebakan açılmadıysa güneş çizilmez.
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
export const gunesYazi = ({ n, t }) => (n >= t ? iki('Bugünün güneşi doğdu', 'Today’s sun is up') : iki(`Bugün ${t - n} iş daha gerek`, `${t - n} more needed today`));

/** Yediden çok zincirde halka yine yedi parçadır (sunArcs, DaySun.tsx ile aynı) */
const parcalar = (n, t) => {
  const kac = Math.min(t, 7);
  const dolu = t <= 7 ? n : n >= t ? 7 : Math.min(6, Math.floor((n / t) * 7));
  return Array.from({ length: kac }, (_, i) => (i < dolu ? 1 : null));
};
export const gunesSvg = ({ n, t }) => {
  const parca = parcalar(n, t);
  const tam = n >= t;
  const isin = tam ? Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    return `<path d="M${(180 + x * 184).toFixed(1)} ${(180 + y * 184).toFixed(1)}L${(180 + x * 226).toFixed(1)} ${(180 + y * 226).toFixed(1)}"/>`;
  }).join('') : '';
  const halka = halkaSvg(parca, { sirada: parca.indexOf(null), renk: 'var(--g-sun)', acik: 'var(--g-tint)', tarama: 'var(--g-hatch)' });
  return halka.replace('viewBox="14 14 332 332"', `viewBox="${tam ? '-54 -54 468 468' : '14 14 332 332'}"`).replace('</svg>', `<g fill="none" stroke="var(--g-ink)" stroke-width="20" stroke-linecap="round">${isin}</g></svg>`);
};
