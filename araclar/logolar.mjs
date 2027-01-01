/** Yan uygulamaların logosunu ve İngilizce Öğren'in içeriğini, sayfa beklemeden çizilsin diye program dosyasına yazar; davet sayfasının İngilizce önizlemelisini de (npm run build:dock çalıştırır) */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const oku = (f) => readFileSync(f, 'utf8').trim();
const satir = ['gecer', 'ingilizce', 'kitap', 'spor'].map((id) => `  ${id}: '${oku(`public/${id}/logo.svg`)}',`).join('\n');
writeFileSync('ortak/logolar.js', `/** Yan uygulamaların kendi logoları. Kaynağı public/<uygulama>/logo.svg. Elle değiştirilmez, araclar/logolar.mjs yazar */\nexport const LOGOLAR = {\n${satir}\n};\n`);
const json = (f) => JSON.stringify(JSON.parse(oku(`public/ingilizce/${f}`)));
writeFileSync('public/ingilizce/veri.js', `/* araclar/logolar.mjs yazar: icerik.json ve İngilizce arayüzdeki karşılıkları, icerik-en.json */\nwindow.DileGelVeri={icerik:${json('icerik.json')},en:${json('icerik-en.json')}};\n`);

// Davetin İngilizce gönderilen bağlantısı: sayfa aynıdır, yalnızca sohbette görünen önizleme değişir
const ON = [
  ['<title>Günebakan daveti</title>', '<title>Günebakan invite</title>'],
  [/name="description" content="[^"]*"/, 'name="description" content="Günebakan is a simple calendar that keeps your habits ring by ring. You and your friend keep your chains side by side."'],
  [/og:title" content="[^"]*"/, 'og:title" content="Your friend invites you to Günebakan"'],
  [/og:description" content="[^"]*"/, 'og:description" content="You choose how many days a week. Each day you do it is a piece, a full week is a ring. Keep your chains side by side."'],
  ['og:locale" content="tr_TR"', 'og:locale" content="en_US"'],
];
mkdirSync('public/davet/en', { recursive: true });
writeFileSync('public/davet/en/index.html', ON.reduce((t, [a, b]) => t.replace(a, b), oku('public/davet/index.html')) + '\n');
