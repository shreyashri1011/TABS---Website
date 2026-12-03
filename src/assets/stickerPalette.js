// A doodle sticker pack Shreya provided (30 hand-drawn expressions), split
// into individual transparent PNGs and added to the sticker carousel
// alongside the original built-in stickers.
import flork1 from './sticker_pack_flork/flork_1.png';
import flork2 from './sticker_pack_flork/flork_2.png';
import flork3 from './sticker_pack_flork/flork_3.png';
import flork4 from './sticker_pack_flork/flork_4.png';
import flork5 from './sticker_pack_flork/flork_5.png';
import flork6 from './sticker_pack_flork/flork_6.png';
import flork7 from './sticker_pack_flork/flork_7.png';
import flork8 from './sticker_pack_flork/flork_8.png';
import flork9 from './sticker_pack_flork/flork_9.png';
import flork10 from './sticker_pack_flork/flork_10.png';
import flork11 from './sticker_pack_flork/flork_11.png';
import flork12 from './sticker_pack_flork/flork_12.png';
import flork13 from './sticker_pack_flork/flork_13.png';
import flork14 from './sticker_pack_flork/flork_14.png';
import flork15 from './sticker_pack_flork/flork_15.png';
import flork16 from './sticker_pack_flork/flork_16.png';
import flork17 from './sticker_pack_flork/flork_17.png';
import flork18 from './sticker_pack_flork/flork_18.png';
import flork19 from './sticker_pack_flork/flork_19.png';
import flork20 from './sticker_pack_flork/flork_20.png';
import flork21 from './sticker_pack_flork/flork_21.png';
import flork22 from './sticker_pack_flork/flork_22.png';
import flork23 from './sticker_pack_flork/flork_23.png';
import flork24 from './sticker_pack_flork/flork_24.png';
import flork25 from './sticker_pack_flork/flork_25.png';
import flork26 from './sticker_pack_flork/flork_26.png';
import flork27 from './sticker_pack_flork/flork_27.png';
import flork28 from './sticker_pack_flork/flork_28.png';
import flork29 from './sticker_pack_flork/flork_29.png';
import flork30 from './sticker_pack_flork/flork_30.png';

export const FLORK_STICKERS = [
  { key: 'flork-1', src: flork1 },
  { key: 'flork-2', src: flork2 },
  { key: 'flork-3', src: flork3 },
  { key: 'flork-4', src: flork4 },
  { key: 'flork-5', src: flork5 },
  { key: 'flork-6', src: flork6 },
  { key: 'flork-7', src: flork7 },
  { key: 'flork-8', src: flork8 },
  { key: 'flork-9', src: flork9 },
  { key: 'flork-10', src: flork10 },
  { key: 'flork-11', src: flork11 },
  { key: 'flork-12', src: flork12 },
  { key: 'flork-13', src: flork13 },
  { key: 'flork-14', src: flork14 },
  { key: 'flork-15', src: flork15 },
  { key: 'flork-16', src: flork16 },
  { key: 'flork-17', src: flork17 },
  { key: 'flork-18', src: flork18 },
  { key: 'flork-19', src: flork19 },
  { key: 'flork-20', src: flork20 },
  { key: 'flork-21', src: flork21 },
  { key: 'flork-22', src: flork22 },
  { key: 'flork-23', src: flork23 },
  { key: 'flork-24', src: flork24 },
  { key: 'flork-25', src: flork25 },
  { key: 'flork-26', src: flork26 },
  { key: 'flork-27', src: flork27 },
  { key: 'flork-28', src: flork28 },
  { key: 'flork-29', src: flork29 },
  { key: 'flork-30', src: flork30 },
];

export const STICKER_PACK_MAP = FLORK_STICKERS.reduce((acc, s) => {
  acc[s.key] = s.src;
  return acc;
}, {});
