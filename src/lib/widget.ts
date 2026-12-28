import { Day } from './calendar';
import { Chain } from './chains';

/** Android ve web: henüz widget yok */
export const syncWidget = (_chains: Chain[], _today: Day): void => {};
export const collectWidgetMarks = async (): Promise<{ id: string; day: string }[]> => [];
