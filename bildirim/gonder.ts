import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';

import { dilIle, iki } from '../ortak/dil';
import { run, ttlOf } from './gonderici';

const BASE = 'https://mhrcynk.github.io/gunebakan/';

type Device = { abone: string; dilim: string; dil?: string };
type Doc = { cihazlar?: Record<string, Device> };

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT ?? '')) });
const db = getFirestore();
// Kayıtlara kullanıcı adı, zincir adı gibi kişisel bilgi yazılmaz: depo herkese açık
const log = (text: string) => console.log(text);

/** İmza anahtarı ilk çalışmada üretilir, yalnızca bu görevin okuyabildiği belgede durur */
const signing = async () => {
  const ref = db.doc('sistem/push');
  return db.runTransaction(async (t) => {
    const saved = (await t.get(ref)).data() as { publicKey: string; privateKey: string } | undefined;
    if (saved) return saved;
    const made = webpush.generateVAPIDKeys();
    t.set(ref, made);
    return made;
  });
};

const deviceOf = (d: Doc) => Object.entries(d.cihazlar ?? {});
const main = async () => {
  const key = await signing();
  webpush.setVapidDetails(BASE, key.publicKey, key.privateKey);
  // Elle başlatılan deneme: kayıtlı her cihaza bir bildirim gider, kayda yalnızca sonuç kodu yazılır
  if (process.env.DENEME === 'evet') {
    for (const u of (await db.collection('kullanicilar').get()).docs)
      for (const [, device] of deviceOf(u.data() as Doc)) {
        const code = await webpush.sendNotification(JSON.parse(device.abone), JSON.stringify({ ...dilIle(device.dil, () => ({ title: iki('Deneme bildirimi', 'Test notification'), body: iki('Bunu görüyorsan Günebakan bildirimleri çalışıyor.', 'If you can see this, Günebakan’s notifications work.') })), lang: device.dil ?? 'tr', tag: 'deneme', url: BASE, actions: [] }), { TTL: 3600, urgency: 'high', topic: 'deneme' }).then((r) => r.statusCode, (e: { statusCode?: number }) => e.statusCode ?? 0);
        log(`deneme (${new URL((JSON.parse(device.abone) as { endpoint: string }).endpoint).hostname}): ${code}`);
      }
    return;
  }
  // Asıl gönderici Supabase'dedir, bu yedektir: ikisi aynı kodu çalıştırır, aynı bildirim iki kez gitmez
  const out = await run(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT ?? ''), (sub, body, k, topic) =>
    webpush.sendNotification(sub, body, { TTL: ttlOf(topic), urgency: 'normal', topic, vapidDetails: { subject: BASE, ...k } }).then((r) => r.statusCode, (e: { statusCode?: number }) => e.statusCode ?? 0),
  );
  log(JSON.stringify(out));
};
main().then(() => process.exit(0), (e) => {
  console.error((e as Error).message);
  process.exit(1);
});
