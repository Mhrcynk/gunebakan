# Veri

Anahtar `zincir/v1`, tek JSON. `days` içinde işaretli gün 1'dir (eski kayıttaki 2, açılışta 1 olur). Tarihler `YYYY-MM-DD`.

- `chains[]`: id, name, quit (bırakma), time, why, titles (yıl → ad), goal (4 ya da 7), start, weeks (null: yıllık), days, next (yarına bir satır: yazıldığı gün → metin, tek satır), vow (söz verilen gün, yalnızca o gün geçerli), lines (haftanın cümlesi: pazartesi → metin), notes (eski günlük satırlar, artık yazılmaz, defterde okunur), archived
- `seen`: hangi yılın, pazarın ve dönüşün gösterildiği
- `sound`, `reminders`

Kayıt okunamazsa üstüne yazılmaz. Çözülemezse kopyası `zincir/v1/yedek` altına alınır.
## Google'daki kayıt
`kullanicilar/{uid}` tek belge: `chains` (kimliğe göre), `seen`, `sound`. `reminders` cihaza özeldir, gitmez.
Aynı belgede göndericinin alanları da durur: `cihazlar` (abonelik, saat dilimi), `gonderilen`, `anahtar`. Eşitleme bunlara dokunmaz (`ownPart`). İmza anahtarı `sistem/push` belgesindedir, uygulama okuyamaz.
Cihaz bulutun bildiği son hâlini `zincir/v1/bulut` altında tutar. Aradaki fark gönderilir, buluttan gelen değişikliğin üstüne yeniden uygulanır. Böylece iki cihazın aynı anda yaptığı işaretler birbirini silmez.
Çıkış yapınca cihazdaki kopya temizlenir, Google'daki kalır.

Biçim değişirse `restore` eskisini de açmalı, testi yazılmalı.
