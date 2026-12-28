import data from '@/data/oneriler.json';
import { Day, mondayOf, WEEK } from './calendar';
import { Chain, countIn, firstWeek, Goal, goalOf, isClosed, isLive, isWaiting } from './chains';
import { formatAmount, parseMeasure } from './measure';

/**
 * Konuya göre öneriler. İçerik src/data/oneriler.json dosyasındadır, kaynaklar da orada yazar.
 * Kurallar burada: konu, kullanıcının yazdığı addan bulunur. Konu bulunamazsa alakasız örnek gösterilmez.
 */
export type Tip = { text: string; source?: string; url?: string };
export type Idea = { name: string; tiny: string; goal: Goal };
export type Topic = { id: string; label: string; keys: string[]; ideas: Idea[]; tiny: string[]; why: string; title: string; cue: string; goal: Goal; /** Bu konuda artırırken aşılmayacak gün sayısı */ most: Goal; /** Bırakma konusu: küçük hali yoktur, gün sayısı azaltmak önerilmez */ quit?: boolean; tips: Tip[] };

export const TOPICS = data.topics as Topic[];
/** Öne çıkan konular, sırasıyla. Haftalık taramada güncellenir. */
export const FEATURED = data.featured.map((id) => TOPICS.find((t) => t.id === id)).filter((t): t is Topic => !!t);
export const GENERAL = data.general as Tip[];
export const UPDATED = data.updated;

const FOLD: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };
/** Türkçe harf farkı ve noktalama aramayı bozmasın */
export const plain = (text: string) => ` ${text.toLocaleLowerCase('tr').replace(/[ışğüöçâîû]/g, (c) => FOLD[c]).replace(/[^a-z0-9-]+/g, ' ').trim()} `;

/**
 * En uzun eşleşen anahtar kazanır: "sosyal medya", "medya"dan önce gelir.
 * "=" tam kelime, "-" yalnızca başka ipucu yoksa geçerli birim ("sayfa"), "~" Türkçe harfiyle aranan ("şınav", "sınav" değil).
 */
export const topicOf = (name: string): Topic | null => {
  const text = plain(name);
  const raw = name.toLocaleLowerCase('tr');
  let best: { topic: Topic; size: number } | null = null;
  for (const topic of TOPICS)
    for (const key of topic.keys) {
      const sign = '=-~'.includes(key[0]) ? key[0] : '';
      const k = sign ? key.slice(1) : key;
      if (sign === '~' ? !raw.includes(k) : !text.includes(sign === '=' ? ` ${k} ` : ` ${k}`)) continue;
      // Kısa kökler yalnızca kelimenin tamamına yakınsa sayılır
      if (!sign && k.length <= 3 && !new RegExp(` ${k}[a-z]{0,3} `).test(text)) continue;
      const size = sign === '-' ? 1 : sign === '~' ? k.length + 1 : k.length;
      if (!best || size > best.size) best = { topic, size };
    }
  return best?.topic ?? null;
};

const LANGUAGES = ['İngilizce', 'İspanyolca', 'Almanca', 'Fransızca', 'İtalyanca', 'Japonca', 'Rusça', 'Arapça', 'Korece', 'Çince', 'Yunanca'];
const INSTRUMENTS = ['bas gitar', 'gitar', 'piyano', 'keman', 'bağlama', 'davul', 'ukulele', 'ney', 'saz'];
const CODES = ['Python', 'JavaScript', 'SQL'];
const pick = (list: string[], name: string, other: string) => list.find((l) => plain(name).includes(` ${plain(l).trim()}`)) ?? other;
const capital = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

/** Konunun ölçülü örnekleri. Dil ve enstrüman adı kullanıcının yazdığından gelir. */
export const ideasFor = (name: string, topic: Topic | null): Idea[] => {
  const own = name.trim();
  if (topic) return topic.ideas.map((i) => ({ ...i, name: i.name.replace('{dil}', pick(LANGUAGES, own, 'dil çalışması')).replace('{kod}', pick(CODES, own, 'kodlama')).replace('{enstruman}', pick(INSTRUMENTS, own, 'müzik çalışması')) }));
  // Tanımadığımız konuda yalnızca kendi yazdığına ölçü eklenir
  if (own.length < 3 || parseMeasure(own)) return [];
  const small = own.charAt(0).toLocaleLowerCase('tr') + own.slice(1);
  return [
    { name: `10 dakika ${small}`.slice(0, 40), tiny: '2 dakika', goal: 4 },
    { name: `Yarım saat ${small}`.slice(0, 40), tiny: '5 dakika', goal: 3 },
    { name: `Haftada bir ${small}`.slice(0, 40), tiny: '5 dakika', goal: 1 },
  ];
};

/** Zor günün en azı: önce kendi ölçüsünden, sonra konudan */
export const tiniesFor = (name: string, topic: Topic | null): string[] => {
  if (topic?.quit) return [];
  const m = parseMeasure(name);
  const fromIdea = topic?.ideas.find((i) => plain(i.name) === plain(name))?.tiny;
  const own = m && m.amount > 1 ? formatAmount({ unit: m.unit, amount: m.unit === 'dakika' ? (m.amount >= 20 ? 5 : 2) : m.unit === 'adım' ? Math.max(500, Math.round(m.amount / 4 / 500) * 500) : 1 }) : null;
  return [...new Set([fromIdea, own, ...(topic?.tiny ?? (own ? [] : ['2 dakika', '5 dakika']))].filter((x): x is string => !!x))].slice(0, 3);
};

export const goalText = (goal: number) => (goal === 7 ? 'Her gün' : `Haftada ${goal} gün`);

/** Zincirin gidişine göre gün sayısı önerisi. Üç tam hafta geçmeden konuşmaz. */
export type Step = { goal: Goal; text: string };
export const stepFor = (c: Chain, today: Day): Step | null => {
  if (!isLive(c, today) || isWaiting(c, today)) return null;
  const current = mondayOf(today);
  const full = [1, 2, 3, 4].map((i) => current - i * WEEK).filter((w) => w > firstWeek(c));
  // Gün sayısı yeni değiştiyse eski haftalara bakıp yeniden önerme
  const same = full.filter((w) => goalOf(c, w) === c.goal);
  if (same.length < 3 || same.length !== full.length) return null;
  const closed = same.filter((w) => isClosed(c, w)).length;
  const average = same.reduce((a, w) => a + countIn(c, w), 0) / same.length;
  const topic = topicOf(c.name);
  if (topic?.quit) return null;
  const most = topic?.most ?? 7;
  if (closed <= 1 && average >= 0.5 && c.goal > 1) {
    const goal = Math.max(1, Math.min(c.goal - 1, Math.round(average))) as Goal;
    return { goal, text: `Son ${same.length} haftada ${closed ? 'halka yalnızca bir kez kapandı' : 'halka hiç kapanmadı'}. ${goalText(goal)} dene, kapanan halka devam ettirir.` };
  }
  if (closed === 4 && average > c.goal && c.goal < most) {
    const goal = (c.goal + 1) as Goal;
    return { goal, text: `Dört hafta üst üste kapandı, üstüne fazladan gün de ekledin. İstersen haftada ${goal} güne çık.` };
  }
  return null;
};

export const tipsFor = (c: Chain): Tip[] => topicOf(c.name)?.tips ?? GENERAL;

/** Ana ekranın haftalık önerisi: önce gidişe göre olan, yoksa sıradaki zincirin konusundan */
export type Pick = { chain: Chain; tip: Tip; step: Step | null };
export const weeklyPick = (chains: Chain[], today: Day): Pick | null => {
  const live = chains.filter((c) => isLive(c, today));
  if (!live.length) return null;
  for (const chain of live) {
    const step = stepFor(chain, today);
    if (step) return { chain, step, tip: { text: step.text } };
  }
  const turn = Math.floor(mondayOf(today) / WEEK);
  const chain = live[turn % live.length];
  const tips = tipsFor(chain);
  return { chain, step: null, tip: tips[Math.floor(turn / live.length) % tips.length] };
};
