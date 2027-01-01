import { savings } from '../savings';

const record = {
  sigara: { '2027-01-01': { adet: 10, paket: 20, tl: 100 } },
  gun: { '2027-01-10': { d: 1 }, '2027-01-11': { d: 0 } },
  harcama: { a: { tl: 10 } },
};

test('kumbara yalnızca içilmeyen günleri sayar ve harcamayı düşer', () => {
  expect(savings(record)).toBe(40);
  expect(savings(record, true)).toBe(40);
});

test('fiyat yoksa veya cihazda başka bir hesabın kaydı varsa tutar gösterilmez', () => {
  expect(savings(null)).toBeUndefined();
  expect(savings({ ...record, uid: 'user' }, true)).toBeUndefined();
  expect(savings({ ...record, harcama: { b: { tl: 'x' } } })).toBeUndefined();
});
