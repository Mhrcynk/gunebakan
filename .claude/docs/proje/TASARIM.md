# Tasarım

Yön: Güneş. Kapanan her halka doğan bir güneştir. Renk ve yazı ölçüleri `src/theme.ts` içinde.

- Yazı: tek aile, Nunito (29 Aralık 2026'da kullanıcı seçti; fırça yazısı küçük boyda okunmuyordu). Ad, başlıklar, düğmeler, zincir adları ve sayılar 900 (`font.heavy`), cümleler 600 (`font.regular`). `fontWeight` verilmez.
- Logo uygulamadaki kapanmış halkanın kendisidir (29 Aralık 2026, kullanıcı seçti): dört parça, boyalı güneş, üç ışın. Ayçiçeği yaprağı kullanılmaz, uygulama ekranlarına uymuyor. Kaynak `assets/logo.svg`; uygulama içi hâli `Brand.tsx`. Adın yanında halkanın ortası yazının ortasıyla hizalanır, ışınlar yukarı taşar (`HALKA_PAYI`).
- Logo ile uygulama aynı dildir: kalın, yuvarlak uçlu parçalar (`penWidth`, yarıçap 34 ve üstü), sıradaki parça turuncu (`next`), zemin rengi `sand`. Yeni parça turuncunun üstüne koyu çizilir. Widget da aynı kuralı izler.
- Çizgi: kurşun kalem. Aynı halka her açılışta aynı çizilir (tohumlu rastgelelik).
- Çizim kendi kendine olur. Kalem ve gülen yüz bilerek yok.
- Bilgisayarda ana ekran ikiye bölünür: solda liste, sağda seçilen zincir. Öbür ekranlar ortada telefon eninde durur (`Frame`, `src/lib/stage.ts`).

## Hareket
Bütün süre ve yaylar `src/lib/motion.ts` içindedir, ekranda elle süre yazılmaz. Yaylar beUI Native'den, süreler transitions.dev'den uyarlandı.
- Hareket yalnızca bir dokunuşun sonucunu gösterir. Açılışta kendiliğinden oynayan süs yok.
- `Press` basış, `Chips` kayan seçim, `Swap` değişen yazı, `Collapse` açılan bölüm, `Shake` eksik alan, `Sheet` alttan açılan sayfa.
- Ses dosyaları `drawing.ts` içindeki sürelere göre üretildi. Süre değişirse ses de yeniden üretilmeli.
- `Burst` işaretlemenin, `YearRays` halka kapanışının karşılığıdır; açılışta yalnızca karşılama halkası bir kez çizilir.
- Hareketi azalt açıksa çizim beklemeden tamamlanmış görünür.

## Sadelik kararları (30 Aralık 2026)
- Uygulamanın rengi (turuncu, yeşil, bordo, mor) halkada yalnızca sıradaki parçadır (1 Ocak 2027, önceden bugünün parçasıydı). Yapılan günler ve kapanan halka koyu çizgidir. Beş uygulamada aynıdır.
- Sigarayı Bırak, Kitap Oku ve Spor Yap'ın halkası Günebakan'ın kalemiyle çizilir (`ortak/halka.js`, `Dock.halkaSvg`). Taralı kutu parçalar kaldırıldı. Kapanan halkada sayı beyaz zeminde durur.
- Seyrek kullanılan iş ana ekrana ya da birlikte ekranına konmaz: "Birlikte ayarları" gibi tek satırın arkasında, `Fold` ile açılır.
- Nasıl çalışır: üç çizimli adım açık, gerisi kapalı. Yeni açıklama buraya kapalı satır olarak eklenir.
- Zincirin en alt satırında yalnızca düğmeler durur, ipucu yazılmaz.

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

## Gök (2 Ocak 2027)
Bugün'ün başı renklidir, öteki ekranların başı beyaz kalır. Dört renk `ortak/renk.js` içinde (`gokSabah`, `gokOgle`, `gokAksam`, `gokGece`), koyu görünümde sönük hâlleri. Gecede yazı ve geri oku `gokYazi`, güneşin çizgisi ve yıldızlar `gokIsik`. Zemin çizgisi ufuktur, kutular onun altında başlar. Ufuk üstten 160 (kısa telefonda 136), güneş enin yüzde 70'inde, yarıçapı 42 (dar telefonda 36). Telefonun üst şeridi de göğün rengini alır (`theme-color`).

## Renkler ve görünüm (31 Aralık 2026)
- Bütün renkler `ortak/renk.js` içinde, açık ve koyu (Kömür, 31 Aralık 2026, kullanıcı seçti) hâliyle. Ekrana ve stile renk kodu yazılmaz; `gorunum.test.ts` bunu ve okunurluğu (en az 4,5) denetler.
- Tarayıcıda renkler değişkendir (`--g-ink`). `public/ortak/gorunum.js` her sayfanın başında, ilk çizimden önce kurar. Kaynağı `ortak/gorunum.js`, derlemesi `npm run build:dock`. Değişince sayfalardaki `?v=` artırılır.
- Günebakan `color.ink`, yan uygulamalar `var(--ink)` ve kendi renkleri için `stil.css` başındaki iki blok.
- Renk değişimi canlandırılan yerde (`interpolateColor`) değişken çalışmaz, `useShades()` kullanılır.
- Koyuda zemin gri (`white`), kutunun içi bir ton açıktır (`kutu`). Kutu, boş düğme, boş gün ve seçilmemiş yer `kutu` ile boyanır, `white` yalnızca sayfanın zeminidir.
- Dolu yer (ana düğme, seçili gün, biten adım) iki görünümde de parlaktır: boyası `tint`, çizgisi `dugmeTara`, üstündeki yazı ve simge `on`, ikinci yazı `onSoft`. Dolu yerin üstüne `ink` yazılmaz, koyuda okunmaz. Yan uygulamada bunlar `--dolu`, `--dsea` ve `--on`; `--tint` üstünde uzun yazı duran yüzeydir.
- Boyalı simgenin içi koyuda koyu turuncudur (`simgeBoya`, `simgeTara`), çizgisi açık kalır. Açık anahtarın topuzu `topuz`dur.
- Kapalı düğme ve satır 0,55 solar (`KAPALI`), basılamayan ok 0,4. Yazı en az 4,5, yazı olmayan parça en az 3 fark ister.
- Logoların ve profil çizimlerinin içi iki görünümde aynıdır.
- Seçim cihazda durur (`gorunum/v1`): cihaza uy, açık, koyu; yazı normal, büyük. Büyük yazı 1,2 kat, başlıklar 1,1-1,15 kat. Yeni yazı `Txt` ile yazılır, yan uygulamada `calc(16px * var(--g-y1, 1))`.
- iPhone uygulamasında renkleri telefon seçer (`DynamicColorIOS`), gerçek telefonda daha denenmedi. Widget şimdilik açık renktedir.

## Hiza (31 Aralık 2026)

Ölçüler tek yerdedir: `src/components/Head.tsx`. Ekranlar kendi başlığını, geri okunu ya da kenar boşluğunu yazmaz.

- Kenar çizgisi 24 (`EDGE`). Yazı, simge ve düğme soldan bu çizgide başlar, sağdan bu çizgide biter. Simgenin kutusu değil, görünen çizgisi hizalanır (`Back`, `Corner`, `Chevron`).
- Üst satır her ekranda aynı yerde başlar (`topRoom`) ve 48 boyundadır (`BAR`). Dört yerin adı (`TabHead`), geri oku, artı ve Düzenle bu satırın ortasındadır.
- Açılan ekran: `PageHead`. Üstte geri ya da kapat, altında ad (37, sığmazsa küçülür), altında 12 boşluk.
- Liste satırında resim ya da simge 42, ara 14: yazılar her listede aynı yerde başlar.
- Kutular kenar çizgisinde başlar ve biter. Bugün kutusunun iç boşluğu 12, satır kutusununki solda 14, sağda 16.
- Yan uygulamalarda aynı ölçüler `.ust`, `.bas` ve `ortak/ayar.js` içindedir.

## Düğmeler: halka (31 Aralık 2026)

Beş düğme biçiminden "Halka", simge tuşları için üç seçenekten "Yalnız iş yapan halka" seçildi.

- Halka bir iş yapar, yalın ok gezdirir. Kenar tek parçadır, zemin düzdür (2 Ocak 2027: dört parçalı kenar ve tarama küçük düğmede gürültü yapıyordu, kaldırıldı). Basılan düğmenin altında kalın bir kenar (`lip`) vardır, seçenekte yoktur.
- Dolu (`dolgu`): ekranın ana işi (`Button look="solid"`), seçili olan (`Chips`) ve ekleme tuşu (`IconButton ring="full"`). Bir ekranda tek ana iş olur.
- Boş halka: ikinci iş (`outline`), silme (`danger`, kırmızı çizgi), sayıyı azaltıp artıran tuşlar (`ring="empty"`).
- Halkasız: geri, kapat, hafta, ay ve yıl okları, sıralama okları. Yalnızca yazı: vazgeçme ve az kullanılan işler (`text`).
- Gün sayısı, takvim günü ve kişi seçiminde seçilen yer düz turuncu dolar, kenarı kalındır. Taranmaz ki işaretli günle karışmasın.
- Günebakan `src/components/Halka.tsx`, yan uygulamalar ve davet sayfası `public/ortak/dugme.css` kullanır. İkincisini `araclar/dugme.mjs` yazar (`npm run build:dock`), ölçüler ikisinde aynı kalır. Renk uygulamanın kendi `--tint` ve `--sea` değişkenidir.

## İş günü olmayan günler (31 Aralık 2026)

- Bugün kutusunda ve zincir ekranında hafta sonu çizilmez, yeri boş kalır: günler bütün kutularda alt alta gelir.
- Tatil ve izin yumuşak bir şerittir, içinde kelimesi yazar ("tatil", "bayram", "izin", "yıllık izin"). Yan yana günler tek şerittir (`OffBand.tsx`). Tatil ile izin renkle değil kelimeyle ayrılır.
- Şerit geçmişte ve bugün izinliyken de aynıdır; o gün iş işaretlendiyse gün, şeridin yerine işaretli yuvarlakla durur.
- Dinlenen haftanın halkası parçasız, dolu yumuşak bir dairedir (`Ring` goal 0, `halka.js` boş liste, renk `sand`).

## Kutular (31 Aralık 2026)

- İnce kenarlı beyaz kutu (`Box`, köşe 26, kenar 2 `line`): dokunulan ya da birbirine ait olan şey. Her zincir bir kutu, birbirine ait satırlar tek kutu (`Box rows`), son satırın çizgisi görünmez. `Row` ve `PersonRow` hep kutunun içindedir.
- Kum rengi ya da uygulamanın soluk rengi: yalnızca okunan ya da karar isteyen kart (`Card`, haber, çağrı, giriş kartı).
- Aynı türden komşular aynı boydadır (31 Aralık 2026, kullanıcı kuralı): açıklama tek satır ve kısa, haftanın sayısı gibi değişen bilgi öğenin kendi ekranında durur. Kullanıcının yazdığı ad listede tek satırda kesilir.
- Satırın başındaki simge boyalıdır, çevresinde halka yoktur (`Simge`, yan uygulamada `Dock.im`).
- Uygulamalar ekranında her yan uygulama Bugün'deki zincirler gibi kendi kutusundadır: logo, ne işe yaradığı (iki sözcük, hiç değişmez), kendi renginde dolu düğmesi ("Devam et" ya da "Başla") ve zincir anahtarı (31 Aralık 2026, kullanıcı seçti, "Bugün gibi kutular"). Düğmenin rengi `renk.js` içindeki `gecerBoya`, `gecerTara` ve eşleridir, yan uygulamanın `--dolu` ve `--dsea` değerleriyle aynı kalır.

## Simgeler (31 Aralık 2026)

Üç takım çizildi, "Boyalı çizim" seçildi. Logonun dilidir: kalın, yuvarlak uçlu, hafif titrek çizgi ve düz boyalı bir yer. Tarama yalnızca logoda, kapanan halkada ve boyalı günde, boyasından bir ton koyu kalem izi olarak durur.

- Biçimleri `araclar/simgeler.mjs` tutar, `npm run build:dock` ile `ortak/boyali.js` yazılır. Üretilen dosya elle değiştirilmez. Yeni simge biçim listesine eklenir.
- Günebakan `Simge` (`ui.tsx`), yan uygulamalar `Dock.im` (satır başı, 38) ve `Dock.simge(ad, boy)` ile kullanır. Boya yan uygulamada o uygulamanın rengidir. 24'ten küçük kullanılmaz.
- Yalın kalanlar yol ve iş işaretleridir: geri, ileri, kapat, artı, eksi, tik, oklar, oynat, dur ve yuvarlak kayıt düğmesindeki mikrofon. Alttaki çubuğun simgeleri ve logolar ayrıdır, değişmedi.

## Zincir ekranı (31 Aralık 2026)

Ekran karışık bulunduğu için dört seçenek çizildi, "Sade sekiz" seçildi. Dizi, hafta mantığı ve gözlerin yeri aynıdır, yalnızca ağırlıklar değişti (`Figure.tsx`, `screenMonths`).
Son düzlükte (uca dört ya da daha az halka) yerini `LastStretch` alır: üç eski hafta, bu hafta ve kalanlar noktalı bir yolda büyüyerek uca gider. Uç, turuncu kesikli dairedir, çevresinde 24 ışın. Yerler `lastStretch.ts` içindedir, `son-duzluk.test.ts` halkaların birbirine değmediğini denetler. Zincirin adı yolun solunda, son haftada sağ altta durur.
Kapanışta çıkan eski söz ayın sayfasındaki kutuyla aynıdır: `sand` zemin, köşe 20, üstte not satırı, altta tırnak içinde kalın söz. Yan uygulamalarda `.eskiSoz`.

- Yaşanmamış hafta: ince bir daire ve soluk tarih. Parça ve ışın çizilmez.
- Yaşanmış hafta: parçaları ve yalnızca kazanılan ışınları.
- Seçili halka (ilk açılışta bu hafta) büyür ve çevresi boyanır. Yıl başlamadıysa bu ilk halkadır.
- İçinde olunan ayın adı renkli, gelecek ayların adı incedir. Ekranda yön oku yoktur.
- Haftanın adı, düğmesi ve yedi günü tek kutudadır, siyah çizgi kalktı.
- Yıl sayfası (kâğıt) bu sadeliğe uymaz: orada kalemle doldurulacak parça ve ışınlar basılır (`paper`).
- Yan uygulamalarda biçim `araclar/dugme.mjs` içindeki listelerden gelir: boş halka, dolu halka, seçenek, yuvarlak tuş, kutu, yazı yeri. Dokunulan yeni bir sınıf bu listelerden birine yazılır, `stil.css` kenar ve zemin yazmaz. `bicim.test.ts` listede olmayanı ve eskiye döneni bulur.

## Yazı kuralları (31 Aralık 2026)

- Cümle tek okuyuşta anlaşılır, kendi başına tamdır. "1'i kapattı" değil "1'i halkasını kapattı". Tarih ekini alır: "11 Nisan'da bitiyor" (`formatDayIn`).
- Kalın: başlık, düğme, satır adı, cümlenin içindeki zincir ve kişi adı, maddenin başı. Açıklama kalın olmaz.
- Dört satırdan uzun açıklama maddelere bölünür (`Points`, how.tsx), kalın baş tek başına da bir şey söyler.
- Sayı kelimesinden, "ve" bağladığı kelimeden ayrılmaz (`ortak/metin.js`, `Txt` ve `el()` kendiliğinden uygular). Son satırda tek kelime kalmasın diye `text-wrap: pretty`, başlıklarda `balance`; iPhone'da `lineBreakStrategyIOS`.
- Kurulum dili (Firebase, kural dosyası) kullanıcıya gösterilmez. Kesme işareti her yerde ’ biçimindedir.
- Testi `metin.test.ts` içinde.

## Gökyüzü ve boş ekranlar (2 Ocak 2027)
- Yan uygulamaların ana ekranında halkanın arkasında o uygulamanın renginde gök ve ufuk çizgisi vardır (`gokSvg`), Bugün'ün göğüyle aynı el. İç ekranlar aynı rengin yukarıdan sönen ışığıyla başlar (`Glow.tsx`, `dugme.mjs`).
- Boş ekranın resmi ufkun ardındaki güneştir (`Dawn.tsx`); arkadaş ekranlarında güneşin yerinde boş yer durur.
- Yazı alanı kutudur, altı çizgili alan yoktur. Alt alta satırlar tek kutudadır (`Box`).
- Büyük halkanın çizgisi Bugün'deki güneşinkinden kalın olmaz (`penWidth`, yan uygulamada `halka.js` `KALEM`; 2 Ocak 2027, kullanıcı istedi).
- Yan uygulamada gök halkanın kutusundadır; üstündeki satır `z-index` ile önde tutulur, yoksa geri dönüş hareketinden sonra üst simgeleri örter.
- Yan uygulamada adın, boş düğmenin kenarının ve gölgesinin rengi uygulamanın koyu tonudur (`--deep`, koyuda `--dsea`; `dugme.mjs` `--kenar`; 2 Ocak 2027, kullanıcı istedi).
- Renk sonradan gelmez: hesaptaki bağlar `bag/v1` kaydında hatırlanır (`sisterBox.web.ts`), Bugün'e dönerken bekleme ekranının tepesi göğün rengindedir (`public/index.html`), telefonun üst şeridi ekranın tepesiyle aynı renktir (`topStrip.ts`, `data-zemin`).
