/** İki, üç ve dört kişinin rastgele hayatı: herkes ortak halkayı ve ortak hedefi aynı görür */
import { type Aim, aimState, aimWeek, firstCounted } from '../aim';
import { DAY, mondayOf, toDay, toISO, WEEK, weeksOfYear } from '../calendar';
import { BLANK, Chain, Goal, withGoal } from '../chains';
import { firstShared, friendLine, groupIn, type GroupDoc, groupLine, metLine, mySide, partsOf, sharedWeeks, sideOf, startsLine, toCelebrate, weeksOf, weeksWith } from '../together';

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const LIVES = Number(process.env.HAYAT ?? 25);
const WHO = ['a', 'b', 'c', 'd'];
const card = (u: string) => ({ ad: { a: 'Can Er', b: 'Elif Demir', c: 'Deniz Kaya', d: 'Mert Aydın' }[u]!, resim: '' });

const live = (seed: number, found: Map<string, { n: number; text: string }>) => {
  const r = rng(seed);
  const pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const upto = (n: number) => Math.floor(r() * (n + 1));
  let today = toDay('2026-12-07') + upto(45) * DAY;
  const log: string[] = [];
  const chains: Record<string, Chain> = {};
  const say = (why: string, more?: unknown) => {
    const old = found.get(why);
    const people = Object.fromEntries(Object.entries(chains).map(([u, c]) => [u, { start: c.start, goal: c.goal, past: c.past, days: Object.keys(c.days).join(' ') }]));
    found.set(why, { n: (old?.n ?? 0) + 1, text: old?.text ?? `${why}\ntohum ${seed}, bugün ${toISO(today)}\n${log.slice(-10).join('\n')}\n${JSON.stringify(more)}\n${JSON.stringify(people)}\n${JSON.stringify({ ...doc, k: Object.fromEntries(Object.entries(doc.k).map(([u, s]) => [u, { gir: s.gir, bas: s.bas }])) })}` });
  };
  const start = (u: string) => {
    const s = pick([today, mondayOf(today) + WEEK, today - upto(60) * DAY, today + upto(20) * DAY]);
    chains[u] = { ...BLANK, id: u, name: 'Kitap', start: toISO(s), goal: (1 + upto(6)) as Goal };
    for (let d = s; d < today; d += DAY) if (r() < 0.6) chains[u].days[toISO(d)] = 1;
  };
  start('a');
  const doc: GroupDoc = { kisiler: ['a'], acan: 'a', bitis: 0, ilk: toISO(mondayOf(today)), k: { a: sideOf(chains.a, card('a'), toISO(mondayOf(today))) } };
  const push = () => { for (const u of doc.kisiler) doc.k[u] = mySide(chains[u], card(u), doc, u); };
  for (let step = 0; step < 90; step++) {
    today += pick([0, 0, 1, 1, 1, 2, r() < 0.05 ? 18 : 1]) * DAY;
    const x = r();
    const u = pick(doc.kisiler);
    const c = chains[u];
    if ((step === 3 || x < 0.04) && doc.kisiler.length < 4) {
      const n = WHO.find((w) => !doc.kisiler.includes(w))!;
      start(n);
      doc.k[n] = sideOf(chains[n], card(n), toISO(mondayOf(today)));
      doc.kisiler.push(n);
      log.push(`${toISO(today)} ${n} katıldı, ${chains[n].start} başlıyor`);
    } else if (x < 0.055 && doc.kisiler.length > 2) {
      doc.kisiler = doc.kisiler.filter((w) => w !== u);
      delete doc.k[u];
      delete chains[u];
      log.push(`${toISO(today)} ${u} ayrıldı`);
    } else if (x < 0.8) {
      const day = today - pick([0, 0, 0, 1, upto(12)]) * DAY;
      if (day >= toDay(c.start)) {
        const days = { ...c.days };
        if (days[toISO(day)]) delete days[toISO(day)];
        else days[toISO(day)] = 1;
        chains[u] = { ...c, days };
        log.push(`${toISO(today)} ${u} ${toISO(day)}`);
      }
    } else if (x < 0.86) chains[u] = withGoal(c, (1 + upto(6)) as Goal, today);
    else if (x < 0.9) {
      const first = Object.keys(c.days).sort()[0];
      chains[u] = { ...c, start: toISO((first ? toDay(first) : today) - upto(20) * DAY) };
      log.push(`${toISO(today)} ${u} başlangıcını ${chains[u].start} yaptı`);
    } else if (x < 0.95) {
      const g = groupIn('k', doc, u)!;
      doc.uc = { id: `u${step}`, ad: 'Tiyatro', n: 1 + upto(7), bas: toISO(firstCounted(c, g, today)) } as Aim;
      log.push(`${toISO(today)} ${u} hedef yazdı: ${doc.uc.n} halka, ${doc.uc.bas}`);
    }
    push();
    const view = Object.fromEntries(doc.kisiler.map((w) => [w, { c: chains[w], g: groupIn('k', doc, w)! }]));
    const same = (why: string, f: (v: { c: Chain; g: ReturnType<typeof groupIn> & object }) => unknown) => {
      const all = doc.kisiler.map((w) => JSON.stringify(f(view[w])));
      if (new Set(all).size > 1) say(why, Object.fromEntries(doc.kisiler.map((w, i) => [w, all[i]])));
    };
    const week = mondayOf(today);
    if (doc.kisiler.length > 1) {
      same('ortak ilk hafta farklı', ({ c, g }) => firstShared(c, g));
      same('birlikte kapanan haftalar farklı', ({ c, g }) => sharedWeeks(c, g, today).map(toISO));
      same('birlikte geçen haftalar farklı', ({ c, g }) => weeksOf(c, g, today).length);
      same('ortak hedef farklı', ({ c, g }) => { const s = aimState(c, g, today); return s && [s.done, s.left, s.kind, toISO(aimWeek(s.aim, c, g, today))]; });
      same('başlama cümlesi farklı', ({ c, g }) => startsLine(c, g, week));
      const { c, g } = view[doc.kisiler[0]];
      const parts = partsOf(c, card(doc.kisiler[0]), g, week, today);
      const lines = [groupLine(parts, today), groupLine(parts, null), metLine(parts, week, today), metLine(parts, week, today, true), startsLine(c, g, week), ...g.mates.map((m) => friendLine(m.chain, week, today))];
      if (lines.some((l) => /undefined|NaN|-\d/.test(l))) say('bozuk cümle', lines);
      const s = aimState(c, g, today);
      if (s?.kind === 'going') {
        const w = aimWeek(s.aim, c, g, today);
        if (w < week) say('ortak ucu geçmişte', toISO(w));
        const first = firstShared(c, g);
        if (first !== undefined && first > week && w < first + (s.left - 1) * WEEK) say('uç, ortak halkalardan önce', { w: toISO(w), left: s.left, first: toISO(first) });
      }
      for (const w of doc.kisiler) {
        const v = view[w];
        for (const y of [2026, 2027]) {
          const ring = weeksOfYear(y);
          // Kendi başladığı ve yanında ilk kişinin olduğu hafta
          const from = v.g.mates.length ? Math.max(v.g.since, mondayOf(toDay(v.c.start)), Math.min(...v.g.mates.map((m) => m.since))) : undefined;
          const seen = weeksWith(v.c, v.g, ring);
          if (from !== undefined && !!seen !== from <= ring[ring.length - 1]) say('yılın sayfasındaki arkadaş yanlış', { w, y, from: toISO(from), seen: seen?.mates.map((m) => [m.uid, toISO(m.since)]) });
        }
        const t = toCelebrate(v.c, v.g, today);
        if (t !== null && !partsOf(v.c, card(w), v.g, t).every((p) => p.q >= 1)) say('kapanmayan hafta kutlanır', toISO(t));
      }
    }
  }
};
test(`${LIVES} rastgele birlikte hayat`, () => {
  const found = new Map<string, { n: number; text: string }>();
  for (let seed = 1; seed <= LIVES; seed++) live(seed, found);
  if (found.size) throw new Error([...found.values()].map((f) => `[${f.n}] ${f.text}`).join('\n\n========\n'));
});
