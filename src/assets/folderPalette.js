// All six folder colors from folders.png (the closed-folder sprite sheet),
// used for the picker swatches. The big open-folder artwork in the reader is
// only painted in blue, so the other five are approximated with a CSS
// filter (see .folder-color-* in App.css) rather than new artwork.
import swatchBlue from './homepage_swatches/folder_swatch_blue.png';
import swatchCream from './homepage_swatches/folder_swatch_cream.png';
import swatchOrange from './homepage_swatches/folder_swatch_orange.png';
import swatchMaroon from './homepage_swatches/folder_swatch_maroon.png';
import swatchGreen from './homepage_swatches/folder_swatch_green.png';
import swatchYellow from './homepage_swatches/folder_swatch_yellow.png';

export const FOLDER_COLORS = [
  { key: 'blue', label: 'Blue', src: swatchBlue },
  { key: 'cream', label: 'Cream', src: swatchCream },
  { key: 'orange', label: 'Orange', src: swatchOrange },
  { key: 'maroon', label: 'Maroon', src: swatchMaroon },
  { key: 'green', label: 'Green', src: swatchGreen },
  { key: 'yellow', label: 'Yellow', src: swatchYellow },
];
