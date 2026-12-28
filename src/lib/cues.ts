export const CUES = [
  { value: 'Kahveden sonra', label: 'Kahveden sonra', time: '08:40' },
  { value: 'İşten dönünce', label: 'İşten dönünce', time: '18:30' },
  { value: 'Yemekten sonra', label: 'Yemekten sonra', time: '20:15' },
  { value: 'Yatmadan önce', label: 'Yatmadan önce', time: '22:45' },
];
export const timeFor = (cue: string) => CUES.find((c) => c.value === cue)?.time;
