# Yan uygulamalar

Günebakan ana uygulamadır, zincir yalnızca orada yaşar. Geçer, Dile Gel ve Sayfa Arası bir zincirin konuya özel ayrıntısıdır.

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

## Dock (`ortak/dock.js`)
Ana ekranların altında kapalı durur: yalnızca Günebakan'ın logosu ve "Uygulamalar" yazısı. Dokununca arkasından gün doğar (yarım daire), logo büyür ve kendi üç ışınıyla üç yan uygulamayı gösterir, arkası kararır. Ayrıca çizgi çizilmez (kullanıcı kararı, 29 Aralık 2026). Yerleri `yelpaze` hesaplar: bir, iki ya da üç uygulama. Açıkken logoya dokununca Günebakan'a gidilir; dışına dokununca ya da Esc ile kapanır. Kullanıcı dokununca açılmasını istedi (29 Aralık 2026).
- Işın, o uygulamanın bugünkü işi yapıldıysa turuncudur.
- Yan simgenin çevresi o uygulamanın zincirinin haftası, bugünün parçası turuncu. Ortadaki işaret `ortak/logo.js` içindeki uygulama logosunun aynısıdır, çevresine halka çizilmez: başka bir uygulama sanılıyordu. Başlanmamış uygulamanın halkası boş durur, dokununca karşılaması açılır.
- Yalnızca ana ekranlarda ve (Günebakan kullanılıyorsa) karşılamada durur. Zincir, dalga, ders, okuma gibi işlerin içinde yoktur.
- Çizim ve hesap tek yerdedir. Günebakan `src/components/Dock.tsx` ile, yan uygulamalar `public/<ad>/dock.js` kopyasıyla kullanır: `npm run build:dock`.
- Son hâl `localStorage` içinde `dock/v1` olarak paylaşılır, sayfa açılır açılmaz çizilir. Yan uygulamada işaret atılınca `dockIsle` onu günceller. Çıkışta silinir.
- Ayarlar, Uygulamalar (`src/app/apps.tsx`): uygulamayı docktan kaldırır, kaydı silmez. Hesapta `dock` alanı.

## Ayarlar ve simgeler
Dört uygulamanın ayarları aynı düzendedir: geri oku, büyük başlık, uygulamanın renginde hesap kartı, sonra simgeli satırlar. Ölçü Günebakan'daki `Row` ve `Card`. Yan uygulamalar `ortak/ayar.js` ile kurar (`Dock.ayarBasi`, `ayarKarti`, `ayarSatiri`), metin uygulamanın kendisindedir. "Günebakan zinciri" hep ilk, "Gizlilik" hep son satırdır. "Arkadaş ekle" ve "Uygulamayı paylaş" yalnızca Günebakan'dadır, yan uygulamalara konmaz (kullanıcı kararı, 29 Aralık 2026). Paylaşılan bağlantı `src/lib/share.ts` içindedir, kişisel bilgi taşımaz; önizlemesi `public/index.html` içindeki `og:` satırlarından gelir.
Çizgi simgeler tek yerdedir: `ortak/simge.js`. Günebakan `Line`, yan uygulamalar `Dock.im` ve `Dock.simge` ile kullanır. Uygulamanın kendine ait yeri (Kumbara, Raf, Kelimeler) ana ekranın başında, ayarların solunda durur.

Geri oku olan ekranların başlığı alt satırda ve büyüktür (37 px, küçük telefonda 30), Günebakan'daki `display` ile aynı. Sayaç ("1 / 4", "9. gün") geri okunun sağında kalır. Dalga ve okuma sayacı gibi tam ekran işlerde küçük başlık durur.

Karşılama ekranında logo, ad, bir slogan ve uygulamanın yaptığı üç iş durur (`Dock.vaatler`, `ortak/ayar.js`). Yalnızca bugün çalışan şey yazılır.

## Devamı Var (kaldırıldı)
Dizi ve film defteriydi, kullanıcı kaldırdı (29 Aralık 2026). `public/izle/` yalnızca Günebakan'a yönlendirir, eski hizmet çalışanı kendini siler. Hesaptaki `izle` alanı, `yan.izle` ve bağlı zincir durur, silinmedi. Geri getirmek için kod git geçmişindedir: `c14e51f` kaydındaki `public/izle`, `IZLE.md`, `izle.test.ts`.

## Yeni yan uygulama eklerken
Ayrıca `ortak/dock.js` (sıra, ad, renk, simge), `clearDevice`, `public/gizlilik/`, bildirim programının yeniden derlenip yüklenmesi (`build:bildirim`).
`src/lib/sisters.ts`, `public/sw.js` içindeki muafiyet, `public/giris/index.html` içindeki dönüş adresi. Üçünü `yan.test.ts` denetler.
