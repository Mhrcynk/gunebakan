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
import { basHarf, cogul, iki } from '../../ortak/dil';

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
  // Önce hâli yazar: uzun ad sığmazsa kesilen o olur
  const tipNote = tip && basHarf(`${chain.archived && tip.kind === 'going' ? iki('zincirle birlikte durdu', 'stopped with the chain') : aimLine(tip)}: ${tip.aim.ad}`);
  const withRow = !past && cloud.status !== 'none' && !chain.archived && canCall;
  // Birlikte yürünen zincirde ikisi aynı ekranı açar: tek satır yeter
  const joined = withRow && !!g?.mates.length;
  const mates = () => {
    if (!shared) return iki('Bir arkadaşını çağır', 'Invite a friend');
    if (!g?.mates.length) return iki('Arkadaşın bekleniyor', 'Waiting for your friend');
    return basHarf(startsLine(chain, g, now) || (g.mates.length === 1 ? friendLine(g.mates[0].chain, now, today) : groupSay(chain, together.me, g, now, today)));
  };
  return (
    <Box rows>
      {withRow && <Row icon="birlikte" oneLine title={joined ? iki(`${namesOf(g!)} ile birlikte`, `With ${namesOf(g!)}`) : iki('Birlikte', 'Together')} note={mates()} onPress={() => router.push({ pathname: '/together/[id]', params })} />}
      {/* Tek halkalık zincirin ucu kendisidir */}
      {!past && !joined && (tip || doneList(chain).length > 0 || (!chain.archived && chain.weeks !== 1)) && (
        <Row icon="uc" title={iki('Zincirin ucunda', 'At the end of the chain')} oneLine note={tipNote || iki('Yapacağın bir şey yaz', 'Write something you’ll do')} onPress={() => router.push({ pathname: g?.mates.length ? '/together/[id]' : tip || doneList(chain).length ? '/aim/[id]' : '/aim-write/[id]', params })} />
      )}
      {!past && chain.quit && !chain.archived && !isWaiting(chain, today) && <Row icon="dalga" title={iki('Canım çekti', 'I have a craving')} note={urgeNote(chain, link?.sister.id === 'gecer')} onPress={() => openUrge(chain.id, cloud.sisters)} />}
      {pages > 0 && <Row icon="defter" title={iki('Defter', 'Notebook')} note={iki(`Kapanan haftalardan ${pages} cümle`, `${cogul(pages, 'sentence')} from closed weeks`)} onPress={() => router.push({ pathname: '/book', params: { ...params, year: String(year) } })} />}
      {!past && chain.archived && <Row icon="bayrak" title={iki('Bu zincir bitti', 'This chain has ended')} note={iki('Yeniden sürdür ya da sil', 'Continue it or delete it')} onPress={() => router.push({ pathname: '/edit/[id]', params })} />}
      {!past && !chain.archived && isWork(chain, today) && <Row icon="takvim" title={iki('İzin günlerin', 'Your days off')} note={leaveNote(state.izin, today)} onPress={() => router.push('/leave')} />}
      {link && <Row pic={<SvgXml xml={logoSvg(link.sister.id, dark)} width={42} height={42} />} title={link.sister.name} note={link.week || link.sister.about} onPress={() => openSister(link.sister)} />}
    </Box>
  );
}
