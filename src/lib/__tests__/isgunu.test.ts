/** İş günü zinciri: hafta sonu, resmi tatil ve izin. Halka, hatırlatma, birlikte, yan uygulama ve eski sürümle aynı hesap */
import { haftaHedefi, izinle, istenir, zincirBilgisi } from '../../../ortak/bag';
import { emptyState, reduce, restore, type Action, type AppState } from '../../state/model';
import { pending, reduceSynced, type Synced } from '../../state/sync';
import { aimState, aimWeek } from '../aim';
import { bandsOf } from '../bands';
import { makeBackup, readBackup } from '../backup';
import { DAY, toDay, toISO, WEEK, weekday, weeksOfYear } from '../calendar';
import { type Chain, closesOn, countIn, daysIn, freeDays, goalOf, goalText, isAway, isClosed, nextNudge, nightAsk, raysOf, restsIn, statusText, weekLine } from '../chains';
import { apply, diff, ownPart, toTree, type Tree } from '../cloudDoc';
import { due } from '../dispatch';
import { planReminders, planSummaries } from '../reminders';
import { allows } from '../testing/rules';
import { chainOf, friendLine, groupIn, groupSay, isResting, mySide, onlyWork, partsOf, sharedWeeks, sideOf, toCelebrate, type GroupDoc } from '../together';
import { widgetTimeline } from '../widgetData';
import { addLeave, ALWAYS, backOn, dropLeave, holidayOf, holidaysOf, isWork, leaveAsk, leavesOf, type Leave, offOf, setWorking, showsLeave, withWork, workdaysIn } from '../workdays';

const { readFileSync } = jest.requireActual('fs') as { readFileSync: (f: string, e: 'utf8') => string };
const D = toDay;
const leave = (from: string, to = from): Leave => addLeave({}, D(from), D(to));
const chain = (over: Partial<Chain> = {}): Chain => ({ id: 'a', name: 'Güne plan yap', time: '08:30', why: '', titles: {}, goal: 5, start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, is: { [ALWAYS]: 1 }, izin: {}, ...over });
const on = (...days: string[]) => Object.fromEntries(days.map((d) => [d, 1])) as Chain['days'];
/** O haftanın pazartesisinden başlayarak n gün */
const from = (monday: string, n: number) => on(...Array.from({ length: n }, (_, i) => toISO(D(monday) + i * DAY)));

describe('resmi tatiller', () => {
  test('2027 listesi, hafta içine düşen on gün', () => {
    const l = holidaysOf(2027);
    expect(l.map((h) => `${h.name} ${toISO(h.from).slice(5)} ${toISO(h.to).slice(5)}`)).toEqual([
      'Yılbaşı 01-01 01-01', 'Ramazan Bayramı 03-09 03-11', 'Çocuk Bayramı 04-23 04-23', 'Emek Günü 05-01 05-01', 'Kurban Bayramı 05-16 05-19', 'Demokrasi Günü 07-15 07-15', 'Zafer Bayramı 08-30 08-30', 'Cumhuriyet Bayramı 10-29 10-29',
    ]);
    // Yılbaşı cuma, zincir yılı 4 Ocak'ta başlar
    expect(l.reduce((n, h) => n + h.n, 0)).toBe(11);
  });
  test('2033 yılında iki Ramazan Bayramı vardır, her bayram üç ya da dört gündür', () => {
    expect(holidaysOf(2033).filter((h) => h.name === 'Ramazan Bayramı').map((h) => toISO(h.from))).toEqual(['2033-01-02', '2033-12-23']);
    for (let y = 2027; y <= 2035; y++) {
      const feast = holidaysOf(y).filter((h) => /Ramazan|Kurban/.test(h.name));
      expect([y, feast.every((h) => (h.to - h.from) / DAY + 1 === (h.name[0] === 'R' ? 3 : 4))]).toEqual([y, true]);
    }
  });
  test('arife ve 28 Ekim iş günüdür', () => {
    expect(['2027-03-08', '2027-10-28', '2028-02-25'].map((d) => holidayOf(D(d)))).toEqual([null, null, null]);
  });
});

describe('halka', () => {
  test('tatil olan haftada kısalır: 2027 yılında 52 halka, 250 iş günü', () => {
    const c = chain();
    const goals = weeksOfYear(2027).map((w) => [toISO(w), goalOf(c, w)] as const);
    expect(goals.length).toBe(52);
    expect(goals.reduce((n, [, g]) => n + g, 0)).toBe(250);
    expect(goals.filter(([, g]) => g < 5)).toEqual([['2027-03-08', 2], ['2027-04-19', 4], ['2027-05-17', 2], ['2027-07-12', 4], ['2027-08-30', 4], ['2027-10-25', 4]]);
  });
  test('haftada üç gün seçildiyse üç iş günü varken yine üçtür', () => {
    expect(['2027-07-12', '2027-03-08'].map((w) => goalOf(chain({ goal: 3 }), D(w)))).toEqual([3, 2]);
  });
  test('kısalan hafta kalan iş günüyle kapanır, sonradan girilen izin kapanmış halkayı açmaz', () => {
    const w = D('2027-05-17');
    expect([isClosed(chain({ days: on('2027-05-20') }), w), isClosed(chain({ days: on('2027-05-20', '2027-05-21') }), w)]).toEqual([false, true]);
    expect(closesOn(chain({ days: on('2027-05-20', '2027-05-21') }), D('2027-05-21'))).toBe(true);
    const done = chain({ days: from('2027-06-07', 2), izin: leave('2027-06-07', '2027-06-11') });
    expect([isClosed(done, D('2027-06-07')), goalOf(done, D('2027-06-07'))]).toEqual([true, 2]);
  });
  test('işaretlenen gün istenen günü artırmaz', () => {
    // Üç gün izin, iki gün iş. İzinliyken yapılan gün de sayılır
    const c = chain({ izin: leave('2027-06-09', '2027-06-11'), days: on('2027-06-07', '2027-06-10') });
    expect([goalOf(c, D('2027-06-07')), isClosed(c, D('2027-06-07'))]).toEqual([2, true]);
    expect(goalOf(chain({ days: from('2027-06-07', 6) }), D('2027-06-07'))).toBe(5);
  });
  test('hafta ortasında başlayan ilk hafta kalan iş günü kadardır', () => {
    expect([daysIn(chain({ start: '2027-06-10' }), D('2027-06-07')), goalOf(chain({ start: '2027-07-14' }), D('2027-07-12'))]).toEqual([2, 2]);
    // Hafta sonu kurulursa ilk halkası pazartesi başlar
    const c = chain({ start: '2027-06-12' });
    expect([restsIn(c, D('2027-06-07')), weekLine(c, D('2027-06-07'), D('2027-06-12'))]).toEqual([true, '14 Haziran’da başlıyor']);
  });
  test('her günlü zincirde hiçbir şey değişmez, izin girilse de', () => {
    const { is: _is, ...plain } = chain({ goal: 7, izin: leave('2027-05-10', '2027-05-28') });
    for (const w of weeksOfYear(2027)) expect([goalOf(plain, w), daysIn(plain, w), restsIn(plain, w)]).toEqual([7, 7, false]);
    expect(offOf(plain, D('2027-05-17'))).toBeNull();
  });
});

describe('haftada yazan tatil', () => {
  const words = (c: Chain, week: string) => bandsOf(c, D(week)).map((b) => [b.i, b.n, b.word]);
  test('zincir daha başlamadıysa da yazar: 4 Ocak zincirinde 1 Ocak tatildir', () => {
    expect(words(chain(), '2026-12-28')).toEqual([[4, 1, 'tatil']]);
    expect(words(chain({ start: '2027-06-10', izin: leave('2027-06-07', '2027-06-09') }), '2027-06-07')).toEqual([[0, 3, 'yıllık izin']]);
    // Halkanın hesabı değişmez
    expect([goalOf(chain(), D('2026-12-28')), goalOf(chain({ start: '2027-06-10' }), D('2027-06-07'))]).toEqual([5, 2]);
  });
  test('süren zincirde de yazar, işaretlenen günde, bitişten sonra ve her günlü zincirde yazmaz', () => {
    expect(words(chain(), '2027-07-12')).toEqual([[3, 1, 'tatil']]);
    expect(words(chain(), '2027-05-17')).toEqual([[0, 3, 'bayram']]);
    expect(words(chain({ days: on('2027-07-15') }), '2027-07-12')).toEqual([]);
    expect(words(chain({ start: '2027-06-14', weeks: 4 }), '2027-07-12')).toEqual([]);
    const { is: _is, ...plain } = chain();
    expect(words(plain, '2026-12-28')).toEqual([]);
  });
});

describe('bütün hafta izin', () => {
  const w = D('2027-08-02');
  const izin = leave('2027-08-02', '2027-08-27');
  test('ne boş ne kapanmış sayılır, yılın güneşinde yeri yoktur', () => {
    const c = chain({ izin });
    expect([goalOf(c, w), restsIn(c, w), isClosed(c, w), countIn(c, w)]).toEqual([0, true, false, 0]);
    expect(raysOf(c, 2027)).toEqual({ n: 0, total: 48 });
    expect(raysOf(chain(), 2027)).toEqual({ n: 0, total: 52 });
  });
  test('izinliyken bir gün yapılırsa o halka kapanır, bir kez kutlanır', () => {
    const before = chain({ izin });
    const after = chain({ izin, days: on('2027-08-04') });
    expect([isClosed(before, w), isClosed(after, w), goalOf(after, w), closesOn(after, D('2027-08-04'))]).toEqual([false, true, 1, true]);
    expect(raysOf(after, 2027)).toEqual({ n: 1, total: 49 });
    const twice = chain({ izin, days: on('2027-08-04', '2027-08-05') });
    expect([isClosed(twice, w), goalOf(twice, w)]).toEqual([true, 2]);
  });
  test('sözler: izinli, dönüş günü, geçmiş hafta', () => {
    const c = chain({ izin });
    // 30 Ağustos tatil, dönüş salı
    expect(weekLine(c, w, D('2027-08-04'))).toBe('İzinlisin, 31 Ağustos’ta devam');
    expect(statusText(c, w, D('2027-08-04'))).toBe('31 Ağustos’ta devam');
    expect(statusText(c, w, D('2027-09-01'))).toBe('İzindeydin, bu hafta sayılmaz');
    expect(statusText(c, D('2027-08-09'), D('2027-07-01'))).toBe('Bu hafta izinlisin');
    expect(statusText(c, D('2027-07-12'), D('2027-07-01'))).toBe('4 iş günü var');
  });
  test('kısa haftanın sözleri', () => {
    expect(weekLine(chain(), D('2027-03-08'), D('2027-03-08'))).toBe('Bu hafta 2 iş günü var');
    expect(weekLine(chain({ izin: leave('2027-03-12') }), D('2027-03-08'), D('2027-03-08'))).toBe('Bu hafta tek iş günü var');
    expect(weekLine(chain({ days: from('2027-06-07', 3) }), D('2027-06-07'), D('2027-06-12'))).toBe('3 gün oldu, pazartesi yenisi');
    expect(weekLine(chain({ days: from('2027-05-10', 3) }), D('2027-05-10'), D('2027-05-15'))).toBe('Tatil, 20 Mayıs’ta devam');
    expect(weekLine(chain({ days: from('2027-07-26', 3), izin }), D('2027-07-26'), D('2027-07-31'))).toBe('İzinlisin, 31 Ağustos’ta devam');
    expect([goalText(5, true), goalText(3, true), goalText(7)]).toEqual(['Her iş günü', 'Haftada 3 iş günü', 'Her gün']);
  });
});

describe('izin kaydı', () => {
  test('hafta sonu ve tatil izinden düşmez, dönüş günü bulunur', () => {
    const l = leave('2027-08-02', '2027-08-30');
    expect(Object.keys(l).length).toBe(20);
    expect(leavesOf(l).map((x) => [toISO(x.from), toISO(x.to), x.n])).toEqual([['2027-08-02', '2027-08-27', 20]]);
    expect(toISO(backOn(chain({ izin: l }), D('2027-08-28')))).toBe('2027-08-31');
    // Bayramın iki yanındaki izin tek satırdır
    expect(leavesOf({ ...leave('2027-05-13', '2027-05-14'), ...leave('2027-05-20', '2027-05-21') }).length).toBe(1);
  });
  test('erken dönüş kalanı kaldırır, tatilde çalışma ve geri alması', () => {
    const l = leave('2027-08-02', '2027-08-13');
    expect(Object.keys(dropLeave(l, D('2027-08-09'), D('2027-08-13'))).length).toBe(5);
    const worked = setWorking({}, D('2027-07-15'), true);
    expect([worked, goalOf(chain({ izin: worked }), D('2027-07-12'))]).toEqual([{ '2027-07-15': 0 }, 5]);
    expect(setWorking(worked, D('2027-07-15'), false)).toEqual({});
    expect(setWorking(l, D('2027-08-03'), true)['2027-08-03']).toBeUndefined();
    // Çalışacağını söylediği tatili sonra izne eklerse yeniden tatildir
    expect(addLeave(worked, D('2027-07-12'), D('2027-07-16'))['2027-07-15']).toBeUndefined();
    expect(workdaysIn(D('2027-07-12'), D('2027-07-18')).length).toBe(4);
  });
  test('bir kez girilir, bütün iş günü zincirlerine işlenir, ötekilere işlenmez', () => {
    const today = D('2027-07-01');
    const draft = { name: 'x', time: '08:30', why: '', title: '', goal: 5 as const, weeks: null };
    const s = ([
      { type: 'add', id: 'a', draft: { ...draft, work: true }, today },
      { type: 'add', id: 'b', draft, today },
      { type: 'leave', from: D('2027-08-02'), to: D('2027-08-06'), on: true },
      { type: 'add', id: 'c', draft: { ...draft, work: true }, today },
    ] as Action[]).reduce(reduce, emptyState(today));
    expect(s.chains.map((c) => goalOf(c, D('2027-08-02')))).toEqual([0, 5, 0]);
    const back = reduce(s, { type: 'leave', from: D('2027-08-04'), to: D('2027-08-06'), on: false });
    expect(back.chains.map((c) => goalOf(c, D('2027-08-02')))).toEqual([3, 5, 3]);
  });
});

describe('düzen değişince', () => {
  const today = D('2027-06-09');
  test('açınca ve kapatınca eski halkalar aynı kalır', () => {
    const { is: _is, izin: _izin, ...old } = chain({ goal: 4, days: { ...from('2027-03-08', 3), ...from('2027-05-17', 4) } });
    const weeks = weeksOfYear(2027).filter((w) => w < D('2027-06-07'));
    const before = weeks.map((w) => [goalOf(old, w), isClosed(old, w)]);
    const work = withWork(old, true, today);
    expect(weeks.map((w) => [goalOf(work, w), isClosed(work, w)])).toEqual(before);
    expect([isWork(work, today), offOf(work, D('2027-06-12')), offOf(work, D('2027-06-05'))]).toEqual([true, 'hafta', null]);
    const off = withWork(work, false, D('2027-08-18'));
    expect([goalOf(off, D('2027-07-12')), daysIn(off, D('2027-07-12')), daysIn(off, D('2027-08-30')), isWork(off, D('2027-08-18'))]).toEqual([4, 4, 7, false]);
    // Aynı hafta vazgeçerse iz kalmaz
    expect(withWork(work, false, today)).toEqual(old);
  });
  test('baştan iş günü olan zincirin başlangıcı değişse de düzeni sürer', () => {
    expect(isWork(chain({ start: '2026-11-02' }), today)).toBe(true);
  });
});

describe('hatırlatma', () => {
  const plan = (c: Chain, d: string) => planReminders([c], new Date(2027, Number(d.slice(5, 7)) - 1, Number(d.slice(8))), D(d)).map((r) => r.day);
  test('hafta sonu, resmi tatil ve izinde gelmez', () => {
    const days = from('2027-05-10', 3);
    expect(plan(chain({ days }), '2027-05-13')).toEqual(['2027-05-13', '2027-05-14', '2027-05-20', '2027-05-21', '2027-05-24']);
    expect(plan(chain({ days, izin: leave('2027-05-14', '2027-05-24') }), '2027-05-13')).toEqual(['2027-05-13', '2027-05-25', '2027-05-26']);
  });
  test('sunucudaki gönderici hesaptaki izni zincire kendisi işler', () => {
    const { izin: _izin, ...c } = chain({ days: { ...from('2027-05-31', 5), ...from('2027-07-05', 5) } });
    const at = (d: string, account: object) => due({ chains: { a: c }, ...account } as never, new Date(`${d}T08:31:00`), 0).filter((r) => r.slot === 'daily').length;
    expect([at('2027-06-08', {}), at('2027-06-12', {}), at('2027-07-15', {}), at('2027-06-08', { izin: { '2027-06-08': 1 } }), at('2027-07-15', { izin: { '2027-07-15': 0 } })]).toEqual([1, 0, 0, 0, 1]);
  });
  test('dört hafta izinden dönene ara verdin denmez, gerçek ara yine söylenir', () => {
    const days = from('2027-07-26', 5);
    const c = chain({ days, izin: leave('2027-08-02', '2027-08-27') });
    expect([isAway(c, D('2027-08-31')), isAway(c, D('2027-09-06')), isAway(c, D('2027-09-08'))]).toEqual([false, false, true]);
    expect(isAway(chain({ days }), D('2027-08-31'))).toBe(true);
    expect(nextNudge([chain({ days: from('2027-06-01', 3), izin: leave('2027-08-02', '2027-08-06') })], { year: 2027, sunday: '2027-07-26', comeback: {} }, new Date(2027, 7, 3, 12), D('2027-08-03'))).toBeNull();
  });
  test('ara verene haftanın ilk iş günü hatırlatılır, pazartesi tatilse salı', () => {
    expect(plan(chain({ days: from('2027-07-05', 2) }), '2027-08-28')).toEqual(['2027-08-31', '2027-09-06']);
  });
  test('pazar özeti: hepsi izinliyse gelmez, pazar günü "bugün de yaparsan" denmez', () => {
    const sum = (c: Chain, d: string) => planSummaries([c], new Date(2027, Number(d.slice(5, 7)) - 1, Number(d.slice(8)), 9), D(d), undefined, 7);
    expect(sum(chain({ izin: leave('2027-08-02', '2027-08-06') }), '2027-08-08')).toEqual([]);
    const s = sum(chain({ days: from('2027-06-07', 4) }), '2027-06-13')[0];
    expect([s.title, s.body]).toEqual(['Bu hafta 4 gün', 'Güne plan yap. Yarın yeni halka.']);
    // Haftaya izinliyse yarın yeni halka da yoktur
    expect(sum(chain({ days: from('2027-07-26', 5), izin: leave('2027-08-02', '2027-08-06') }), '2027-08-01')[0].body).toBe('Güne plan yap tamam.');
  });
  test('gece sorusu dün iş günü değilse sorulmaz, dinlenen halka ana ekran kutusuna girmez', () => {
    expect([nightAsk(chain(), new Date(2027, 5, 14, 1), D('2027-06-14')), nightAsk(chain(), new Date(2027, 5, 15, 1), D('2027-06-15'))]).toEqual([false, true]);
    expect(widgetTimeline([chain({ izin: leave('2027-08-02', '2027-08-06') })], D('2027-08-03'))[0].props.rings).toEqual([]);
  });
});

describe('zincirin ucunda', () => {
  test('izinli hafta sıfırlamaz, hedefi bir hafta ileri kaydırır', () => {
    const today = D('2027-07-19');
    const uc = { id: 'u', ad: 'Kahvaltı', n: 4, bas: '2027-07-19' };
    expect(toISO(aimWeek(uc, chain({ uc }), null, today))).toBe('2027-08-09');
    expect(toISO(aimWeek(uc, chain({ uc, izin: leave('2027-08-02', '2027-08-13') }), null, today))).toBe('2027-08-23');
    // Son halka izne denk gelirse de kayar
    expect(toISO(aimWeek(uc, chain({ uc, izin: leave('2027-08-09', '2027-08-13') }), null, today))).toBe('2027-08-16');
    const c = chain({ uc, izin: leave('2027-08-02', '2027-08-13'), days: { ...from('2027-07-19', 5), ...from('2027-07-26', 5) } });
    expect(aimState(c, null, D('2027-08-16'))).toMatchObject({ done: 2, left: 2, kind: 'going' });
  });
});

describe('birlikte', () => {
  const me = { ad: 'Ben', resim: '' };
  const RULES = readFileSync('firestore.rules', 'utf8');
  const izin = leave('2027-08-02', '2027-08-13');
  const plain = (days: Chain['days']): Chain => { const { is: _i, izin: _z, ...c } = chain({ goal: 4, days }); return c; };
  const doc = (k: Record<string, Chain>): GroupDoc => ({ kisiler: Object.keys(k), acan: Object.keys(k)[0], bitis: 0, ilk: '2027-07-05', k: Object.fromEntries(Object.entries(k).map(([u, c]) => [u, sideOf(c, { ad: u, resim: '' }, '2027-07-05')])) });
  test('arkadaşa izin tarihi gitmez, yalnızca o haftanın kalan iş günü', () => {
    const side = sideOf(chain({ izin: { ...izin, ...leave('2027-08-18') } }), me, '2027-07-05');
    expect(side.kisa).toEqual({ '2027-08-02': 0, '2027-08-09': 0, '2027-08-16': 4 });
    expect(JSON.stringify(side)).not.toContain('2027-08-18');
    expect('izin' in side).toBe(false);
    // İzni olmayan ve her günlü zincirde yeni alan yoktur
    expect(['kisa' in sideOf(chain(), me, '2027-07-05'), 'is' in sideOf(plain({}), me, '2027-07-05')]).toEqual([false, false]);
  });
  test('arkadaşın tarafı kendi halkasıyla aynı sonucu verir', () => {
    const c = chain({ izin: { ...izin, ...leave('2027-08-18'), '2027-08-30': 0 }, days: { ...from('2027-08-16', 4), ...from('2027-07-12', 4), ...on('2027-08-10') } });
    const seen = chainOf(sideOf(c, me, '2027-07-05'))!;
    for (let w = D('2027-07-05'); w < D('2027-12-20'); w += WEEK) expect([toISO(w), goalOf(seen, w), isClosed(seen, w), restsIn(seen, w)]).toEqual([toISO(w), goalOf(c, w), isClosed(c, w), restsIn(c, w)]);
  });
  test('izinli arkadaş ortak halkayı bekletmez, "bu hafta izinli" yazar', () => {
    const w = D('2027-08-02');
    const mine = plain(from('2027-08-02', 4));
    const g = groupIn('k', doc({ ben: mine, elif: chain({ izin }), can: plain(from('2027-08-02', 4)) }), 'ben')!;
    expect(friendLine(g.mates[0].chain, w, D('2027-08-05'))).toBe('bu hafta izinli');
    expect([partsOf(mine, me, g, w).map((p) => p.uid), sharedWeeks(mine, g, D('2027-08-05')).map(toISO)]).toEqual([['', 'can'], ['2027-08-02']]);
    // İzinli olan kendisi için kutlanmaz, payı yoktur
    const hers = chain({ izin });
    const h = groupIn('k', doc({ elif: hers, ben: mine, can: plain(from('2027-08-02', 4)) }), 'elif')!;
    expect([partsOf(hers, me, h, w).map((p) => p.uid), toCelebrate(hers, h, D('2027-08-05')), groupSay(hers, me, h, w, D('2027-08-05'))]).toEqual([['ben', 'can'], null, 'bu hafta izinlisin']);
  });
  test('izinden dönen ara vermiş sayılmaz', () => {
    const c = chain({ izin, days: from('2027-07-26', 5) });
    expect([isResting(c, D('2027-08-16')), isResting(c, D('2027-08-23')), isResting(c, D('2027-08-30'))]).toEqual([false, false, true]);
  });
  test('kural yeni alanlara izin verir, büyük ya da bozuk olanı geri çevirir', () => {
    const before = doc({ ben: plain({}), elif: plain({}) });
    const ask = (side: object) => allows(RULES, { op: 'update', path: 'birlikte/k', uid: 'elif', before: before as never, after: { ...before, k: { ...before.k, elif: side } } as never, now: 1 });
    const side = mySide(chain({ izin }), me, before, 'elif');
    expect([ask(side), ask({ ...side, is: 'x' }), ask({ ...side, izin }), ask({ ...side, kisa: Object.fromEntries(Array.from({ length: 301 }, (_, i) => [String(i), 1])) })]).toEqual([true, false, false, false]);
  });
  test('eski sürüm yeni alanları silerse yalnızca o fark tanınır, iki sürüm yazışıp durmaz', () => {
    const side = sideOf(chain({ izin }), me, '2027-07-05');
    const { is: _is, kisa: _kisa, ...old } = side;
    expect([onlyWork(side, old), onlyWork(side, { ...old, gunler: { '2027-07-05': 1 } }), onlyWork(sideOf(plain({}), me, '2027-07-05'), undefined)]).toEqual([true, false, false]);
  });
});

describe('kayıt ve eski sürüm', () => {
  const today = D('2027-07-01');
  const filled = (): AppState => ([
    { type: 'add', id: 'a', draft: { name: 'Plan', time: '08:30', why: '', title: '', goal: 5, weeks: null, work: true }, today },
    { type: 'leave', from: D('2027-08-02'), to: D('2027-08-06'), on: true },
  ] as Action[]).reduce(reduce, emptyState(today));
  test('buluta izin bir kez yazılır, zincirin içinde durmaz', () => {
    const t = toTree(filled());
    expect([Object.keys((t.izin as object) ?? {}).length, 'izin' in (t.chains as Record<string, object>).a]).toEqual([5, false]);
    expect('izin' in toTree(emptyState(today))).toBe(false);
  });
  test('eski kayıt aynen açılır, yeni alan eklenmez', () => {
    const { is: _i, izin: _z, ...old } = chain();
    const { izin: _izin, ...state } = { ...emptyState(today), chains: [old] };
    const s = restore(JSON.stringify(state), today);
    expect([s.chains[0], s.izin]).toEqual([old, {}]);
    expect(['is', 'izin'].map((k) => k in s.chains[0])).toEqual([false, false]);
  });
  test('bozuk iş günü ve izin kaydı zinciri bozmaz', () => {
    const s = restore(JSON.stringify({ ...emptyState(today), izin: { x: 1, '2027-08-02': 1, '2027-08-03': 'a' }, chains: [{ ...chain(), is: 'evet' }, { ...chain({ id: 'b' }), is: { bozuk: 1 } }] }), today);
    expect([s.izin, s.chains.map((c) => 'is' in c)]).toEqual([{ '2027-08-02': 1 }, [false, false]]);
  });
  /** Yayındaki sürümün yaptığı: izni tanımaz (ownPart), zinciri bilmediği alanıyla birlikte olduğu gibi geri yazar */
  test('açık kalmış eski sürüm aynı hesaba yazınca iş günü düzeni de izinler de durur', () => {
    let cloud: Tree = toTree(filled());
    const { izin: _seen, ...known } = ownPart(cloud);
    // Eski sürüm zinciri işaretler, adını ve gün sayısını değiştirir
    const chains = known.chains as Record<string, Tree>;
    const edited = { ...known, chains: { a: { ...chains.a, name: 'Yeni ad', goal: 4, past: { '2027-06-28': 5 }, days: { '2027-07-01': 1 } } } };
    cloud = apply(cloud, diff(known, edited));
    const device: Synced = { app: emptyState(today), uid: 'ben', base: null };
    const now = reduceSynced(device, { type: 'remote', tree: ownPart(cloud), today });
    const c = now.app.chains[0];
    expect([c.name, c.goal, isWork(c, today), Object.keys(now.app.izin).length, goalOf(c, D('2027-08-02')), goalOf(c, D('2027-08-09'))]).toEqual(['Yeni ad', 4, true, 5, 0, 4]);
    // Yeni sürümün geri yazacağı bir fark da kalmaz
    expect(pending(now)).toBeNull();
  });
  test('iki cihazdan girilen izinler birleşir, girişten önceki izin hesaba taşınır', () => {
    let cloud: Tree = {};
    const put = (s: Synced): Synced => { const p = pending(s); if (!p) return s; cloud = apply(cloud, p); return reduceSynced(reduceSynced(s, { type: 'sent', patch: p }), { type: 'landed', patch: p }); };
    const open = (app: AppState): Synced => put(reduceSynced(reduceSynced({ app, uid: null, base: null }, { type: 'account', uid: 'ben', today }), { type: 'remote', tree: cloud, today }));
    let a = open(filled());
    let b = open(emptyState(today));
    a = reduceSynced(a, { type: 'leave', from: D('2027-09-06'), to: D('2027-09-06'), on: true });
    b = put(reduceSynced(b, { type: 'leave', from: D('2027-08-04'), to: D('2027-08-06'), on: false }));
    a = put(reduceSynced(a, { type: 'remote', tree: cloud, today }));
    b = reduceSynced(b, { type: 'remote', tree: cloud, today });
    expect([Object.keys(a.app.izin).sort(), Object.keys(b.app.izin).sort()]).toEqual([['2027-08-02', '2027-08-03', '2027-09-06'], ['2027-08-02', '2027-08-03', '2027-09-06']]);
    expect(goalOf(b.app.chains[0], D('2027-08-02'))).toBe(3);
  });
  test('yedek dosyası izinleri bir kez taşır, eski dosya da açılır', () => {
    const s = filled();
    const b = makeBackup(s.chains, {}, today, s.izin);
    expect([Object.keys(b.izin!).length, 'izin' in b.zincirler[0]]).toEqual([5, false]);
    const back = reduce(emptyState(today), { type: 'restore', chains: readBackup(JSON.stringify(b))!.zincirler, izin: readBackup(JSON.stringify(b))!.izin });
    expect(goalOf(back.chains[0], D('2027-08-02'))).toBe(0);
    const { izin: _izin, ...old } = b;
    expect(readBackup(JSON.stringify(old))!.izin).toBeUndefined();
  });
});

describe('yan uygulamalar', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Kitap = jest.requireActual('../../../public/kitap/kayit.js') as { bos: () => { tek: object; gun: object }; halka: (s: unknown, g: string) => { hedef: number; sayilan: number; dolu: number }; islenir: (s: unknown, g: string) => boolean };
  const Dil = jest.requireActual('../../../public/ingilizce/kayit.js') as { bos: () => { ayar: object; hafta: object }; halka: (s: unknown, g: string) => { hedef: number; sayilan: number; dolu: number } };
  const izin = { ...leave('2027-08-02', '2027-08-06'), ...leave('2027-08-11'), '2027-08-30': 0 as const };
  test('halkaları Günebakan ile aynıdır: her hafta, her düzen', () => {
    const { is: _i, ...plain } = chain({ goal: 4 });
    const all = [chain({ izin }), chain({ izin, goal: 3 }), plain, chain({ izin, start: '2027-07-14' }), chain({ is: { '2027-08-09': 1 }, izin }), chain({ is: { [ALWAYS]: 1, '2027-08-16': 0 }, izin })];
    for (const c of all)
      for (let day = D('2027-07-12'); day < D('2027-10-04'); day += 3 * DAY) {
        const iso = toISO(day);
        const week = day - weekday(day) * DAY;
        // Zincirde işaretli günler yan uygulamadan geldi, bir de tatilde orada okunan gün var
        const days = Object.fromEntries(Array.from({ length: weekday(day) + 1 }, (_, i) => toISO(week + i * DAY)).filter((d) => d >= c.start && istenir(c, d)).map((d) => [d, 1])) as Chain['days'];
        const x = { ...c, days };
        const z = zincirBilgisi(x, iso);
        const worked = [...Object.keys(days), ...(day >= D(c.start) ? [iso] : [])];
        const kitap = Kitap.halka({ ...Kitap.bos(), tek: { zincir: z }, gun: Object.fromEntries(worked.map((d) => [d, { d: 1 }])) }, iso);
        const dil = Dil.halka({ ...Dil.bos(), ayar: { zincir: z }, hafta: { A1: { n: 0, adim: worked } } }, iso);
        const mine = [goalOf(x, week), countIn(x, week)];
        expect([iso, [haftaHedefi(x, toISO(week)), mine[1]], [kitap.hedef, kitap.sayilan], [dil.hedef, dil.sayilan]]).toEqual([iso, mine, mine, mine]);
      }
  });
  test('hafta sonu, tatil ve izinde yapılan iş zincire işlenmez, her günlü zincire işlenir', () => {
    const [c, plain] = [izinle([{ ...chain(), izin: undefined }], izin)[0], { ...chain(), is: undefined }];
    expect(['2027-08-10', '2027-08-14', '2027-07-15', '2027-08-03'].map((g) => [istenir(c, g), istenir(plain, g)])).toEqual([[true, true], [false, true], [false, true], [false, true]]);
    const s = { ...Kitap.bos(), tek: { zincir: zincirBilgisi(c, '2027-08-10') } };
    expect(['2027-08-10', '2027-08-11', '2027-08-14'].map((g) => Kitap.islenir(s, g))).toEqual([true, false, false]);
  });
  test('her günlü zincirin yan uygulamadaki kaydı değişmez', () => {
    const { is: _i, izin: _z, ...c } = chain({ goal: 4, start: '2027-07-14' });
    expect(zincirBilgisi(c, '2027-07-15')).toEqual({ id: 'a', ad: 'Güne plan yap', hafta: 4, bas: '2027-07-14' });
  });
});

describe('izin girişinin yeri', () => {
  const today = D('2027-08-04');
  test('anahtarın altındaki satır: izin yoksa ya da geçtiyse ekler, süren ya da gelecek izin varsa onu yazar', () => {
    expect(leaveAsk({}, today)).toMatchObject({ has: false, title: 'İzin ekle' });
    expect(leaveAsk(leave('2027-07-19', '2027-07-23'), today).has).toBe(false);
    // Tatilde çalışılan gün izin değildir
    expect(leaveAsk({ '2027-08-30': 0 }, today).has).toBe(false);
    expect(leaveAsk(leave('2027-08-04'), today)).toMatchObject({ has: true, title: 'İzin günlerin', note: '4 Ağustos, 1 iş günü' });
    expect(leaveAsk(leave('2027-08-09', '2027-08-13'), today)).toMatchObject({ has: true, note: '9 – 13 Ağustos, 5 iş günü' });
  });
  test('zincirden vazgeçilse de girilen izin Ben’de bulunur', () => {
    const plain = { ...chain(), is: undefined };
    expect(showsLeave([], {}, today)).toBe(false);
    expect(showsLeave([plain], {}, today)).toBe(false);
    expect(showsLeave([chain()], {}, today)).toBe(true);
    expect(showsLeave([chain({ archived: true })], {}, today)).toBe(false);
    expect(showsLeave([], leave('2027-08-09'), today)).toBe(true);
  });
  test('yeni zincirde ve Düzenle’de satır anahtara bağlıdır', () => {
    for (const f of ['src/app/new.tsx', 'src/app/edit/[id].tsx']) expect(readFileSync(f, 'utf8')).toMatch(/title=\{iki\('Yalnızca iş günleri'[^\n]*\n\s*<LeaveRow open=\{work\} \/>/);
  });
});
