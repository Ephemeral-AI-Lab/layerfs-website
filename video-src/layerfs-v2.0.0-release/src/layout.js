// The shared frame at t = 24.0: act 2 ends exactly on it and act 3 starts exactly from it (a match cut, no visible change).
// Screen px, centres; s = scale of the art.js card (drawStore 660×440, drawTerm 400×260).
export const L24 = {
  store: { x: 1010, y: 650, s: .95 },
  term: { A: { x: 430, y: 520, s: .78 }, B: { x: 1590, y: 520, s: .78 }, C: { x: 430, y: 870, s: .78 }, D: { x: 1590, y: 870, s: .78 } },
  // each agent's critter stands on the outer side of its terminal, feet at (x, y), 78 px tall
  critter: { A: ['frog', 190, 610], B: ['ghost', 1830, 610], C: ['crab', 190, 960], D: ['bot', 1830, 960] },
  critterH: 78,
  // the Store card's state and the terminals' state at 24.0
  storeState: { pg: 1, lit: 1 },
  termState: k => ({ agent: k, rows: [] }),
  // dotted links terminal → Store, fully drawn at 24.0 (blue, 18 px gap, r 3.2; kit.route)
  links: { A: [[586, 560], [697, 560]], C: [[586, 830], [697, 760]], B: [[1434, 560], [1323, 560]], D: [[1434, 830], [1323, 760]] },
};
