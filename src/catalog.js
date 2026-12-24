/** Paper size is in millimetres, face is the portrait box in note units: x, y, w, h from its top left corner. */
export const catalog = {
  treasury: { id: 'treasury', label: 'Treasury', w: 1600, h: 700, mm: [160, 70], shape: 'oval', face: [977, 98, 430, 516] },
  upright: { id: 'upright', label: 'Upright', w: 700, h: 1400, mm: [70, 140], shape: 'oval', face: [104, 130, 560, 620] },
  bond: { id: 'bond', label: 'Bond', w: 1600, h: 800, mm: [150, 75], shape: 'oval', face: [630, 196, 340, 408] },
  midnight: { id: 'midnight', label: 'Midnight', w: 1600, h: 700, mm: [160, 70], shape: 'oval', face: [984, 50, 540, 600] },
  town: { id: 'town', label: 'Town', w: 1200, h: 860, mm: [96, 68.8], shape: 'full', face: [390, 150, 420, 520] },
  poster: { id: 'poster', label: 'Poster', w: 1600, h: 700, mm: [160, 70], shape: 'oval', face: [600, 60, 580, 580] },
};
