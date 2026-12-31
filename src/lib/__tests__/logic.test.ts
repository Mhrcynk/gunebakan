import { chainYear, dateOf, formatWeek, mondayOf, toDay, toISO, weeksOfYear, DAY } from '../calendar';
import { Chain, countIn, durationName, endOf, goalOf, isComeback, isFinished, isLive, isWaiting, nextMoment, nextNudge, ringsOf, startFor, startLimits, statusText, totalOf, totalText, weekLine } from '../chains';
import { layoutFor, linksOf, monthLabels, PICKED, PICKED_HALO, screenMonths } from '../layout';
import { parseMeasure, shortName } from '../measure';
import { ringArt } from '../pencil';
import { planReminders } from '../reminders';

const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, next: {}, lines: {}, archived: false, ...over,
});
const mark = (...isos: string[]) => Object.fromEntries(isos.map((d) => [d, 1 as const]));
const at = (iso: string, h = 7) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, h); };
const NONE = { year: 2027, sunday: null, comeback: {} };

describe('takvim', () => {
  // Zinciri Kırma 2027 PDF'indeki sayılar, ilk halkadan sonuncuya
  const PDF = '4 11 18 25 1 8 15 22 1 8 15 22 29 5 12 19 26 3 10 17 24 31 7 14 21 28 5 12 19 26 2 9 16 23 30 6 13 20 27 4 11 18 25 1 8 15 22 29 6 13 20 27';
  test('2027 halkaları PDF ile aynı', () => expect(weeksOfYear(2027).map(dateOf).join(' ')).toBe(PDF));
  test('yıl sınırı haftayı bölmez', () => {
    expect(chainYear(toDay('2027-01-03'))).toBe(2026);
    expect(chainYear(toDay('2027-01-04'))).toBe(2027);
    expect(chainYear(toDay('2028-01-02'))).toBe(2027);
    expect(chainYear(toDay('2028-01-03'))).toBe(2028);
  });
  test('yirmi yıl boyunca halkalar kesintisiz', () => {
    const all = Array.from({ length: 20 }, (_, i) => weeksOfYear(2026 + i)).flat();
    all.forEach((w, i) => i && expect(w - all[i - 1]).toBe(7 * DAY));
    expect(weeksOfYear(2028)).toHaveLength(52);
    expect(weeksOfYear(2029)).toHaveLength(53);
  });
  test('hafta yazısı', () => expect(formatWeek(toDay('2027-03-29'))).toBe('29 Mart – 4 Nisan'));
});

describe('zincir', () => {
  test('süreli zincir pazartesi başlar, yıllık hemen', () => {
    const thu = toDay('2027-03-18');
    expect(toISO(startFor(thu, 4))).toBe('2027-03-22');
    expect(toISO(startFor(thu, null))).toBe('2027-03-18');
    expect(toISO(startFor(toDay('2027-03-19'), 1))).toBe('2027-03-22');
    expect(toISO(startFor(toDay('2027-03-22'), 1))).toBe('2027-03-22');
  });
  test('cuma, cumartesi ve pazar kurulan yıllık zincir de o gün başlar, ilk halka kalan gün kadardır', () => {
    // 1 Ocak 2027 cuma: haftanın pazartesisi 28 Aralık, zincirin yılı yine 2027
    ([['2027-01-01', 3], ['2027-01-02', 2], ['2027-01-03', 1]] as const).forEach(([gun, kalan]) => {
      const today = toDay(gun);
      expect(toISO(startFor(today, null))).toBe(gun);
      const c = chain({ start: gun, weeks: null, goal: 4 });
      expect(isLive(c, today)).toBe(true);
      expect(isWaiting(c, today)).toBe(false);
      expect(goalOf(c, mondayOf(today))).toBe(kalan);
      expect(goalOf(c, mondayOf(today) + 7 * DAY)).toBe(4);
      expect(weekLine(c, mondayOf(today), today, true)).toBe(`${kalan} gün dolunca halka kapanır`);
    });
  });
  test('bir aylık zincir 4 halka, sonra biter', () => {
    const c = chain({ start: '2027-03-01', weeks: 4 });
    expect(ringsOf(c, 2027).map(dateOf)).toEqual([1, 8, 15, 22]);
    expect(toISO(endOf(c) - DAY)).toBe('2027-03-28');
    expect(isLive(c, toDay('2027-03-28'))).toBe(true);
    expect(isFinished(c, toDay('2027-03-29'))).toBe(true);
    expect([1, 4, 6, null].map(durationName)).toEqual(['1 hafta', '1 ay', '6 hafta', 'Bütün yıl']);
  });
  test('yarıda başlayan ilk halkanın hedefi kalan günü aşmaz', () => {
    const c = chain({ start: '2027-03-18', goal: 7 });
    expect(goalOf(c, toDay('2027-03-15'))).toBe(4);
    expect(goalOf(c, toDay('2027-03-22'))).toBe(7);
  });
  test('durum yazısı ve sayım', () => {
    const c = chain({ days: mark('2027-03-15', '2027-03-17') });
    const w = toDay('2027-03-15');
    expect(countIn(c, w)).toBe(2);
    expect(statusText(c, w, toDay('2027-03-18'))).toBe('2 gün oldu, 2 kaldı');
    expect(statusText(c, w, toDay('2027-03-25'))).toBe('2 günde yarım kaldı');
  });
  test('toplam ölçüyle, ölçü yoksa ve bırakmada günle', () => {
    const days = mark('2027-03-15', '2027-03-16');
    expect(totalText(totalOf(chain({ days }), 2027))).toBe('20 sayfa');
    expect(totalText(totalOf(chain({ name: 'Yarım saat yürüyüş', days }), 2027))).toBe('1 saat');
    expect(totalText(totalOf(chain({ name: 'Fitness', days }), 2027))).toBe('2 gün');
    expect(totalText(totalOf(chain({ name: '2 saat telefon', quit: true, days }), 2027))).toBe('2 gün');
  });
  test('ölçü ve kısa ad', () => {
    expect(parseMeasure('Her sabah 2,5 km koşu')).toEqual({ amount: 2.5, unit: 'km' });
    expect(parseMeasure('Gitar')).toBeNull();
    expect(shortName('20 dakika ispanyolca')).toBe('İspanyolca');
    expect(shortName('Sigarasız gün')).toBe('Sigarasız');
  });
});

describe('özel anlar', () => {
  const today = toDay('2027-03-18');
  test('bir haftadan uzun ara geri dönüştür', () => {
    expect(isComeback(chain({ days: mark('2027-03-10') }), today)).toBe(true);
    expect(isComeback(chain({ days: mark('2027-03-11') }), today)).toBe(false);
    expect(isComeback(chain(), today)).toBe(false);
  });
  test('ara verince bir kez gösterilir', () => {
    const c = chain({ days: mark('2027-03-10') });
    expect(nextNudge([c], NONE, at('2027-03-18'), today)).toEqual({ kind: 'comeback', id: 'a' });
    expect(nextNudge([c], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-18'), today)).toBeNull();
  });
  test('dönüş kartı günde birden çok çıkmaz, bir hafta sonra yeniden sorar', () => {
    const a = chain({ days: mark('2027-03-10') });
    const b = chain({ id: 'b', days: mark('2027-03-10') });
    expect(nextNudge([a, b], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-18'), today)).toBeNull();
    expect(nextNudge([a, b], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-19'), toDay('2027-03-19'))).toEqual({ kind: 'comeback', id: 'b' });
    expect(nextNudge([a], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-20'), toDay('2027-03-20'))).toBeNull();
    expect(nextNudge([a], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-25'), toDay('2027-03-25'))).toEqual({ kind: 'comeback', id: 'a' });
  });
  test('bugün kapanabilecek halka pazar akşamı sorulmaz', () => {
    const c = chain({ days: mark('2027-03-18', '2027-03-19', '2027-03-20') });
    expect(nextNudge([c], NONE, at('2027-03-21', 18), toDay('2027-03-21'))).toBeNull();
  });
  test('yeni yıl yalnızca yeni halka başlayınca sorulur', () => {
    const c = chain({ days: mark('2028-01-01') });
    expect(nextMoment([c], NONE, toDay('2028-01-02'))).toBeNull();
    expect(nextMoment([c], NONE, toDay('2028-01-03'))).toEqual({ kind: 'newYear' });
  });
  test('yeni yılda başlayacak zincir için yeni yıl sorusu çıkmaz', () => {
    const c = chain({ start: '2028-01-03' });
    expect(nextMoment([c], NONE, toDay('2028-01-03'))).toBeNull();
  });
  test('en erken seçilen süreli zincir hâlâ sürüyor', () => {
    for (const weeks of [1, 4, 6]) {
      const c = chain({ weeks, start: toISO(startLimits(today, weeks).min) });
      expect(isLive(c, today)).toBe(true);
    }
  });
  test('pazar akşamı yarım kalan zinciri sorar, sabah sormaz', () => {
    const c = chain({ days: mark('2027-03-19', '2027-03-20') });
    const sun = toDay('2027-03-21');
    expect(nextNudge([c], NONE, at('2027-03-21', 18), sun)).toEqual({ kind: 'sunday', id: 'a' });
    expect(nextNudge([c], NONE, at('2027-03-21', 10), sun)).toBeNull();
    expect(nextNudge([c], { ...NONE, sunday: '2027-03-15' }, at('2027-03-21', 18), sun)).toBeNull();
  });
  test('süresi dolan zincir bitiş ekranını açar', () => {
    const c = chain({ start: '2027-03-01', weeks: 2, days: mark('2027-03-14') });
    expect(nextMoment([c], NONE, today)).toEqual({ kind: 'finish', id: 'a' });
  });
});

describe('hatırlatma', () => {
  const today = toDay('2027-03-18'); // perşembe
  test('her zincir günde en çok bir kez, kendi saatinde', () => {
    const cs = [chain({ days: mark('2027-03-17') }), chain({ id: 'b', time: '18:30', days: mark('2027-03-17') }), chain({ id: 'c', goal: 7, time: '07:30', days: mark('2027-03-17') })];
    const plan = planReminders(cs, at('2027-03-18', 6), today);
    expect(plan.filter((r) => r.day === '2027-03-18').map((r) => r.chainId)).toEqual(['c', 'a', 'b']);
    expect(new Set(plan.map((r) => r.day + r.chainId)).size).toBe(plan.length);
  });
  test('payı azalan halka bunu söyler, ötekinin hatırlatması yine gelir', () => {
    const safe = chain({ days: mark('2027-03-15', '2027-03-16', '2027-03-17') });
    const risky = chain({ id: 'b', time: '18:30', days: mark('2027-03-17') });
    const plan = planReminders([safe, risky], at('2027-03-18', 6), today);
    expect(plan[0]).toMatchObject({ chainId: 'a', kind: 'day' });
    expect(plan[1]).toMatchObject({ chainId: 'b', kind: 'risk', title: 'Halkana 3 gün kaldı' });
  });
  test('kapanan halka ve işaretli gün için bildirim yok', () => {
    const c = chain({ days: mark('2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18') });
    expect(planReminders([c], at('2027-03-18', 6), today)[0].day).toBe('2027-03-22');
  });
  test('saati geçen gün atlanır, süresi biten zincir hatırlatılmaz', () => {
    const c = chain({ start: '2027-03-15', weeks: 1, days: mark('2027-03-15') });
    const plan = planReminders([c], at('2027-03-18', 12), today);
    expect(plan[0].day).toBe('2027-03-19');
    expect(plan.every((r) => r.day <= '2027-03-21')).toBe(true);
  });
  test('uzun süre açılmazsa seyrekleşir', () => {
    const late = planReminders([chain({ days: mark('2027-03-17') })], at('2027-03-18', 6), today).filter((r) => toDay(r.day) > today + 7 * DAY);
    expect(late.map((r) => r.day)).toEqual(['2027-03-29']);
  });
});

describe('çizim', () => {
  test('halkalar üst üste binmez', () => {
    for (const n of [2, 4, 8, 12, 13, 20, 26, 40, 51, 52, 53])
      for (const wide of [false, true]) {
        const l = layoutFor(n, wide);
        expect(l.spots).toHaveLength(n);
        l.spots.forEach((a, i) => l.spots.slice(0, i).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * l.radius + 4)));
      }
  });
  test('ekrandaki sekizde ay adı seçili halkanın boyasına değmez', () => {
    const weeks = weeksOfYear(2027);
    for (const wide of [false, true]) {
      const l = layoutFor(52, wide);
      weeks.forEach((_, sel) => {
        const s = l.spots[sel];
        const r = l.radius + PICKED + PICKED_HALO;
        for (const m of screenMonths(l, weeks, 0, 0, wide, sel)) {
          const dx = Math.max(0, Math.abs(m.x - s.x) - m.label.length * 3.2);
          const dy = Math.max(0, Math.abs(m.y - 4 - s.y) - 4.5);
          expect([wide, sel, m.label, Math.hypot(dx, dy) > r - 1]).toEqual([wide, sel, m.label, true]);
        }
      });
    }
  });
  test('sekizin geçmiş ve gelecek çizgileri birlikte bütün zinciri bağlar', () => {
    const l = layoutFor(52);
    const count = (d: string) => (d.match(/M/g) ?? []).length;
    const all = count(linksOf(l, 0, 0));
    expect(count(linksOf(l, 0, 0, (i) => i <= 20)) + count(linksOf(l, 0, 0, (i) => i > 20))).toBe(all);
  });
  test('her ay bir kez yazılır', () => expect(monthLabels(layoutFor(52), weeksOfYear(2027), 0, 0).map((m) => m.label)).toHaveLength(12));
  test('çizim kararlı, dolunca taranır', () => {
    expect(ringArt(50, 50, 26, 3, 4, 0, 5).hatch).toHaveLength(0);
    expect(ringArt(50, 50, 26, 4, 4, 0, 5).hatch).toHaveLength(2);
    expect(ringArt(50, 50, 26, 4, 7, 0, 5).hatch).toHaveLength(0);
    expect(ringArt(50, 50, 26, 5, 4, 0, 5).ink).not.toContain('NaN');
  });
  test('bugünün haftası', () => expect(toISO(mondayOf(toDay('2027-03-21')))).toBe('2027-03-15'));
});
