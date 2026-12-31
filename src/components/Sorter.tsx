import { ReactNode, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { SPRING } from '@/lib/motion';
import { useLook } from '@/lib/look';
import { moveTo } from '@/lib/chains';
import { color } from '@/theme';
import { Grip } from './Grip';
import { IconButton } from './ui';
import { iki } from '../../ortak/dil';

type Item = { id: string; name: string };
type RowProps = { item: Item; at: number; count: number; tall: number; held: boolean; y: SharedValue<number>; open: boolean; children: ReactNode; onTap: () => void; onStart: () => void; onMove: (dy: number) => void; onEnd: () => void; onStep: (d: 1 | -1) => void };

function Slot({ item, at, count, tall, held, y, open, children, ...on }: RowProps) {
  const still = useReducedMotion();
  const place = useSharedValue(at * tall);
  const lift = useSharedValue(0);
  useEffect(() => {
    // Bırakılan satır parmağın kaldığı yerden yerine oturur
    if (held) return;
    if (lift.value) place.value = y.value;
    place.value = still ? at * tall : withSpring(at * tall, SPRING.glide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, tall, held, still]);
  useEffect(() => {
    lift.value = still ? Number(held) : withSpring(Number(held), SPRING.press);
  }, [held, lift, still]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: held ? y.value : place.value }, { scale: 1 + lift.value * 0.02 }] }));
  return (
    <Animated.View style={[styles.slot, { height: tall }, held ? styles.held : styles.rest, !held && at === count - 1 && { borderBottomWidth: 0 }, move]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>{children}</View>
      {open && !held && (
        <>
          <IconButton icon="up" label={iki(`${item.name}, yukarı taşı`, `${item.name}, move up`)} disabled={at === 0} onPress={() => on.onStep(-1)} />
          <IconButton icon="down" label={iki(`${item.name}, aşağı taşı`, `${item.name}, move down`)} disabled={at === count - 1} onPress={() => on.onStep(1)} />
        </>
      )}
      <Grip label={iki(`${item.name}, ${at + 1}. sırada. Yerini değiştir`, `${item.name}, number ${at + 1}. Change its place`)} open={open} {...on} />
    </Animated.View>
  );
}

/** Sürüklenerek sıralanan liste. Tutulan satır kalkar, ötekiler yer açar; tutacağa dokununca yukarı ve aşağı düğmeleri çıkar */
export function Sorter({ items, onOrder, render }: { items: Item[]; onOrder: (ids: string[]) => void; render: (id: string) => ReactNode }) {
  const { scale } = useLook();
  const tall = Math.round(70 * scale);
  const [ids, setIds] = useState(items.map((i) => i.id));
  const [held, setHeld] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const y = useSharedValue(0);
  const now = useRef({ ids, from: 0, held: '' });
  now.current.ids = ids;
  const froze = useRef(ids);
  if (!held) froze.current = ids;
  // Öteki cihazda sıra değişti ya da zincir eklendiyse
  const key = items.map((i) => i.id).join();
  useEffect(() => {
    if (!now.current.held) setIds(key.split(','));
  }, [key]);
  const list = ids.flatMap((id) => items.find((i) => i.id === id) ?? []);
  const step = (id: string, d: 1 | -1) => {
    const at = now.current.ids.indexOf(id);
    if (at + d < 0 || at + d >= now.current.ids.length) return;
    const next = moveTo(now.current.ids, at, at + d);
    setIds(next);
    onOrder(next);
  };
  const start = (id: string) => {
    const from = now.current.ids.indexOf(id) * tall;
    now.current = { ...now.current, from, held: id };
    y.value = from;
    setOpen(null);
    setHeld(id);
  };
  const move = (dy: number) => {
    const { ids: cur, from, held: id } = now.current;
    const top = Math.max(-tall * 0.3, Math.min((cur.length - 0.7) * tall, from + dy));
    y.value = top;
    const at = cur.indexOf(id);
    const to = Math.max(0, Math.min(cur.length - 1, Math.round(top / tall)));
    if (to !== at) setIds((now.current.ids = moveTo(cur, at, to)));
  };
  const end = () => {
    now.current.held = '';
    setHeld(null);
    if (now.current.ids.join() !== key) onOrder(now.current.ids);
  };
  return (
    <View style={{ height: tall * list.length }}>
      {/* Sürüklerken çizim sırası donar ki tutulan satır yerinden sökülmesin; bırakınca okuyucunun sırası da ekrandaki olur */}
      {(held ? froze.current.flatMap((id) => list.find((i) => i.id === id) ?? []) : list).map((i) => (
        <Slot key={i.id} item={i} at={ids.indexOf(i.id)} count={list.length} tall={tall} held={held === i.id} y={y} open={open === i.id} onTap={() => setOpen(open === i.id ? null : i.id)} onStart={() => start(i.id)} onMove={move} onEnd={end} onStep={(d) => step(i.id, d)}>
          {render(i.id)}
        </Slot>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  slot: { position: 'absolute', left: -10, right: -10, top: 0, paddingLeft: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1 },
  rest: { borderColor: color.line, zIndex: 0 },
  held: { backgroundColor: color.sand, borderColor: 'transparent', borderRadius: 20, zIndex: 2, boxShadow: '0 8px 22px rgba(42,36,24,0.18)' },
});
