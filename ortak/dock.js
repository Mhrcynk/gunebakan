/**
 * Alttaki dock: dört uygulamanın hepsi aynı çizimi ve aynı hesabı kullanır.
 * Kapalıyken yalnızca Günebakan'ın küçük işareti durur. Dokununca üstünde ince bir kapsül belirir: üç yan uygulama onun içindedir, logonun kendi üç ışını onları gösterir.
 * İşaret yerinden oynamaz, açıkken ona dokununca Günebakan'a gidilir. Bugün işi yapılan uygulamanın ışını turuncudur.
 * Yan uygulamalar bunun kopyasını okur: değişince "npm run build:dock". Testi dock.test.ts içinde.
 */
import { haftaHedefi } from './bag.js';
import { LOGO_CIZGI, LOGO_KARE, logoIci } from './logo.js';

export { ayarBasi, ayarKarti, ayarSatiri, im, vaatler } from './ayar.js';
export { simge } from './simge.js';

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
const SIMGE = {
  gecer: '<circle cx="180" cy="180" r="122" fill="#CDE3BC"/><path d="M98 122L114 112L130 108L146 113L162 124L178 140L194 156L210 169L226 176L242 174L258 165L262 162" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 192L108 184L124 180L140 181L156 186L172 195L188 205L204 214L220 219L236 220L252 216L268 208" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M120 244L136 244L152 245L168 248L184 251L200 254L216 255L232 256L240 256" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>',
  ingilizce: '<circle cx="180" cy="180" r="122" fill="#BFDDE8"/><path d="M82 172L172 82M88 232L232 88M124 268L268 124M182 282L282 182" stroke="#2F7F9E" stroke-width="22" stroke-linecap="round"/>',
  kitap: '<circle cx="180" cy="180" r="122" fill="#F0C7CC"/><path d="M118 128L242 128M100 172L260 172M104 216L196 216" fill="none" stroke="#A24B5C" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="236" cy="216" r="15" fill="#DD8B3F"/>',
};
/** Yan uygulamanın simgesi: renkli daire ve kendi işareti */
export const kucukSvg = (id) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="58 58 244 244"><defs><clipPath id="dk-${id}"><circle cx="180" cy="180" r="114"/></clipPath></defs><g clip-path="url(#dk-${id})">${SIMGE[id]}</g></svg>`;
/**
 * Günebakan'ın logosu, zeminsiz. Başka bir çizim yapılmaz, yoksa ayrı bir uygulama sanılıyor.
 * yanan: turuncu olacak ışınlar, soldan sağa üç işaret
 * @param {boolean[]} [yanan]
 */
export const gunesSvg = (yanan) => {
  const { d, kalin } = LOGO_CIZGI[2];
  const isin = yanan ? d.split(/(?=M)/).map((x, i) => (yanan[i] ? `<path d="${x}" fill="none" stroke="#DD8B3F" stroke-width="${kalin}" stroke-linecap="round"/>` : '')).join('') : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_KARE.x} ${LOGO_KARE.y} ${LOGO_KARE.en} ${LOGO_KARE.boy}">${logoIci()}${isin}</svg>`;
};
/** Uygulama sayısına göre hangi ışınlar kullanılır: 0 sol, 1 orta, 2 sağ */
const isinSirasi = (n) => (n < 2 ? [1] : n === 2 ? [0, 2] : [0, 1, 2]);
/** Bugün işi yapılan uygulamayı gösteren ışın yanar */
export const yananlar = (idler, h) => {
  const o = [false, false, false];
  isinSirasi(idler.length).forEach((k, i) => (o[k] = !!(idler[i] && h[idler[i]] && h[idler[i]].bugun)));
  return o;
};
/**
 * Ölçüler. orta: halkanın ortası, ekranın alt boşluğunun üstünden. logo: kapalıyken boyu. ust: kapsülün altı, halkanın ortasından.
 * Uygulama sayısı kadar eşit göz vardır, iki yanda aynı boşluk kalır.
 */
export const OLCU = { orta: 34, logoEn: 47, logoBoy: 57, acikken: 1.18, ust: 58, boy: 84, goz: 92, yan: 12, simge: 40 };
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
/** Ekranda duran dock: kayıt değişince yerinde yenilenir */
let duran = null;
/** Aynı adresteki uygulamalar bu kaydı paylaşır: { veri, ayar }. null: çıkış yapıldı */
export const dockSakla = (v) => {
  try {
    if (v) localStorage.setItem(YER, JSON.stringify(v));
    else localStorage.removeItem(YER);
  } catch (e) {
    // Kayıt tutulamıyorsa dock boş halkalarla çizilir
  }
  if (duran && duran.n.isConnected) duran.n.replaceWith(dockYap(duran.o));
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
// .dkSis: kaydırılan içerik kapalı dockun altında karışmasın
const STIL = `
.dock { position: fixed; z-index: 4; left: 50%; bottom: 0; width: min(100%, 460px); height: 0; transform: translateX(-50%); animation: none !important; view-transition-name: dock; --c: calc(max(10px, env(safe-area-inset-bottom)) + ${OLCU.orta}px); }
.dkPerde { position: fixed; left: -50vw; right: -50vw; bottom: 0; height: 100dvh; background: rgba(255, 255, 255, .8); opacity: 0; pointer-events: none; transition: opacity .22s cubic-bezier(.22, 1, .36, 1); }
.dkSis { position: absolute; left: 0; right: 0; bottom: 0; height: calc(var(--c) + 74px); background: linear-gradient(rgba(255, 255, 255, 0), var(--dkZemin, #fff) 36%); pointer-events: none; }
.renkli .dock { --dkZemin: var(--pale); }
.dkPano { position: absolute; left: 50%; bottom: calc(var(--c) + ${OLCU.ust}px); width: var(--en); height: ${OLCU.boy}px; margin-left: calc(var(--en) / -2); padding: 0 ${OLCU.yan}px; box-sizing: border-box; display: flex; border: 1.5px solid #e4dfd3; border-radius: ${OLCU.boy / 2}px; background: #fff; box-shadow: 0 8px 28px rgba(42, 36, 24, .08); transform: translateY(16px) scale(.82); transform-origin: 50% 100%; opacity: 0; visibility: hidden; transition: transform .28s cubic-bezier(.22, 1, .36, 1), opacity .16s, visibility 0s .28s; }
.dkPano a { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; font-size: 13px; line-height: 17px; font-weight: 600; color: #2a2418; text-decoration: none; white-space: nowrap; }
.dkPano i { display: block; width: ${OLCU.simge}px; height: ${OLCU.simge}px; margin-bottom: 4px; border-radius: 50%; transition: transform .15s; }
.dkPano a:active i { transform: scale(.92); }
.dkPano svg, .dkGunes svg { display: block; width: 100%; height: 100%; }
.dkPano a[aria-current] { font-weight: 900; }
.dkGunes { position: absolute; left: 50%; bottom: calc(var(--c) - 32px); width: 76px; height: 76px; margin-left: -38px; background: none; border: 0; padding: 0; }
.dkGunes i { position: absolute; left: 50%; bottom: 9px; width: ${OLCU.logoEn}px; height: ${OLCU.logoBoy}px; margin-left: ${OLCU.logoEn / -2}px; transform-origin: 50% 60%; transition: transform .28s cubic-bezier(.22, 1, .36, 1); }
.dkGunes:active i { transform: scale(.92); }
.dock.acik .dkPerde { opacity: 1; pointer-events: auto; }
.dock.acik .dkPano { opacity: 1; transform: none; visibility: visible; transition: transform .28s cubic-bezier(.22, 1, .36, 1), opacity .16s; }
.dock.acik .dkGunes i { transform: scale(${OLCU.acikken}); }
.dock.acik .dkGunes:active i { transform: scale(1.1); }
#ekran.dockta { padding-bottom: calc(104px + max(10px, env(safe-area-inset-bottom))) !important; }
@media (prefers-reduced-motion: reduce) { .dkPano, .dkPano i, .dkPerde, .dkGunes i { transition: none !important; } }
`;
/**
 * Ekranın altına eklenecek dock.
 * eve: iç ekranda verilir, açık olan uygulamaya dokununca onun ana ekranına dönülür
 */
export const dockYap = ({ aktif, bugun, kendi, eve }) => {
  if (!document.getElementById('dock-stil')) {
    const s = document.createElement('style');
    s.id = 'dock-stil';
    s.textContent = STIL;
    document.head.append(s);
    // Geri tuşuyla dönülünce sayfa bellekten açılır: bu arada öteki uygulamada yapılan burada da görünsün
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      dockSakla(oku());
      document.dispatchEvent(new Event('visibilitychange'));
    });
  }
  const { veri, ayar } = oku();
  const h = halkalar(veri, bugun, aktif, typeof kendi === 'function' ? kendi() : kendi);
  const idler = gorunen(SIRA, ayar, aktif);
  const oge = (id) => `<a href="../${id}/"${id === aktif ? ' aria-current="page"' : ''} aria-label="${sozle(id, h[id])}"><i>${kucukSvg(id)}</i>${ADLAR[id]}</a>`;
  const n = document.createElement('nav');
  n.className = 'dock';
  n.setAttribute('aria-label', 'Uygulamalar');
  n.innerHTML = `<div class="dkSis"></div><div class="dkPerde"></div><div class="dkPano" id="dkPano" style="--en:${kapsulEni(idler.length)}px">${idler.map(oge).join('')}</div><button type="button" class="dkGunes" aria-controls="dkPano"><i>${gunesSvg()}</i></button>`;
  const gunes = n.querySelector('.dkGunes');
  const ayarla = (acik) => {
    n.classList.toggle('acik', acik);
    gunes.setAttribute('aria-expanded', String(acik));
    gunes.setAttribute('aria-label', acik ? sozle('gunebakan', h.gunebakan) : 'Uygulamalar');
    gunes.firstChild.innerHTML = gunesSvg(acik ? yananlar(idler, h) : undefined);
  };
  ayarla(false);
  gunes.addEventListener('click', () => (n.classList.contains('acik') ? location.assign('../') : ayarla(true)));
  n.querySelector('.dkPerde').addEventListener('click', () => ayarla(false));
  n.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    ayarla(false);
    gunes.focus();
  });
  // Açık olana dokununca sayfa yeniden yüklenmez
  n.querySelector('.dkPano').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.hasAttribute('aria-current')) {
      e.preventDefault();
      ayarla(false);
      if (eve) eve();
    }
  });
  duran = { n, o: { aktif, bugun, kendi, eve } };
  dockHazirla(aktif, ayar);
  return n;
};
