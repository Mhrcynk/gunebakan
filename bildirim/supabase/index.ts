// Supabase Edge Function. Zamanlayıcı (pg_cron) çağırır. Derleme: npm run build (bildirim klasöründe)
import * as webpush from 'npm:web-push@4.0.0';

import { run, ttlOf } from '../gonderici';

declare const Deno: { env: { get: (k: string) => string | undefined }; serve: (h: () => Promise<Response>) => void };

Deno.serve(async () => {
  const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const raw = Deno.env.get('GUNEBAKAN_FIREBASE');
  if (!raw) return json({ hata: 'GUNEBAKAN_FIREBASE eklenmemiş' }, 503);
  try {
    const out = await run(JSON.parse(raw), async (sub, body, key, topic) => {
      const q = webpush.generateRequestDetails(sub, body, { TTL: ttlOf(topic), urgency: 'normal', topic, vapidDetails: { subject: 'https://mhrcynk.github.io/gunebakan/', ...key } });
      return (await fetch(q.endpoint, { method: 'POST', headers: q.headers, body: q.body })).status;
    });
    console.log(JSON.stringify(out));
    return json(out);
  } catch (e) {
    console.error((e as Error).message);
    return json({ hata: (e as Error).message }, 500);
  }
});
