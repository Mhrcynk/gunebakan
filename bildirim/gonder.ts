import { cert, initializeApp } from 'firebase-admin/app';
import { DocumentReference, FieldValue, getFirestore } from 'firebase-admin/firestore';
import * as webpush from 'web-push';

import { localToday, mondayOf, toDay, toISO } from '../src/lib/calendar';
import { countIn, goalOf } from '../src/lib/chains';
import { Account, chainsOf, due, keyOf, payloadOf, stale } from '../src/lib/dispatch';

/** GitHub Actions 20 dakikada bir çalıştırır. Sırası gelene kadar bekler, tam saatinde gönderir. */
const AHEAD = 20 * 60_000;
const BASE = 'https://mhrcynk.github.io/zincir/';

type Device = { abone: string; dilim: string };
type Doc = Account & { cihazlar?: Record<string, Device>; anahtar?: string };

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
const inZone = <T,>(zone: string, run: () => T): T => {
  process.env.TZ = zone;
  return run();
};
const zoneOf = (d: Doc) => deviceOf(d)[0]?.[1].dilim || 'Europe/Istanbul';

const deliver = async (ref: DocumentReference) => {
  const d = (await ref.get()).data() as Doc | undefined;
  if (!d) return;
  const now = new Date();
  for (const r of inZone(zoneOf(d), () => due(d, now, 0))) {
    // Önce yazılır: görev yarıda kalırsa aynı bildirim iki kez gitmesin
    await ref.update({ [`gonderilen.${keyOf(r)}`]: now.toISOString() });
    for (const [id, device] of deviceOf(d)) {
      try {
        await webpush.sendNotification(JSON.parse(device.abone), JSON.stringify(payloadOf(r, BASE, d.yan)), { TTL: 3 * 3600, urgency: 'normal', topic: r.slot });
        log(`gönderildi: ${r.kind}`);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        log(`gönderilemedi: ${code ?? 'bilinmiyor'}`);
        if (code === 404 || code === 410) await ref.update({ [`cihazlar.${id}`]: FieldValue.delete() });
      }
    }
  }
};

const main = async () => {
  const key = await signing();
  webpush.setVapidDetails(BASE, key.publicKey, key.privateKey);
  const users = await db.collection('kullanicilar').get();
  const queue: { at: number; ref: DocumentReference }[] = [];
  let devices = 0;
  let next = 0;
  let sent = 0;
  for (const u of users.docs) {
    const d = u.data() as Doc;
    const now = new Date();
    if (d.anahtar !== key.publicKey) await u.ref.update({ anahtar: key.publicKey });
    sent += Object.keys(d.gonderilen ?? {}).length;
    if (!deviceOf(d).length) continue;
    devices += deviceOf(d).length;
    next += inZone(zoneOf(d), () => due(d, now, 86_400_000)).length;
    inZone(zoneOf(d), () => {
      const today = localToday(now);
      const live = chainsOf(d).filter((c) => !c.archived);
      const on = live.filter((c) => toDay(c.start) <= today);
      const first = due(d, now, 14 * 86_400_000)[0];
      const hours = first ? Math.round((first.at.getTime() - now.getTime()) / 3_600_000) : null;
      log(`cihazlı hesap: ${live.length} zincir, ${on.length} başlamış, ${on.filter((c) => c.days[toISO(today)]).length} bugün işaretli, ${on.filter((c) => countIn(c, mondayOf(today)) >= goalOf(c, mondayOf(today))).length} bu hafta tamam, günlük ${d.notify?.daily === false ? 'kapalı' : 'açık'}, özet ${d.notify?.weekly === false ? 'kapalı' : 'açık'}, ilk bildirim ${hours === null ? 'yok' : `${hours} saat sonra`}`);
    });
    const old = stale(d, now);
    if (old.length) await u.ref.update(Object.fromEntries(old.map((k) => [`gonderilen.${k}`, FieldValue.delete()])));
    inZone(zoneOf(d), () => due(d, now, AHEAD)).forEach((r) => queue.push({ at: r.at.getTime(), ref: u.ref }));
  }
  // Yalnızca sayılar: bildirim gelmiyorsa cihaz mı kayıtlı değil, sıra mı boş, buradan anlaşılır
  log(`${users.size} hesap, ${devices} cihaz, ${queue.length} bildirim sırada, 24 saatte ${next}, son 40 günde ${sent}`);
  for (const q of queue.sort((a, b) => a.at - b.at)) {
    const wait = q.at - Date.now();
    if (wait > 0) await new Promise((ok) => setTimeout(ok, wait + 500));
    // Beklerken işaretlendiyse yeniden hesaplanınca listeden düşer
    await deliver(q.ref);
  }
};
main().then(() => process.exit(0), (e) => {
  console.error((e as Error).message);
  process.exit(1);
});
