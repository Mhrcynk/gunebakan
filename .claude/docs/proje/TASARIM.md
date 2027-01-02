# Tasarım

Yön: **Işık** (2 Ocak 2027, kullanıcı onayladı). Ekranın ışığını halkan verir: zemin koyudur, yapılan yanar, günün işleri bittikçe ekran aydınlanır. Şimdilik tek ton vardır, açık görünüm yoktur (kullanıcı istedi). Çizimleri: claude.ai tasarım sayfası, 16 ekran.

## Yön

Beş satır, ürünün kendisinden çıkar. Yeni ekran ve değişiklik bunlara bakarak yapılır (yöntem: unslop, aşağıda "Toparlama").

- **Ürün:** Haftada kaç gün yapacağını seçtiğin alışkanlığı, her hafta bir halka olarak kapatırsın.
- **Karakter:** sakin, sıcak, kararlı.
- **Dünya:** gece ve ışık. Karanlık bir odada yanan lamba, kor, şafak.
- **Anlar:** her ekranda tek parlak öğe vardır, o ekranın baş öğesi (halka, yılın ışıkları, dalga, konuşma, kitap, vücut). Renk geçişi ve parıltı yalnızca ondadır.
- **İmza:** yanan halka parçası. Yapılan şey yanar, başka hiçbir şey yanmaz.

## Renk

Bütün renkler `ortak/renk.js` içinde (`RENK`). Ekrana ve stile renk kodu yazılmaz, `gorunum.test.ts` bunu ve okunurluğu (yazıda en az 4,5) denetler. Her rengin tek anlamı vardır:

- **Krem** (`bas`, yazısı `onBas`): dokunulacak yer ve seçili olan. Ana düğme, seçili gün sayısı, çubukta bulunulan yer, açık anahtar. Bir ekranda tek krem ana düğme olur.
- **Yanan** (`dolgu`, parlak ucu `acik`, yazısı `on`): yapılmış olan. Halkanın parçası, günün noktası, "Yaptın". Yanan renk seçim ya da süs için kullanılmaz. Düğme, etiket ve noktada düz renktir (`LIT`, `YANAN`); `acik`'tan `dolgu`'ya geçiş ve parıltı yalnızca baş öğede olur.
- **Kor** (`kor`): sıradaki parça.
- **Sönük** (`template`): daha yapılmamış parça, sakin yuvarlak tuş.
- `own`: ikinci düğmenin ince kenarı ve öne çıkan söz. `kutu`: karar isteyen kartın içi. `line`: satır çizgisi.
- Yan uygulamalar aynı adları kendi tonuna çevirir (`gecerBoya`, `gecerKor`...): `stil.css` başındaki tek blok. Çubuk, takvim ve düğmeler kendiliğinden o tona geçer.
- Birlikte'de her kişinin bir rengi vardır (`SEATS`, `GroupRing.tsx`), sen hep ana renktesin.
- Yıl sayfası yazıcı içindir: beyaz kâğıt, `KAGIT`.

## Işık

- Ekrana vuran ışık `Aura`'dır (yan uygulamada `#ekran::before`). Gücü yapılanla artar. Ekran `Screen` ise `light` ile verilir, ayrıca konmaz. Yalnızca baş öğenin durduğu ekranda yanar: yan uygulamada ana ekran (`.isikli`) ve bitiş ekranı (`.renkli`). Ayar, form ve liste sayfaları sade kalır.
- Yanan parçanın parıltısı `Light`'tır: aynı çizimin bulanık eşi. Safari çizimin içindeki parçayı bulandırmadığı için ayrı katmandır. Yan uygulamada `svg.isik`.

## Her ekranın kendi baş öğesi

Ekranlar birbirinin aynı durmasın (kullanıcı istedi, 2 Ocak 2027). Halka her yerde var ama başta duran şey ekrana özeldir:

| Ekran | Baş öğe |
| --- | --- |
| Bugün | öne çıkan zincirin halkası ve tek büyük düğme, ötekiler sade satır |
| Zincirin içi | haftalar halka halka, birbirine bağlı, içinde pazartesinin tarihi (`RingGrid`) |
| Yıl | yılın sekizi, her hafta bir ışık (`Figure`) |
| Birlikte | ortak halkanız, herkes kendi renginde (`SharedHero`) |
| Ben | Haftan'da bıraktığın son cümle ve dört yan uygulama |
| Canım çekti | dalga |
| Sigarayı Bırak | kaçıncı gün olduğu ve son yedi günün dalgası |
| İngilizce Öğren | dersin konuşması, söylediğin cümle yanar |
| Kitap Oku | açık kitap, okunan yaprak yanar |
| Spor Yap | vücut, bu hafta çalışan kaslar yanar |

Yan uygulamada haftanın küçük halkası adın yanında durur.

## Biçim

- Yazı: tek aile, Outfit. Başlık, ad ve sayı 500 (`font.heavy`), düğme ve seçili olan 600 (`font.bold`), cümle 400 (`font.regular`). `fontWeight` verilmez. Tarayıcıda `public/ortak/outfit-*.woff2`; ₺ işareti bu dosyalarda yoktur, "TL" yazılır.
- Düğme (`Button`): `solid` krem, `outline` kutu renginde ince kenarlı, `text` yalnızca yazı, `danger` kırmızı. Gölgeli alt kenar yoktur. Yuvarlak tuş `IconButton ring`.
- Liste satırı (`Row`, yan uygulamada `.ayarSatir`) kutusuzdur, ince çizgiyle ayrılır. Günebakan'da simgesizdir. Kısa açıklama sağda, adla aynı satırda durur; sığmazsa alta iner.
- Kart (`Card`, `.serit`, `.kare`): haber, çağrı, giriş gibi karar isteyen ya da dokununca bir şey açan şey. Kenarı yoktur.
- Yazı alanı tek satırsa altı çizgili, çok satırsa kutudur.
- Halka (`arcs.ts`): uçları yuvarlak düz yaylar. Kapanan halkada ortada bir ışık yanar, yalnızca kapanma anında ve gün sayfasında.
- Alttaki çubuk (`ortak/dock.js`) yazılıdır, seçili yer kremdir.
- Simgeler tek çizgidir. Biçimleri `araclar/simgeler.mjs` tutar, `npm run build:dock` ile `ortak/boyali.js` yazılır.
- Logo: kapanmış halka ve ortasında ışık, düz iki renk (`ortak/logo.js`, `assets/logo.svg`). Geçiş ve parıltı yoktur, uygulama simgesinde de. Uygulama simgelerini `python3 araclar/simgeler-resim.py` üretir.
- Sesler yumuşak tel sesidir, `python3 araclar/sesler.py` üretir. Süreleri `drawing.ts` ile aynıdır.
- Bilgisayarda ana ekran ikiye bölünür: solda liste, sağda seçilen zincir. Öbür ekranlar ortada telefon eninde durur (`Frame`, `src/lib/stage.ts`).
- Yazı boyu cihazda durur (`gorunum/v1`): normal, büyük. Büyük yazı 1,2 kat, başlıklar 1,1 kat. Yeni yazı `Txt` ile yazılır, yan uygulamada `calc(17px * var(--g-y1, 1))`. Değişince sayfalardaki `?v=` artırılır.
- Yan uygulamada dokunulan parçanın biçimi `araclar/dugme.mjs` içindeki listelerden gelir, `stil.css` kenar ve zemin yazmaz. `bicim.test.ts` listede olmayanı bulur.

## Ölçüler

Testi `izgara.test.ts`. Ölçek dışı değer yazılmaz.

- Boşluk 4'ün katıdır: 4, 8, 12, 16, 20, 24, 32... Küçük parçanın içinde 2 ve 6 olur. Eksi kenar boşluğu göz hizasıdır (simgeyi kenar çizgisine oturtur), ölçeğe bağlı değildir.
- Öbeğin içi aralarından dardır: satır arası 8 ya da 12, öbekler arası 16 ya da 20, bölümler arası 24 ve üstü.
- Yazı boyu: 12, 13, 14, 15, 16, 17, 18, 20, 24, 28, 32, 38, 44, 56, 72. Yarım boy yoktur. Okunan cümle 17, not 15, ad 18, başlık 28 ve 38.
- Harf arası yalnızca 38 ve üstü başlıkta daralır.
- Köşe: 4, 8, 12, 16, 20, 24, 28. Düğme ve seçenek hap biçimindedir, çünkü ürünün dünyası yuvarlaktır; kart 24, çok satırlı alan 20.
- Alttaki çubuk 56 yüksekliğinde, alttan 16 yukarıdadır (`OLCU`).
- Dokunulan her şey en az 44'tür.
- Parmağın altında değişen ve alt alta duran sayılar sabit enlidir (`tabular-nums`): artır azalt, süre, tablo.
- Simge yan uygulamada iki boydadır: gezinme 24, içerik 28. Kutu içindeki büyük simge 32.

## Denenip bırakılanlar

Çiçek ve ayçiçeği, üç boyutlu nesne, ekranı kaplayan düz renk, "Vapur", "Çekirdek" karakteri, Bugün'de ortası düğme olan dev halka, kurşun kalem çizgisi ve gök (1-2 Ocak 2027'ye kadar kullanıldı).

## Hareket
Bütün süre ve yaylar `src/lib/motion.ts` içindedir, ekranda elle süre yazılmaz. Yaylar beUI Native'den, süreler transitions.dev'den uyarlandı.
- Hareket yalnızca bir dokunuşun sonucunu gösterir. Açılışta kendiliğinden oynayan süs yok.
- `Press` basış, `Chips` kayan seçim, `Swap` değişen yazı, `Collapse` açılan bölüm, `Shake` eksik alan, `Sheet` alttan açılan sayfa.
- Ses dosyaları `drawing.ts` içindeki sürelere göre üretildi. Süre değişirse ses de yeniden üretilmeli.
- `Burst` halka kapanışının karşılığıdır.
- Hareketi azalt açıksa halka beklemeden yanmış görünür.
- Tek eğri: `EASE` (0.22, 1, 0.36, 1), yan uygulamada `var(--ease)`. Dokunuşun karşılığı 150 ms, açılan şey 200 ile 300 ms, ekrana giren 400 ile 500 ms. Süren işin çubuğu düz akar (`linear`).
- Yalnızca yer, boy (`transform`), saydamlık ve renk oynar; en, boy, kenar boşluğu oynatılmaz.

## Davet bağlantısı (30 Aralık 2026)
- Günebakan'ı ilk kez gören: logo, istek kartı, açılış ekranının tanıtımı (`Slides`, aynı dosya), "Google ile gir ve kabul et". Tanıtım değişirse davet de değişir.
- Zaten kullanan: tanıtım çıkmaz, istek büyük durur.
- "Google ile gir ve kabul et" tek dokunuştur: giriş bitince istek kabul edilir, bir daha sorulmaz. Zincir çağrısında zincir seçme ekranı gelir.
- "Neleri görecek?" iki durumda da kartın içinde kapalı durur.
- Google girişine izin vermeyen pencerede (Instagram gibi) `public/davet` uygulamayı tek cümleyle anlatır ve bağlantıyı kopyalatır.

## Boş duran halka olmaz (30 Aralık 2026)
- Ortak zincir daha başlamadıysa halkada herkesin yeri çizilir (`seatsOf`), ortasında başlayacağı hafta yazar. Hesap yine `partsOf` ile yapılır.
- Başlamamış zincir her ekranda aynı cümleyle söylenir: "4 Ocak günü başlıyor" (`startsOn`).
- Kimi çağıracağın seçilmeden önce halkada kesikli bir boş yer durur.
- Arkadaş ekle ve arkadaşla yap: iki resim, üç numaralı adım, sonra "Seni böyle görecek". Uzun liste "Neleri görür?" satırının içindedir.
- Yalnızca ortak zincirden tanınan kişi de başka zincire çağrılabilir.

## Hiza (31 Aralık 2026)

Ölçüler tek yerdedir: `src/components/Head.tsx`. Ekranlar kendi başlığını, geri okunu ya da kenar boşluğunu yazmaz.

- Kenar çizgisi 24 (`EDGE`). Yazı, simge ve düğme soldan bu çizgide başlar, sağdan bu çizgide biter. Simgenin kutusu değil, görünen çizgisi hizalanır (`Back`, `Corner`, `Chevron`).
- Üst satır her ekranda aynı yerde başlar (`topRoom`) ve 48 boyundadır (`BAR`). Dört yerin adı (`TabHead`), geri oku, artı ve Düzenle bu satırın ortasındadır.
- Açılan ekran: `PageHead`. Üstte geri ya da kapat, altında ad (38, sığmazsa küçülür), altında 12 boşluk.
- Kartlar ve satırlar kenar çizgisinde başlar ve biter.
- Yan uygulamalarda aynı ölçüler `.ust`, `.bas` ve `ortak/ayar.js` içindedir.

## İş günü olmayan günler (31 Aralık 2026)

- Bugün kutusunda ve zincir ekranında hafta sonu çizilmez, yeri boş kalır: günler bütün kutularda alt alta gelir.
- Tatil ve izin yumuşak bir şerittir, içinde kelimesi yazar ("tatil", "bayram", "izin", "yıllık izin"). Yan yana günler tek şerittir (`OffBand.tsx`). Tatil ile izin renkle değil kelimeyle ayrılır.
- Şerit geçmişte ve bugün izinliyken de aynıdır; o gün iş işaretlendiyse gün, şeridin yerine yanan noktayla durur.
- Dinlenen haftanın halkası parçasız, noktalı ince bir halkadır (`halka.js` boş liste).

## Yazı kuralları (31 Aralık 2026)

- Cümle tek okuyuşta anlaşılır, kendi başına tamdır. "1'i kapattı" değil "1'i halkasını kapattı". Tarih ekini alır: "11 Nisan'da bitiyor" (`formatDayIn`).
- Kalın: başlık, düğme, satır adı, cümlenin içindeki zincir ve kişi adı, maddenin başı. Açıklama kalın olmaz.
- Dört satırdan uzun açıklama maddelere bölünür (`Points`, how.tsx), kalın baş tek başına da bir şey söyler.
- Sayı kelimesinden, "ve" bağladığı kelimeden ayrılmaz (`ortak/metin.js`, `Txt` ve `el()` kendiliğinden uygular). Son satırda tek kelime kalmasın diye `text-wrap: pretty`, başlıklarda `balance`; iPhone'da `lineBreakStrategyIOS`.
- Kurulum dili (Firebase, kural dosyası) kullanıcıya gösterilmez. Kesme işareti her yerde ’ biçimindedir.
- Başlık, düğme ve etiket noktayla bitmez, ünlem hiçbir yerde yoktur. Açıklama cümlesi noktasını korur. Sıra sayısının noktası kalır ("12. gün").
- Testi `metin.test.ts` ve `karsilama.test.ts` içinde.

## Taban

Hiç bozulmaz, testi `taban.test.ts`. Kaynak: Hallmark'ın taban kuralları (aşağıda "Toparlama").

- Klavyeyle gelinen her yerde odak görünür. Düğmede halka, altı çizgili alanda çizgi kreme döner, kutulu alanda kenar belirir. Kalınlık değişmez, yer oynamaz.
- Hareketi azalt açıkken hiçbir şey oynamaz.
- Sayfa yana kaymaz (`overflow-x: clip`), tam ekran boyu `100dvh` ile verilir.
- Süs çizimi ekran okuyucuya okunmaz (`aria-hidden`); anlam taşıyan çizimin adı, onu saran öğededir.
- Kapalı düğme üç yoldan belli olur: soluk, imleç, `disabled`.
- Kutu içine kutu konmaz.
- Metinde ok, uzun tire, noktayla dizilmiş bilgi ("A · B · C") ve ünlem olmaz.

## Toparlama (2 Ocak 2027)

Arayüz, unslop yöntemiyle baştan sona gözden geçirildi (Damir Sokolovsky, @heydamir, CC BY 4.0, github.com/heydamir/unslop). Yöntem dokuz adımdır: boşluk, renk, simge, metin, yazı, yerleşim, ayrıntı, görsel, hareket. Yeni ekran yapılırken aynı sırayla bakılır:

1. Boşluk ve boylar ölçekte mi, aynı şey aynı boyda mı?
2. Ekranda tek parlak öğe mi var, gerisi sakin mi? Krem yalnızca ana işte, yanan renk yalnızca yapılmışta mı?
3. Simgeler tek takım, iki boy mu?
4. Başlık ürünün kendi sözüyle mi, nokta ve ünlem yok mu?
5. Yazı boyu ölçekten, ağırlık 400, 500, 600 mü?
6. Köşeler ölçekten mi, sayılar sabit enli mi?
7. Hareket bir dokunuşun karşılığı mı, tek eğriyle mi?
8. Ürünün adı değişse ekran başka ürüne uyar mıydı? Uyuyorsa baş öğe ve söz yeterince bu ürüne ait değildir.
