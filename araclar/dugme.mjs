/**
 * Yan uygulamaların halka düğmesi: public/ortak/dugme.css bunun çıktısıdır (npm run build:dock).
 * Günebakan'daki eşi src/components/Halka.tsx, ölçüler aynı kalmalı. Renkler uygulamanın kendi --ink, --sea ve --tint değişkenleridir.
 * Çizgi maskeyle çizilir: düğme uzasa da uçları yuvarlak, parça araları aynı kalır.
 */
import { writeFileSync } from 'node:fs';

const adres = (w, h, ic, ek = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'${ek}>${ic}</svg>`).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',')}")`;
const n = (v) => +v.toFixed(2);
/** 56 boyunda çizilir, düğmenin boyuna göre büyür küçülür */
const hap = (kalin, ara) => {
  const r = 28 - kalin / 2, yari = (ara + kalin) / 2, a = yari / r, W = 36;
  const x = 28 - r * Math.sin(a), y = 28 - r * Math.cos(a), alt = 56 - kalin / 2;
  const cizgi = (d) => `<path d='${d}' fill='none' stroke='#000' stroke-width='${kalin}' stroke-linecap='round'/>`;
  const sol = cizgi(`M${n(x)} ${n(y)}A${n(r)} ${n(r)} 0 0 0 ${n(x)} ${n(56 - y)}M${n(28 + yari)} ${n(kalin / 2)}H40M${n(28 + yari)} ${n(alt)}H40`);
  const sag = cizgi(`M${n(W - x)} ${n(y)}A${n(r)} ${n(r)} 0 0 1 ${n(W - x)} ${n(56 - y)}M${n(W - 28 - yari)} ${n(kalin / 2)}H-4M${n(W - 28 - yari)} ${n(alt)}H-4`);
  const uc = `<rect width='${W}' height='56'/>`;
  const orta = `<rect width='100' height='${kalin}'/><rect y='${n(56 - kalin)}' width='100' height='${kalin}'/>`;
  const katlar = [`${adres(W, 56, sol)} left/auto 100% no-repeat`, `${adres(W, 56, sag)} right/auto 100% no-repeat`, `${adres(100, 56, orta, " preserveAspectRatio='none'")} center/100% 100% no-repeat`, `${adres(W, 56, uc)} left/auto 100% no-repeat`, `${adres(W, 56, uc)} right/auto 100% no-repeat`].join(', ');
  // Ortadaki iki çizgiden uçların yeri düşülür, uçlar kendi çizimleriyle eklenir
  return `-webkit-mask: ${katlar}; -webkit-mask-composite: source-over, source-over, source-out, source-over; mask: ${katlar}; mask-composite: add, add, subtract, add;`;
};
const yuvarlak = (kalin, ara) => {
  const r = 28 - kalin / 2, ceyrek = (Math.PI * r) / 2, bos = ara + kalin;
  const m = `${adres(56, 56, `<circle cx='28' cy='28' r='${n(r)}' fill='none' stroke='#000' stroke-width='${kalin}' stroke-linecap='round' stroke-dasharray='${n(ceyrek - bos)} ${n(bos)}' stroke-dashoffset='${n(ceyrek / 2 - bos / 2)}'/>`)} center/100% 100% no-repeat`;
  return `-webkit-mask: ${m}; mask: ${m};`;
};
const HAP = ':is(.dugme, .kucuk, .cip[aria-checked=true], .cip[aria-pressed=true], .cip.sec, .dinlet button)';
const YUV = ':is(.say button, .yerSor button, .cal, .mik:not(.acik))';
const DOLU = ':is(.dugme:not(.bos, [aria-pressed=false]), .cip[aria-checked=true], .cip[aria-pressed=true], .cip.sec, .dinlet .sen, .cal, .mik:not(.acik))';
writeFileSync(
  new URL('../public/ortak/dugme.css', import.meta.url),
  `/* araclar/dugme.mjs yazar, elle değiştirme */
${HAP}, ${YUV} { position: relative; color: var(--ink); }
${HAP} { border-radius: 99px; }
${HAP}::before, ${YUV}::before { content: ''; position: absolute; inset: 0; background: var(--ink); pointer-events: none; }
${HAP}::before { ${hap(3.3, 3.4)} }
.dugme:not(.bos, [aria-pressed=false])::before { ${hap(4, 3.4)} }
${YUV}::before { ${yuvarlak(3.4, 3.2)} }
${DOLU} { background: repeating-linear-gradient(135deg, color-mix(in srgb, var(--sea) 30%, transparent) 0 2.4px, transparent 0 6.4px), var(--tint); }
:is(.dugme, .say button, .yerSor button, .cal):disabled { opacity: .4; cursor: default; }
@media (hover: hover) { :is(.dugme, .kucuk, .say button, .yerSor button, .cal, .mik):hover:not(:disabled) { opacity: .78; } }
`,
);
