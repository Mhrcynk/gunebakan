/** Profil resmi ve adı: Günebakan ile yan uygulamalar aynı çizimleri ve aynı kuralı kullanır. Testi together.test.ts içinde. */
import { iki } from './dil.js';

/** Google resmini göstermek istemeyen ya da resmi olmayan için hazır çizimler. İlki varsayılandır */
export const CIZIMLER = [
  { id: 'gunes', get ad() { return iki('Güneş', 'Sun'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#FCEFDD"/><circle cx="30" cy="30" r="11" fill="#DD8B3F"/><path d="M30.0 14.0L30.0 9.0" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M41.3 18.7L44.8 15.2" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M46.0 30.0L51.0 30.0" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M41.3 41.3L44.8 44.8" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M30.0 46.0L30.0 51.0" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.7 41.3L15.2 44.8" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.0 30.0L9.0 30.0" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.7 18.7L15.2 15.2" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: 'dalga', get ad() { return iki('Dalga', 'Wave'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#EDF5E6"/><path d="M12 26q6 -7 12 0t12 0t12 0M12 37q6 -7 12 0t12 0t12 0" fill="none" stroke="#4F8140" stroke-width="5" stroke-linecap="round"/></svg>' },
  { id: 'kitap', get ad() { return iki('Kitap', 'Book'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#FBEEF0"/><rect x="19" y="14" width="23" height="31" rx="4" fill="#A24B5C" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M34 12v14l-3.5 -3l-3.5 3V12z" fill="#DD8B3F"/></svg>' },
  { id: 'spor', get ad() { return iki('Halter', 'Dumbbell'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#F2EFFA"/><path d="M20 30h20" stroke="#2A2418" stroke-width="4" stroke-linecap="round"/><rect x="14" y="19" width="8" height="22" rx="3.5" fill="#6A58AB" stroke="#2A2418" stroke-width="3.5"/><rect x="38" y="19" width="8" height="22" rx="3.5" fill="#6A58AB" stroke="#2A2418" stroke-width="3.5"/><path d="M9.500 26v8M50.500 26v8" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round"/></svg>' },
  { id: 'dag', get ad() { return iki('Dağ', 'Mountain'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#E9EFEB"/><path d="M9 44L24 20l9 13l5 -7l13 18z" fill="#7C9A8E" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: 'ay', get ad() { return iki('Ay', 'Moon'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#ECE6F2"/><path d="M38 41a15 15 0 1 1 -4 -25a12 12 0 0 0 4 25z" fill="#F8D3A2" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: 'yaprak', get ad() { return iki('Yaprak', 'Leaf'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#EDF5E6"/><path d="M15 43Q13 17 45 16Q46 45 21 42M15 46Q24 33 34 27" fill="#CDE3BC" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { id: 'fincan', get ad() { return iki('Fincan', 'Cup'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#E6F1F5"/><path d="M15 24h25v11a10 10 0 0 1 -10 10h-5a10 10 0 0 1 -10 -10zM40 27h3a5 5 0 0 1 0 10h-3" fill="#BFDDE8" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 18v-4M31 18v-4" fill="none" stroke="#2A2418" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
];
export const VARSAYILAN = 'cizim:gunes';
export const AD_SINIRI = 40;

/** Yalnızca Google'ın resim adresi ya da listedeki bir çizim kabul edilir, gerisi güneş olur */
export const resimSec = (resim) => {
  if (typeof resim !== 'string') return VARSAYILAN;
  if (/^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>]{1,500}$/.test(resim)) return resim;
  return CIZIMLER.some((c) => `cizim:${c.id}` === resim) ? resim : VARSAYILAN;
};
export const cizimi = (resim) => (CIZIMLER.find((c) => `cizim:${c.id}` === resim) || CIZIMLER[0]).svg;

/**
 * Seçilen ad ve resim, seçilmediyse Google'daki
 * @param {{ ad?: string, resim?: string } | null | undefined} profil
 * @param {{ ad?: string, resim?: string, eposta?: string } | null | undefined} hesap
 */
export const kimlik = (profil, hesap) => {
  const temiz = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, AD_SINIRI).trim() : '');
  return {
    ad: temiz(profil && profil.ad) || temiz(hesap && hesap.ad) || temiz(((hesap && hesap.eposta) || '').split('@')[0]) || iki('Adsız', 'No name'),
    resim: resimSec((profil && profil.resim) || (hesap && hesap.resim)),
  };
};
