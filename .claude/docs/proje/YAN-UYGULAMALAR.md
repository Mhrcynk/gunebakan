# Yan uygulamalar

Günebakan ana uygulamadır, zincir yalnızca orada yaşar. Geçer, Dile Gel, Sayfa Arası ve Devamı Var bir zincirin konuya özel ayrıntısıdır.

## Kurallar
1. Günde bir iş bir parçadır. Yan uygulamada iş bitince o günün parçası çizilir.
2. Halka her yerde aynı haftadır, pazartesi başlar.
3. Yan uygulama kendi serisini, puanını ya da rozetini tutmaz.
4. Hatırlatma Günebakan'dan gelir. Zincir bağlıysa bildirim yan uygulamayı açar, düğmesi yine Günebakan'da işaretler.

## Kayıt
Tek belge: `kullanicilar/{uid}`.
- `chains`: zincirler. Yan uygulama yalnızca bağlı zincirin `days` alanını, Geçer ayrıca başlangıç gününü, Sayfa Arası ve Devamı Var yarına bırakılan satırı (`next`) yazar. Zincir yoksa `yan-<uygulama>` kimliğiyle açar, silinirse kendiliğinden yeniden açmaz.
- `gecer`, `ingilizce`, `kitap`, `izle`: yan uygulamanın kendi kaydı. Günebakan dokunmaz.
- `yan.<uygulama>`: `{ zincir, haftalar: { pazartesi: metin } }`. Yan uygulama yazar, Günebakan yalnızca okur. Halkaya dokununca o haftanın metni zincir ekranının alt satırında görünür.

İki yönlü işaretin kararı `ortak/bag.js` içindedir (`gelenler`, `sonrasi`), testi `src/lib/__tests__/yan.test.ts`. Buradaki, daha gönderilmemiş değişiklik öndedir.

## Oturum
Hepsi aynı Firebase oturumunu kullanır: birinde giriş yapınca hepsinde açılır, birinden çıkınca hepsinden çıkılır. Bağlantı `ortak/bulut.mjs`, giriş `ortak/giris.mjs`. `ortak` değişince `npm run build:gecer`, `build:ingilizce` ve `build:kitap`, `build:izle`, ardından `?v=` sayıları.

## Dock (`ortak/dock.js`)
Ana ekranların altındaki çubuk. Günebakan'ın güneşi ortada, büyük ve ışınlı durur; yan uygulamalar iki yanında küçüktür. Kullanıcı bu düzeni seçti (29 Aralık 2026).
- Yan simgenin çevresi o uygulamanın zincirinin haftası, bugünün parçası turuncu. Güneşin çevresi bugünün zincirleri. Başlanmamış uygulama soluk ve boş durur, dokununca karşılaması açılır.
- Yalnızca ana ekranlarda ve (Günebakan kullanılıyorsa) karşılamada durur. Zincir, dalga, ders, okuma gibi işlerin içinde yoktur.
- Çizim ve hesap tek yerdedir. Günebakan `src/components/Dock.tsx` ile, yan uygulamalar `public/<ad>/dock.js` kopyasıyla kullanır: `npm run build:dock`.
- Son hâl `localStorage` içinde `dock/v1` olarak paylaşılır, sayfa açılır açılmaz çizilir. Yan uygulamada işaret atılınca `dockIsle` onu günceller. Çıkışta silinir.
- Ayarlar, Alt çubuk (`src/app/apps.tsx`): uygulamayı çubuktan kaldırır, kaydı silmez. Hesapta `dock` alanı.

## Yeni yan uygulama eklerken
Ayrıca `ortak/dock.js` (sıra, ad, renk, simge), `clearDevice`, `public/gizlilik/`, bildirim programının yeniden derlenip yüklenmesi (`build:bildirim`).
`src/lib/sisters.ts`, `public/sw.js` içindeki muafiyet, `public/giris/index.html` içindeki dönüş adresi. Üçünü `yan.test.ts` denetler.
