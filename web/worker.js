import { compose, designs } from '../src/note.js';
import { engravingSvg } from '../src/engrave.js';
let img;
self.onmessage = ({ data: m }) => {
  if (m.img) { img = m.img; return; }
  try {
    const { o } = m;
    if (!m.only) { const n = compose(img, o); self.postMessage({ id: m.id, design: o.design, svg: n.svg, shape: n.shape }); return; }
    self.postMessage({ id: m.id, svg: engravingSvg(img, { ...o.engraving, crop: o.crop, shape: o.shape ?? designs[o.design].shape, color: m.color, paper: m.paper }) });
  } catch (e) { self.postMessage({ id: m.id, error: String(e?.message ?? e) }); }
};
