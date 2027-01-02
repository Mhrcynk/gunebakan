/**
 * Beş uygulamanın ortak renkleri: "ışığını halkan versin" (kullanıcı onayladı, 2 Ocak 2027). Şimdilik yalnızca koyu ton vardır.
 * Kural: krem (bas) dokunulacak yerdir, yanan renk (dolgu) yapılmış olandır, kor sıradaki parçadır, template daha yapılmamıştır. Yanan renk başka anlamda kullanılmaz.
 * Tarayıcıda ortak/gorunum.js bunları --g-<ad> değişkeni yapar, Günebakan src/theme.web.ts ile, yan uygulamalar stil.css ile kullanır. iPhone uygulaması src/theme.ts ile doğrudan okur.
 * Yeni renk buraya eklenir, ekrana renk kodu yazılmaz. Testi gorunum.test.ts içinde.
 */
export const RENK = {
  /** Zemin */
  white: '#0E1220',
  /** Yazı */
  ink: '#F6EEDF',
  mute: '#A9AEBD',
  soft: '#CDD1DB',
  /** Boş alandaki örnek yazı */
  hint: '#9298A9',
  /** Dokunulacak yer: ana düğme, seçili seçenek, seçili sekme. Yazısı koyudur (onBas) */
  bas: '#F6EEDF',
  onBas: '#0E1220',
  hover: '#FFFFFF',
  /** Yapılmış olan: halkanın parçası, günün noktası, "Yaptın". Ateşin iki ucu: acik en parlak yeri, dolgu gövdesi */
  acik: '#FFE9B8',
  dolgu: '#FF9A2A',
  /** Yanan yerin üstündeki yazı */
  on: '#1B1203',
  onSoft: '#4A3510',
  /** Sıradaki parça: yanmaya hazır kor */
  kor: '#8F5D22',
  /** Daha yapılmamış parça */
  template: '#2A3149',
  /** Ikinci düğmenin kenarı, öne çıkan söz */
  own: '#FFBE63',
  sun: '#FFBE63',
  /** Kutunun, alanın ve ikinci düğmenin içi: zeminden bir ton açık */
  kutu: '#1A2034',
  sand: '#1A2034',
  /** Seçili satırın zemini */
  tint: '#2B2A33',
  line: '#242B40',
  /** Boş dairenin ve alanın kenarı */
  faint: '#66708F',
  danger: '#FF9C85',
  blush: '#3A2228',
  press: 'rgba(246,238,223,0.09)',
  /** Alttan açılan sayfanın arkası ve kenarı */
  veil: 'rgba(4,6,14,0.76)',
  edge: '#2A3149',
  /** Bilgisayarda sütunun iki yanı */
  side: '#090C17',
  /** Spor Yap'taki vücut: gövde ve daha çalışmamış yer */
  vucut: '#3B3561',
  vucutBos: '#2B2746',
  /** Yan uygulamaların zemini, yanan rengi, parlak ucu, koru, boş parçası, kutusu, yazısı ve ışığın ana ekrandaki adı */
  gecer: '#0D1714', gecerBoya: '#5FC98B', gecerAcik: '#CFF7D9', gecerKor: '#39704F', gecerBos: '#22382F', gecerKutu: '#1A2B24', gecerYazi: '#9FE3B8',
  ingilizce: '#0C1522', ingilizceBoya: '#5BAEF5', ingilizceAcik: '#D3EBFF', ingilizceKor: '#2F628F', ingilizceBos: '#223650', ingilizceKutu: '#19273A', ingilizceYazi: '#A4D3FF',
  kitap: '#1A0F17', kitapBoya: '#F27F9E', kitapAcik: '#FFDCE5', kitapKor: '#8F4660', kitapBos: '#3F2937', kitapKutu: '#2C1C27', kitapYazi: '#FFBACB',
  spor: '#12101F', sporBoya: '#9A7BF0', sporAcik: '#E6DCFF', sporKor: '#5E4B9C', sporBos: '#2F2A4E', sporKutu: '#211D38', sporYazi: '#C9B8FF',
};
/** Yıl sayfasının kâğıdı: yazıcı için beyaz zemin, koyu çizgi (Paper.web.tsx, paperFile.web.ts) */
export const KAGIT = { ...RENK, white: '#FFFFFF', ink: '#1C2030', mute: '#5B6072', soft: '#3A3F50', dolgu: '#F08A12', acik: '#FFC978', kor: '#F6C98A', template: '#B9BECC', own: '#A3580A', sun: '#F08A12', kutu: '#FFFFFF', sand: '#F3F1EC', line: '#DDDFE6', faint: '#A7ABBA', on: '#1B1203' };
/** Kapalı düğme ve satırın, basılamayan okun solukluğu. Yazısı seçilir kalır */
export const KAPALI = 0.5;
export const KAPALI_OK = 0.35;
/** Büyük yazı: küçük yazılar ve başlıklar ayrı büyür ki düzen kırılmasın */
export const BUYUK = { yazi: 1.2, baslik: 1.1 };
