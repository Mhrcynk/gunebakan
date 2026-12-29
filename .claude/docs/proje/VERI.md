# Veri

Anahtar `zincir/v1`, tek JSON. `days` içinde işaretli gün 1'dir (eski kayıttaki 2, açılışta 1 olur). Tarihler `YYYY-MM-DD`.

- `chains[]`: id, name, quit (bırakma), time, why, titles (yıl → ad), goal (4 ya da 7), start, weeks (null: yıllık), days, next (yarına bir satır: yazıldığı gün → metin, tek satır), lines (haftanın cümlesi: pazartesi → metin), notes (eski günlük satırlar, artık yazılmaz, defterde okunur), archived
- `seen`: hangi yılın, pazarın ve dönüşün gösterildiği
- `sound`, `reminders`

Kayıt okunamazsa üstüne yazılmaz. Çözülemezse kopyası `zincir/v1/yedek` altına alınır.
## Google'daki kayıt
`kullanicilar/{uid}` tek belge: `chains` (kimliğe göre), `seen`, `sound`. `reminders` cihaza özeldir, gitmez.
Aynı belgede göndericinin alanları da durur: `cihazlar` (abonelik, saat dilimi), `gonderilen`, `anahtar`. Eşitleme bunlara dokunmaz (`ownPart`). İmza anahtarı `sistem/push` belgesindedir, uygulama okuyamaz.
Cihaz bulutun bildiği son hâlini `zincir/v1/bulut` altında tutar. Aradaki fark gönderilir, buluttan gelen değişikliğin üstüne yeniden uygulanır. Böylece iki cihazın aynı anda yaptığı işaretler birbirini silmez.
Çıkış yapınca cihazdaki kopya temizlenir, Google'daki kalır.

Biçim değişirse `restore` eskisini de açmalı, testi yazılmalı.

## Başkalarının kullanması
- Her hesap yalnızca kendi belgesini görür (`firestore.rules`). Aynı cihazda başka hesap girerse eski kayıt temizlenir, girişsiz kayıt ise ilk giren hesaba taşınır.
- Hesabı silme (`cloud.erase`, `clearDevice`): önce sunucuya ulaşılır mı bakılır, 4 dakikadan eski girişte Google ile yeniden girilir, belge ve giriş kaydı silinir, dört uygulamanın cihazdaki kopyası ve ses kayıtları gider. Silinirken eşitleme durur.
- Yan uygulamadan çıkılırsa Günebakan açılınca bu cihazın bildirim aboneliği iptal edilir.
- `public/gizlilik/index.html` saklanan her alanı anlatır. Yeni bir alan saklanıyorsa, yeni bir hizmete bilgi gidiyorsa sayfa da değişir.
- Gönderici her turda bütün belgeleri okur (günde 288 tur). Firestore'un ücretsiz günlük 50.000 okuma sınırı 170 kişi dolayında dolar; o noktadan önce yalnızca bildirimi açık olanlar okunmalı.

## Arkadaşla yap
`birlikte/{kod}`: iki kişinin ortak kaydı. Kod 24 harf, rastgele. Mantık `src/lib/together.ts`, eşitleme `src/state/together.ts`, kurallar `firestore.rules`.
- `kisiler` (bir ya da iki uid), `acan`, `bitis` (davetin son anı, 7 gün), `ilk` (birlikte başlanan haftanın pazartesisi)
- `k.{uid}`: `ad`, `resim`, `zincir`, `birakma`, `hedef`, `gecmis`, `bas`, `gunler`, isteğe bağlı `izle` (Devamı Var'da birlikte izlenenler, `IZLE.md`). Herkes yalnızca kendininkini yazar. Not, neden, saat, e-posta ve `ilk` öncesi günler hiç yazılmaz
- Zincirde `ortak`: `kod`, `ad` (arkadaşın adı, katıldığı görülünce), `hafta` (kutlanan son ortak hafta), `gitti` (ayrılan arkadaşın adı, haber okununca silinir)
- Davet açıkken bağlantıyı bilen herkes okur. İkinci kişi katılınca ya da süre dolunca yalnızca ikisi okur
- Ayrılan, daveti geri çeken, zincirini bitiren ya da hesabını silen belgeyi siler. Öteki "ayrıldı" haberini görür, zinciri durur
- Yan uygulama günü zincirle birlikte ortak kayda da yazar (`ortak/bulut.mjs`). Olmazsa Günebakan açılınca kendi tarafını yeniden gönderir
- Davet bağlantısı `/zincir/davet/#kod`: kod adresin # sonrasındadır, sunucuya gitmez. Sayfa kodu `zincir/davet` anahtarına bırakır, `/join` açılır
- Kurallar `src/lib/testing/rules.ts` ile denenir. Bu, Firebase'in kendi denetleyicisi değildir

`dock` (`gecer`, `ingilizce`, `kitap`, `izle`): alt çubuktan kaldırılan uygulama `false` durur.

`profil` (`ad`, `resim`): yalnızca Google'dakinden farklı seçilen alan yazılır. Resim ya Google adresi ya `cizim:<ad>` (`ortak/profil.js`).
