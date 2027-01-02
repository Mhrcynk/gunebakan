import Svg, { Path } from 'react-native-svg';

import { color } from '@/theme';

export const GripMark = () => (
  <Svg aria-hidden width={24} height={24} viewBox="0 0 24 24"><Path d="M5 9h14M5 15h14" stroke={color.mute} strokeWidth={2.4} strokeLinecap="round" /></Svg>
);
