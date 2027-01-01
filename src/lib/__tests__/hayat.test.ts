/** Rastgele yaşanan hayatlar: ne yapılırsa yapılsın aynı bilgi her yerde aynı kalır, hiçbir gün kaybolmaz */
import { type AppState, emptyState, reduce, restore } from '@/state/model';
import { aimState, aimWeek, firstCounted } from '../aim';
import { makeBackup, mergeChains, readBackup } from '../backup';
import { DAY, Day, mondayOf, toDay, toISO, WEEK, weekday } from '../calendar';
import { aheadOf, allPages, Chain, closedCount, countIn, dayOrder, dayParts, endOf, freeDays, Goal, goalOf, isClosed, isFinished, isLive, isWaiting, livedIn, MAX_WEEKS, firstWeek, mustParts, nextMoment, nextNudge, pageYear, raysOf, ringsOf, slips, startFor, startLimits, statusText, totalOf, weekChains, weekLine, weeksIn, withReturn, yearAt, yearsOf } from '../chains';
import { diff, fromTree, toTree } from '../cloudDoc';
import { planAll } from '../reminders';
import { widgetTimeline } from '../widgetData';
import { chainsIn, paperYears } from '../yearPage';

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const NAMES = ['10 sayfa kitap', '30 dakika yürüyüş', 'Şeker', 'İngilizce', '2 saat telefon', 'Her akşam yatmadan önce 20 sayfa kitap'];
const LIVES = Number(process.env.HAYAT ?? 4);

const check = (saved: AppState, today: Day, say: (why: string, c?: Chain, more?: unknown) => void) => {
  const now = new Date(new Date(today).getUTCFullYear(), new Date(today).getUTCMonth(), new Date(today).getUTCDate(), 12);
  const week = mondayOf(today);
  // Ekranlar dönüş halkasını daha işaretlenmeden gösterir (store.tsx)
  let s: AppState = { ...saved, chains: saved.chains.map((c) => withReturn(c, today)) };
  for (const c of saved.chains) {
    const back = Object.keys(c.donus ?? {}).sort().map(toDay);
    if (back.some((w) => !countIn(c, w) || c.donus![toISO(w)] < 2)) say('dönüş halkası boş haftada', c);
    if (back.some((w, i) => i > 0 && w - back[i - 1] < 4 * WEEK)) say('dönüş halkası sık', c);
  }
  for (const c of s.chains) {
    const marks = Object.keys(c.days);
    const years = yearsOf(c, today);
    // Hiçbir gün hiçbir yılın dışında kalmaz ve iki kez sayılmaz
    const sum = years.reduce((n, y) => n + totalOf(c, y).days, 0);
    if (sum !== marks.length) say('gün toplamı yılların toplamı değil', c, { sum, marks: marks.length, years });
    if (marks.some((k) => toDay(k) < toDay(c.start))) say('başlangıçtan önce işaret', c);
    if (marks.some((k) => toDay(k) >= endOf(c))) say('bitişten sonra işaret', c);
    if (marks.some((k) => toDay(k) > today)) say('gelecekte işaret', c);
    const lived = years.flatMap((y) => weeksIn(c, y)).filter((w) => livedIn(c, w));
    if (new Set(lived).size !== lived.length) say('hafta iki yılda', c);
    const closed = years.reduce((n, y) => n + closedCount(c, y), 0);
    const real = [...new Set(marks.map((k) => mondayOf(toDay(k))))].filter((w) => isClosed(c, w)).length;
    if (closed !== real) say('kapanan halka yıllara dağılırken değişti', c, { closed, real });
    for (const y of years) {
      const r = raysOf(c, y);
      if (r.n > r.total || r.total < 1) say('ışın toplamı aşıyor', c, { y, ...r });
    }
    // Defter
    if (allPages(c).some((p) => !years.includes(c.weeks ? years[0] : pageYear(c, p.week)))) say('cümle gezilmeyen yılda', c);
    // Bu haftanın sayısı her cümlede aynı
    if (isLive(c, today) && !isWaiting(c, today)) {
      const n = countIn(c, week);
      const goal = goalOf(c, week);
      const a = statusText(c, week, today);
      const b = weekLine(c, week, today);
      if (goal < 1) say('hedef sıfır', c);
      if ((n >= goal) !== /kapandı|tamam/i.test(a) || (n >= goal) !== /kapandı|Haftanın her günü/i.test(b)) say('kapandı bilgisi farklı', c, { a, b, n, goal });
      const left = /(\d+) kaldı/;
      if (left.test(a) && left.test(b) && a.match(left)![1] !== b.match(left)![1]) say('kalan gün farklı', c, { a, b });
      if (n < goal && !slips(c, week, today) && goal - n > freeDays(c, week, today)) say('söz tutulamaz', c);
      if (/yarım/.test(a) !== slips(c, week, today)) say('yarım kalma bilgisi farklı', c, { a, b });
      const to = aheadOf(c, today);
      if (to.total.days < to.done.days) say('varılacak yer geride', c);
      const span = c.weeks ? ringsOf(c, 0) : weeksIn(c, yearAt(c, today));
      if (to.total.days > span.length * 7) say('varılacak yer takvime sığmıyor', c, to.total);
    }
    // Zincirin ucu
    const t = aimState(c, null, today);
    if (t) {
      if (t.done + t.left !== t.aim.n || t.left < 0) say('ucun sayısı tutmuyor', c, t);
      const w = aimWeek(t.aim, c, null, today);
      if (w !== mondayOf(w)) say('ucun haftası pazartesi değil', c);
      if (t.kind === 'going' && !c.archived && isLive(c, today)) {
        if (w < week) say('ucu geçmişte', c, { w: toISO(w), t });
        const from = Math.max(firstCounted(c, null, today), toDay(t.aim.bas));
        const rings = Math.round((w - from) / WEEK) + 1;
        if (rings !== t.left && rings !== t.left + 1) say('uca kalan halka çizimle tutmuyor', c, { rings, left: t.left });
      }
    }
    for (const w of [firstWeek(c) - WEEK, firstWeek(c), week, week + WEEK]) if (/undefined|NaN|Infinity|-\d/.test(`${statusText(c, w, today)} ${weekLine(c, week, today)}`)) say('bozuk cümle', c, statusText(c, w, today));
  }
  // Hatırlatma yalnızca süren ve o gün açık olan zincire gider
  for (const r of planAll(s.chains, now, today)) {
    if (/undefined|NaN|Infinity/.test(r.title + r.body)) say('bozuk bildirim', undefined, r);
    const c = s.chains.find((x) => x.id === r.chainId);
    if (r.slot === 'daily' && c && (c.archived || toDay(c.start) > toDay(r.day) || endOf(c) <= toDay(r.day) || isClosed(c, mondayOf(toDay(r.day))))) say('olmayacak hatırlatma', c, r);
  }
  for (const { day, props } of widgetTimeline(s.chains, today)) for (const r of props.rings) {
    const c = withReturn(s.chains.find((x) => x.id === r.id)!, day);
    if (r.n !== countIn(c, mondayOf(day)) || r.goal !== goalOf(c, mondayOf(day))) say('ana ekran kutusu farklı', c, r);
  }
  const m = nextMoment(s.chains, s.seen, today);
  if (m?.kind === 'finish' && !isFinished(s.chains.find((c) => c.id === m.id)!, today)) say('bitmeyene bitti denir');
  const g = nextNudge(s.chains, s.seen, now, today);
  if (g && g.kind !== 'week' && !isLive(s.chains.find((c) => c.id === g.id)!, today)) say('bitene kart çıkar');
  if (g?.kind === 'week' && (!weekChains(s.chains, g.week).length || g.week > week)) say('boş haftaya özet çıkar', undefined, toISO(g.week));
  // Bugün'deki sıra hiçbir zinciri kaybetmez ve ikilemez
  const on = s.chains.filter((c) => isLive(c, today));
  if (dayOrder(on, today).map((c) => c.id).sort().join() !== on.map((c) => c.id).sort().join()) say('Bugün’deki sıra zincir kaybetti');
  const must = mustParts(s.chains, today).left;
  if (must.some((c) => !dayParts(s.chains, today).left.includes(c))) say('şart olan iş günün işlerinde yok');
  // Yıl sayfası: işareti olan her zincir bir yılında görünür
  const py = paperYears(s.chains, today);
  for (const c of s.chains) if ((!c.archived || yearsOf(c, today).some((y) => closedCount(c, y))) && !py.some((y) => chainsIn(s.chains, y, today).includes(c))) say('zincir yıl sayfasında yok', c);
  // Kayıt: hesap, cihaz ve yedek aynı şeyi geri verir
  s = saved;
  const cloud = fromTree(toTree(s), s, today);
  // Yılın adı, başlangıç yılın son haftasına alınınca açılışta yerine taşınır
  const only = (x: AppState) => ({ chains: toTree({ ...x, chains: x.chains.map((c) => ({ ...c, titles: {} })) }).chains ?? {} });
  if (diff(only(s), only(cloud))) say('hesaptan dönen kayıt farklı', undefined, diff(only(s), only(cloud)));
  if (cloud.chains.map((c) => c.id).join() !== s.chains.map((c) => c.id).join()) say('hesaptan dönen sıra farklı');
  const disk = restore(JSON.stringify(s), today);
  if (diff(only(s), only(disk)) || diff(only(disk), only(s))) say('cihazdan dönen kayıt farklı', undefined, diff(only(s), only(disk)));
  const file = readBackup(JSON.stringify(makeBackup(s.chains, {}, today)))!;
  if (JSON.stringify(mergeChains(s.chains, file.zincirler)) !== JSON.stringify(s.chains)) say('kendi yedeği kaydı değiştirdi');
};

/** Ekranların izin verdiği işlemler */
const live = (seed: number, found: Map<string, { n: number; text: string }>) => {
  const r = rng(seed);
  const pick = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const upto = (n: number) => Math.floor(r() * (n + 1));
  let today = toDay('2026-12-14') + upto(40) * DAY;
  let s = emptyState(today);
  const log: string[] = [];
  const say = (why: string, c?: Chain, more?: unknown) => {
    const old = found.get(why);
    found.set(why, { n: (old?.n ?? 0) + 1, text: old?.text ?? `${why}\ntohum ${seed}, bugün ${toISO(today)}\n${log.slice(-14).join('\n')}\n${JSON.stringify(c)?.slice(0, 700)}\n${JSON.stringify(more)}` });
  };
  const act = (a: Parameters<typeof reduce>[1]) => { log.push(`${toISO(today)} ${JSON.stringify(a).slice(0, 150)}`); s = reduce(s, a); };
  let id = 0;
  const add = () => {
    const weeks = pick([null, null, null, 1, 4, 4 + upto(20)]);
    const lim = startLimits(today, weeks);
    const start = pick([startFor(today, weeks), startFor(today, weeks), today, mondayOf(today) + WEEK, Math.max(lim.min, today - upto(80) * DAY), Math.min(lim.max, today + upto(80) * DAY)]);
    act({ type: 'add', id: `z${String(++id).padStart(3, '0')}`, today, draft: { name: pick(NAMES), quit: r() < 0.3, time: pick(['20:00', '08:40', '23:59']), why: '', title: r() < 0.2 ? 'Yılım' : '', goal: (1 + upto(6)) as Goal, weeks, start } });
  };
  add();
  for (let step = 0; step < 170; step++) {
    today += pick([0, 0, 1, 1, 1, 1, 2, 3, r() < 0.06 ? 25 : 1]) * DAY;
    // Açılışta sorulanlar
    for (let k = 0; k < 6; k++) {
      const m = nextMoment(s.chains, s.seen, today);
      if (!m) break;
      if (m.kind === 'newYear') {
        const year = Math.max(...s.chains.filter((c) => !c.weeks && !c.archived).map((c) => yearAt(c, today)));
        act({ type: 'newYear', year, keep: s.chains.filter(() => r() < 0.8).map((c) => c.id), title: r() < 0.3 ? 'Yeni' : '' });
      } else {
        const c = s.chains.find((x) => x.id === m.id)!;
        const passed = Math.max(c.weeks!, Math.round((mondayOf(today) - firstWeek(c)) / WEEK));
        const more = c.weeks === 1 ? 4 : c.weeks!;
        if (r() < 0.4 && passed + more <= MAX_WEEKS) act({ type: 'extend', id: c.id, weeks: passed + more });
        else if (r() < 0.5) act({ type: 'extend', id: c.id, weeks: null });
        else act({ type: 'archive', id: c.id });
      }
      if (k === 5) say('açılış soruları bitmiyor');
    }
    const c = s.chains.length ? pick(s.chains) : null;
    const x = r();
    if (!c || (x < 0.05 && s.chains.length < 6)) add();
    else if (x < 0.62) {
      // Yuvarlağa dokunma: bugün, dün ya da haftanın geçen günü
      if (c.archived) continue;
      const day = today - pick([0, 0, 0, 1, upto(weekday(today)), upto(30)]) * DAY;
      if (day < toDay(c.start) || day >= endOf(c)) continue;
      act({ type: 'mark', id: c.id, day: toISO(day), mark: c.days[toISO(day)] ? null : 1, today });
    } else if (x < 0.67) act({ type: 'goal', id: c.id, goal: (1 + upto(6)) as Goal, today });
    else if (x < 0.72) {
      const first = Object.keys(c.days).sort()[0];
      const lim = startLimits(today, c.weeks);
      const min = Math.min(lim.min, toDay(c.start));
      const max = first ? Math.max(toDay(first), toDay(c.start)) : lim.max;
      act({ type: 'update', id: c.id, patch: { start: toISO(min + upto(Math.round((max - min) / DAY)) * DAY) } });
    } else if (x < 0.75) act({ type: 'archive', id: c.id });
    else if (x < 0.79) { if (c.archived && endOf(c) > mondayOf(today)) act({ type: 'extend', id: c.id, weeks: c.weeks }); }
    else if (x < 0.81) act({ type: 'remove', id: c.id });
    else if (x < 0.86) { const w = pick(ringsOf(c, yearAt(c, today)).filter((k) => k <= today && livedIn(c, k) && isClosed(c, k)).slice(-3)); if (w !== undefined) act({ type: 'line', id: c.id, week: toISO(w), text: pick(['Güzeldi', '']) }); }
    else if (x < 0.89) { if (c.days[toISO(today)]) act({ type: 'next', id: c.id, day: toISO(today), text: pick(['Erken kalk', '']) }); }
    else if (x < 0.94) { if (!c.archived && c.weeks !== 1) act({ type: 'aim', id: c.id, aim: r() < 0.2 ? null : { id: `u${step}`, ad: 'Sinema', n: 1 + upto(9), bas: toISO(firstCounted(c, null, today)) } }); }
    else act({ type: 'order', ids: s.chains.filter((k) => isLive(k, today)).map((k) => k.id).sort(() => r() - 0.5) });
    check(s, today, say);
  }
};
test(`${LIVES} rastgele hayat`, () => {
  const found = new Map<string, { n: number; text: string }>();
  for (let seed = 1; seed <= LIVES; seed++) live(seed, found);
  if (found.size) throw new Error([...found.values()].map((f) => `[${f.n}] ${f.text}`).join('\n\n========\n'));
});
