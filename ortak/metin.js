/**
 * Sayıyı ait olduğu kelimeye bağlar ki satır sonunda tek başına kalmasın: "4 kişi", "8 – 14 Mart", "3. gün", "March 8".
 * "ve" ile "o" da satır sonunda kalmaz, bağladığı kelimeyle iner. Yalnızca görünen yazıya uygulanır, kayda girmez. Günebakan'da ui.tsx içindeki Txt, yan uygulamalarda el() kullanır.
 */
export const birarada = (yazi) => yazi.replace(/(\d) – (?=\d)/g, '$1\u00A0–\u00A0').replace(/(^|[\s(“])(\d[\d.,:]*[’']?[a-zçğıöşü]*) (?=[a-zçğıöşü])/gi, '$1$2\u00A0').replace(/ (ve|o) /g, ' $1\u00A0').replace(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*) (?=\d)/g, '$1\u00A0').replace(/e-posta/g, 'e\u2060-\u2060posta');
