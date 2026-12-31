/**
 * Bildirim göndericisinin gövdesi. Zamanlayıcı birkaç dakikada bir çağırır, saati gelmiş bildirimleri gönderir.
 * Firestore'a REST ile bağlanır; ağ ve gönderim dışarıdan verilir, böylece denenebilir.
 * Kayda (log) kişi, zincir adı ya da adres yazılmaz.
 */
import { dilIle } from '../ortak/dil';
import { Account, due, keyOf, payloadOf, stale } from '../src/lib/dispatch';
import { goneCalls, isQuiet, newsFor, newsPayload, topicOf } from '../src/lib/friendNews';
import { hardHour } from '../src/lib/hardHour';
import type { Bond, GroupDoc } from '../src/lib/together';

export type ServiceAccount = { project_id: string; client_email: string; private_key: string };
export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };
/** dil: o cihazda seçilen dil, eski kayıtta yoktur ve Türkçedir */
type Device = { abone: string; dilim?: string; dil?: string };
type Doc = Account & { cihazlar?: Record<string, Device>; anahtar?: string; gecer?: unknown };
type Push = (sub: Subscription, body: string, key: { publicKey: string; privateKey: string }, topic: string) => Promise<number>;

/** Zor saat haberi bir saatten, hatırlatma 3 saatten sonra anlamını yitirir, arkadaş haberi kapalı telefonu bir gün bekler */
export const ttlOf = (topic: string) => (topic === 'zor' ? 1 : topic.startsWith('daily') || topic === 'summary' ? 3 : topic.startsWith('u-') ? 10 : 24) * 3600;
const BASE = 'https://mhrcynk.github.io/gunebakan/';
const b64 = (x: ArrayBuffer | string) => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const tokenFor = async (sa: ServiceAccount, http: typeof fetch) => {
  const now = Math.floor(Date.now() / 1000);
  const head = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))}`;
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sign = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head));
  const r = await http('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${b64(sign)}` }) });
  if (!r.ok) throw new Error(`anahtar kabul edilmedi: ${r.status}`);
  return ((await r.json()) as { access_token: string }).access_token;
};

type Value = Record<string, unknown>;
type Fields = Record<string, Value>;
export const decode = (v: Value): unknown => {
  if ('mapValue' in v) return decodeAll(((v.mapValue as { fields?: Fields }).fields ?? {}));
  if ('arrayValue' in v) return ((v.arrayValue as { values?: Value[] }).values ?? []).map(decode);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('nullValue' in v) return null;
  return Object.values(v)[0];
};
const decodeAll = (f: Fields) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));
const path = (...keys: string[]) => keys.map((k) => (/^[A-Za-z_]\w*$/.test(k) ? k : `\`${k.replace(/([\\`])/g, '\\$1')}\``)).join('.');

/** Kullanıcının duvar saati, UTC'ymiş gibi. Kurallar yerel saatle çalışır, süreç ise UTC'dedir. */
export const wallClock = (now: Date, zone: string) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(now).map((x) => [x.type, Number(x.value)]));
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second));
};

export const run = async (sa: ServiceAccount, push: Push, now = new Date(), http: typeof fetch = fetch) => {
  if (now.getTimezoneOffset() !== 0) throw new Error('süreç UTC diliminde çalışmalı');
  const token = await tokenFor(sa, http);
  const root = `projects/${sa.project_id}/databases/(default)/documents`;
  const api = async (url: string, body?: unknown) => {
    const r = await http(`https://firestore.googleapis.com/v1/${url}`, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : null) });
    if (!r.ok) throw Object.assign(new Error(`Firestore ${r.status}`), { status: r.status });
    return r.json() as Promise<Record<string, unknown>>;
  };
  /** Boş (undefined) değer alanı siler. Belge bu arada değiştiyse yazılmaz, sıradaki turda yeniden bakılır. */
  const write = async (name: string, change: Record<string, string | undefined>[], keys: string[][], updateTime?: string) => {
    const fields: Fields = {};
    keys.forEach((k, i) => {
      const v = Object.values(change[i])[0];
      if (v === undefined) return;
      let at = fields;
      k.slice(0, -1).forEach((x) => (at = ((at[x] ??= { mapValue: { fields: {} } }).mapValue as { fields: Fields }).fields));
      at[k[k.length - 1]] = { stringValue: v };
    });
    await api(`${root}:commit`, { writes: [{ update: { name, fields }, updateMask: { fieldPaths: keys.map((k) => path(...k)) }, currentDocument: updateTime ? { updateTime } : { exists: true } }] });
  };

  const key = decodeAll(((await api(`${root}/sistem/push`)).fields ?? {}) as Fields) as { publicKey: string; privateKey: string };
  /** Bütün koleksiyon, belge adına göre. Yalnızca haber alacak biri varsa okunur */
  const readAll = async <T,>(name: string): Promise<Record<string, T>> => {
    const all: Record<string, T> = {};
    let next = '';
    do {
      const list = await api(`${root}/${name}?pageSize=300${next && `&pageToken=${encodeURIComponent(next)}`}`);
      next = (list.nextPageToken as string) ?? '';
      for (const x of (list.documents ?? []) as { name: string; fields?: Fields }[]) all[x.name.split('/').pop()!] = decodeAll(x.fields ?? {}) as T;
    } while (next);
    return all;
  };
  let shared: Promise<[Record<string, Bond>, Record<string, GroupDoc>]> | null = null;
  const friendsNow = () => (shared ??= Promise.all([readAll<Bond>('arkadaslik'), readAll<GroupDoc>('birlikte')]));
  const out = { hesap: 0, cihaz: 0, gonderildi: 0, olmadi: 0, silinen: 0 };
  let page = '';
  do {
    const list = await api(`${root}/kullanicilar?pageSize=100${page && `&pageToken=${encodeURIComponent(page)}`}`);
    page = (list.nextPageToken as string) ?? '';
    for (const u of (list.documents ?? []) as { name: string; fields?: Fields; updateTime: string }[]) {
      out.hesap++;
      const d = decodeAll(u.fields ?? {}) as Doc;
      try {
        // Silinirken dili yazılmış cihazdan artakalan parça atlanır
        const devices = Object.entries(d.cihazlar ?? {}).filter(([, x]) => !!x?.abone);
        const wall = wallClock(now, devices[0]?.[1].dilim || 'Europe/Istanbul');
        out.cihaz += devices.length;
        const old = stale(d, now);
        const friends = devices.length && d.notify?.friends !== false && !isQuiet(wall) ? await friendsNow() : null;
        const uid = u.name.split('/').pop()!;
        if (friends) old.push(...goneCalls(uid, d, friends[1]).filter((k) => !old.includes(k)));
        /** Gönderilecekler verilen dilde. Anahtar ve sıra dile bağlı değildir, her bildirim bir kez kaydedilir */
        const inLang = (dil?: string) =>
          dilIle(dil, () => {
            const hard = hardHour(d.gecer, d.gonderilen, wall, BASE);
            return [
              ...due(d, wall, 0).map((r) => ({ key: keyOf(r), topic: r.aim ? topicOf(keyOf(r)) : r.slot === 'daily' ? keyOf(r).slice(11) : (r.slot as string), body: payloadOf(r, BASE, d.yan) as object })),
              ...(hard ? [hard] : []),
              ...(friends ? newsFor(uid, d, friends[0], friends[1], wall).map((n) => ({ key: n.key, topic: topicOf(n.key), body: newsPayload(n, BASE) })) : []),
            ];
          });
        const ready = devices.length ? inLang() : [];
        const english = devices.some(([, x]) => x.dil === 'en') ? inLang('en') : [];
        const keys = [...ready.map((r) => ['gonderilen', r.key]), ...old.map((k) => ['gonderilen', k]), ...(d.anahtar === key.publicKey ? [] : [['anahtar']])];
        if (!keys.length) continue;
        // Önce yazılır: tur yarıda kalırsa ya da iki tur çakışırsa aynı bildirim iki kez gitmesin
        await write(u.name, keys.map((k, i) => ({ v: k[0] === 'anahtar' ? key.publicKey : i < ready.length ? now.toISOString() : undefined })), keys, u.updateTime);
        for (const [i, r] of ready.entries())
          for (const [id, device] of devices) {
            const code = await push(JSON.parse(device.abone), JSON.stringify((device.dil === 'en' ? english[i] : r).body), key, r.topic).catch(() => 0);
            if (code >= 200 && code < 300) out.gonderildi++;
            else out.olmadi++;
            // Abonelik artık yok: cihaz kaydı silinir
            if (code === 404 || code === 410) {
              await write(u.name, [{ v: undefined }], [['cihazlar', id]]);
              out.silinen++;
            }
          }
      } catch (e) {
        // Belge bu arada değişti: sıradaki turda yeniden bakılır
        if (![400, 409, 412].includes((e as { status?: number }).status ?? 0)) throw e;
        out.olmadi++;
      }
    }
  } while (page);
  return out;
};
