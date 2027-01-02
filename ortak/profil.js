/** Profil resmi ve adı: Günebakan ile yan uygulamalar aynı çizimleri ve aynı kuralı kullanır. Testi together.test.ts içinde. */
import { iki } from './dil.js';

/** Google resmini göstermek istemeyen ya da resmi olmayan için hazır çizimler. İlki varsayılandır */
export const CIZIMLER = [
  { id: 'gunes', get ad() { return iki('Güneş', 'Sun'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#3A2A1C"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="30" r="10" fill="#FF9A2A"/><path d="M45.5 30.0L49.5 30.0M41.0 41.0L43.8 43.8M30.0 45.5L30.0 49.5M19.0 41.0L16.2 43.8M14.5 30.0L10.5 30.0M19.0 19.0L16.2 16.2M30.0 14.5L30.0 10.5M41.0 19.0L43.8 16.2" stroke="#FFBE63" stroke-width="3.6"/></g></svg>' },
  { id: 'dalga', get ad() { return iki('Dalga', 'Wave'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#17322A"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 26q6 -7 12 0t12 0t12 0M12 37q6 -7 12 0t12 0t12 0" stroke="#5FC98B" stroke-width="5"/></g></svg>' },
  { id: 'kitap', get ad() { return iki('Kitap', 'Book'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#3A1F2B"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M30 20q-6 -4 -15 -3v23q9 -1 15 3q6 -4 15 -3v-23q-9 -1 -15 3zM30 20v23" stroke="#F27F9E" stroke-width="4"/></g></svg>' },
  { id: 'spor', get ad() { return iki('Halter', 'Dumbbell'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#29214A"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M22 30h16" stroke="#C9B8FF" stroke-width="4"/><path d="M19 21v18M41 21v18" stroke="#9A7BF0" stroke-width="7"/><path d="M11.500 27v6M48.500 27v6" stroke="#C9B8FF" stroke-width="4"/></g></svg>' },
  { id: 'dag', get ad() { return iki('Dağ', 'Mountain'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#1D2C3A"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M10 43L24 20l8.500 13l4.500 -6l13 16z" fill="#8FB3C9"/><path d="M19.400 27.600L24 20l5 7.600l-5 3z" fill="#F6EEDF"/></g></svg>' },
  { id: 'ay', get ad() { return iki('Ay', 'Moon'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#25284A"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M38 41a15 15 0 1 1 -4 -25a12 12 0 0 0 4 25z" fill="#FFE9B8"/></g></svg>' },
  { id: 'yaprak', get ad() { return iki('Yaprak', 'Leaf'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#1D3324"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 42Q13 17 45 16Q46 45 20 42.500z" fill="#5FC98B"/><path d="M15 46Q24 33 35 26" stroke="#1D3324" stroke-width="3.4"/></g></svg>' },
  { id: 'fincan', get ad() { return iki('Fincan', 'Cup'); }, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><circle cx="30" cy="30" r="30" fill="#1A2F48"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M15 25h25v10a10 10 0 0 1 -10 10h-5a10 10 0 0 1 -10 -10z" fill="#5BAEF5"/><path d="M40 28h3a5 5 0 0 1 0 10h-4" stroke="#5BAEF5" stroke-width="3.6"/><path d="M23.500 19v-4M31.500 19v-4" stroke="#D3EBFF" stroke-width="3.6"/></g></svg>' },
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
