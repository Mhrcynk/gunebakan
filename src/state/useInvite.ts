import { router } from 'expo-router';
import { useState } from 'react';

import type { Chain } from '@/lib/chains';
import { shareLink } from '@/lib/share';
import { useStore } from './store';
import { linkUrl, whyNot } from './together';

export const inviteText = (name?: string, quit?: boolean) => (!name ? 'Günebakan’da arkadaş olalım, zincirlerimizi yan yana yürütelim:' : quit ? 'Bir şeyi birlikte bırakalım mı? Günebakan’da yan yana gidelim:' : `${name} zincirimi Günebakan’da birlikte yürütelim mi?`);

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
