# Veri

Anahtar `zincir/v1`, tek JSON. `days` içinde 1 tamamı, 2 küçük hali demektir. Tarihler `YYYY-MM-DD`.

- `chains[]`: id, name, tiny, cue, time, why, titles (yıl → ad), goal (1-7), past, start, weeks (null: yıllık), days, amounts (hedeften farklı yapılan miktar, gün → sayı, adın biriminde), notes, archived
- `seen`: hangi yılın, pazarın ve dönüşün gösterildiği
- `sound`, `reminders`

Kayıt okunamazsa üstüne yazılmaz. Çözülemezse kopyası `zincir/v1/yedek` altına alınır.
## Google'daki kayıt
`kullanicilar/{uid}` tek belge: `chains` (kimliğe göre), `seen`, `sound`. `reminders` cihaza özeldir, gitmez.
Aynı belgede göndericinin alanları da durur: `cihazlar` (abonelik, saat dilimi), `gonderilen`, `anahtar`. Eşitleme bunlara dokunmaz (`ownPart`). İmza anahtarı `sistem/push` belgesindedir, uygulama okuyamaz.
Cihaz bulutun bildiği son hâlini `zincir/v1/bulut` altında tutar. Aradaki fark gönderilir, buluttan gelen değişikliğin üstüne yeniden uygulanır. Böylece iki cihazın aynı anda yaptığı işaretler birbirini silmez.
Çıkış yapınca cihazdaki kopya temizlenir, Google'daki kalır.

Biçim değişirse `restore` eskisini de açmalı, testi yazılmalı.
