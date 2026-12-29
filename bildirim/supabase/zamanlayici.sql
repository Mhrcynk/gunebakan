-- Supabase'de bir kez çalıştırılır (pg_cron ve pg_net açık olmalı). <PROJE> ve <ANON> yerine projenin adresi ve herkese açık anahtarı yazılır.
select cron.schedule('gunebakan-bildirim', '*/5 * * * *', $$select net.http_post(
  url := 'https://<PROJE>.supabase.co/functions/v1/gunebakan-bildirim',
  headers := '{"Content-Type":"application/json","Authorization":"Bearer <ANON>"}'::jsonb,
  body := '{}'::jsonb,
  timeout_milliseconds := 60000
)$$);
