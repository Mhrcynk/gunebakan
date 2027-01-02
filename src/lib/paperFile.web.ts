import { KAGIT } from '../../ortak/renk';
import type { Way } from './paperFile';
import { CARD } from './ringCard';
import { PAPER } from './yearPage';

const phone = () => /iPhone|iPad|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const home = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const paperWay = (): Way => {
  try {
    return phone() && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) ? 'share' : 'save';
  } catch {
    return 'save';
  }
};
/** Ana ekrandan açılan iPhone sayfası yazdırma penceresi açmayabilir; orada paylaşma listesindeki Yazdır kullanılır */
export const canPrint = () => typeof window.print === 'function' && !(home() && /iPhone|iPad|Macintosh/.test(navigator.userAgent) && phone());

/** Ekrandaki kâğıtların çizimi, renkleri kâğıdın renkleriyle yazılmış */
const drawings = (): string[] =>
  [...document.querySelectorAll('[data-kagit] svg')].map((el) => {
    const svg = el.cloneNode(true) as SVGElement;
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', String(PAPER.width));
    svg.setAttribute('height', String(PAPER.height));
    svg.removeAttribute('style');
    return svg.outerHTML.replace(/var\(--g-(\w+)\)/g, (_, k: keyof typeof KAGIT) => KAGIT[k]);
  });

const asData = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(b); });
let faces: Promise<string> | null = null;
/** Görselin içindeki yazı sayfanın yazı tipini göremez, tip çizimin içine konur */
const fontFaces = () => (faces ??= Promise.all([...document.querySelectorAll<HTMLLinkElement>('link[rel=preload][as=font]')].map(async (l) => {
  const r = await fetch(l.href);
  if (!r.ok) throw new Error('yazi');
  return `@font-face{font-family:${/600/.test(l.href) ? 'Outfit_600SemiBold' : /500/.test(l.href) ? 'Outfit_500Medium' : 'Outfit_400Regular'};src:url(${await asData(await r.blob())}) format('woff2')}`;
})).then((l) => l.join(''), (e) => { faces = null; throw e; }));

/** Baskıda net dursun: bir nokta 3 piksel, A4'te yaklaşık 216 dpi */
const ZOOM = 3;
const toPng = async (svg: string, name: string, size: { width: number; height: number } = PAPER, zoom = ZOOM): Promise<File> => {
  const css = await fontFaces();
  const full = svg.replace(/^(<svg[^>]*>)/, `$1<style>${css}</style>`);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(full)}`;
  await img.decode();
  const c = document.createElement('canvas');
  [c.width, c.height] = [size.width * zoom, size.height * zoom];
  const g = c.getContext('2d')!;
  const draw = () => g.drawImage(img, 0, 0, c.width, c.height);
  draw();
  // Safari çizimin içindeki yazı tipini ilk çizişte yetiştiremez
  await new Promise((r) => setTimeout(r, 150));
  draw();
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('gorsel');
  return new File([blob], name, { type: 'image/png' });
};
export const paperFiles = async (name: string): Promise<File[]> => {
  const all = drawings();
  const out: File[] = [];
  for (const [i, d] of all.entries()) out.push(await toPng(d, `${name}${all.length > 1 ? `-${i + 1}` : ''}.png`));
  return out;
};

/** Kapanan halkanın görseli, 1080'e 1350 */
export const cardFiles = async (svg: string, name: string): Promise<File[]> => [await toPng(svg, `${name}.png`, CARD, 2)];

export const sendPapers = async (files: File[]): Promise<boolean> => {
  if (!files.length) return false;
  if (paperWay() === 'share') {
    try {
      await navigator.share({ files });
      return true;
    } catch (e) {
      if ((e as { name?: string }).name === 'AbortError') return false;
      // Paylaşma penceresi açılamadıysa indirilir
    }
  }
  for (const f of files) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  return true;
};

/** Yazıcıya yalnızca kâğıtlar gider, her biri kendi sayfasında */
export const printPapers = async (): Promise<void> => {
  document.getElementById('baski')?.remove();
  const box = document.createElement('div');
  box.id = 'baski';
  box.innerHTML = `<style>#baski{display:none}@media print{@page{size:A4 portrait;margin:0}html,body{height:auto!important;overflow:visible!important;background:#fff!important}body>*:not(#baski){display:none!important}#baski{display:block}#baski svg{display:block;width:100%;height:auto;max-height:100vh;break-after:page;break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}#baski svg:last-of-type{break-after:auto}}</style>${drawings().join('')}`;
  document.body.append(box);
  await document.fonts?.ready;
  // iPhone yazdırma penceresini beklemez: kutu hemen kaldırılsa boş sayfa çıkardı
  window.addEventListener('afterprint', () => setTimeout(() => box.remove(), 1000), { once: true });
  window.print();
};
