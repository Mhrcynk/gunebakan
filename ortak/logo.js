/**
 * Günebakan'ın işareti: kapanmış halka ve ortasında yanan ışık. Giriş, açılış ekranı, uygulama simgesi ve dış sayfalar hep bunu çizer.
 * Kaynağı assets/logo.svg, testi dock.test.ts içinde.
 */
export const LOGO_KARE = { x: 36, y: 36, en: 440, boy: 440 };
export const LOGO_HALKA = 'M307.8 77.4A186 186 0 0 1 434.6 204.2M434.6 307.8A186 186 0 0 1 307.8 434.6M204.2 434.6A186 186 0 0 1 77.4 307.8M77.4 204.2A186 186 0 0 1 204.2 77.4';
export const LOGO_KALIN = 60;
export const LOGO_ISIK = { cx: 256, cy: 256, r: 92 };
/** 512 birimlik çizimin içi. Rengi RENK.dolgu, ortası parlak uçtan dolguya */
export const logoIci = (dolgu, acik, ad = 'gbLogo') => `<defs><linearGradient id="${ad}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${acik}"/><stop offset="1" stop-color="${dolgu}"/></linearGradient></defs><path d="${LOGO_HALKA}" fill="none" stroke="${dolgu}" stroke-width="${LOGO_KALIN}" stroke-linecap="round"/><circle cx="256" cy="256" r="92" fill="url(#${ad})"/>`;
