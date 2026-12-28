import { Button, Circle, HStack, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { background, buttonStyle, containerBackground, font, foregroundStyle, frame, italic, lineLimit, offset, rotationEffect, strokeBorder } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { WidgetProps, WidgetRing } from '@/lib/widgetData';

// 'widget' işlevi ayrı çalışır: dışarıdaki sabitlere erişemez, her şey içinde tanımlanır.
const ZincirWidget = (props: WidgetProps, env: WidgetEnvironment) => {
  'widget';
  const INK = '#2A2418';
  const SUN = '#DD8B3F';
  const TAN = '#A79B80';
  const MUTE = '#6B6250';

  const ring = (r: WidgetRing, size: number) => {
    const line = Math.max(4, size * 0.09);
    const around = Math.PI * (size - line);
    const arcs = Math.min(4, r.n);
    const closed = r.n >= r.goal;
    const rays = [-38, 0, 38];
    return (
      <ZStack modifiers={[frame({ width: size * 1.5, height: size * 1.42 })]}>
        {rays.map((deg, i) => (
          <ZStack key={deg} modifiers={[frame({ width: size, height: size * 1.36 }), rotationEffect(deg), offset({ y: size * 0.1 })]}>
            <VStack>
              <VStack modifiers={[frame({ width: 3, height: size * 0.11 }), background(r.n > 4 + i ? INK : TAN)]}>
                <Text> </Text>
              </VStack>
              <Spacer />
            </VStack>
          </ZStack>
        ))}
        <Circle modifiers={[foregroundStyle(closed ? SUN : '#FFFFFF'), frame({ width: size, height: size }), offset({ y: size * 0.1 })]} />
        <Circle modifiers={[foregroundStyle('#00000000'), strokeBorder({ content: TAN, shape: 'circle', style: { lineWidth: line * 0.45 } }), frame({ width: size, height: size }), offset({ y: size * 0.1 })]} />
        {arcs > 0 ? (
          <Circle
            modifiers={[
              foregroundStyle('#00000000'),
              strokeBorder({ content: INK, shape: 'circle', style: { lineWidth: line, lineCap: 'round', dash: arcs === 4 ? [] : [(around * arcs) / 4, around * 2] } }),
              frame({ width: size, height: size }),
              rotationEffect(-90),
              offset({ y: size * 0.1 }),
            ]}
          />
        ) : null}
        <Text modifiers={[font({ size: size * 0.42, weight: 'heavy' }), italic(), foregroundStyle(INK), offset({ y: size * 0.1 })]}>{String(props.monday)}</Text>
      </ZStack>
    );
  };
  const left = (r: WidgetRing) => (r.n >= r.goal ? 'Halka kapandı' : `${r.goal - r.n} gün daha`);
  // Dokununca günü işaretler. Uygulama açılınca bu işaretleri kendi kaydına alır.
  const mark = (r: WidgetRing) => () => ({
    rings: props.rings.map((x) => (x.id === r.id && !x.marked ? { ...x, n: x.n + 1, marked: true } : x)),
    marks: r.marked ? props.marks : [...props.marks, `${r.id}|${props.day}`],
  });

  const rings = props.rings;
  if (!rings.length) {
    return (
      <VStack modifiers={[containerBackground('#FCEFDD', 'widget')]}>
        <Text modifiers={[font({ size: 17, weight: 'bold' }), foregroundStyle(INK)]}>İlk zincirini ekle</Text>
      </VStack>
    );
  }
  if (env.widgetFamily === 'accessoryCircular') {
    const r = rings[0];
    return (
      <ZStack modifiers={[containerBackground('#00000000', 'widget')]}>
        <Circle modifiers={[foregroundStyle('#00000000'), strokeBorder({ shape: 'circle', style: { lineWidth: 2 } })]} />
        {r.n > 0 ? (
          <Circle modifiers={[foregroundStyle('#00000000'), strokeBorder({ shape: 'circle', style: { lineWidth: 6, dash: r.n >= 4 ? [] : [(Math.PI * 52 * r.n) / 4, 400] } }), rotationEffect(-90)]} />
        ) : null}
        <Text modifiers={[font({ size: 18, weight: 'heavy' })]}>{String(props.monday)}</Text>
      </ZStack>
    );
  }
  if (env.widgetFamily === 'systemMedium') {
    return (
      <VStack modifiers={[containerBackground('#FCEFDD', 'widget')]}>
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
    <Button target={r.id} onPress={mark(r)} modifiers={[buttonStyle('plain'), containerBackground('#FFFFFF', 'widget')]}>
      <VStack>
        {ring(r, 66)}
        <Text modifiers={[font({ size: 16, weight: 'bold' }), foregroundStyle(INK), lineLimit(1)]}>{r.name}</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(MUTE)]}>{r.marked ? 'Bugün tamam' : left(r)}</Text>
      </VStack>
    </Button>
  );
};

export default createWidget<WidgetProps>('ZincirWidget', ZincirWidget, { day: '', title: '', monday: 0, rings: [], marks: [] });
