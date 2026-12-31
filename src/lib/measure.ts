/** "10 sayfa kitap" ya da "10 pages a day" gibi bir addan miktarı ve birimi okur. Adı kişi yazdığı için seçilen dile bakılmaz, ikisi de tanınır. Okuyamazsa gün sayılır. */
import { basHarf, iki, sayi } from '../../ortak/dil';
export type Measure = { amount: number; unit: string };

const NUMBERS: Record<string, number> = { yarım: 0.5, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30,
  half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30 };
const UNITS: Record<string, string> = {
  sayfa: 'sayfa', dakika: 'dakika', dk: 'dakika', saat: 'saat', km: 'km', kilometre: 'km', adım: 'adım', bardak: 'bardak',
  kelime: 'kelime', cümle: 'cümle', tekrar: 'tekrar', set: 'set', soru: 'soru', ders: 'ders', bölüm: 'bölüm', litre: 'litre', lt: 'litre',
  page: 'sayfa', pages: 'sayfa', minute: 'dakika', minutes: 'dakika', min: 'dakika', mins: 'dakika', hour: 'saat', hours: 'saat', kilometer: 'km', kilometers: 'km', step: 'adım', steps: 'adım', glass: 'bardak', glasses: 'bardak',
  word: 'kelime', words: 'kelime', sentence: 'cümle', sentences: 'cümle', rep: 'tekrar', reps: 'tekrar', sets: 'set', question: 'soru', questions: 'soru', lesson: 'ders', lessons: 'ders', chapter: 'bölüm', chapters: 'bölüm', liter: 'litre', liters: 'litre', litres: 'litre',
};
/** Birimin İngilizcesi: tek, çok */
const ENGLISH: Record<string, [string, string]> = {
  sayfa: ['page', 'pages'], dakika: ['minute', 'minutes'], saat: ['hour', 'hours'], km: ['km', 'km'], adım: ['step', 'steps'], bardak: ['glass', 'glasses'],
  kelime: ['word', 'words'], cümle: ['sentence', 'sentences'], tekrar: ['rep', 'reps'], set: ['set', 'sets'], soru: ['question', 'questions'], ders: ['lesson', 'lessons'], bölüm: ['chapter', 'chapters'], litre: ['liter', 'liters'],
};

export const parseMeasure = (text: string): Measure | null => {
  // Türkçe küçültme "MINUTES" içindeki I'yı ı yapar, birim iki dilin harfiyle aranır
  const words = text.trim().split(/\s+/).map((w) => w.toLocaleLowerCase('tr'));
  const plain = text.trim().toLowerCase().split(/\s+/);
  for (let i = 0; i < words.length - 1; i++) {
    // "7.000 adım" ve "7,000 steps" yedi bindir, "1.5 saat" bir buçuk
    const amount = NUMBERS[words[i]] ?? NUMBERS[plain[i]] ?? (/^\d{1,3}([.,]\d{3})+$/.test(words[i]) ? Number(words[i].replace(/[.,]/g, '')) : /^\d+([.,]\d+)?$/.test(words[i]) ? Number(words[i].replace(',', '.')) : NaN);
    // "half an hour": aradaki an atlanır
    const next = amount === 0.5 && /^an?$/.test(words[i + 1]) ? i + 2 : i + 1;
    const unit = UNITS[words[next]] ?? UNITS[plain[next]];
    if (unit && amount > 0) return unit === 'saat' ? { amount: amount * 60, unit: 'dakika' } : { amount, unit };
  }
  return null;
};

export const formatAmount = ({ amount, unit }: Measure): string => {
  const [n, u] = unit === 'dakika' && amount >= 60 ? [amount / 60, 'saat'] : [amount, unit];
  // Yazılan sayı 1 ise İngilizcesi tekildir
  const shown = trim(n);
  return `${shown} ${iki(u, ENGLISH[u]?.[shown === '1' ? 0 : 1] ?? u)}`;
};
const trim = (n: number) => (n >= 100 ? sayi(Math.round(n)) : iki(String(Math.round(n * 10) / 10).replace('.', ','), String(Math.round(n * 10) / 10)));

/** Widget için kısa ad: sığıyorsa olduğu gibi, uzunsa ayırt edici sözcük */
export const shortName = (name: string): string => {
  const words = name.trim().split(/\s+/);
  if (name.trim().length <= 12) return words.join(' ');
  // "Sigarasız gün" gibi adlarda ayırt edici olan ilk kelimedir
  const last = words[words.length - 1] ?? '';
  const word = /^(gün|day)/i.test(last) ? words[0] : last;
  return basHarf(word).slice(0, 10);
};
