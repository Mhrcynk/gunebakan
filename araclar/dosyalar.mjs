/** Yayın klasöründeki dosyaların listesi. public/sw.js yeni sürümü bununla bütün olarak saklar. "npm run build:web" çalıştırır */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const kok = process.argv[2] ?? 'dist';
const gez = (d) => readdirSync(`${kok}/${d}`, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? gez(`${d}/${f.name}`) : [`${d}/${f.name}`]));
// expo-router'ın hata sayfası resimleri ve sesler açılış için gerekmez, istenince iner
const liste = [...gez('_expo'), ...gez('assets')].filter((f) => /\.(js|css|woff2|ttf)$/.test(f)).map((f) => `/gunebakan/${f}`);
// Sayfanın başındaki ortak program da listede olmalı: sw.js listede olmayan dosyayı görünce yeni sürümü almaz
for (const [, f] of readFileSync(`${kok}/index.html`, 'utf8').matchAll(/src="(\/gunebakan\/ortak\/[^"]+)"/g)) if (!liste.includes(f)) liste.push(f);
writeFileSync(`${kok}/dosyalar.json`, JSON.stringify(liste));
console.log(`${liste.length} dosya listelendi`);
