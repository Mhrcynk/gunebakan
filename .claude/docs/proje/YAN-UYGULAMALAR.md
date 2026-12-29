# Yan uygulamalar

Günebakan ana uygulamadır, zincir yalnızca orada yaşar. Geçer ve Dile Gel bir zincirin konuya özel ayrıntısıdır.

## Kurallar
1. Günde bir iş bir parçadır. Yan uygulamada iş bitince o günün parçası çizilir.
2. Halka her yerde aynı haftadır, pazartesi başlar.
3. Yan uygulama kendi serisini, puanını ya da rozetini tutmaz.
4. Hatırlatma Günebakan'dan gelir. Zincir bağlıysa bildirim yan uygulamayı açar, düğmesi yine Günebakan'da işaretler.

## Kayıt
Tek belge: `kullanicilar/{uid}`.
- `chains`: zincirler. Yan uygulama yalnızca bağlı zincirin `days` alanını, Geçer ayrıca başlangıç gününü yazar. Zincir yoksa `yan-<uygulama>` kimliğiyle açar, silinirse kendiliğinden yeniden açmaz.
- `gecer`, `ingilizce`: yan uygulamanın kendi kaydı. Günebakan dokunmaz.
- `yan.<uygulama>`: `{ zincir, haftalar: { pazartesi: metin } }`. Yan uygulama yazar, Günebakan yalnızca okur. Halkaya dokununca o haftanın metni zincir ekranının alt satırında görünür.

İki yönlü işaretin kararı `ortak/bag.js` içindedir (`gelenler`, `sonrasi`), testi `src/lib/__tests__/yan.test.ts`. Buradaki, daha gönderilmemiş değişiklik öndedir.

## Oturum
Üçü aynı Firebase oturumunu kullanır: birinde giriş yapınca hepsinde açılır, birinden çıkınca hepsinden çıkılır. Bağlantı `ortak/bulut.mjs`, giriş `ortak/giris.mjs`. `ortak` değişince `npm run build:gecer` ve `npm run build:ingilizce`, ardından `?v=` sayıları.

## Yeni yan uygulama eklerken
`src/lib/sisters.ts`, `public/sw.js` içindeki muafiyet, `public/giris/index.html` içindeki dönüş adresi. Üçünü `yan.test.ts` denetler.
