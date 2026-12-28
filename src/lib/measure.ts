/** "10 sayfa kitap" gibi bir addan miktarı ve birimi okur. Okuyamazsa gün sayılır. */
export type Measure = { amount: number; unit: string };

const NUMBERS: Record<string, number> = { yarım: 0.5, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30 };
const UNITS: Record<string, string> = {
  sayfa: 'sayfa', dakika: 'dakika', dk: 'dakika', saat: 'saat', km: 'km', kilometre: 'km', adım: 'adım', bardak: 'bardak',
  kelime: 'kelime', cümle: 'cümle', tekrar: 'tekrar', set: 'set', soru: 'soru', ders: 'ders', bölüm: 'bölüm', litre: 'litre', lt: 'litre',
};

export const parseMeasure = (text: string): Measure | null => {
  const words = text.trim().toLocaleLowerCase('tr').split(/\s+/);
  for (let i = 0; i < words.length - 1; i++) {
    // "7.000 adım" yedi bindir, "1.5 saat" bir buçuk
    const amount = NUMBERS[words[i]] ?? (/^\d{1,3}(\.\d{3})+$/.test(words[i]) ? Number(words[i].replace(/\./g, '')) : /^\d+([.,]\d+)?$/.test(words[i]) ? Number(words[i].replace(',', '.')) : NaN);
    const unit = UNITS[words[i + 1]];
    if (unit && amount > 0) return unit === 'saat' ? { amount: amount * 60, unit: 'dakika' } : { amount, unit };
  }
  return null;
};

export const formatAmount = ({ amount, unit }: Measure): string => {
  if (unit === 'dakika' && amount >= 60) return `${trim(amount / 60)} saat`;
  return `${trim(amount)} ${unit}`;
};
/** Miktar düğmelerinin adımı. Daha ince sayı elle yazılır. */
export const stepOf = ({ amount, unit }: Measure): number => (unit === 'dakika' ? 5 : unit === 'km' || unit === 'litre' ? 0.5 : amount >= 1000 ? 500 : amount >= 50 ? 10 : 1);
const trim = (n: number) => (n >= 100 ? Math.round(n).toLocaleString('tr-TR') : String(Math.round(n * 10) / 10).replace('.', ','));

/** Ufuk ve widget için tek sözcüklük ad */
export const shortName = (name: string): string => {
  const words = name.trim().split(/\s+/);
  // "Sigarasız gün" gibi adlarda ayırt edici olan ilk kelimedir
  const last = words[words.length - 1] ?? '';
  const word = /^gün/i.test(last) ? words[0] : last;
  return word.charAt(0).toLocaleUpperCase('tr') + word.slice(1, 10);
};
