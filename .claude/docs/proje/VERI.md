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
