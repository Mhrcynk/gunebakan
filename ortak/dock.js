/**
 * Alttaki dock: beş uygulamanın hepsi aynı çizimi ve aynı hesabı kullanır.
 * Kapalıyken yalnızca Günebakan'ın işareti durur. Dokununca yan uygulamalar iki yanından açılır, işaret yerinden oynamaz.
 * Açıkken işarete dokununca Günebakan'a gidilir. Her simgenin çevresi o uygulamanın bu haftaki halkasıdır.
 * Yan uygulamalar bunun kopyasını okur: değişince "npm run build:dock". Testi dock.test.ts içinde.
 */
import { haftaHedefi } from './bag.js';
import { logoIci } from './logo.js';

export { arkadasSatiri, ayarBasi, ayarKarti, ayarSatiri, im, paylasSatiri } from './ayar.js';
export { simge } from './simge.js';

/** Soldan sağa sırası. Güneş ikisi ile ikisi arasında durur */
export const SOL = ['gecer', 'ingilizce'];
export const SAG = ['kitap', 'izle'];
export const ADLAR = { gunebakan: 'Günebakan', gecer: 'Geçer', ingilizce: 'Dile Gel', kitap: 'Sayfa Arası', izle: 'Devamı Var' };
/** Açık olan uygulamanın simge zemini */
export const ZEMIN = { gecer: '#DCEBD0', ingilizce: '#D3E7EE', kitap: '#F5DADE', izle: '#E6DDF0' };

const GUN = 864e5;
const say = (g) => Math.round(Date.parse(`${g}T00:00:00Z`) / GUN);
const iso = (n) => new Date(n * GUN).toISOString().slice(0, 10);
const pzt = (n) => n - ((n + 3) % 7);

/** Zincirlerden dockun bilmesi gerekenler. Saklanır ki yan uygulama açılır açılmaz çizilsin */
export const dockVerisi = (zincirler, yan, bugun) => {
  const p = pzt(say(bugun));
  const hafta = Array.from({ length: 7 }, (_, i) => iso(p + i));
  const uyg = {};
  for (const id of [...SOL, ...SAG]) {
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
  for (const id of [...SOL, ...SAG]) {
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
const nokta = (c, r, a) => `${(c + r * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(c - r * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
const yay = (c, r, a, b, k, dalga) => {
  const n = Math.max(6, Math.round((b - a) / 7));
  return `M${Array.from({ length: n + 1 }, (_, i) => nokta(c, r + dalga * Math.sin((i * (b - a)) / n / 11 + k), a + ((b - a) * i) / n)).join('L')}`;
};
/** Dolu parçalar kalın, bugünün parçası turuncu, boşlar ince */
const cember = (c, r, kalin, h, hepsiTuruncu) => {
  if (!h) return `<g opacity=".55">${cember(c, r, kalin, { hedef: 5, n: 0, bugun: false })}</g>`;
  // Çok zincir varsa parçalar okunmaz olur, oran korunur
  const hedef = Math.min(8, Math.max(1, h.hedef));
  const n = Math.min(hedef, h.hedef > hedef ? Math.floor((h.n / h.hedef) * hedef) : h.n);
  const s = 360 / hedef;
  const bosluk = hedef === 1 ? 9 : ((kalin * 0.9) / r) * (180 / Math.PI);
  let o = '';
  for (let i = 0; i < hedef; i++) {
    const dolu = i < n;
    const turuncu = dolu && (hepsiTuruncu || (h.bugun && i === n - 1));
    o += `<path d="${yay(c, r, i * s + bosluk, (i + 1) * s - bosluk, i * 2, dolu ? kalin * 0.07 : 0)}" fill="none" stroke="${dolu ? (turuncu ? '#DD8B3F' : '#2A2418') : '#A79B80'}" stroke-width="${dolu ? kalin : kalin * 0.36}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return o;
};
const SIMGE = {
  gecer: '<circle cx="180" cy="180" r="122" fill="#CDE3BC"/><path d="M98 122L114 112L130 108L146 113L162 124L178 140L194 156L210 169L226 176L242 174L258 165L262 162" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 192L108 184L124 180L140 181L156 186L172 195L188 205L204 214L220 219L236 220L252 216L268 208" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M120 244L136 244L152 245L168 248L184 251L200 254L216 255L232 256L240 256" fill="none" stroke="#5B8F47" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>',
  ingilizce: '<circle cx="180" cy="180" r="122" fill="#BFDDE8"/><path d="M82 172L172 82M88 232L232 88M124 268L268 124M182 282L282 182" stroke="#2F7F9E" stroke-width="22" stroke-linecap="round"/>',
  kitap: '<circle cx="180" cy="180" r="122" fill="#F0C7CC"/><path d="M118 128L242 128M100 172L260 172M104 216L196 216" fill="none" stroke="#A24B5C" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="236" cy="216" r="15" fill="#DD8B3F"/>',
  izle: '<circle cx="180" cy="180" r="122" fill="#DCD0EA"/><g clip-path="url(#dk-u)"><path d="M-20 320L240 60M18 320L278 60M56 320L316 60M94 320L354 60M132 320L392 60M170 320L430 60" stroke="#6B4E8E" stroke-width="17"/></g><path d="M132 106Q132 92 145 99L262 170Q273 180 262 190L145 261Q132 268 132 254Z" fill="none" stroke="#2A2418" stroke-width="15" stroke-linejoin="round"/>',
};
/** Yan uygulamanın simgesi, 50 birimlik karede */
export const kucukSvg = (id, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><defs><clipPath id="dk-${id}"><circle cx="180" cy="180" r="114"/></clipPath>${id === 'izle' ? '<clipPath id="dk-u"><path d="M132 106Q132 92 145 99L262 170Q273 180 262 190L145 261Q132 268 132 254Z"/></clipPath>' : ''}</defs>${cember(25, 19.3, 4.6, h)}<g transform="translate(5.2 5.2) scale(.11)"><g clip-path="url(#dk-${id})">${SIMGE[id]}</g></g></svg>`;
/** Günebakan: 84 birimlik karede uygulama simgesinin aynısı. Başka bir çizim yapılmaz, yoksa ayrı bir uygulama sanılıyor */
export const gunesSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84"><circle cx="42" cy="42" r="41" fill="#FCEFDD"/><g transform="translate(42 42) scale(.142) translate(-256 -215)">${logoIci()}</g></svg>`;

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
  setTimeout(() => {
    for (const id of ['gunebakan', ...gorunen([...SOL, ...SAG], ayar)]) if (id !== aktif) sw.register(id === 'gunebakan' ? '/zincir/sw.js' : `/zincir/${id}/sw.js`).catch(() => {});
  }, 4000);
};
/** Günebakan kullanılıyor mu: yan uygulamanın karşılamasında da dock durur ki geri dönülebilsin */
export const dockVar = () => !!oku().veri;
/** gizli: Günebakan'da alt çubuktan kaldırılanlar, { kitap: false } gibi */
export const gorunen = (l, ayar, aktif) => l.filter((id) => id === aktif || !ayar || ayar[id] !== false);
// .dkSis: kaydırılan içerik kapalı dockun altında karışmasın
const STIL = `
.dock { position: fixed; z-index: 4; left: 50%; bottom: 0; width: min(100%, 460px); height: 0; transform: translateX(-50%); animation: none !important; view-transition-name: dock; }
.dkPerde { position: fixed; left: -50vw; right: -50vw; bottom: 0; height: 100dvh; background: rgba(42, 36, 24, .42); opacity: 0; pointer-events: none; transition: opacity .25s cubic-bezier(.22, 1, .36, 1); }
.dkSis { position: absolute; left: 0; right: 0; bottom: 0; height: calc(124px + env(safe-area-inset-bottom)); background: linear-gradient(rgba(255, 255, 255, 0), var(--dkZemin, #fff) 36%); pointer-events: none; }
.renkli .dock { --dkZemin: var(--pale); }
.dkPano { position: absolute; left: 8px; right: 8px; bottom: max(8px, env(safe-area-inset-bottom)); height: 116px; display: flex; align-items: center; padding: 0 4px; border-radius: 34px; background: #fff; opacity: 0; transform: scaleX(.3); visibility: hidden; transition: transform .3s cubic-bezier(.22, 1, .36, 1), opacity .15s, visibility 0s .3s; }
.dkYan { flex: 1; min-width: 0; display: flex; }
.dkPano a { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 84px; font-size: 12px; line-height: 1.35; font-weight: 600; color: #6b6250; text-decoration: none; white-space: nowrap; }
.dkPano i { display: block; width: 54px; height: 54px; margin-bottom: 3px; border-radius: 50%; transition: transform .15s; }
.dkPano a:active i { transform: scale(.92); }
.dkPano svg, .dkGunes svg { display: block; width: 100%; height: 100%; }
.dkPano a[aria-current] { color: #2a2418; font-weight: 900; }
.dkOrta { flex: none; width: 88px; }
.dkGunes { position: absolute; left: 50%; bottom: calc(max(8px, env(safe-area-inset-bottom)) + 9px); width: 92px; margin-left: -46px; display: flex; flex-direction: column; align-items: center; font-size: 12.5px; line-height: 17px; font-weight: 900; color: #2a2418; background: none; border: 0; padding: 0; }
.dkGunes i { display: block; width: 78px; height: 78px; margin-bottom: 3px; padding: 4px; border: 2px solid #e4dfd3; border-radius: 45px; background: #fff; transition: border-color .2s, transform .15s; }
.dkGunes:active i { transform: scale(.94); }
.dock.acik .dkPerde { opacity: 1; pointer-events: auto; }
.dock.acik .dkPano { opacity: 1; transform: none; visibility: visible; transition: transform .3s cubic-bezier(.22, 1, .36, 1), opacity .15s; }
.dock.acik .dkGunes i { border-color: #fff; }
#ekran.dockta { padding-bottom: calc(118px + max(8px, env(safe-area-inset-bottom))) !important; }
@media (max-width: 350px) { .dkPano { left: 4px; right: 4px; padding: 0; } .dkPano a { font-size: 10px; } .dkPano i { width: 46px; height: 46px; } .dkOrta { width: 72px; } .dkGunes { font-size: 11.5px; } .dkGunes i { width: 72px; height: 72px; } }
@media (prefers-reduced-motion: reduce) { .dkPano, .dkPerde, .dkGunes i { transition: none !important; } }
`;
/** Ana ekranın altına eklenecek dock */
export const dockYap = ({ aktif, bugun, kendi }) => {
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
  const oge = (id) => `<a href="../${id}/"${id === aktif ? ' aria-current="page"' : ''} aria-label="${sozle(id, h[id])}"><i${id === aktif ? ` style="background:${ZEMIN[id]}"` : ''}>${kucukSvg(id, h[id])}</i>${ADLAR[id]}</a>`;
  const n = document.createElement('nav');
  n.className = 'dock';
  n.setAttribute('aria-label', 'Uygulamalar');
  n.innerHTML = `<div class="dkSis"></div><div class="dkPerde"></div><div class="dkPano" id="dkPano"><div class="dkYan">${gorunen(SOL, ayar, aktif).map(oge).join('')}</div><span class="dkOrta"></span><div class="dkYan">${gorunen(SAG, ayar, aktif).map(oge).join('')}</div></div><button type="button" class="dkGunes" aria-controls="dkPano"><i>${gunesSvg()}</i><span></span></button>`;
  const gunes = n.querySelector('.dkGunes');
  const ayarla = (acik) => {
    n.classList.toggle('acik', acik);
    gunes.setAttribute('aria-expanded', String(acik));
    gunes.setAttribute('aria-label', acik ? sozle('gunebakan', h.gunebakan) : 'Uygulamalar');
    gunes.lastChild.textContent = acik ? ADLAR.gunebakan : 'Uygulamalar';
  };
  ayarla(false);
  gunes.addEventListener('click', () => (n.classList.contains('acik') ? location.assign('../') : ayarla(true)));
  n.querySelector('.dkPerde').addEventListener('click', () => ayarla(false));
  n.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    ayarla(false);
    gunes.focus();
  });
  // Açık olana dokununca sayfa yeniden yüklenmez, dock kapanır
  n.querySelector('.dkPano').addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.hasAttribute('aria-current')) {
      e.preventDefault();
      ayarla(false);
    }
  });
  duran = { n, o: { aktif, bugun, kendi } };
  dockHazirla(aktif, ayar);
  return n;
};
