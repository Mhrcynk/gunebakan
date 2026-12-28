import { G, Path } from 'react-native-svg';

const at = (deg: number) => `${(-4 + 6.5 * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(6.5 * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
/** Bakla, öbürünün altından geçtiği yerde açık kalır */
const LINK = `M${at(-26)}A6.5 6.5 0 0 1 -4 6.5H-11A6.5 6.5 0 0 1 -11 -6.5H-4A6.5 6.5 0 0 1 ${at(-78)}`;

/** Halkanın ortasındaki iki bakla. Orada sayı olmaz, parça sayısıyla karışır. */
export function ChainMark({ cx, cy, r, tint }: { cx: number; cy: number; r: number; tint: string }) {
  const k = r / 38;
  return (
    <G transform={`translate(${cx} ${cy}) rotate(-35) scale(${k})`}>
      {[0, 180].map((turn) => (
        <Path key={turn} d={LINK} transform={`rotate(${turn})`} fill="none" stroke={tint} strokeWidth={3.8} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </G>
  );
}
