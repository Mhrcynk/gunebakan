import ZincirWidget from '@widgets/ZincirWidget';
import { atLocalTime, Day } from './calendar';
import { Chain } from './chains';
import { readMarks, widgetTimeline } from './widgetData';

export const syncWidget = (chains: Chain[], today: Day): void => {
  try {
    ZincirWidget.updateTimeline(widgetTimeline(chains, today).map(({ day, props }, i) => ({ date: i === 0 ? new Date() : atLocalTime(day), props })));
  } catch (e) {
    console.warn('Widget güncellenemedi', e);
  }
};

/** Uygulama kapalıyken widget'tan işaretlenen günler */
export const collectWidgetMarks = async (): Promise<{ id: string; day: string }[]> => {
  try {
    return readMarks((await ZincirWidget.getTimeline()).flatMap((e) => e.props?.marks ?? []));
  } catch {
    return [];
  }
};
