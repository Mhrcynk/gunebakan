/** Aynı güne denk geldik: ortak gün ne zaman ve nasıl yazar */
import { dilKur } from '../../../ortak/dil';
import { DAY, toDay } from '../calendar';
import { BLANK, type Chain, type Goal } from '../chains';
import { type GroupDoc, groupIn, metLine, partsOf, sideOf } from '../together';

const MON = toDay('2027-04-05');
const CUM = MON + 4 * DAY;
const chain = (gunler: number[], goal: Goal = 5, over: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap', goal, start: '2027-03-22', days: Object.fromEntries([-7, -5, ...gunler].map((d) => [`2027-${new Date(MON + d * DAY).toISOString().slice(5, 10)}`, 1 as const])), ...over });
const line = (chains: Chain[], day = CUM, short = false, change?: (p: GroupDoc) => void) => {
  const ids = chains.map((_, i) => (i ? `a${i}` : 'ben'));
  const p: GroupDoc = { kisiler: ids, acan: 'ben', bitis: 0, ilk: '2027-03-22', k: Object.fromEntries(ids.map((id, i) => [id, sideOf(chains[i], { ad: id, resim: '' }, '2027-03-22')])) };
  change?.(p);
  return metLine(partsOf(chains[0], { ad: 'Ben', resim: '' }, groupIn('kod', p, 'ben')!, MON, day), MON, day, short);
};
const en = (is: () => void) => {
  dilKur('en');
  try {
    is();
  } finally {
    dilKur('tr');
  }
};

describe('aynı güne denk geldik', () => {
  test('hedefi farklı iki kişi, halka kapanmadan', () => {
    expect(line([chain([1, 3], 3), chain([0, 1, 3], 5)])).toBe('Salı ve perşembe ikiniz de yaptınız');
    en(() => {
      expect(line([chain([1, 3], 3), chain([0, 1, 3], 5)])).toBe('You both did it on Tuesday and Thursday');
    });
  });
  test('bugün adıyla değil bugün diye yazar', () => {
    expect(line([chain([4]), chain([4])])).toBe('Bugün ikiniz de yaptınız');
    expect(line([chain([1, 4]), chain([1, 4])])).toBe('Salı ve bugün ikiniz de yaptınız');
    en(() => {
      expect(line([chain([4]), chain([4])])).toBe('You both did it today');
      expect(line([chain([1, 4]), chain([1, 4])])).toBe('You both did it on Tuesday and today');
    });
  });
  test('üç günden sonra ve dar yerde gün sayısı yazar', () => {
    expect(line([chain([0, 1, 2]), chain([0, 1, 2])])).toBe('3 gün ikiniz de yaptınız');
    expect(line([chain([2, 3]), chain([2, 3])], CUM, true)).toBe('2 gün ikiniz de yaptınız');
    en(() => {
      expect(line([chain([2, 3]), chain([2, 3])], CUM, true)).toBe('You both did it on 2 days');
    });
  });
  test('ortak gün yoksa, halkayı herkes kapattıysa ve gün gelmediyse yazmaz', () => {
    expect(line([chain([0]), chain([1])])).toBe('');
    expect(line([chain([0, 1], 2), chain([0, 1], 2)])).toBe('');
    expect(line([chain([0, 1], 2), chain([0, 1], 3)])).toBe('Pazartesi ve salı ikiniz de yaptınız');
    expect(line([chain([3]), chain([3])], MON + 2 * DAY)).toBe('');
  });
  test('grupta en kalabalık gün. Benim yapmadığım gün yazmaz, kimsenin adı geçmez', () => {
    expect(line([chain([1, 2]), chain([2]), chain([1, 2]), chain([2])])).toBe('Çarşamba hepiniz yaptınız');
    expect(line([chain([1, 2]), chain([2]), chain([1, 2]), chain([4])])).toBe('Çarşamba 3 kişi denk geldiniz');
    expect(line([chain([0]), chain([2]), chain([2]), chain([2])])).toBe('');
    // Dört gün üç kişi: son ikisi
    expect(line([chain([0, 1, 2, 3]), chain([0, 1, 2, 3]), chain([0, 1, 2, 3]), chain([])])).toBe('Çarşamba ve perşembe 3 kişi denk geldiniz');
    expect(line([chain([2, 3]), chain([2, 3]), chain([2, 3]), chain([])], CUM, true)).toBe('Perşembe 3 kişi denk geldiniz');
    en(() => {
      expect(line([chain([1, 2]), chain([2]), chain([1, 2]), chain([4])])).toBe('3 of you did it on Wednesday');
      expect(line([chain([2]), chain([2]), chain([2])])).toBe('You all did it on Wednesday');
    });
  });
  test('bırakma zincirinde direnmek yazar', () => {
    expect(line([chain([1], 5, { quit: true }), chain([1], 5, { quit: true })])).toBe('Salı ikiniz de direndiniz');
    en(() => {
      expect(line([chain([1], 5, { quit: true }), chain([1], 5, { quit: true })])).toBe('You both resisted on Tuesday');
    });
  });
  test('arkadaş gelecek hafta başlıyorsa yazmaz', () => {
    expect(line([chain([1]), chain([1])], CUM, false, (p) => { p.k.a1.gir = '2027-04-12'; })).toBe('');
  });
});
