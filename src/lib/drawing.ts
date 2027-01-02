/** Halkanın kapanma anının zamanları, saniye: son parça yanar, sonra ışık halkanın ortasına dolar. Ses dosyaları bu sürelere göre üretildi (araclar/sesler.py), değişirse sesler de yeniden üretilmeli */
export const drawingPlan = (index: number, closes: boolean, arcs = 4) => {
  const arc = index < arcs ? 0.6 : 0.4;
  const fillFrom = arc + 0.05;
  const fill = 0.9;
  const end = closes ? fillFrom + fill : arc;
  return { arc, fillFrom, fill, end, total: end + (closes ? 0.45 : 0.25) };
};
