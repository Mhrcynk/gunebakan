import { router } from 'expo-router';
import { useState } from 'react';

import type { Chain } from '@/lib/chains';
import { shareLink } from '@/lib/share';
import { useStore } from './store';
import { linkUrl, whyNot } from './together';
import { iki } from '../../ortak/dil';

export const inviteText = (name?: string, quit?: boolean) => (!name ? iki('Günebakan’da arkadaş olalım, zincirlerimizi yan yana yürütelim:', 'Let’s be friends on Günebakan and run our chains side by side:') : quit ? iki('Bir şeyi birlikte bırakalım mı? Günebakan’da yan yana gidelim:', 'Shall we quit something together? Let’s go side by side on Günebakan:') : iki(`${name} zincirimi Günebakan’da birlikte yürütelim mi?`, `Shall we run my chain “${name}” together on Günebakan?`));

/** Bağlantıyı tek dokunuşta hazırlar, paylaşma penceresini açar, sonra bağlantının ekranına geçer. chain verilirse kabul eden o zincire de katılır */
export const useInvite = (chain?: Chain) => {
  const { together } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async (stay?: boolean) => {
    setBusy(true);
    setError('');
    try {
      const kod = await together.invite(chain);
      const sent = (await shareLink(inviteText(chain?.name, chain?.quit), linkUrl(kod))) !== 'no';
      const to = { pathname: '/invite' as const, params: { kod, ...(sent ? { sent: '1' } : null) } };
      if (stay) router.push(to);
      else router.replace(to);
    } catch (e) {
      setError(whyNot(e));
    }
    setBusy(false);
  };
  return { busy, error, send };
};
