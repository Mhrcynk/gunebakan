/**
 * Alttaki çubuk: beş uygulamanın hepsinde aynı dört yer durur. Bugün, Yıl, Birlikte, Ben (1 Ocak 2027, kullanıcı onayladı; Uygulamalar'ın yerine Yıl geldi).
 * Yan uygulamadayken Bugün seçilidir: orada yapılan, bugünün işidir. Hepsi Günebakan'a götürür. Sayfada tek çubuk vardır, ekran değişince yerinde kalır (dockKoy).
 * Yan uygulamalar bunun kopyasını okur: değişince "npm run build:dock". Testi dock.test.ts içinde.
 */
import { CUBUK } from './cubuk.js';
import { iki } from './dil.js';
import { gunesHesap, gunesSvg, gunesYazi } from './gunes.js';
import { LOGOLAR } from './logolar.js';
import { cizgiRengi } from './renk.js';
import { TAKVIM_STIL } from './takvim.js';

import { kapiKarari } from './kapi.js';

export { ADLAR } from './adlar.js';
export { ayarBasi, ayarKarti, ayarSatiri, im } from './ayar.js';
export { bekleEkrani, kapaliEkrani, kaydiBekle } from './kapi.js';
export { simge } from './simge.js';
export { takvim } from './takvim.js';
export { aralik, aylar, basHarf, buyut, cogul, dil, dilIle, dilSec, gunYaz, gundeYaz, gunler, iki, kacinci, kisaAralik, kisaGun, kisaGunler, kucult, sayi, uzunGun, vele } from './dil.js';
export { haftaSozu } from './bosgun.js';
export { birarada } from './metin.js';
export { DALGA, DALGA_BEKLER, DALGA_BOY, DALGA_EN, dalgaBoyu, dalgaDizisi, dalgaEgrisi, dalgaHaftalari, dalgaNokta, dalgaSozu, dalgaTepe, seyreldi } from './dalga.js';
export { gokSvg, halkaSvg, siradaki } from './halka.js';
export { eskiSoz, sozListesi, sozYeri } from './soz.js';
export { surumIzle } from './surum.js';
export { geceMi, kayip, yedekAl } from './kayit.js';
export { bagKarari, kendiZinciri, ozetGuncel, yeniKimlik, yerel } from './yerel.js';

/** Yan uygulamaların sırası */
export const SIRA = ['gecer', 'ingilizce', 'kitap', 'spor'];
/** Çubuktaki yerler. yol: /gunebakan/ altındaki adresi. Adı dile göre her okunuşta bulunur: telefon uygulamasında dil sonradan belli olur */
export const YERLER = [
  { id: 'bugun', get ad() { return iki('Bugün', 'Today'); }, yol: '' },
  { id: 'yil', get ad() { return iki('Yıl', 'Year'); }, yol: 'sun' },
  { id: 'birlikte', get ad() { return iki('Birlikte', 'Together'); }, yol: 'friends' },
  { id: 'ben', get ad() { return iki('Ben', 'Me'); }, yol: 'settings' },
];
/** Yerin söylenişi: bekleyen çağrı varsa Birlikte'de belli olur */
export const yerAdi = (y, cagri) => (y.id === 'birlikte' && cagri ? iki(`${y.ad}, ${cagri} çağrı bekliyor`, `${y.ad}, ${cagri} waiting`) : y.ad);

// ---- çizim ----
/** Uygulamanın kendi logosu, ana ekranının başındakiyle aynı çizim. Dock için sadeleştirilmez */
export const logoSvg = (id, koyu) => cizgiRengi(LOGOLAR[id], koyu);
/** Çubuktaki yerin simgesi. Seçili olan boyanır, ötekiler yalnızca çizgidir. Çizimi araclar/cubuk.mjs */
export const yerSvg = (id, secili, koyu) => {
  const c = CUBUK[id];
  // Ben'de çizgi doğrudan zeminin üstündedir, zemin de görünüme uyar
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${c.kare}" aria-hidden="true">${cizgiRengi((secili ? c.dolu : c.bos).replaceAll('RENK', secili ? '#2A2418' : '#6B6250'), koyu, id === 'ben')}</svg>`;
};
/** boy: çubuğun boyu, ekranın alt boşluğu ayrıca eklenir. simge: çizimin boyu */
export const OLCU = { boy: 56, alt: 8, simge: 30 };

// ---- sayfadaki çubuk ----
const YER = 'dock/v1';
const oku = () => {
  try {
    return JSON.parse(localStorage.getItem(YER)) || {};
  } catch (e) {
    return {};
  }
};
/** Sayfadaki tek çubuk: { n, o, secili } */
let duran = null;
/**
 * Aynı adresteki uygulamalar bu kaydı paylaşır: { veri: {}, hesap, cagri }. gunes: bugün hangi zincirlerin beklediği (gunes.js). Verilen alanlar değişir, ötekiler kalır. null: çıkış yapıldı.
 * "veri" alanı Günebakan'ın bu cihazda kullanıldığını söyler, yan uygulamaların index.html dosyası da ona bakar
 */
export const dockSakla = (v) => {
  try {
    const { veri: _veri, ayar: _ayar, ...eski } = oku();
    if (v) localStorage.setItem(YER, JSON.stringify({ ...eski, ...v, veri: {} }));
    else localStorage.removeItem(YER);
  } catch (e) {
    // Kayıt tutulamıyorsa çubuk çağrı sayısı olmadan çizilir
  }
  if (duran) yenile();
};
/** Günün güneşi: bu zincir bugün yapıldı. Kalanı kayda yazar, { svg, yazi } verir; o gün Günebakan açılmadıysa null (gunes.js) */
export const gunesKoy = (zincir, bugun) => {
  const h = gunesHesap(oku().gunes, zincir, bugun);
  if (!h) return null;
  dockSakla({ gunes: h.gunes });
  return { svg: gunesSvg(h), yazi: gunesYazi(h) };
};
/** Bugünün işareti geri alındı: sayı artık doğru değildir, Günebakan açılınca yeniden yazar */
export const gunesSil = () => oku().gunes && dockSakla({ gunes: null });
/** Bugün'deki düğmeyle gelindi: iş bitince yine Bugün'e dönülür, güneşin yükselişi orada görülür */
let isten = false;
/** Günebakan'dan bir işle gelindiyse true: ?dalga=1, ?is=1. Adres temizlenir ki yenileyince yeniden açılmasın */
export const istek = (ad) => {
  const var_ = new URLSearchParams(location.search).has(ad);
  if (var_) history.replaceState(history.state, '', location.pathname);
  if (var_ && ad === 'is') isten = true;
  return var_;
};
/**
 * Bitiş ekranının düğmesi: [yazı, iş]. Kendiliğinden gelinmediyse uygulamanın ana ekranına döner.
 * bekle: işaretin Günebakan'a yazılması. Yavaş internette en çok üç saniye beklenir, yazılmayan işaret cihazda durur
 * @param {[string, () => void]} normal
 * @param {() => Promise<unknown>} bekle
 * @returns {[string, () => void]}
 */
export const bitince = (normal, bekle) => (isten ? [iki('Bugün’e dön', 'Back to Today'), () => {
  Promise.race([Promise.resolve().then(bekle).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]).then(() => location.assign('../'));
}] : normal);
let hazirlandi = false;
/** Öteki uygulamalar boş anda cihaza alınır, ilk geçişte de internet beklenmez. Veri tasarrufu açıksa yapılmaz */
export const dockHazirla = (aktif) => {
  const sw = navigator.serviceWorker;
  if (hazirlandi || !sw || location.protocol !== 'https:' || (navigator.connection && navigator.connection.saveData)) return;
  hazirlandi = true;
  setTimeout(() => {
    for (const id of ['gunebakan', ...SIRA]) if (id !== aktif) sw.register(id === 'gunebakan' ? '/gunebakan/sw.js' : `/gunebakan/${id}/sw.js`).catch(() => {});
  }, 4000);
};
/** Günebakan bu cihazda kullanılıyor mu: yan uygulama kaydı beklerken de çubuk durur */
export const dockVar = () => !!oku().veri;
/** Yan uygulamanın ilk açılışı (kapi.js) */
export const kapi = (o) => kapiKarari({ veri: !!oku().veri, hesapli: !!oku().hesap, ...o });
/** Hareketin kuralı: yalnızca yer, boy ve saydamlık değişir, sayfa yeniden dizilmez */
const STIL = `
:root { --dkAlt: max(${OLCU.alt}px, env(safe-area-inset-bottom)); }
.dock { position: fixed; z-index: 4; left: var(--dkX, 50%); bottom: 0; width: min(100%, var(--dkEn, 460px)); height: calc(${OLCU.boy}px + var(--dkAlt)); transform: translateX(-50%); box-sizing: border-box; padding: 0 6px var(--dkAlt); display: flex; background: var(--dkZemin, var(--g-white)); border-top: 1px solid var(--g-line); view-transition-name: cubuk; transition: opacity .16s, visibility 0s; }
.dock.yok { opacity: 0; visibility: hidden; transition: opacity .16s, visibility 0s .16s; }
body:has(#ekran.renkli) .dock { --dkZemin: var(--pale); }
.dock a { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-family: Nunito, Nunito_600SemiBold, sans-serif; font-synthesis: none; font-size: 12.5px; line-height: 16px; font-weight: 600; color: var(--g-mute); text-decoration: none; white-space: nowrap; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
.dock a[aria-current] { font-family: Nunito, Nunito_900Black, sans-serif; font-weight: 900; color: var(--g-ink); }
.dock i { position: relative; display: block; width: ${OLCU.simge}px; height: ${OLCU.simge}px; transition: transform .16s; }
.dock a:active i { transform: scale(.9); }
.dock svg { display: block; width: 100%; height: 100%; }
.dock svg + svg { position: absolute; inset: 0; opacity: 0; transform: scale(.86); transition: opacity .18s, transform .22s cubic-bezier(.22, 1, .36, 1); }
.dock a[aria-current] svg { opacity: 0; }
.dock a[aria-current] svg + svg { opacity: 1; transform: none; }
.dock b { position: absolute; top: -2px; right: -8px; width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--dkZemin, var(--g-white)); background: var(--g-deep); }
#ekran.dockta { padding-bottom: calc(${OLCU.boy + 14}px + var(--dkAlt)) !important; }
::view-transition-old(root), ::view-transition-new(root), ::view-transition-old(cubuk), ::view-transition-new(cubuk) { animation-duration: .2s; }
@media (prefers-reduced-motion: reduce) { .dock, .dock * { transition: none !important; } }
${TAKVIM_STIL}`;
const kur = () => {
  const s = document.createElement('style');
  s.textContent = STIL;
  document.head.append(s);
  // Ana ekrana eklenmiş iPhone'da tarayıcı alt boşluğu 0 bildirebiliyor, yazılar ana ekran çizgisine yapışıyor
  if (navigator.standalone === true && Math.max(screen.width, screen.height) >= 812) document.documentElement.style.setProperty('--dkAlt', 'max(30px, env(safe-area-inset-bottom))');
  const n = document.createElement('nav');
  n.className = 'dock';
  n.setAttribute('aria-label', iki('Ana bölümler', 'Main sections'));
  n.innerHTML = YERLER.map((y) => `<a href="/gunebakan/${y.yol}" data-id="${y.id}"><i>${yerSvg(y.id, false)}${yerSvg(y.id, true)}</i><span>${y.ad}</span></a>`).join('');
  duran = { n, o: null, secili: null };
  n.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    // Yer hemen seçili görünür, yeni ekran bu sırada gelir
    sec(a.dataset.id);
    if (!duran.o.git) return;
    e.preventDefault();
    duran.o.git(a.dataset.id);
  });
  // iPhone'da basılı görünüm için dokunma dinlenmeli
  n.addEventListener('touchstart', () => {}, { passive: true });
  // Geri tuşuyla dönülünce sayfa bellekten açılır
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    yenile();
    document.dispatchEvent(new Event('visibilitychange'));
  });
  document.body.append(n);
};
let geriAl;
/** Açılmazsa (internet yok) seçim açık olan yere döner */
const sec = (id) => {
  clearTimeout(geriAl);
  duran.secili = id;
  for (const a of duran.n.children) a.dataset.id === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  if (id !== duran.o.aktif) geriAl = setTimeout(() => sec(duran.o.aktif), 6000);
};
const yenile = () => {
  const { n, o } = duran;
  const cagri = o.cagri === undefined ? oku().cagri : o.cagri;
  const birlikte = n.querySelector('[data-id=birlikte]');
  birlikte.setAttribute('aria-label', yerAdi(YERLER.find((y) => y.id === 'birlikte'), cagri));
  const nokta = birlikte.querySelector('b');
  if (cagri && !nokta) birlikte.querySelector('i').append(document.createElement('b'));
  if (!cagri && nokta) nokta.remove();
  sec(o.aktif);
};
/** Alttan açılan sayfa varken çubuk da seçilemez */
export const dockDurdur = (dur) => duran && duran.n.toggleAttribute('inert', dur);
/**
 * Çubuk ekrana konur ya da (null) kaldırılır.
 * aktif: YERLER'den biri. git: Günebakan'ın içinde yer değiştirir, verilmezse bağlantı açılır. cagri: bekleyen çağrı, verilmezse saklanan. x, en, zemin: yeri, eni, zemin rengi
 */
export const dockKoy = (o) => {
  if (!o) {
    if (duran) duran.n.classList.add('yok');
    return;
  }
  if (!duran) kur();
  duran.o = o;
  for (const [ad, v] of [['--dkX', o.x], ['--dkEn', o.en], ['--dkZemin', o.zemin]]) v ? duran.n.style.setProperty(ad, v) : duran.n.style.removeProperty(ad);
  duran.n.classList.remove('yok');
  yenile();
  if (!o.git) dockHazirla(o.uygulama);
};
