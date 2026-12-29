/**
 * Alttaki dock: dört uygulamanın hepsi aynı çizimi ve aynı hesabı kullanır.
 * Kapalıyken yalnızca Günebakan'ın küçük işareti durur. Dokununca üstünde ince bir kapsül belirir: üç yan uygulama onun içindedir, logonun kendi üç ışını onları gösterir.
 * İşaret yerinden oynamaz, açıkken ona dokununca Günebakan'a gidilir. Seçili uygulamanın yönündeki ışın turuncudur, başka bir şey anlatmaz.
 * Sayfada tek dock vardır ve ekran değişince yerinde kalır (dockKoy): ne kapanışı kesilir ne ışını atlar.
 * Yan uygulamalar bunun kopyasını okur: değişince "npm run build:dock". Testi dock.test.ts içinde.
 */
import { haftaHedefi } from './bag.js';
import { LOGO_CIZGI, LOGO_KARE, logoIci } from './logo.js';
import { LOGOLAR } from './logolar.js';

export { ayarBasi, ayarKarti, ayarSatiri, im, vaatler } from './ayar.js';
export { simge } from './simge.js';
export { halkaSvg } from './halka.js';
export { surumIzle } from './surum.js';

/** Kapsülde soldan sağa sırası */
export const SIRA = ['gecer', 'ingilizce', 'kitap'];
export const ADLAR = { gunebakan: 'Günebakan', gecer: 'Geçer', ingilizce: 'Dile Gel', kitap: 'Sayfa Arası' };

const GUN = 864e5;
const say = (g) => Math.round(Date.parse(`${g}T00:00:00Z`) / GUN);
const iso = (n) => new Date(n * GUN).toISOString().slice(0, 10);
const pzt = (n) => n - ((n + 3) % 7);

/** Zincirlerden dockun bilmesi gerekenler. Saklanır ki yan uygulama açılır açılmaz çizilsin */
export const dockVerisi = (zincirler, yan, bugun) => {
  const p = pzt(say(bugun));
  const hafta = Array.from({ length: 7 }, (_, i) => iso(p + i));
  const uyg = {};
  for (const id of SIRA) {
    const z = yan && yan[id] && yan[id].zincir && zincirler.find((c) => c.id === yan[id].zincir);
    if (z && !z.archived) uyg[id] = { hedef: haftaHedefi(z, iso(p)), gunler: hafta.filter((g) => z.days && z.days[g]) };
  }
  const suren = zincirler.filter((c) => !c.archived && c.start <= bugun && (!c.weeks || pzt(say(c.start)) + c.weeks * 7 > p));
  return { bugun, uyg, ana: { hedef: suren.length, n: suren.filter((c) => c.days && c.days[bugun]).length } };
};
/**
 * Bugün çizilecek halkalar: { hedef, n, bugun } ya da başlanmamışsa null.
 * kendi: açık olan yan uygulamanın kendi bildiği hâli, zincire daha gitmemiş işaret de görünsün diye
 * @returns {Record<string, { hedef: number, n: number, bugun: boolean } | null>}
 */
export const halkalar = (veri, bugun, aktif, kendi) => {
  const p = iso(pzt(say(bugun)));
  const v = veri || { uyg: {}, ana: { hedef: 0, n: 0 } };
  /** @type {Record<string, any>} */
  const o = {};
  for (const id of SIRA) {
    const u = v.uyg[id];
    const gunler = u ? u.gunler.filter((g) => g >= p && g <= bugun) : [];
    o[id] = u ? { hedef: u.hedef, n: gunler.length, bugun: gunler.includes(bugun) } : null;
    if (id === aktif && kendi) {
      if (!u) o[id] = kendi;
      else if (kendi.bugun !== o[id].bugun) o[id] = { hedef: u.hedef, n: o[id].n + (kendi.bugun ? 1 : -1), bugun: kendi.bugun };
    }
  }
  const ana = v.ana.hedef ? { hedef: v.ana.hedef, n: v.bugun === bugun ? v.ana.n : 0 } : null;
  // Buradaki işaret Günebakan'daki zincire de gider
  if (ana && aktif && kendi && v.uyg[aktif]) ana.n = Math.max(0, Math.min(ana.hedef, ana.n + Number(kendi.bugun) - Number(v.uyg[aktif].gunler.includes(bugun))));
  o.gunebakan = ana && { ...ana, bugun: ana.n > 0 };
  return o;
};
/** Ekran okuyucu için */
export const sozle = (id, h) =>
  id === 'gunebakan'
    ? `Günebakan, ana ekran${h ? `. Bugün ${h.hedef} zincirden ${h.n} tanesi tamam` : ''}`
    : `${ADLAR[id]}${h ? `. Bu hafta ${h.hedef} günden ${Math.min(h.n, h.hedef)} tanesi tamam` : ''}`;

// ---- çizim ----
/** Uygulamanın kendi logosu, ana ekranının başındakiyle aynı çizim. Dock için sadeleştirilmez */
export const logoSvg = (id) => LOGOLAR[id];
const KOYU = '#2A2418';
const TURUNCU = '#DD8B3F';
/**
 * Günebakan'ın logosu, zeminsiz. Başka bir çizim yapılmaz, yoksa ayrı bir uygulama sanılıyor.
 * Üç ışın ayrı çizgidir ki yalnızca rengi değişsin. secili: turuncu ışın, 0 sol, 1 orta, 2 sağ, -1 hiçbiri
 */
export const gunesSvg = (secili = -1) => {
  const { d, kalin } = LOGO_CIZGI[2];
  const isin = d.split(/(?=M)/).map((x, i) => `<path class="dkI" d="${x}" fill="none" stroke="${i === secili ? TURUNCU : KOYU}" stroke-width="${kalin}" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_KARE.x} ${LOGO_KARE.y} ${LOGO_KARE.en} ${LOGO_KARE.boy}">${logoIci(2)}${isin}</svg>`;
};
/** Uygulama sayısına göre hangi ışınlar kullanılır: 0 sol, 1 orta, 2 sağ */
const isinSirasi = (n) => (n < 2 ? [1] : n === 2 ? [0, 2] : [0, 1, 2]);
/** Seçili uygulamayı gösteren ışın. Kapsülde yoksa (Günebakan) -1 */
export const isini = (idler, id) => isinSirasi(idler.length)[idler.indexOf(id)] ?? -1;
/**
 * Ölçüler. orta: halkanın ortası, ekranın alt boşluğunun üstünden. logo: kapalıyken boyu. ust: kapsülün altı, halkanın ortasından.
 * Uygulama sayısı kadar eşit göz vardır, iki yanda aynı boşluk kalır.
 */
export const OLCU = { orta: 34, logoEn: 47, logoBoy: 57, acikken: 1.18, ust: 58, boy: 88, goz: 92, yan: 12, simge: 44 };
export const kapsulEni = (n) => n * OLCU.goz + 2 * OLCU.yan;

// ---- yan uygulamaların sayfası ----
const YER = 'dock/v1';
const oku = () => {
  try {
    return JSON.parse(localStorage.getItem(YER)) || {};
  } catch (e) {
    return {};
  }
};
/** Sayfadaki tek dock: { n, o, anahtar }. Kayıt değişince yerinde yenilenir, açıksa kapanmaz */
let duran = null;
/** Aynı adresteki uygulamalar bu kaydı paylaşır: { veri, ayar }. null: çıkış yapıldı */
export const dockSakla = (v) => {
  try {
    if (v) localStorage.setItem(YER, JSON.stringify(v));
    else localStorage.removeItem(YER);
  } catch (e) {
    // Kayıt tutulamıyorsa dock boş halkalarla çizilir
  }
  if (duran) yenile();
};
/** Yan uygulama zincirini işaretledi: öteki uygulamaya geçilince halka güncel olsun. gunler: gün -> 1 ya da 0 */
export const dockIsle = (id, gunler, bugun) => {
  const v = oku();
  const u = v.veri && v.veri.uyg[id];
  if (!u) return;
  const eski = u.gunler.includes(bugun);
  const p = iso(pzt(say(bugun)));
  u.gunler = [...new Set([...u.gunler, ...Object.keys(gunler)])].filter((g) => (g in gunler ? gunler[g] : true) && g >= p).sort();
  if (v.veri.bugun === bugun) v.veri.ana.n = Math.max(0, Math.min(v.veri.ana.hedef, v.veri.ana.n + Number(u.gunler.includes(bugun)) - Number(eski)));
  dockSakla(v);
};
let hazirlandi = false;
/** Öteki uygulamalar boş anda cihaza alınır, ilk geçişte de internet beklenmez. Veri tasarrufu açıksa yapılmaz */
export const dockHazirla = (aktif, ayar) => {
  const sw = navigator.serviceWorker;
  if (hazirlandi || !sw || location.protocol !== 'https:' || (navigator.connection && navigator.connection.saveData)) return;
  hazirlandi = true;
  // Kaldırılan Devamı Var cihazda yer kaplamasın
  sw.getRegistration('/zincir/izle/').then((k) => k && k.scope.endsWith('/izle/') && k.unregister()).catch(() => {});
  setTimeout(() => {
    for (const id of ['gunebakan', ...gorunen(SIRA, ayar)]) if (id !== aktif) sw.register(id === 'gunebakan' ? '/zincir/sw.js' : `/zincir/${id}/sw.js`).catch(() => {});
  }, 4000);
};
/** Günebakan kullanılıyor mu: yan uygulamanın karşılamasında da dock durur ki geri dönülebilsin */
export const dockVar = () => !!oku().veri;
/** gizli: Günebakan'da alt çubuktan kaldırılanlar, { kitap: false } gibi */
export const gorunen = (l, ayar, aktif) => l.filter((id) => id === aktif || !ayar || ayar[id] !== false);
/**
 * Hareketin kuralı: yalnızca yer, boy ve saydamlık değişir, sayfa yeniden dizilmez. Hepsi "transition": yarıda dokunulunca olduğu yerden geri döner.
 * Açılış yavaşlayarak oturur, kapanış daha kısadır. .dkSis: kaydırılan içerik kapalı dockun altında karışmasın
 */
const YUMUSAK = 'cubic-bezier(.22, 1, .36, 1)';
const STIL = `
:root { --dkAlt: max(10px, env(safe-area-inset-bottom)); }
.dock { position: fixed; z-index: 4; left: var(--dkX, 50%); bottom: 0; width: min(100%, var(--dkEn, 460px)); height: 0; transform: translateX(-50%); --c: calc(var(--dkAlt) + ${OLCU.orta}px); transition: opacity .16s, visibility 0s; }
.dock.yok { opacity: 0; visibility: hidden; transition: opacity .16s, visibility 0s .16s; }
.dkPerde { position: fixed; left: -100vw; right: -100vw; bottom: 0; height: 100dvh; background: rgba(255, 255, 255, .8); opacity: 0; pointer-events: none; will-change: opacity; transition: opacity .22s linear; }
.dkSis { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--c) + 74px); background: linear-gradient(rgba(255, 255, 255, 0), var(--dkZemin, #fff) 36%); pointer-events: none; }
body:has(#ekran.renkli) .dock { --dkZemin: var(--pale); }
.dkPano { position: absolute; left: 50%; bottom: calc(var(--c) + ${OLCU.ust}px); width: var(--en); height: ${OLCU.boy}px; margin-left: calc(var(--en) / -2); padding: 0 ${OLCU.yan}px; box-sizing: border-box; display: flex; border: 1.5px solid #e4dfd3; border-radius: ${OLCU.boy / 2}px; background: #fff; box-shadow: 0 8px 28px rgba(42, 36, 24, .08); transform: translateY(18px) scale(.84); transform-origin: 50% 100%; opacity: 0; visibility: hidden; pointer-events: none; transition: transform .22s ${YUMUSAK}, opacity .16s linear, visibility 0s .22s; }
.dkPano a { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-family: Nunito, Nunito_900Black, sans-serif; font-synthesis: none; font-size: 13px; line-height: 17px; font-weight: 900; letter-spacing: -.01em; color: #2a2418; text-decoration: none; white-space: nowrap; touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; }
.dkPano i { display: block; width: ${OLCU.simge}px; height: ${OLCU.simge}px; margin-bottom: 4px; transform: translateY(8px) scale(.8); transition: transform 0s .22s; }
.dkPano svg, .dkGunes svg { display: block; width: 100%; height: 100%; }
.dkGunes { position: absolute; left: 50%; bottom: calc(var(--c) - 32px); width: 76px; height: 76px; margin-left: -38px; background: none; border: 0; padding: 0; cursor: pointer; transform: none !important; touch-action: manipulation; -webkit-tap-highlight-color: transparent; view-transition-name: gunes; }
.dkGunes i { position: absolute; left: 50%; bottom: 9px; width: ${OLCU.logoEn}px; height: ${OLCU.logoBoy}px; margin-left: ${OLCU.logoEn / -2}px; transform-origin: 50% 60%; transition: transform .26s ${YUMUSAK}; }
.dkGunes:active i { transform: scale(.94); }
.dkI { transition: stroke .22s linear; }
.dock.acik .dkPerde { opacity: 1; pointer-events: auto; }
.dock.acik .dkPano { opacity: 1; transform: none; visibility: visible; pointer-events: auto; transition: transform .34s ${YUMUSAK}, opacity .16s linear, visibility 0s; }
.dock.acik .dkPano i { transform: none; transition: transform .38s ${YUMUSAK} calc(var(--i) * 28ms); }
.dock.acik .dkPano a:active i { transform: scale(.92); transition: transform .12s; }
.dock.acik .dkGunes i { transform: scale(${OLCU.acikken}); transition-duration: .34s; }
.dock.acik .dkGunes:active i { transform: scale(1.12); }
#ekran.dockta { padding-bottom: calc(104px + var(--dkAlt)) !important; }
::view-transition-old(root), ::view-transition-new(root), ::view-transition-old(gunes), ::view-transition-new(gunes) { animation-duration: .24s; }
@media (prefers-reduced-motion: reduce) { .dock, .dock * { transition: none !important; } }
`;
const kur = () => {
  const s = document.createElement('style');
  s.textContent = STIL;
  document.head.append(s);
  // Ana ekrana eklenmiş iPhone'da tarayıcı alt boşluğu 0 bildirebiliyor, güneş ana ekran çizgisine yapışıyor
  if (navigator.standalone === true && Math.max(screen.width, screen.height) >= 812) document.documentElement.style.setProperty('--dkAlt', 'max(34px, env(safe-area-inset-bottom))');
  const n = document.createElement('nav');
  n.className = 'dock';
  n.setAttribute('aria-label', 'Uygulamalar');
  n.innerHTML = `<div class="dkSis"></div><div class="dkPerde"></div><div class="dkPano" id="dkPano"></div><button type="button" class="dkGunes" aria-controls="dkPano"><i>${gunesSvg()}</i></button>`;
  const [pano, gunes, isinlar] = [n.querySelector('.dkPano'), n.querySelector('.dkGunes'), [...n.querySelectorAll('.dkI')]];
  duran = { n, pano, gunes, isinlar, o: null, idler: [], h: {}, anahtar: '', secili: null, acilma: 0 };
  gunes.addEventListener('click', () => {
    if (!acikMi()) return ayarla(true);
    // Hızlı çift dokunuşun ikincisi sayılmaz, yoksa kapsül görünmeden Günebakan'a gidilir
    if (Date.now() - duran.acilma < 300) return;
    ayarla(false);
    if (duran.o.gunes) return duran.o.gunes();
    sec(null);
    location.assign('/zincir/');
  });
  n.querySelector('.dkPerde').addEventListener('click', () => ayarla(false));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !acikMi()) return;
    ayarla(false);
    gunes.focus();
  });
  // Seçince ışın hemen döner, kapsül kapanır. Yeni sayfa bu sırada gelir
  pano.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    ayarla(false);
    if (!a.hasAttribute('aria-current')) return sec(a.dataset.id);
    // Açık olana dokununca sayfa yeniden yüklenmez
    e.preventDefault();
    sec(duran.o.aktif);
    if (duran.o.eve) duran.o.eve();
  });
  // iPhone'da basılı görünüm için dokunma dinlenmeli
  n.addEventListener('touchstart', () => {}, { passive: true });
  // Geri tuşuyla dönülünce sayfa bellekten açılır: bu arada öteki uygulamada yapılan burada da görünsün
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    ayarla(false);
    sec(duran.o.aktif);
    yenile();
    document.dispatchEvent(new Event('visibilitychange'));
  });
  document.body.append(n);
};
const acikMi = () => duran.n.classList.contains('acik');
let geriAl;
/** Seçili uygulamanın ışını turuncu olur. Öteki uygulama açılmazsa (internet yok) açık olana döner */
const sec = (id) => {
  clearTimeout(geriAl);
  duran.secili = id;
  const k = isini(duran.idler, id);
  duran.isinlar.forEach((x, i) => x.setAttribute('stroke', i === k ? TURUNCU : KOYU));
  if (id !== duran.o.aktif) geriAl = setTimeout(() => sec(duran.o.aktif), 6000);
};
const ayarla = (acik) => {
  const { n, gunes, h } = duran;
  if (acik) duran.acilma = Date.now();
  n.classList.toggle('acik', acik);
  gunes.setAttribute('aria-expanded', String(acik));
  gunes.setAttribute('aria-label', acik ? sozle('gunebakan', h.gunebakan) : 'Uygulamalar');
};
/** Yazılar her seferinde, öğeler yalnızca listesi değişince yenilenir */
const yenile = () => {
  const { o, pano } = duran;
  const kayit = o.veri === undefined ? oku() : o;
  duran.h = halkalar(kayit.veri, o.bugun, o.aktif, typeof o.kendi === 'function' ? o.kendi() : o.kendi);
  const idler = gorunen(SIRA, kayit.ayar, o.aktif);
  const anahtar = [o.aktif, ...idler].join();
  if (anahtar !== duran.anahtar) {
    duran.anahtar = anahtar;
    duran.idler = idler;
    pano.style.setProperty('--en', `${kapsulEni(idler.length)}px`);
    pano.hidden = !idler.length;
    pano.innerHTML = idler.map((id, i) => `<a href="/zincir/${id}/" data-id="${id}" style="--i:${i}"${id === o.aktif ? ' aria-current="page"' : ''}><i>${logoSvg(id)}</i>${ADLAR[id]}</a>`).join('');
    sec(o.aktif);
  }
  for (const a of pano.children) a.setAttribute('aria-label', sozle(a.dataset.id, duran.h[a.dataset.id]));
  ayarla(acikMi());
};
/** Alttan açılan sayfa varken dock da seçilemez */
export const dockDurdur = (dur) => duran && duran.n.toggleAttribute('inert', dur);
/**
 * Dock ekrana konur ya da (null) kaldırılır.
 * aktif: açık uygulama. eve: iç ekranda verilir, açık uygulamaya dokununca onun ana ekranına dönülür. gunes: Günebakan'da açıkken güneşe dokununca.
 * veri, ayar: verilmezse saklanan kayıttan okunur. x, en, zemin: yeri, eni ve zemin rengi, gerekiyorsa
 */
export const dockKoy = (o) => {
  if (!o) {
    if (!duran) return;
    ayarla(false);
    duran.n.classList.add('yok');
    return;
  }
  if (!duran) kur();
  duran.o = o;
  for (const [ad, v] of [['--dkX', o.x], ['--dkEn', o.en], ['--dkZemin', o.zemin]]) v ? duran.n.style.setProperty(ad, v) : duran.n.style.removeProperty(ad);
  duran.n.classList.remove('yok');
  yenile();
  if (o.aktif !== 'gunebakan') dockHazirla(o.aktif, oku().ayar);
};
