/**
 * Günebakan'ın işareti: kapanmış halka. Kaynağı assets/logo.svg, testi dock.test.ts içinde.
 * Ana ekrandaki ad, dock ve yan uygulamalar hep bunu çizer. Başka bir güneş çizilmez.
 */
export const LOGO_KARE = { x: 82, y: 2, en: 348, boy: 424 };
export const LOGO_DAIRE = 'M256 118C289 118 331 136 354 159C377 182 393 224 393 257C393 290 376 331 353 354C330 377 288 396 256 396C224 396 181 378 158 355C135 332 118 290 118 257C118 224 136 183 159 160C182 137 223 118 256 118Z';
export const LOGO_CIZGI = [
  { d: 'M135 242L256 137M141 298L307 145M165 339L349 178M203 367L369 213M258 379L379 274', renk: '#DD8B3F', kalin: 24 },
  { d: 'M287 111L300 113L312 116L324 122L335 128L345 136L355 144L365 153L373 163L380 174L386 186L390 198L393 210L397 222L398 226M404 287L400 300L395 312L388 323L380 333L373 343L365 353L356 362L347 371L337 378L326 384L314 390L303 396L291 401L287 402M225 400L214 396L202 390L191 385L179 380L168 374L157 367L147 359L139 349L131 338L125 327L119 316L113 304L110 292L109 287M112 225L115 213L119 201L123 189L128 177L135 165L143 155L153 147L164 140L175 133L186 127L197 121L209 117L221 114L226 113', renk: '#2A2418', kalin: 48 },
  { d: 'M133 100L109 69M256 58L256 18M379 100L403 69', renk: '#2A2418', kalin: 30 },
];
/** 512 birimlik logo çiziminin içi. kac: ilk kaç çizgi grubu, 2 verilirse üç ışın çizilmez */
export const logoIci = (kac = 3) => `<path d="${LOGO_DAIRE}" fill="#F8D3A2"/>${LOGO_CIZGI.slice(0, kac).map((p) => `<path d="${p.d}" fill="none" stroke="${p.renk}" stroke-width="${p.kalin}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`;
