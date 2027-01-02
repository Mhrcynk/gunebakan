import { Button, Circle, HStack, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { background, buttonStyle, containerBackground, font, foregroundStyle, frame, italic, lineLimit, offset, rotationEffect, strokeBorder } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetProps, WidgetRing } from '@/lib/widgetData';
import { cogul, iki } from '../ortak/dil';

// 'widget' işlevi ayrı çalışır: dışarıdaki sabitlere erişemez, her şey içinde tanımlanır.
const ZincirWidget = (props: WidgetProps, env: WidgetEnvironment) => {
  'widget';
  const GROUND = '#0E1220';
  const INK = '#F6EEDF';
  const LIT = '#FF9A2A';
  const NEXT = '#8F5D22';
  const REST = '#2A3149';
  const MUTE = '#A9AEBD';

  // Parçalar: hedef kadar yay. Yapılan yanar, sıradaki kordur (ortak/renk.js).
  const pieces = (r: WidgetRing, size: number, line: number, colors: { lit: string; next: string; empty: string }) => {
    const span = 360 / r.goal;
    const around = Math.PI * (size - line);
    const length = r.goal === 1 ? around : around / r.goal - line * 1.7;
    return Array.from({ length: r.goal }, (_, i) => {
      const content = i < r.n ? colors.lit : i === r.n && r.free > 0 ? colors.next : colors.empty;
      return (
        <Circle
          key={i}
          modifiers={[
            foregroundStyle('#00000000'),
            strokeBorder({ content, shape: 'circle', style: { lineWidth: line, lineCap: 'round', dash: r.goal === 1 ? [] : [length, around * 2] } }),
            frame({ width: size, height: size }),
            rotationEffect(-90 + i * span + (r.goal === 1 ? 0 : ((line * 0.85) / around) * 360)),
          ]}
        />
      );
    });
  };
  const ring = (r: WidgetRing, size: number) => {
    const extra = Math.max(0, r.days - r.goal);
    return (
      <ZStack modifiers={[frame({ width: size * 1.5, height: size * 1.42 })]}>
        {Array.from({ length: extra }, (_, i) => (
          <ZStack key={i} modifiers={[frame({ width: size, height: size * 1.36 }), rotationEffect((i - (extra - 1) / 2) * 38), offset({ y: size * 0.1 })]}>
            <VStack>
              <VStack modifiers={[frame({ width: 3, height: size * 0.11 }), background(r.n > r.goal + i ? LIT : REST)]}>
                <Text> </Text>
              </VStack>
              <Spacer />
            </VStack>
          </ZStack>
        ))}
        <Circle modifiers={[foregroundStyle(r.n >= r.goal ? '#3A2A1C' : GROUND), frame({ width: size, height: size }), offset({ y: size * 0.1 })]} />
        <ZStack modifiers={[frame({ width: size, height: size }), offset({ y: size * 0.1 })]}>{pieces(r, size, Math.max(4, size * 0.11), { lit: LIT, next: NEXT, empty: REST })}</ZStack>
      </ZStack>
    );
  };
  const left = (r: WidgetRing) => (r.n >= r.goal ? iki('Halka kapandı', 'Ring closed') : iki(`${r.goal - r.n} gün kaldı`, `${cogul(r.goal - r.n, 'day')} to go`));
  // Dokununca günü işaretler. Uygulama açılınca bu işaretleri kendi kaydına alır.
  const mark = (r: WidgetRing) => () => ({
    rings: props.rings.map((x) => (x.id === r.id && !x.marked ? { ...x, n: x.n + 1, free: x.free - 1, marked: true } : x)),
    marks: r.marked ? props.marks : [...props.marks, `${r.id}|${props.day}`],
  });

  const rings = props.rings;
  if (!rings.length) {
    return (
      <VStack modifiers={[containerBackground(GROUND, 'widget')]}>
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(INK)]}>{iki('İlk zincirini ekle', 'Add your first chain')}</Text>
      </VStack>
    );
  }
  if (env.widgetFamily === 'accessoryCircular') {
    const r = rings[0];
    return (
      <ZStack modifiers={[containerBackground('#00000000', 'widget')]}>
        {pieces(r, 52, 6, { lit: '#FFFFFF', next: '#FFFFFF99', empty: '#FFFFFF44' })}
      </ZStack>
    );
  }
  if (env.widgetFamily === 'systemMedium') {
    return (
      <VStack modifiers={[containerBackground(GROUND, 'widget')]}>
        <Text modifiers={[font({ size: 17, weight: 'heavy' }), italic(), foregroundStyle(INK)]}>{props.title}</Text>
        <Spacer />
        <HStack>
          {rings.map((r) => (
            <Button key={r.id} target={r.id} onPress={mark(r)} modifiers={[buttonStyle('plain')]}>
              <VStack>
                {ring(r, 44)}
                <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle(INK), lineLimit(1)]}>{r.name}</Text>
              </VStack>
            </Button>
          ))}
        </HStack>
      </VStack>
    );
  }
  const r = rings[0];
  return (
    <Button target={r.id} onPress={mark(r)} modifiers={[buttonStyle('plain'), containerBackground(GROUND, 'widget')]}>
      <VStack>
        {ring(r, 66)}
        <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(INK), lineLimit(1)]}>{r.name}</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(MUTE), lineLimit(1)]}>{r.marked ? iki('Bugün tamam', 'Done today') : r.line || left(r)}</Text>
      </VStack>
    </Button>
  );
};

export default createWidget<WidgetProps>('ZincirWidget', ZincirWidget, { day: '', title: '', rings: [], marks: [] });
