/** Çizimin zamanları, saniye. Ses dosyaları bu sürelere göre üretildi: değişirse sesler de yeniden üretilmeli. */
export const drawingPlan = (index: number, closes: boolean, arcs = 4) => {
  const arc = index < arcs ? 0.62 : 0.4;
  const hatchFrom = arc + 0.25;
  const hatch = 1.5;
  const end = closes ? hatchFrom + hatch : arc;
  return { arc, hatchFrom, hatch, end, total: end + (closes ? 0.55 : 0.28) };
};
