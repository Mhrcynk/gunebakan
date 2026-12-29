# Mimari

`src/lib` ekran bilmez, testlidir: calendar (tarih), chains (kurallar), layout (şekil), pencil (kalem çizgileri), reminders (bildirim planı), measure (ölçü).
`src/state/model.ts` değişiklikleri uygular, `store.tsx` kaydeder.
`src/components` çizer, `src/app` ekranlardır, `widgets` iPhone widget'ıdır.

`src/state/sync.ts` buluttaki kayıtla birleştirmeyi yapar, `src/lib/cloudDoc.ts` farkı hesaplar. İkisi de testlidir. `src/lib/cloud.web.ts` yalnızca Firebase'e bağlanır; iPhone'daki karşılığı (`cloud.ts`) henüz boş.

Bildirimlerin ne zaman ve ne yazacağı tek yerdedir: `src/lib/reminders.ts`. iPhone'da telefon kurar (`notifications.ts`). Tarayıcıda `bildirim/gonder.ts` gönderir: GitHub Actions 20 dakikada bir çalışır, sırası gelen bildirimin saatini bekler. Karar kısmı `src/lib/dispatch.ts`, testlidir.

Yan uygulamaların bağı: `YAN-UYGULAMALAR.md`.

## Akış
Dokunma, `markDay`, model, kayıt. Ardından `_layout.tsx` içindeki `Sync` bildirimleri ve widget'ı tazeler.
Widget'tan işaretlenen gün widget'ın kendi zaman çizelgesinde bekler, uygulama öne gelince `merge` ile alınır.
Açılışta hangi özel ekranın çıkacağına `nextMoment` karar verir: yeni yıl, bitiş, dönüş, pazar.
