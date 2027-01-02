/**
 * Dört uygulamanın ortak renkleri, açık ve koyu. Tarayıcıda ortak/gorunum.js bunları --g-<ad> değişkeni yapar,
 * Günebakan src/theme.web.ts ile, yan uygulamalar stil.css ile bu değişkenleri kullanır. iPhone uygulaması src/theme.ts ile doğrudan okur.
 * Yeni renk buraya iki hâliyle eklenir, ekrana renk kodu yazılmaz. Testi gorunum.test.ts içinde.
 */
export const ACIK = {
  ink: '#2A2418',
  /** Dolu düğmenin, seçili yerin ve işaretli günün üstündeki yazı. onSoft: aynı yerde ikinci derece yazı */
  on: '#2A2418',
  onSoft: '#4F4839',
  /** Kutunun ve kutudaki boş yerlerin içi: koyuda zeminden bir ton açık */
  kutu: '#FFFFFF',
  /** Açık anahtarın topuzu */
  topuz: '#FFFFFF',
  /** Dolu düğmenin ve seçili seçeneğin boyası. tint'ten doygundur: tint yüzeydir, üstü taranır */
  dolgu: '#F6B565',
  /** Boyalı simgenin yeri. Çizgisi ink olduğundan koyuda dolu düğme gibi parlamaz */
  simgeBoya: '#F8C583',
  sun: '#DD8B3F',
  /** Turuncunun koyusu: taramanın ikinci katı, bekleyen çağrı noktası */
  deep: '#C2712A',
  /** Arkadaşın yeşili: iki kişilik simgenin ikinci halkası */
  es: '#CFE3C0',
  esKoyu: '#5E9A52',
  /** Boyalı günün ve dolu halkanın kalem izi: boyasından (dolgu) bir ton koyu, üstündeki sayı rahat okunur */
  hatch: '#EBA24E',
  hatchDeep: '#DD8B3F',
  /** Kendi yazdığın satır: turuncunun zeminde okunan hâli */
  own: '#9E5917',
  tint: '#F8D3A2',
  sand: '#FCEFDD',
  template: '#A79B80',
  danger: '#A3341A',
  /** Silme düğmesinin üstüne gelince */
  blush: '#FBEAE5',
  line: '#E4DFD3',
  faint: '#CFC7B5',
  mute: '#6B6250',
  /** Boş alandaki örnek yazı */
  hint: '#7D735F',
  /** Yan uygulamalarda ikinci derece yazı */
  soft: '#4F4839',
  /** Bilgisayarda sütunun iki yanı */
  side: '#EFE7D6',
  /** Zemin. Koyu düğmenin yazısı da budur */
  white: '#FFFFFF',
  /** Dolu düğmenin üstüne gelince */
  hover: '#443B28',
  press: 'rgba(42,36,24,0.07)',
  /** Kutunun yumuşak gölgesi */
  golge: 'rgba(122,82,24,0.38)',
  /** Spor Yap'taki vücut: gövde ve daha çalışmamış yer */
  vucut: '#E9E3D6',
  vucutBos: '#D6CEBD',
  /** Alttan açılan sayfanın arkası ve kenarı */
  veil: 'rgba(42,36,24,0.45)',
  edge: 'rgba(255,255,255,0)',
  /** Yan uygulamaların kart zeminleri */
  gecer: '#EDF5E6',
  ingilizce: '#E6F1F5',
  kitap: '#FBEEF0',
  spor: '#F2EFFA',
  /** Uygulamalar ekranında her uygulamanın kendi dolu düğmesi: boyası ve taraması. Yan uygulamanın stil.css'indeki --dolu ve --dsea ile aynıdır */
  gecerBoya: '#A5D386',
  gecerTara: '#5B8F47',
  ingilizceBoya: '#8CCAE2',
  ingilizceTara: '#2F7F9E',
  kitapBoya: '#F2A5B1',
  kitapTara: '#A24B5C',
  sporBoya: '#B9A7EA',
  sporTara: '#6A58AB',
  /** Yan uygulamanın göğü: boyasının açık tonu. Telefonun üst şeridi de bu renktir */
  gecerGok: '#DBEDCF',
  ingilizceGok: '#D1EAF3',
  kitapGok: '#FADBE0',
  sporGok: '#E3DCF7',
  /** Bugün'ün göğü saate göre (src/components/Sky.tsx). gokYazi, gokIsik: gecede yazı, yıldız ve güneşin çizgisi */
  gokSabah: '#FCE9D4',
  gokOgle: '#FDF1CF',
  gokAksam: '#F9D2B4',
  gokGece: '#2D3150',
  gokYazi: '#FFF6EA',
  gokIsik: '#F8D3A2',
};
/**
 * "Kömür" (kullanıcı seçti, 31 Aralık 2026, önceki "Gece" kahverengiydi). Zemin gri, kutular bir ton açık,
 * dolu yerler açık görünümdeki gibi parlak ve üstündeki yazı koyudur.
 */
export const KOYU = {
  ink: '#F3F1EC',
  on: '#2A2418',
  onSoft: '#4F4839',
  kutu: '#212529',
  topuz: '#FFFFFF',
  dolgu: '#F3B368',
  simgeBoya: '#6B4418',
  sun: '#E8994C',
  deep: '#C97A34',
  es: '#35502B',
  esKoyu: '#7FB568',
  hatch: '#E2A055',
  hatchDeep: '#D08A3E',
  own: '#F2B36F',
  tint: '#F3BC7C',
  sand: '#2B3035',
  template: '#929BA5',
  danger: '#F0927A',
  blush: '#3B2624',
  line: '#444B53',
  faint: '#7B848E',
  mute: '#BAC1C9',
  hint: '#A3ABB4',
  soft: '#D3D8DD',
  side: '#0D0F11',
  white: '#15171A',
  hover: '#D3D8DD',
  press: 'rgba(243,241,236,0.1)',
  golge: 'rgba(0,0,0,0.5)',
  vucut: '#363C43',
  vucutBos: '#4A525B',
  veil: 'rgba(0,0,0,0.62)',
  edge: '#444B53',
  gecer: '#22302A',
  ingilizce: '#1D303B',
  kitap: '#35252D',
  spor: '#272338',
  gecerBoya: '#BBD9A6',
  gecerTara: '#5B8F47',
  ingilizceBoya: '#A9D3E2',
  ingilizceTara: '#2F7F9E',
  kitapBoya: '#EDB9C1',
  kitapTara: '#A24B5C',
  sporBoya: '#C9BBEA',
  sporTara: '#6A58AB',
  gecerGok: '#3D463C',
  ingilizceGok: '#39444A',
  kitapGok: '#493E42',
  sporGok: '#403E4C',
  gokSabah: '#4A3B33',
  gokOgle: '#464029',
  gokAksam: '#573A30',
  gokGece: '#232743',
  gokYazi: '#FFF6EA',
  gokIsik: '#F3BC7C',
};
/** Kapalı düğme ve satırın, basılamayan okun solukluğu. Yazısı seçilir kalır */
export const KAPALI = 0.55;
export const KAPALI_OK = 0.4;
/** Logoların içi iki görünümde de aynı kalır, yalnızca koyu çizgileri değişir */
export const LOGO_ICI = '#F8D3A2';
/** Büyük yazı: küçük yazılar ve başlıklar ayrı büyür ki düzen kırılmasın */
export const BUYUK = { yazi: 1.2, baslik: 1.1 };

const web = typeof document !== 'undefined';
const ton = (ad, koyu) => (web ? `var(--g-${ad})` : (koyu ? KOYU : ACIK)[ad]);
/** Çizim metnindeki koyu çizgi rengini görünüme uydurur. Tarayıcıda değişkenle, telefonda renk koduyla. zemin: çizginin altındaki daire de uyar */
export const cizgiRengi = (svg, koyu = false, zemin = false) => {
  const o = svg.replace(/#2A2418/gi, ton('ink', koyu)).replace(/#6B6250/gi, ton('mute', koyu));
  return zemin ? o.replace(/#F8D3A2|#F8C583/gi, ton('simgeBoya', koyu)) : o;
};
