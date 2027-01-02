/**
 * Yan uygulamaların ortak biçimi: public/ortak/dugme.css bunun çıktısıdır (npm run build:dock).
 * Günebakan'daki eşi src/components/Halka.tsx, ölçüler aynı kalmalı. Renkler uygulamanın kendi --ink, --dolu ve --on değişkenleridir.
 * Düğme: kesintisiz kenar, düz boya ve basınca inen kalın alt kenar. Seçili seçenekte alt kenar yoktur.
 */
import { writeFileSync } from 'node:fs';

/* Her dokunulan parçanın biçimi burada bellidir. Yeni bir sınıf eklenince bu listelerden birine yazılır, bicim.test.ts listede olmayanı bulur */
/** Boş: ikinci iş */
const BOS = ['.dugme.bos', '.dugme[aria-pressed=false]', '.kucuk', '.basKonu', '.kose', '.dinlet button', '.adimlar .simdi', '.yol:not(.one)', '.boya:not(.sol)'];
/** Dolu: ana iş ya da seçili olan */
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
/** Basınca inen alt kenarı olanlar. Seçenek seçilir, inmez */
const TUS = ['.dugme', '.kucuk', '.basKonu', '.kose', '.dinlet button', '.yol'];
const is = (...l) => `:is(${l.flat().join(', ')})`;
writeFileSync(
  new URL('../public/ortak/dugme.css', import.meta.url),
  `/* araclar/dugme.mjs yazar, elle değiştirme */
${is(SECENEK)} { border-radius: 99px; background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--g-faint); color: var(--ink); }
${is(KUTU)} { border-radius: 26px; background: var(--g-kutu); box-shadow: inset 0 0 0 1.5px var(--g-line), 0 8px 20px -12px var(--g-golge); color: var(--ink); }
.serit.renk { border-radius: 26px; }
${is(ALAN)} { border-radius: 18px; background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--g-faint); }
/* Boş düğmenin kenarı ve gölgesi uygulamanın koyu tonudur (kullanıcı istedi, 2 Ocak 2027). Uygulama dışındaki sayfalarda nötr kalır */
:root { --kenar: var(--deep, var(--g-template)); }
:root[data-gorunum=koyu] { --kenar: var(--dsea, var(--g-template)); }
/* Ekranın başındaki ışık: uygulamanın soluk renginden zemine söner. Ana ekranda halka ufuktan doğar */
#ekran { position: relative; isolation: isolate; }
#ekran::before { content: ''; position: absolute; z-index: -1; left: 0; right: 0; top: -600px; height: 830px; background: linear-gradient(var(--gok) 600px, transparent); pointer-events: none; }
.gok { position: absolute; z-index: -1; left: 50%; bottom: 30%; width: min(100vw, 460px); height: 1400px; margin-left: calc(min(100vw, 460px) / -2); background: var(--gok); pointer-events: none; }
.gok svg { position: absolute; left: 0; bottom: -9px; width: 100%; height: 18px; display: block; }
.gok path:first-child { fill: var(--g-white); }
.gok path:last-child { fill: none; stroke: var(--ink); stroke-width: 4; stroke-linecap: round; vector-effect: non-scaling-stroke; }
#ekran:has(.gok)::before { content: none; }
/* Ekran değişirken halka kendi katmanını açar, göğü de öne gelirdi: üstündeki satır gökten önde durur. Gök kaymaz, yalnızca belirir */
#ekran > :has(> .gok) { position: relative; z-index: 0; }
#ekran:has(.gok) > :not(:has(> .gok)) { position: relative; z-index: 1; }
#ekran:is(.ileri, .geri) > :has(> .gok) { animation-name: bel; }
.gok + i { position: absolute; z-index: -1; inset: 8%; border-radius: 50%; background: var(--g-white); }
${is(ALAN)}:focus { outline: none; box-shadow: inset 0 0 0 2.5px var(--ink); }
${is(BOS, DOLU)} { position: relative; border-radius: 99px; color: var(--ink); }
${is(BOS)} { background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--kenar); }
${is(DOLU)} { box-shadow: inset 0 0 0 2.5px var(--ink); }
${is(YUV_BOS, YUV_DOLU)} { position: relative; border-radius: 50%; color: var(--ink); }
${is(YUV_BOS)} { background: var(--g-kutu); box-shadow: inset 0 0 0 2px var(--kenar), 0 2.5px 0 var(--kenar); }
${is(YUV_DOLU)} { box-shadow: inset 0 0 0 2.5px var(--ink), 0 2.5px 0 var(--ink); }
${is(TUS)}:is(${BOS.join(', ')}) { box-shadow: inset 0 0 0 2px var(--kenar), 0 2.5px 0 var(--kenar); }
${is(TUS)}:is(${DOLU.join(', ')}) { box-shadow: inset 0 0 0 2.5px var(--ink), 0 3.5px 0 var(--ink); }
${is(TUS, YUV_BOS, YUV_DOLU)}:active:not(:disabled) { transform: translateY(2px); }
.im { color: var(--ink); }
/* Kullanıcının yazdığı ad listede tek satırdır, bütünü kendi ekranında okunur */
.serit.kisa :is(b, span span), .sira > span:first-child, .kayitlar .kisaAd { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Dolu yerin yazısı ve simgesi kendi boyasına göre: koyuda da parlak zeminde koyu yazı */
${is(DOLU, YUV_DOLU)} { background: var(--dolu); color: var(--on); --mute: var(--g-onSoft); --simgeBoya: var(--dolu); }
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
[aria-checked=true] > .anahtar2 { background: var(--dsea); }
:is(.dugme, .say button, .yerSor button, .sy button, .cal, .dinlet button):disabled { opacity: .55; cursor: default; }
@media (hover: hover) { ${is(BOS, '.dugme', YUV_BOS, '.cal', '.mik', '.yol')}:hover:not(:disabled) { opacity: .78; } ${is(KUTU)}:not(.ayarKart):hover { background: var(--pale); } ${is(SECENEK)}:not(.sec, .dogru, .secili, .yanlis, [aria-checked=true], [aria-pressed=true]):hover:not(:disabled) { background: var(--pale); } }
`,
);
