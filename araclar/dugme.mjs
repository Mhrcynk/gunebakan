/**
 * Yan uygulamaların ortak biçimi: public/ortak/dugme.css bunun çıktısıdır (npm run build:dock).
 * Günebakan'daki eşi src/components/ui.tsx. Kural aynıdır: krem dokunulacak yer ya da seçili olan, yanan renk yapılmış olan, kutu renginde ve ince kenarlı olan ikinci iş.
 */
import { writeFileSync } from 'node:fs';

/* Her dokunulan parçanın biçimi burada bellidir. Yeni bir sınıf eklenince bu listelerden birine yazılır, bicim.test.ts listede olmayanı bulur */
/** Boş: ikinci iş */
const BOS = ['.dugme.bos', '.dugme[aria-pressed=false]', '.kucuk', '.kose', '.dinlet button', '.yol:not(.one)'];
/** Krem: ana iş ya da seçili olan */
const DOLU = ['.dugme:not(.bos, [aria-pressed=false])', '.kose.vur', '.dinlet .sen', '.cip[aria-checked=true]', '.cip[aria-pressed=true]', '.cip.sec', '.sira.sec', '.secenek .secili', '.yol.one', '.kaydir i'];
/** Yanan: yapılmış, bilinmiş olan */
const YANAN = ['.secenek .dogru', '.kutucuk.dolu', '.turlar .oldu .turNo', '.boya:not(.sol)'];
/** Seçilmemiş seçenek: kutu renginde, seçilince krem olur */
const SECENEK = ['.cip', '.sira', '.secenek button', '.tas'];
/** Yuvarlak tuşlar: sayıyı değiştiren ve ekleyen sakin, dinleten ve kaydeden krem */
const YUV_BOS = ['.say button', '.yerSor button', '.sy button', '.ekle', '.basKonu'];
const YUV_DOLU = ['.cal', '.mik:not(.acik)'];
/** Dokununca bir şey açan kart: zeminden bir ton açık kutu */
const KUTU = ['.serit:not(.renk)', '.kare', '.alinti', '.durum', '.seviyeK:not(.sec)', '.ayarKart:has(.kisi)'];
/** Yazı yazılan yer */
const ALAN = ['.alan'];
const is = (...l) => `:is(${l.flat().join(', ')})`;
writeFileSync(
  new URL('../public/ortak/dugme.css', import.meta.url),
  `/* araclar/dugme.mjs yazar, elle değiştirme */
/* Ekranın ışığı: uygulamanın renginde, üstten vurur. Yalnızca baş öğenin durduğu ana ekranda (.isikli) ve bitiş ekranında (.renkli) yanar, iç sayfalar sade kalır */
#ekran { position: relative; isolation: isolate; }
#ekran::before { content: ''; position: absolute; z-index: -1; left: 50%; top: -160px; width: min(100vw, 800px); height: 800px; transform: translateX(-50%); background: radial-gradient(400px at center, color-mix(in srgb, var(--g-dolgu) 62%, transparent), color-mix(in srgb, var(--g-dolgu) 20%, transparent) 42%, transparent); opacity: 0; pointer-events: none; transition: opacity .5s; }
#ekran.isikli::before { opacity: .3; }
#ekran.renkli::before { opacity: .72; }
/* Halka (ortak/halka.js). Yanan parçaların bulanık eşi ışığıdır */
.halka > div, .kHalka { position: relative; }
.halka svg, .kHalka svg { display: block; width: 100%; height: 100%; overflow: visible; }
/* Işık hep arkada durur: yanındaki asıl çizim öne alınır */
svg.isik ~ svg, svg.isik ~ i { position: relative; }
.dalga svg.isik ~ i { position: absolute; }
svg.isik { position: absolute; inset: 0; filter: blur(10px); opacity: .62; pointer-events: none; }
.kHalka { flex: none; width: 30px; height: 32px; }
${is(SECENEK)} { border-radius: 99px; background: var(--g-kutu); color: var(--ink); }
.cip { background: var(--g-template); }
${is(KUTU)} { border-radius: 24px; background: var(--g-kutu); color: var(--ink); }
.serit.renk { border-radius: 24px; background: var(--g-template); }
${is(ALAN)} { border-radius: 20px; background: var(--g-kutu); }
${is(ALAN)}:focus { outline: none; box-shadow: inset 0 0 0 2px var(--g-own); }
/* Parmağın altında değişen ve alt alta duran sayılar sabit enlidir, rakam değişince yer oynamaz */
input, .say, .sy, .tablo, .okumalar, .sayac { font-variant-numeric: tabular-nums; }
/* Tek satırlık alan altı çizgilidir, Günebakan'daki gibi (src/components/ui.tsx, input) */
input.alan { min-height: 56px; margin-top: 4px; padding: 8px 2px; border-radius: 0; background: none; box-shadow: inset 0 -2px 0 var(--g-own); font-size: calc(20px * var(--g-y1, 1)); font-weight: 500; }
input.alan:focus { box-shadow: inset 0 -2px 0 var(--g-bas); }
/* Kapalı düğme üç yoldan belli olur: soluk, imleç, disabled özniteliği */
button:disabled { cursor: not-allowed; }
${is(BOS)} { border-radius: 99px; background: var(--g-kutu); color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--g-own); }
.dugme.bos.sakin { box-shadow: none; }
${is(DOLU, YUV_DOLU)} { border-radius: 99px; background: var(--g-bas); color: var(--g-onBas); --ink: var(--g-onBas); --mute: color-mix(in srgb, var(--g-onBas) 74%, var(--g-bas)); }
.yol.one { border-radius: 24px; } .yol:not(.one) { border-radius: 24px; }
${is(YANAN)} { background: var(--g-dolgu); color: var(--on); --ink: var(--on); --mute: var(--on); }
${is(YUV_BOS)} { border-radius: 99px; background: var(--g-template); color: var(--ink); }
/* Kullanıcının yazdığı ad listede tek satırdır, bütünü kendi ekranında okunur */
.serit.kisa :is(b, span span), .sira > span:first-child, .kayitlar .kisaAd { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.im { color: var(--g-own); }
${is(DOLU)} .im { color: var(--ink); }
.kaydir i { position: absolute; }
/* Kelime solarken ışığı da söner, bitince kesik çizgi olur */
.boya { border-radius: 99px; }
.boya.sol { border: 1.5px solid var(--g-kor); background: var(--g-kutu); color: var(--ink); }
.boya.bitik { border-style: dashed; border-color: var(--g-faint); color: var(--mute); }
.ekle { display: grid; place-items: center; width: 40px; height: 40px; flex: none; }
.tamam .tas { background: var(--g-template); }
.secenek .yanlis { background: var(--g-kutu); color: var(--mute); }
.yazi { color: var(--ink); }
/* Onay yeri yuvarlaktır, dolunca yanar */
.kutucuk { width: 28px; height: 28px; border-radius: 50%; box-shadow: inset 0 0 0 2px var(--g-faint); }
.kutucuk.dolu { box-shadow: none; }
:is(.dugme, .say button, .yerSor button, .sy button, .cal, .dinlet button):disabled { opacity: .5; }
@media (hover: hover) { ${is(BOS, '.dugme', YUV_BOS, '.cal', '.mik', '.yol')}:hover:not(:disabled) { opacity: .84; } ${is(KUTU)}:not(.ayarKart):hover { background: var(--g-template); } ${is(SECENEK)}:not(.sec, .dogru, .secili, .yanlis, [aria-checked=true], [aria-pressed=true]):hover:not(:disabled) { opacity: .84; } }
`,
);
