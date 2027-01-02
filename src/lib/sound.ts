import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const FILES = {
  day: require('@assets/sounds/day.wav'),
  ray: require('@assets/sounds/ray.wav'),
  close: require('@assets/sounds/close.wav'),
  closeRay: require('@assets/sounds/close-ray.wav'),
};
type Name = keyof typeof FILES;
const players: Partial<Record<Name, AudioPlayer>> = {};
let prepared = false;

/** Günün sesi (araclar/sesler.py) telefonun sessiz tuşuna uyar ve çalan müziği kesmez */
export const playDrawing = (index: number, closes: boolean, sound: boolean, arcs = 4) => {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }
  if (!sound) return;
  const name: Name = closes ? (index < arcs ? 'close' : 'closeRay') : index < arcs ? 'day' : 'ray';
  try {
    if (!prepared) {
      prepared = true;
      setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    const player = (players[name] ??= createAudioPlayer(FILES[name]));
    player.volume = 0.8;
    Promise.resolve(player.seekTo(0)).catch(() => {});
    player.play();
  } catch {
    // Ses çalınamazsa parça yine yanar
  }
};
export const stopDrawing = () => Object.values(players).forEach((p) => p?.pause());
export const celebrate = () => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};
