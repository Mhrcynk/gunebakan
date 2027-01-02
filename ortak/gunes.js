/**
 * Günün işleri yan uygulamalarda: iş bitince çıkan satırda durur, bugünün her işi bir ışıktır, yapılan yanar.
 * Günebakan her açılışta bugün bir şey isteyen zincirleri (chains.ts, dayParts) dock/v1 kaydına yazar: gunes { g: gün, hepsi: [kimlikler], acik: [daha yapılmayanlar] }.
 * Yan uygulama işini bitirince kendi zincirini düşer. Bugün izinli ya da oturmuş zincirde ve o gün Günebakan açılmadıysa bir şey çizilmez.
 * Testi dock.test.ts içinde.
 */
import { iki } from './dil.js';

/** Kayıttan bugünün hâli: { n, t, gunes } ya da null. gunes, bu zincir düşülmüş yeni kayıttır. Günebakan'ın daha görmediği yeni zincirde sayı bilinmez */
export const gunesHesap = (gunes, zincir, bugun) => {
  if (!gunes || gunes.g !== bugun || !Array.isArray(gunes.hepsi) || !Array.isArray(gunes.acik) || !gunes.hepsi.includes(zincir)) return null;
  const acik = gunes.acik.filter((id) => id !== zincir);
  return { n: gunes.hepsi.length - acik.length, t: gunes.hepsi.length, gunes: { ...gunes, acik } };
};
/** İşaretin yanına yazılan söz */
export const gunesYazi = ({ n, t }) => (n >= t ? iki('Bugünün işleri bitti', 'All done for today') : iki(`Bugün ${t - n} iş daha var`, `${t - n} more today`));
/** Bugünün işleri yan yana ışıklar: yapılan yanar. Ana uygulamanın rengindedir, çünkü bütün zincirleri sayar */
export const gunesSvg = ({ n, t }) => `<svg viewBox="0 0 ${t * 20} 20" width="${t * 20}" height="20" aria-hidden="true">${Array.from({ length: t }, (_, i) => `<circle cx="${i * 20 + 10}" cy="10" r="6" fill="var(${i < n ? '--g-dolgu' : '--g-template'})"/>`).join('')}</svg>`;
