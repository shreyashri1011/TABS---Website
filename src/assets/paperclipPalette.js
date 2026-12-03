// One shared list so the toolbar's color-carousel and the paperclip actually
// drawn on the page never fall out of sync. Every color the app can place is
// listed here, keyed by the string saved in the `paperclips.color` column.
import paperclipCleanRaw from './icons/paperclip_clean.png';
import paperclipBlueRaw from './icons/paperclip_blue.png';
import paperclipPinkRaw from './icons/paperclip_pink.png';
import paperclipGreenRaw from './icons/paperclip_green.png';
import pc2 from './paperclip_colors/pc_2.png';
import pc3 from './paperclip_colors/pc_3.png';
import pc4 from './paperclip_colors/pc_4.png';
import pc5 from './paperclip_colors/pc_5.png';
import pc6 from './paperclip_colors/pc_6.png';
import pc7 from './paperclip_colors/pc_7.png';
import pc8 from './paperclip_colors/pc_8.png';
import pc9 from './paperclip_colors/pc_9.png';
import pc10 from './paperclip_colors/pc_10.png';
import pc11 from './paperclip_colors/pc_11.png';
import pc12 from './paperclip_colors/pc_12.png';
import pc13 from './paperclip_colors/pc_13.png';

export const PAPERCLIP_COLORS = [
  { key: 'red', label: 'Red', src: paperclipCleanRaw },
  { key: 'blue', label: 'Blue', src: paperclipBlueRaw },
  { key: 'pink', label: 'Pink', src: paperclipPinkRaw },
  { key: 'green', label: 'Green', src: paperclipGreenRaw },
  { key: 'blush', label: 'Blush', src: pc2 },
  { key: 'mint', label: 'Mint', src: pc3 },
  { key: 'taupe', label: 'Taupe', src: pc4 },
  { key: 'dustyrose', label: 'Dusty Rose', src: pc5 },
  { key: 'coral', label: 'Coral', src: pc6 },
  { key: 'plum', label: 'Plum', src: pc7 },
  { key: 'black', label: 'Black', src: pc8 },
  { key: 'grey', label: 'Grey', src: pc9 },
  { key: 'lavender', label: 'Lavender', src: pc10 },
  { key: 'orange', label: 'Orange', src: pc11 },
  { key: 'purple', label: 'Purple', src: pc12 },
  { key: 'paleyellow', label: 'Pale Yellow', src: pc13 },
];

export const PAPERCLIP_MAP = PAPERCLIP_COLORS.reduce((acc, c) => {
  acc[c.key] = c.src;
  return acc;
}, {});
