# Yan uygulamalar

Günebakan ana uygulamadır, zincir yalnızca orada yaşar. Geçer, Dile Gel ve Sayfa Arası bir zincirin konuya özel ayrıntısıdır.

## Adres
Tek adres vardır: `mhrcynk.github.io/gunebakan` (30 Aralık 2026'da `/zincir`den taşındı, kullanıcı kararı). Yan uygulamalar onun içindeki sayfalardır (`/gunebakan/gecer/` gibi):
- Kendi `manifest.json` dosyaları ve ana ekran simgeleri yoktur. Hangi sayfadan "Ana Ekrana Ekle" denirse denilsin Günebakan kurulur.
- Bağlantıları paylaşılmaz. Bu cihazda ne Günebakan ne o uygulama kullanıldıysa sayfa Günebakan'a döner (`index.html` başındaki satır).
- Eski adres `mhrcynk/zincir` deposunda yaşar: adresin devamını koruyup yenisine yönlendirir, eski bildirim aboneliklerini taşır. Silinmez.

## Kurallar
1. Günde bir iş bir parçadır. Yan uygulamada iş bitince o günün parçası çizilir.
2. Halka her yerde aynı haftadır, pazartesi başlar.
3. Yan uygulama kendi serisini, puanını ya da rozetini tutmaz.
4. Hatırlatma Günebakan'dan gelir. Zincir bağlıysa bildirim yan uygulamayı açar, düğmesi yine Günebakan'da işaretler.

## Kayıt
Tek belge: `kullanicilar/{uid}`.
- `chains`: zincirler. Yan uygulama yalnızca bağlı zincirin `days` alanını, Geçer ayrıca başlangıç gününü, Sayfa Arası yarına bırakılan satırı (`next`) yazar. Zincir yoksa `yan-<uygulama>` kimliğiyle açar, silinirse kendiliğinden yeniden açmaz.
- `gecer`, `ingilizce`, `kitap`: yan uygulamanın kendi kaydı. Günebakan dokunmaz.
- `yan.<uygulama>`: `{ zincir, haftalar: { pazartesi: metin } }`. Yan uygulama yazar, Günebakan yalnızca okur. Halkaya dokununca o haftanın metni zincir ekranının alt satırında görünür.

İki yönlü işaretin kararı `ortak/bag.js` içindedir (`gelenler`, `sonrasi`), testi `src/lib/__tests__/yan.test.ts`. Buradaki, daha gönderilmemiş değişiklik öndedir.

## Oturum
Hepsi aynı Firebase oturumunu kullanır: birinde giriş yapınca hepsinde açılır, birinden çıkınca hepsinden çıkılır. Bağlantı `ortak/bulut.mjs`, giriş `ortak/giris.mjs`. `ortak` değişince `npm run build:bulut` ve `build:dock`, ardından `?v=` sayıları.

## Yeni sürüm (`ortak/surum.js`)
Saklanan sayfa hemen açılır, hizmet çalışanı yenisini arkada alıp sayfaya haber verir. Kimse dokunmadıysa ve ana ekran ya da karşılama duruyorsa sayfa bir kez tazelenir; kullanılıyorsa uygulamaya dönüşü bekler. Kaldırılan bir şey telefonda görünmeye devam etmesin diye eklendi (29 Aralık 2026).

## Dock (`ortak/dock.js`)
Ekranların altında kapalı durur: yalnızca Günebakan'ın küçük logosu, yazısı yoktur. Dokununca üstünde ince çizgili beyaz bir kapsül belirir, üç yan uygulama onun içindedir. Logonun kendi üç ışını onları gösterir, ayrıca çizgi çizilmez. Arka plan kararmaz, beyaz bir tülle hafifler. Kullanıcı kararı: önce büyük güneşli hâli yayındaydı, "daha kibar" istedi, üç örnekten Kapsül'ü seçti (29 Aralık 2026). Açıkken logoya dokununca Günebakan'a gidilir; dışına dokununca ya da Esc ile kapanır. Ölçüler `OLCU` içindedir, gözler eşittir.
- Işın, o uygulamanın bugünkü işi yapıldıysa turuncudur. Simgelerin çevresinde haftalık halka yoktur, hafta ekran okuyucuya söylenir.
- Logo `ortak/logo.js` içindeki işaretin aynısıdır, çevresine halka çizilmez: başka bir uygulama sanılıyordu.
- Nerede durur: ana ekranlar ve bakılan bütün iç ekranlar (kullanıcı kararı). Günebakan'da altta düğmesi olmayan her `Screen` ile zincir ekranı; yan uygulamalarda başlığı `docklu(...)` olan ekranlar: Kumbara, Bedenim, Zor anların, Nedenlerin, Destek al, Kelimelerim, test sonucu, kitap, Alıntılar, Raf, ayarlar. Yan uygulamanın karşılamasında da (Günebakan kullanılıyorsa) durur.
- Nerede durmaz: bir işin ortasında. Zincir ekleme ve düzenleme, profil, davet, kapanış ve kutlama ekranları, Günebakan'ın giriş ekranı; canım çekti, ses kaydı, ders, alıştırma, kelime testi, kitap ekleme, okuma süresi, "Nerede kaldın?", alıntı yazma.
- İç ekranda açık olan uygulamaya dokununca onun ana ekranına dönülür (`eve`).
- Çizim ve hesap tek yerdedir. Tarayıcıda dört uygulama da aynı `dockKoy` ile çizer (Günebakan `src/components/Dock.web.tsx`, yan uygulamalar `public/<ad>/dock.js` kopyası: `npm run build:dock`). Telefon uygulamasındaki karşılığı `src/components/Dock.tsx`.
- Turuncu ışın yalnızca seçili uygulamayı gösterir (kullanıcı kararı, 29 Aralık 2026): yan uygulamada kendisi, öbürüne dokununca hemen o. Günebakan'da hiçbiri yanmaz. "Bugün yapıldı" bilgisi dockta görünmez, ekran okuyucu haftayı söyler.
- Logolar ve adlar uygulamanın kendisindekiyle aynıdır (`public/<ad>/logo.svg`, Nunito 900, -.01em), dock için sadeleştirilmez. `araclar/logolar.mjs` bunları `ortak/logolar.js` içine yazar, `dock.test.ts` karşılaştırır.
- Hareket: sayfada tek dock vardır, ekran değişince yerinde kalır, kayıt yenilenince açık kapsül kapanmaz. Yalnızca `transform`, `opacity` ve ışının rengi değişir. Hepsi `transition`, yarıda dokunulunca olduğu yerden döner. 300 ms içindeki ikinci dokunuş sayılmaz.
- Uygulamadan uygulamaya geçişte güneş yerinde durur (`view-transition-name: gunes`). Günebakan'a dönüşte açılış işareti de dockun yerinde başlar (`public/index.html`, `#acilis.donus`), ölçüsü `OLCU` ile birlikte değişir. Dile Gel içeriği `veri.js` ile gelir, ilk çizim beklemez.
- Son hâl `localStorage` içinde `dock/v1` olarak paylaşılır, sayfa açılır açılmaz çizilir. Yan uygulamada işaret atılınca `dockIsle` onu günceller. Çıkışta silinir.
- Ayarlar, Uygulamalar (`src/app/apps.tsx`): uygulamayı docktan kaldırır, kaydı silmez. Hesapta `dock` alanı.

## Ayarlar ve simgeler
Dört uygulamanın ayarları aynı düzendedir: geri oku, büyük başlık, uygulamanın renginde hesap kartı, sonra simgeli satırlar. Ölçü Günebakan'daki `Row` ve `Card`. Yan uygulamalar `ortak/ayar.js` ile kurar (`Dock.ayarBasi`, `ayarKarti`, `ayarSatiri`), metin uygulamanın kendisindedir. "Günebakan zinciri" hep ilk, "Gizlilik" hep son satırdır. "Arkadaş ekle" ve "Uygulamayı paylaş" yalnızca Günebakan'dadır, yan uygulamalara konmaz (kullanıcı kararı, 29 Aralık 2026). Paylaşılan bağlantı `src/lib/share.ts` içindedir, kişisel bilgi taşımaz; önizlemesi `public/index.html` içindeki `og:` satırlarından gelir.
Çizgi simgeler tek yerdedir: `ortak/simge.js`. Günebakan `Line`, yan uygulamalar `Dock.im` ve `Dock.simge` ile kullanır. Uygulamanın kendine ait yeri (Kumbara, Raf, Kelimeler) ana ekranın başında, ayarların solunda durur.

Geri oku olan ekranların başlığı alt satırda ve büyüktür (37 px, küçük telefonda 30), Günebakan'daki `display` ile aynı. Sayaç ("1 / 4", "9. gün") geri okunun sağında kalır. Dalga ve okuma sayacı gibi tam ekran işlerde küçük başlık durur.

Karşılama ekranında logo, ad, bir slogan ve uygulamanın yaptığı üç iş durur (`Dock.vaatler`, `ortak/ayar.js`). Yalnızca bugün çalışan şey yazılır.

## Devamı Var (kaldırıldı)
Dizi ve film defteriydi, kullanıcı kaldırdı (29 Aralık 2026). Eski adresteki sayfası Günebakan'a yönlendirir. Hesaptaki `izle` alanı, `yan.izle` ve bağlı zincir durur, silinmedi. Geri getirmek için kod git geçmişindedir: `c14e51f` kaydındaki `public/izle`, `IZLE.md`, `izle.test.ts`.

## Yeni yan uygulama eklerken
Ayrıca `ortak/dock.js` (sıra, ad, renk, simge), `clearDevice`, `public/gizlilik/`, bildirim programının yeniden derlenip yüklenmesi (`build:bildirim`).
`src/lib/sisters.ts`, `public/sw.js` içindeki muafiyet, `public/giris/index.html` içindeki dönüş adresi. Üçünü `yan.test.ts` denetler.
