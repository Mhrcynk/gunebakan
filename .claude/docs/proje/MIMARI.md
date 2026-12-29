# Mimari

`src/lib` ekran bilmez, testlidir: calendar (tarih), chains (kurallar), layout (şekil), pencil (kalem çizgileri), reminders (bildirim planı), measure (ölçü).
`src/state/model.ts` değişiklikleri uygular, `store.tsx` kaydeder.
`src/components` çizer, `src/app` ekranlardır, `widgets` iPhone widget'ıdır.

`src/state/sync.ts` buluttaki kayıtla birleştirmeyi yapar, `src/lib/cloudDoc.ts` farkı hesaplar. İkisi de testlidir. `src/lib/cloud.web.ts` yalnızca Firebase'e bağlanır; iPhone'daki karşılığı (`cloud.ts`) henüz boş.

Bildirimlerin ne zaman ve ne yazacağı tek yerdedir: `src/lib/reminders.ts`. iPhone'da telefon kurar (`notifications.ts`). Tarayıcıda Supabase'deki `gunebakan-bildirim` işlevi gönderir: `yelek` projesinde pg_cron 5 dakikada bir çağırır (`bildirim/supabase`), o projenin tablolarına dokunmaz. Firebase anahtarı işlevin `GUNEBAKAN_FIREBASE` gizli değerindedir. Derleme: `npm run build:bildirim`, çıkan dosya işleve yüklenir. Eski yol olan `bildirim/gonder.ts` (GitHub Actions) yedektir: GitHub 20 dakikalık çizelgeyi saatlerce geciktirdiği için bırakıldı. İkisi aynı `gonderilen` kaydına baktığından bildirim iki kez gitmez. Karar kısmı `src/lib/dispatch.ts`, testlidir.

Yan uygulamaların bağı: `YAN-UYGULAMALAR.md`.

## Akış
Dokunma, `markDay`, model, kayıt. Ardından `_layout.tsx` içindeki `Sync` bildirimleri ve widget'ı tazeler.
Widget'tan işaretlenen gün widget'ın kendi zaman çizelgesinde bekler, uygulama öne gelince `merge` ile alınır.
Açılışta hangi özel ekranın çıkacağına `nextMoment` karar verir: yeni yıl, bitiş, dönüş, pazar.
