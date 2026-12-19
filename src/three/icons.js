// The seven pictures of the project tour, each painted on a 100 x 100 canvas and then read back
// as blocks. Flat shapes only: every pixel ends up as a cube of one of these colours.
const WHITE = '#efe9f5';
const YELLOW = '#ffd21f';
const CRIMSON = '#d41243';
const TEAL = '#12a594';
const LAVENDER = '#cdb8e8';
const PLUM = '#a3269a';
export const INKS = [WHITE, YELLOW, CRIMSON, TEAL, LAVENDER, PLUM];

const box = (c, x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const shape = (c, points, fill) => { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const stroke = (c, points, color, width) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const disc = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };

export const ICONS = [
  function letter(c) {
    box(c, 4, 18, 92, 64, 7, WHITE);
    stroke(c, [[9, 25], [50, 56], [91, 25]], PLUM, 6);
    disc(c, 85, 21, 13, CRIMSON);
  },
  function talk(c) {
    box(c, 3, 8, 66, 42, 10, LAVENDER);
    shape(c, [[14, 46], [34, 46], [14, 64]], LAVENDER);
    box(c, 31, 44, 66, 40, 10, YELLOW);
    shape(c, [[68, 80], [88, 80], [88, 97]], YELLOW);
    [49, 64, 79].forEach((x) => disc(c, x, 64, 4.6, PLUM));
  },
  function list(c) {
    box(c, 14, 8, 72, 90, 8, WHITE);
    box(c, 34, 2, 32, 14, 5, YELLOW);
    [34, 56, 78].forEach((y) => {
      stroke(c, [[24, y], [29, y + 5], [38, y - 6]], TEAL, 5);
      box(c, 46, y - 3, 30, 6, 2, LAVENDER);
    });
  },
  function code(c) {
    box(c, 3, 10, 94, 80, 8, WHITE);
    box(c, 3, 10, 94, 16, 7, PLUM);
    [13, 23, 33].forEach((x, i) => disc(c, x, 18, 3.4, [CRIMSON, YELLOW, TEAL][i]));
    stroke(c, [[32, 42], [18, 57], [32, 72]], CRIMSON, 7);
    stroke(c, [[68, 42], [82, 57], [68, 72]], CRIMSON, 7);
    stroke(c, [[56, 38], [44, 77]], TEAL, 7);
  },
  function review(c) {
    box(c, 3, 6, 94, 62, 7, WHITE);
    box(c, 42, 66, 16, 16, 0, LAVENDER);
    box(c, 26, 82, 48, 9, 4, LAVENDER);
    [[16, 18, LAVENDER], [33, 28, TEAL], [50, 40, YELLOW]].forEach(([x, h, ink]) => box(c, x, 58 - h, 11, h, 2, ink));
    disc(c, 80, 62, 19, CRIMSON);
    stroke(c, [[71, 62], [78, 69], [90, 54]], WHITE, 6);
  },
  function parcel(c) {
    shape(c, [[50, 3], [96, 25], [50, 48], [4, 25]], LAVENDER);
    shape(c, [[4, 29], [48, 51], [48, 98], [4, 75]], YELLOW);
    shape(c, [[96, 29], [52, 51], [52, 98], [96, 75]], WHITE);
    shape(c, [[21, 17], [33, 11], [79, 34], [67, 40]], CRIMSON);
    shape(c, [[67, 44], [79, 38], [79, 58], [67, 64]], CRIMSON);
  },
  function again(c) {
    c.strokeStyle = YELLOW; c.lineWidth = 13; c.lineCap = 'butt';
    c.beginPath(); c.arc(50, 52, 38, -0.35, Math.PI * 1.55); c.stroke();
    shape(c, [[49, -2], [49, 32], [75, 13]], YELLOW);
    stroke(c, [[34, 53], [46, 65], [67, 41]], WHITE, 10);
  },
];
