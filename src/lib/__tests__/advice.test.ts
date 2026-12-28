import data from '../../data/oneriler.json';
import { DAY, toDay, toISO, WEEK } from '../calendar';
import { Chain, Goal, goalOf, isClosed, statusText, withGoal } from '../chains';
import { FEATURED, GENERAL, ideasFor, stepFor, tiniesFor, topicOf, TOPICS, weeklyPick } from '../advice';
import { parseMeasure } from '../measure';
import { arcsOf, ringArt, templatePath } from '../pencil';
import { emptyState, reduce, restore } from '../../state/model';
import { apply, diff, fromTree, toTree } from '../cloudDoc';

const today = toDay('2027-03-18');
const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', tiny: '1 sayfa', cue: 'Kahveden sonra', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, archived: false, ...over,
});
/** Bu haftadan geriye doğru haftalık gün sayıları */
const past = (...counts: number[]) => {
  const days: Chain['days'] = {};
  counts.forEach((n, i) => { for (let k = 0; k < n; k++) days[toISO(toDay('2027-03-15') - (i + 1) * WEEK + k * DAY)] = 1; });
  return days;
};

describe('konu bulma', () => {
  test.each([
    ['fitness', 'guc'], ['Fitnes', 'guc'], ['3 set şınav', 'guc'], ['sınav çalışması', 'ders'], ['10 sayfa kitap', 'okuma'], ['1 sayfa yazı', 'yazi'], ['5 sayfa Kuran', 'inanc'],
    ['Yarım saat yürüyüş', 'yuruyus'], ['yuruyus', 'yuruyus'], ['20 dakika İngilizce', 'dil'], ['İngilizce konuşma', 'dil'], ['Sosyal medyasız gün', 'ekran'], ['Sigarasız gün', 'sigara'],
    ['2 litre su', 'su'], ['gitar', 'muzik'], ['5 km koşu', 'kosu'], ['kodlama', 'kod'], ['25 dakika Python', 'kod'], ['yapay zekâ', 'yapayzeka'], ['Yapay Zeka öğrenmek', 'yapayzeka'], ['ChatGPT', 'yapayzeka'], ['derin öğrenme', 'yapayzeka'], ['halı saha', 'futbol'], ['makale oku', 'okuma'], ['Odaklı çalışma', 'is'], ['annemi ara', 'insan'], ['ilaç', 'ilac'], ['Matematik 20 soru', 'ders'],
  ])('%s: %s', (name, id) => expect(topicOf(name)?.id).toBe(id));
  test.each(['satranç', 'okul servisi', 'araba yıkama', 'x', ''])('%s için konu uydurmaz', (name) => expect(topicOf(name)).toBeNull());
});

describe('öneriler', () => {
  test('fitness yazınca kitaptan söz etmez', () => {
    const t = topicOf('fitness');
    const all = JSON.stringify([ideasFor('fitness', t), tiniesFor('fitness', t), t?.why, t?.title, t?.tips]);
    expect(all).not.toMatch(/sayfa|kitap|okuma/i);
  });
  test('tanımadığı konuda yalnızca kullanıcının sözünü ölçülendirir', () => {
    expect(ideasFor('Satranç', null).map((i) => i.name)).toEqual(['10 dakika satranç', 'Yarım saat satranç', 'Haftada bir satranç']);
    expect(ideasFor('20 dakika satranç', null)).toEqual([]);
    expect(tiniesFor('20 dakika satranç', null)).toEqual(['5 dakika']);
  });
  test('dil ve enstrüman adı kullanıcıdan gelir', () => {
    expect(ideasFor('japonca', topicOf('japonca'))[0].name).toBe('20 dakika Japonca');
    expect(ideasFor('bas gitar', topicOf('bas gitar'))[0].name).toBe('20 dakika bas gitar');
  });
  test('küçük hali kendi ölçüsünden türetir', () => {
    expect(tiniesFor('8.000 adım', topicOf('8.000 adım'))[0]).toBe('2.000 adım');
    expect(parseMeasure('7.000 adım')).toEqual({ amount: 7000, unit: 'adım' });
    expect(parseMeasure('1.5 saat ders')).toEqual({ amount: 90, unit: 'dakika' });
    expect(tiniesFor('3 km koşu', topicOf('3 km koşu'))[0]).toBe('1 km');
    expect(tiniesFor('Sigarasız gün', topicOf('Sigarasız gün'))).toEqual([]);
  });
  test('öne çıkanlar 6-10 farklı ve var olan konudur', () => {
    expect(FEATURED.length).toBe(data.featured.length);
    expect(new Set(data.featured).size).toBe(data.featured.length);
    expect(FEATURED.length).toBeGreaterThanOrEqual(6);
    expect(FEATURED.length).toBeLessThanOrEqual(10);
    expect(new Set(TOPICS.map((t) => t.label)).size).toBe(TOPICS.length);
  });
  test('veri alan sınırlarına uyar, kaynaklar açılabilir', () => {
    const tips = [...TOPICS.flatMap((t) => t.tips), ...GENERAL];
    for (const t of tips) expect(!t.source || /^https:\/\//.test(t.url ?? '')).toBe(true);
    for (const t of TOPICS) {
      expect(t.title.length).toBeLessThanOrEqual(24);
      for (const i of t.ideas) expect([i.name.length <= 40, i.tiny.length <= 24, i.goal >= 1 && i.goal <= 7]).toEqual([true, true, true]);
    }
  });
});

describe('halka 1-7 günde kapanır', () => {
  test('3, 2, 1', () => {
    for (const goal of [1, 2, 3] as Goal[]) {
      const c = chain({ goal, days: past(goal) });
      const week = toDay('2027-03-08');
      expect(isClosed(c, week)).toBe(true);
      expect(isClosed(chain({ goal, days: past(goal - 1) }), week)).toBe(false);
      expect(statusText(chain({ goal, days: past(goal + 1) }), week, today)).toBe('Halka kapandı, 1 gün fazladan');
      expect(statusText(chain({ goal, days: past(7) }), week, today)).toBe('Haftanın her günü tamam');
    }
  });
  test('çizim gün sayısı kadar yaya bölünür, kalan günler noktadır', () => {
    for (const goal of [1, 2, 3, 4, 7]) {
      const arcs = arcsOf(goal);
      expect((templatePath(50, 50, 26, 0, arcs).match(/A/g) ?? []).length).toBe(arcs);
      // Parçalar ve noktalar birlikte hep yedi gündür
      for (const n of [0, goal, 7]) {
        const art = ringArt(50, 50, 26, n, goal, 0, 5);
        expect(art.slots.length + art.dots.length).toBe(7 - arcs);
        expect(art.dots).toHaveLength(Math.max(0, n - arcs));
        expect(art.dots.map((d) => d.d).join('')).not.toContain('NaN');
      }
      expect(ringArt(50, 50, 26, goal, goal, 0, 5).hatch).toHaveLength(2);
      expect(ringArt(50, 50, 26, 7, goal, 0, 5).ink).not.toContain('NaN');
    }
  });
  test('değişiklik bu haftadan geçerlidir, eski halkalar bozulmaz', () => {
    const old = chain({ days: past(3, 4) });
    const c = withGoal(old, 3, today);
    expect([goalOf(c, toDay('2027-03-08')), goalOf(c, toDay('2027-03-15')), goalOf(c, toDay('2027-03-22'))]).toEqual([4, 3, 3]);
    // Aynı hafta içinde ikinci değişiklik geçmişi yeniden yazmaz
    const again = withGoal(c, 2, today);
    expect([goalOf(again, toDay('2027-03-08')), goalOf(again, toDay('2027-03-15'))]).toEqual([4, 2]);
    // Haftalar sonra bir kez daha
    const later = withGoal(again, 5, toDay('2027-04-14'));
    expect([goalOf(later, toDay('2027-03-08')), goalOf(later, toDay('2027-04-05')), goalOf(later, toDay('2027-04-12'))]).toEqual([4, 2, 5]);
  });
  test('kayıttan ve buluttan aynen döner', () => {
    const s = reduce({ ...emptyState(today), chains: [chain()] }, { type: 'goal', id: 'a', goal: 2, today });
    expect(goalOf(restore(JSON.stringify(s), today).chains[0], toDay('2027-03-08'))).toBe(4);
    const before = toTree({ ...emptyState(today), chains: [chain()] });
    const c = fromTree(apply(before, diff(before, toTree(s))), s, today).chains[0];
    expect([c.goal, goalOf(c, toDay('2027-03-08'))]).toEqual([2, 4]);
  });
});

describe('gidişe göre öneri', () => {
  test('zorlanana azaltmayı önerir', () => expect(stepFor(chain({ days: past(2, 3, 2, 1) }), today)?.goal).toBe(2));
  test('üst üste kapatıp fazlasını yapana artırmayı önerir', () => expect(stepFor(chain({ days: past(5, 5, 4, 5) }), today)?.goal).toBe(5));
  test('konunun üst sınırını aşmaz', () => expect(stepFor(chain({ name: 'fitness', days: past(6, 6, 6, 6) }), today)).toBeNull());
  test('bırakma konusunda azaltma önermez', () => expect(stepFor(chain({ name: 'Sigarasız gün', goal: 7, days: past(3, 2, 3, 3) }), today)).toBeNull());
  test('yeni başlayana ve hiç yapmayana karışmaz', () => {
    expect(stepFor(chain({ start: '2027-03-01', days: past(1, 1) }), today)).toBeNull();
    expect(stepFor(chain(), today)).toBeNull();
  });
  test('değiştirince hemen yeniden önermez', () => expect(stepFor(withGoal(chain({ days: past(2, 3, 2, 1) }), 2, today), today)).toBeNull());
  test('haftalık öneri hafta içinde değişmez', () => {
    const cs = [chain(), chain({ id: 'b', name: 'fitness' })];
    expect(weeklyPick(cs, today)).toEqual(weeklyPick(cs, today + 2 * DAY));
    expect(weeklyPick([], today)).toBeNull();
  });
});
