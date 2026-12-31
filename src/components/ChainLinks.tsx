import { router } from 'expo-router';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { logoSvg } from '../../ortak/dock';
import { aimLine, aimState, doneList } from '@/lib/aim';
import { Day, mondayOf, toISO } from '@/lib/calendar';
import { Chain, isWaiting, pagesOf } from '@/lib/chains';
import { useLook } from '@/lib/look';
import { openSister } from '@/lib/openSister';
import { openUrge, urgeNote } from '@/lib/urge';
import { sisterOf } from '@/lib/sisters';
import { freeChains, friendLine, groupSay, namesOf, startsLine } from '@/lib/together';
import { isWork, leaveNote } from '@/lib/workdays';
import { useStore } from '@/state/store';
import { Box } from './Box';
import { Row } from './Row';

/** Zincirin bağları, haftanın altında sırayla: birlikte, ucundaki, defter, izinler ve bağlı uygulama. week: seçilen halkanın haftası */
export function ChainLinks({ chain, year, week, past }: { chain: Chain; year: number; week: Day; /** Eski ya da gelecek yılın sayfası: bugünü anlatan satırlar durmaz */ past?: boolean }) {
  const { state, today, cloud, together } = useStore();
  const { dark } = useLook();
  const params = { id: chain.id };
  const g = together.groupOf(chain);
  const now = mondayOf(today);
  const tip = aimState(chain, g, today);
  const pages = pagesOf(chain, year).length;
  const link = sisterOf(cloud.sisters, chain.id, toISO(week));
  const shared = !!chain.ortak?.kod;
  const canCall = shared || freeChains([chain], today).length > 0;
  const tipNote = tip && `${tip.aim.ad}, ${chain.archived && tip.kind === 'going' ? 'zincirle birlikte durdu' : aimLine(tip)}`;
  const withRow = !past && cloud.status !== 'none' && !chain.archived && canCall;
  // Birlikte yürünen zincirde ikisi aynı ekranı açar: tek satır yeter
  const joined = withRow && !!g?.mates.length;
  const mates = () => {
    if (!shared) return 'Bir arkadaşını çağır, herkes kendi halkasını kapatır';
    if (!g?.mates.length) return 'Arkadaşın bekleniyor';
    const line = startsLine(chain, g, now) || (g.mates.length === 1 ? friendLine(g.mates[0].chain, now, today) : groupSay(chain, together.me, g, now, today));
    return `${line.charAt(0).toLocaleUpperCase('tr')}${line.slice(1)}\n${tipNote ? `Zincirin ucunda ${tipNote}` : 'Zincirin ucuna yapacağınız bir şey yazabilirsiniz'}`;
  };
  return (
    <Box rows>
      {withRow && <Row icon="birlikte" title={joined ? `${namesOf(g!)} ile birlikte` : 'Birlikte'} note={mates()} onPress={() => router.push({ pathname: '/together/[id]', params })} />}
      {/* Tek halkalık zincirin ucu kendisidir */}
      {!past && !joined && (tip || doneList(chain).length > 0 || (!chain.archived && chain.weeks !== 1)) && (
        <Row icon="uc" title="Zincirin ucunda" note={tipNote || 'Halkaların kapanınca yapacağın bir şey yaz'} onPress={() => router.push({ pathname: g?.mates.length ? '/together/[id]' : tip || doneList(chain).length ? '/aim/[id]' : '/aim-write/[id]', params })} />
      )}
      {!past && chain.quit && !chain.archived && !isWaiting(chain, today) && <Row icon="dalga" title="Canım çekti" note={urgeNote(chain, link?.sister.id === 'gecer')} onPress={() => openUrge(chain.id, cloud.sisters)} />}
      {pages > 0 && <Row icon="defter" title="Defter" note={`Kapanan haftalardan ${pages} cümle`} onPress={() => router.push({ pathname: '/book', params: { ...params, year: String(year) } })} />}
      {!past && chain.archived && <Row icon="bayrak" title="Bu zincir bitti" note="Yeniden sürdürebilir ya da silebilirsin" onPress={() => router.push({ pathname: '/edit/[id]', params })} />}
      {!past && !chain.archived && isWork(chain, today) && <Row icon="takvim" title="İzin günlerin" note={leaveNote(state.izin, today)} onPress={() => router.push('/leave')} />}
      {link && <Row pic={<SvgXml xml={logoSvg(link.sister.id, dark)} width={42} height={42} />} title={link.sister.name} note={link.week || link.sister.about} onPress={() => openSister(link.sister)} />}
    </Box>
  );
}
