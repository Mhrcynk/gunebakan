import { type Day, mondayOf, toDay, toISO } from './calendar';
import { type Chain, livedIn } from './chains';
import { type SisterId, type SisterNotes, noteOf, sisterOf } from './sisters';

/** Halkaya takılan iz: o hafta yan uygulamada biten kitap ya da ders. Kendiliğinden gelir, elle eklenmez, arkadaş görmez */
export type Mark = { week: Day; kind: SisterId; text: string };
export const marksOf = (sisters: SisterNotes, chain: Chain): Mark[] => {
  const link = sisterOf(sisters, chain.id);
  if (!link) return [];
  return Object.entries(sisters[link.sister.id]?.izler ?? {})
    .filter(([k, text]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && !!text)
    .map(([k, text]) => ({ week: mondayOf(toDay(k)), kind: link.sister.id, text: noteOf(sisters[link.sister.id], 'izler', k) || text }))
    .filter((m) => livedIn(chain, m.week))
    .sort((a, b) => a.week - b.week);
};
export const markIn = (marks: Mark[], week: Day): string => marks.find((m) => toISO(m.week) === toISO(week))?.text ?? '';
