/** Yan uygulamaların logosunu ve Dile Gel'in içeriğini, sayfa beklemeden çizilsin diye program dosyasına yazar (npm run build:dock çalıştırır) */
import { readFileSync, writeFileSync } from 'node:fs';
const oku = (f) => readFileSync(f, 'utf8').trim();
const satir = ['gecer', 'ingilizce', 'kitap'].map((id) => `  ${id}: '${oku(`public/${id}/logo.svg`)}',`).join('\n');
writeFileSync('ortak/logolar.js', `/** Yan uygulamaların kendi logoları. Kaynağı public/<uygulama>/logo.svg. Elle değiştirilmez, araclar/logolar.mjs yazar */\nexport const LOGOLAR = {\n${satir}\n};\n`);
const json = (f) => JSON.stringify(JSON.parse(oku(`public/ingilizce/${f}`)));
writeFileSync('public/ingilizce/veri.js', `/* araclar/logolar.mjs yazar: icerik.json ve halka.json */\nwindow.DileGelVeri={icerik:${json('icerik.json')},halka:${json('halka.json')}};\n`);
