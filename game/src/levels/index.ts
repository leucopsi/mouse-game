import type { Level } from '../game/level'; import * as c0 from './ch0'; import * as c1 from './ch1'; import * as c2 from './ch2'; import * as c3 from './ch3'; import * as c4 from './ch4'; import * as c5 from './ch5'; import * as c6 from './ch6';
export type Chapter = { name: string; time?: string; where?: string; seeds: number; left?: string; /** Seeds given away. */ shared?: string; buttons?: number; /** Models and surfaces on a first visit, for the progress bar. */ mb: number; tally?: boolean; out?: string; build: (L: Level) => Promise<void> };
export const CHAPTERS: Chapter[] = [
  { name: 'Night Shift', time: '10:00', where: 'the cage', seeds: 0, buttons: 0, tally: false, mb: 19, build: c0.build },
  { name: 'The Big Carpet', time: '11:30', where: 'the bedroom', seeds: 0, left: '2', mb: 23, out: 'He had been gone for one hour. It was the longest he had ever been anywhere.', build: c1.build },
  { name: 'The Hum', time: '1:00', where: 'the living room', seeds: 2, left: '1', mb: 20, out: 'It was the first time anything in the house had followed him on purpose.', build: c2.build },
  { name: 'The Cold Kitchen', time: '2:45', where: 'the kitchen', seeds: 3, left: '2', mb: 20, out: 'There were two of them now. He counted twice, to be sure.', build: c3.build },
  { name: 'Nine Lives', time: '4:30', where: 'the long hall', seeds: 5, left: '1', mb: 21, out: 'Five miles a night, every night, going nowhere. Tonight he had finally spent some.', build: c4.build },
  { name: 'The Winter Garden', time: '6:00', where: 'the glasshouse', seeds: 6, shared: '1', mb: 17, out: 'For nine years she had known exactly where he was. This morning she did not.', build: c5.build },
  { name: 'Shared', time: '7:00', where: 'the glasshouse, morning', seeds: 7, mb: 17, buttons: 0, tally: false, build: c6.build },
];
