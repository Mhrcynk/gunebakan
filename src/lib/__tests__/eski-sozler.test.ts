type Entry = { name: string; isDirectory: () => boolean };
const { readdirSync, readFileSync } = jest.requireActual('fs') as { readdirSync: (d: string, o: { withFileTypes: true }) => Entry[]; readFileSync: (f: string, e: 'utf8') => string };
const join = (a: string, b: string) => `${a}/${b}`;

/** Kaldırılan sözler. Bir şey uygulamadan kalkınca buraya eklenir ki hiçbir ekranda kalmasın. */
const GONE = [/iş daha gerek/, /DaySun/, /Bugün içmedi[mn]/, /Hiç içmedim/, /Ben’de, Biten/, /Ben ekranında durur/, /başlığın yanında halkası/, /Uygulamalar ekranında anahtarını/, /sawSunday/, /Bir gün payın var/, /Resminin çevresi turuncuysa/, /Bugünkü zincirlerin hepsi tamamlanınca/, /Bugün tamam, güneş doğdu/, /her gün gerekli/, /İşaretle, halkana bir parça/, /Son işaretin/, /uygunZincir/, /kendiliğinden bağlansın/, /Zincire bağlı değil/, /Yapınca Yaptım’a dokun/, /Gün bitince Direndim’e dokun/, /Senden neyi/, /emeğin toplanır/, /gün daha, halka kapanır/, /Payı halkadan kalkar/, /Haftada en az \$/, /[Gg]üneşe (bir daha )?dokun(unca|up)/, /Ayarlar'daki (Bildirimler|Biten)/, /Arkadaşla yap['<]/, /Kimi çağıracaksın/, /Bağlantı hazırla'/, /pathname: '\/weeks/, /\/(comeback|sunday)\/\[id\]/, /Birlikte zinciriniz/, /Yarınki sana bir satır/, /Ucunda bir şey olsun/, /note="Günlük ve haftalık"/, /yıl boyunca sürer/, /Unuttuğun günün üstüne/, /\} gün daha`/, /Önce bunlar otursun/, /'\/brake'/, /[Hh]alkalar(ınız)?(\n| )?birbirine geç/, /Daveti(n yolda|n hazır| geri çek)/, /ikinizin de kendi zinciri/i, /[Aa]lt çubu/, /haftada dört gün/i, />Zincir</, /Zincir'i (açmak|oradan)/, /name": "Zincir"/, /Bugünden bir satır/, /Bugün nasıl geçti/, /Caveat|Sofia ?Sans/, /# Zinciri Kırma/, /["'>]Zinciri Kırma(?!" yöntem)/, /Zinciri Kırma('yı| için)/, /Güneşi (Boya|Kaçırma)/, /font\.(display|number|bold|semibold|hand|medium)\b/, /neyin ardından\?/i, /en azı/i, /[Uu]zak dur/, /title=.*Bugün tamam/, /done \? 'Tamam'/, /bugün tamam, gün/, /küçük hali\b.*>/i, /Dile Gel|Sayfa Arası/, /(?<![\p{L}'])Geçer(?!\p{L}|li)(?= ?[’',.:;<])/u, /'#(5F5644|FBE6C8|F9D9AE|F6D9B5)'/];

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.name === '__tests__' ? [] : f.isDirectory() ? files(join(dir, f.name)) : [join(dir, f.name)]));

test('kaldırılan sözler ve renkler hiçbir ekranda kalmaz', () => {
  const all = [...files('src'), ...files('widgets'), ...files('ortak'), ...files('bildirim').filter((f) => !f.endsWith('islev.js')), ...['gecer', 'ingilizce', 'kitap', 'spor', 'gizlilik', 'davet', 'giris'].flatMap((d) => files(`public/${d}`)).filter((f) => /\.(html|js|css|json|ics)$/.test(f)), 'public/index.html', 'public/manifest.json', 'public/sw.js', 'README.md', 'app.json'];
  const left = all.flatMap((f) => GONE.filter((g) => g.test(readFileSync(f, 'utf8'))).map((g) => `${f}: ${g}`));
  expect(left).toEqual([]);
});
