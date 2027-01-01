/**
 * Yan uygulamaların halka düğmesi: public/ortak/dugme.css bunun çıktısıdır (npm run build:dock).
 * Günebakan'daki eşi src/components/Halka.tsx, ölçüler aynı kalmalı. Renkler uygulamanın kendi --ink, --dolu, --dsea ve --on değişkenleridir.
 * Çizgi maskeyle çizilir: düğme uzasa da uçları yuvarlak, parça araları aynı kalır.
 */
import { writeFileSync } from 'node:fs';

const adres = (w, h, ic, ek = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'${ek}>${ic}</svg>`).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',')}")`;
const n = (v) => +v.toFixed(2);
/** 56 boyunda çizilir, düğmenin boyuna göre büyür küçülür */
const hap = (kalin, ara) => {
  const r = 28 - kalin / 2, yari = (ara + kalin) / 2, a = yari / r, W = 36;
  const x = 28 - r * Math.sin(a), y = 28 - r * Math.cos(a), alt = 56 - kalin / 2;
  const cizgi = (d) => `<path d='${d}' fill='none' stroke='#000' stroke-width='${kalin}' stroke-linecap='round'/>`;
  const sol = cizgi(`M${n(x)} ${n(y)}A${n(r)} ${n(r)} 0 0 0 ${n(x)} ${n(56 - y)}M${n(28 + yari)} ${n(kalin / 2)}H40M${n(28 + yari)} ${n(alt)}H40`);
  const sag = cizgi(`M${n(W - x)} ${n(y)}A${n(r)} ${n(r)} 0 0 1 ${n(W - x)} ${n(56 - y)}M${n(W - 28 - yari)} ${n(kalin / 2)}H-4M${n(W - 28 - yari)} ${n(alt)}H-4`);
  const uc = (x) => `<rect x='${x}' width='${W - 2}' height='56'/>`;
  const orta = `<rect width='100' height='${kalin}'/><rect y='${n(56 - kalin)}' width='100' height='${kalin}'/>`;
  const katlar = [`${adres(W, 56, sol)} left/auto 100% no-repeat`, `${adres(W, 56, sag)} right/auto 100% no-repeat`, `${adres(100, 56, orta, " preserveAspectRatio='none'")} center/100% 100% no-repeat`, `${adres(W, 56, uc(0))} -1px -1px/auto calc(100% + 2px) no-repeat`, `${adres(W, 56, uc(2))} calc(100% + 1px) -1px/auto calc(100% + 2px) no-repeat`].join(', ');
  // Uçlar bir nokta taşar, yoksa kesirli ende ve boyda kenarda ince bir çizgi kalır.
  // Ortadaki iki çizgiden uçların yeri düşülür, uçlar kendi çizimleriyle eklenir
  return `-webkit-mask: ${katlar}; -webkit-mask-composite: source-over, source-over, source-out, source-over; mask: ${katlar}; mask-composite: add, add, subtract, add;`;
};
const yuvarlak = (kalin, ara) => {
  const r = 28 - kalin / 2, ceyrek = (Math.PI * r) / 2, bos = ara + kalin;
  const m = `${adres(56, 56, `<circle cx='28' cy='28' r='${n(r)}' fill='none' stroke='#000' stroke-width='${kalin}' stroke-linecap='round' stroke-dasharray='${n(ceyrek - bos)} ${n(bos)}' stroke-dashoffset='${n(ceyrek / 2 - bos / 2)}'/>`)} center/100% 100% no-repeat`;
  return `-webkit-mask: ${m}; mask: ${m};`;
};
/* Her dokunulan parçanın biçimi burada bellidir. Yeni bir sınıf eklenince bu listelerden birine yazılır, bicim.test.ts listede olmayanı bulur */
/** Boş halka: ikinci iş */
const BOS = ['.dugme.bos', '.dugme[aria-pressed=false]', '.kucuk', '.basKonu', '.kose', '.dinlet button', '.adimlar .simdi', '.yol:not(.one)', '.boya:not(.sol)'];
/** Dolu halka: ana iş ya da seçili olan */
const DOLU = ['.dugme:not(.bos, [aria-pressed=false])', '.kose.vur', '.dinlet .sen', '.cip[aria-checked=true]', '.cip[aria-pressed=true]', '.cip.sec', '.sira.sec', '.secenek .dogru', '.secenek .secili', '.yol.one', '.kaydir i'];
/** Seçilmemiş seçenek: ince soluk kenar, seçilince halka olur */
const SECENEK = ['.cip', '.sira', '.secenek button', '.tas'];
/** Yuvarlak tuşlar: sayıyı değiştiren boş, dinleten, kaydeden ve ekleyen dolu */
const YUV_BOS = ['.say button', '.yerSor button', '.sy button'];
const YUV_DOLU = ['.cal', '.mik:not(.acik)', '.ekle'];
/** Dokununca bir şey açan kart: ince kenarlı kutu (Günebakan'daki Box). Kum rengi ve soluk zemin yalnız okunan yerdedir */
const KUTU = ['.serit:not(.renk)', '.kare', '.alinti', '.durum', '.seviyeK:not(.sec)', '.ayarKart:has(.kisi)'];
/** Yazı yazılan yer */
const ALAN = ['.alan'];
const is = (...l) => `:is(${l.flat().join(', ')})`;
const once = (...l) => l.flat().map((s) => `${s}::before`).join(', ');
writeFileSync(
  new URL('../public/ortak/dugme.css', import.meta.url),
  `/* araclar/dugme.mjs yazar, elle değiştirme */
${is(SECENEK)} { border-radius: 99px; background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--g-faint); color: var(--ink); }
${is(KUTU)} { border-radius: 26px; background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--g-line); color: var(--ink); }
.serit.renk { border-radius: 26px; }
${is(ALAN)} { border-radius: 18px; background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--g-faint); }
${is(ALAN)}:focus { outline: none; box-shadow: inset 0 0 0 2.5px var(--ink); }
${is(BOS, DOLU)} { position: relative; border-radius: 99px; box-shadow: none; color: var(--ink); }
${is(BOS)} { background: var(--g-kutu); }
${is(YUV_BOS, YUV_DOLU)} { position: relative; border-radius: 50%; color: var(--ink); }
.im { color: var(--ink); }
/* Kullanıcının yazdığı ad listede tek satırdır, bütünü kendi ekranında okunur */
.serit.kisa :is(b, span span), .sira > span:first-child, .kayitlar .kisaAd { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${once(BOS, DOLU, YUV_BOS, YUV_DOLU)} { content: ''; position: absolute; inset: 0; background: var(--ink); pointer-events: none; }
${once(BOS, DOLU)} { ${hap(3.3, 3.4)} }
.dugme:not(.bos, [aria-pressed=false])::before { ${hap(4, 3.4)} }
${once(YUV_BOS, YUV_DOLU)} { ${yuvarlak(3.4, 3.2)} }
/* Dolu yerin yazısı ve simgesi kendi boyasına göre: koyuda da parlak zeminde koyu yazı */
${is(DOLU, YUV_DOLU)} { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--dsea) 30%, transparent) 0 2.4px, transparent 0 6.4px), var(--dolu); color: var(--on); --mute: var(--g-onSoft); --simgeBoya: var(--dolu); --simge: var(--dsea); }
.kaydir i { position: absolute; }
/* Kelime solarken halkası da solar, bitince kesik çizgi olur */
.boya.sol { position: relative; border-radius: 99px; border: 2px solid var(--g-faint); background: var(--g-kutu); color: var(--ink); }
.boya.bitik { border-style: dashed; }
.boya.sol i { inset: 3px; }
.ekle { display: grid; place-items: center; width: 40px; height: 40px; flex: none; }
.tamam .tas { background: var(--tint); box-shadow: none; }
.secenek .yanlis { background: var(--sand); box-shadow: none; }
.yazi { color: var(--ink); }
/* Onay yeri ve sıra numarası yuvarlaktır, dolunca Günebakan'daki kişi seçimi gibi */
.kutucuk { width: 28px; height: 28px; border-radius: 50%; box-shadow: inset 0 0 0 2.5px var(--line); }
.turlar .oldu .turNo { background: var(--dolu); color: var(--on); box-shadow: inset 0 0 0 2.5px var(--ink); }
[aria-checked=true] > .anahtar2 { background: var(--sea); }
:is(.dugme, .say button, .yerSor button, .sy button, .cal, .dinlet button):disabled { opacity: .55; cursor: default; }
@media (hover: hover) { ${is(BOS, '.dugme', YUV_BOS, '.cal', '.mik', '.yol')}:hover:not(:disabled) { opacity: .78; } ${is(KUTU)}:not(.ayarKart):hover { background: var(--pale); } ${is(SECENEK)}:not(.sec, .dogru, .secili, .yanlis, [aria-checked=true], [aria-pressed=true]):hover:not(:disabled) { background: var(--pale); } }
`,
);
