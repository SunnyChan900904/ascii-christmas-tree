// Turns MediaPipe's 21 hand landmarks into the gestures used in the piece.
// Input hands: arrays of {x,y}, x already multiplied by the video aspect ratio.
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function readHand(p) {
  const wrist = p[0], size = Math.max(d(wrist, p[9]), d(p[5], p[17]) * 1.1, 1e-4);
  const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].map(([t, j]) => d(p[t], wrist) > d(p[j], wrist) * 1.12);
  const tips = [4, 8, 12, 16, 20].map(i => p[i]);
  const c = { x: tips.reduce((s, t) => s + t.x, 0) / 5, y: tips.reduce((s, t) => s + t.y, 0) / 5 };
  const spread = tips.reduce((s, t) => s + d(t, c), 0) / 5 / size;
  const n = ext.filter(Boolean).length;
  const fist = n === 0 && d(p[8], wrist) < d(p[5], wrist) * 1.1 && d(p[12], wrist) < d(p[9], wrist) * 1.1;
  const pinch = d(p[4], p[8]) / size < 0.36 && d(p[8], wrist) > d(p[5], wrist) * 1.12;
  const open = n === 4 && !pinch && spread > 0.5;
  const point = !pinch && ext[0] && !ext[1] && (!ext[2] || !ext[3]);
  return { p, size, open, point, pinch, fist, center: c, spread,
           sprinkle: !open && !point && spread < 0.6 };
}

export function isHeart(a, b) {
  const s = (a.size + b.size) / 2;
  const top = d(a.p[8], b.p[8]) / s, bottom = d(a.p[4], b.p[4]) / s;
  const above = (a.p[8].y + b.p[8].y) / 2 < (a.p[4].y + b.p[4].y) / 2;
  return top < 0.75 && bottom < 0.75 && above && d(a.p[0], b.p[0]) / s > 1.2;
}
