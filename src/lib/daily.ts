import { type Day } from './calendar';
import { type Chain, dayParts, isLive, mustParts } from './chains';

/** Yalnızca öne çıkan zinciri taşı. Kayıtlı sırayı ve geçmiş haftaları değiştirme. */
export function daily(chains: Chain[], today: Day) {
  const due = dayParts(chains, today);
  const must = mustParts(chains, today);
  const live = chains.filter((c) => isLive(c, today));
  const lead = must.left[0] ?? due.left[0];
  const rows = lead ? [lead, ...live.filter((c) => c !== lead)] : live;
  const progress = due.all.length ? 1 - due.left.length / due.all.length : 0;
  return { rows, lead, must, progress, complete: progress === 1 };
}
