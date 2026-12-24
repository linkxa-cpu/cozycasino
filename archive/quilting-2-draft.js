/* Quilting Bee 2, set aside December 24 2026: the draft sheet of all fourteen blocks.
   Unused so far: Log Cabin, Bear's Paw, Dresden Plate, Flower Garden, Basket,
   Schoolhouse, Honey Bee, Lone Star. Not loaded by the page. */
/* Quilting Bee, a draft: real traditional blocks. Grid patches are given in the
   block's own units, 0..n across, the way a pattern is written. */
const QB = .435;
function qBlock(g, ground, bind, draw) {
  const r = 'M-.455 -.42Q-.455 -.455 -.42 -.455H.42Q.455 -.455 .455 -.42V.42Q.455 .455 .42 .455H-.42Q-.455 .455 -.455 .42Z';
  cPath(g, r, bind, '#1c1420', .034);
  g.save(); g.beginPath(); g.rect(-.39, -.39, .78, .78); g.clip(); g.fillStyle = ground; g.fillRect(-.4, -.4, .8, .8); draw(g); g.restore();
  g.strokeStyle = 'rgba(28,20,32,.55)'; g.lineWidth = .014; g.strokeRect(-.39, -.39, .78, .78);
  g.setLineDash([.035, .03]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .013; g.strokeRect(-.422, -.422, .844, .844); g.setLineDash([]);
}
// one patch of cloth: colour, a lift of light toward the top left, a seam, and dots if it is calico
function qP(g, n, pts, c, dots) {
  const u = .78 / n, q = pts.map(p => [-.39 + p[0] * u, -.39 + p[1] * u]), P = new Path2D('M' + q.map(p => p[0].toFixed(4) + ' ' + p[1].toFixed(4)).join('L') + 'Z');
  qCloth(g, P, c, dots, q);
}
function qCloth(g, P, c, dots, q) {
  g.fillStyle = c; g.fill(P); g.save(); g.clip(P);
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), s = Math.min(...ys), e = Math.max(...ys);
  const f = g.createLinearGradient(a, s, b, e); f.addColorStop(0, 'rgba(255,255,255,.30)'); f.addColorStop(.5, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(0,0,0,.20)'); g.fillStyle = f; g.fillRect(a, s, b - a, e - s);
  if (dots) { g.fillStyle = dots; g.beginPath(); let k = 0; for (let y = -.375; y < .4; y += .052, k++) for (let x = -.375 + (k % 2) * .03; x < .4; x += .06) if (x > a - .02 && x < b + .02 && y > s - .02 && y < e + .02) { g.moveTo(x + .0085, y); g.arc(x, y, .0085, 0, 7); } g.fill(); }
  g.restore(); g.strokeStyle = 'rgba(28,20,32,.62)'; g.lineWidth = .015; g.lineJoin = 'round'; g.stroke(P);
}
const qR = (g, n, x, y, X, Y, c, d) => qP(g, n, [[x, y], [X, y], [X, Y], [x, Y]], c, d);
const qTurn = (g, f) => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); f(k); g.restore(); } };
const W6 = 'rgba(255,255,255,.75)', CR = '#fff3da';
const QUILT = [
 ['Ohio Star', g => qBlock(g, CR, '#2456c4', g => { qTurn(g, () => { qP(g, 3, [[1, 0], [1, 1], [1.5, .5]], '#2e6ae6', W6); qP(g, 3, [[2, 0], [2, 1], [1.5, .5]], '#2e6ae6', W6); }); qR(g, 3, 1, 1, 2, 2, '#ffc62e'); })],
 ['Log Cabin', g => qBlock(g, '#ffe0a0', '#6a2c14', g => {
    [[1,0,6,1,'#ffd27a'],[6,0,7,6,'#ffe6b0'],[1,6,7,7,'#8a3a1c'],[0,0,1,7,'#5c2410'],[2,1,5,2,'#fff0cc'],[5,1,6,5,'#ffc85a'],[2,5,6,6,'#a84c20'],[1,1,2,6,'#7a3216'],[3,2,4,3,'#ffd88a'],[4,2,5,4,'#fff0cc'],[3,4,5,5,'#c4602c'],[2,2,3,5,'#94421c'],[3,3,4,4,'#ee2f3c']].forEach(a => qR(g, 7, ...a)); })],
 ['Pinwheel', g => qBlock(g, CR, '#18803c', g => qTurn(g, k => qP(g, 2, [[1, 1], [1, 0], [0, 0]], k % 2 ? '#7ad83c' : '#1e9e4a', W6)))],
 ['Churn Dash', g => qBlock(g, CR, '#6a34b8', g => { qTurn(g, () => { qP(g, 3, [[0, 1], [1, 0], [1, 1]], '#8a4ae0', W6); qR(g, 3, 1, .5, 2, 1, '#8a4ae0', W6); }); qR(g, 3, 1, 1, 2, 2, '#ffd8f0'); })],
 ['Bear\u2019s Paw', g => qBlock(g, '#ffeccc', '#5c3416', g => { qTurn(g, () => { qR(g, 7, 1, 1, 3, 3, '#8a5024'); for (const t of [[[1,1],[2,1],[1,0]],[[2,1],[3,1],[2,0]],[[1,1],[1,2],[0,1]],[[1,2],[1,3],[0,2]]]) qP(g, 7, t, '#c47a34'); }); qR(g, 7, 3, 3, 4, 4, '#ee3444'); })],
 ['Dresden Plate', g => qBlock(g, '#fff6e4', '#e0508c', g => { const C = ['#ff6a9c', '#ffc62e', '#4cb8f0', '#6cc83c', '#a86cf0', '#ff8a3c'];
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); const w = .096; qCloth(g, new Path2D(`M-.035 -.11L${-w} -.285L0 -.372L${w} -.285L.035 -.11Z`), C[i % 6], i % 2 ? W6 : null, [[-w, -.37], [w, -.1]]); g.restore(); } cDot(g, 0, 0, .118, '#ffe26a', 'rgba(28,20,32,.7)', .018); })],
 ['Flower Garden', g => qBlock(g, '#c8f0c0', '#d83c8c', g => { const h = .098, X = Math.sqrt(3) * h, hex = (x, y, c, d) => { let s = ''; const q = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; q.push([x + h * Math.cos(a), y + h * Math.sin(a)]); s += (i ? 'L' : 'M') + q[i][0].toFixed(4) + ' ' + q[i][1].toFixed(4); } qCloth(g, new Path2D(s + 'Z'), c, d, q); };
    for (let r = -3; r <= 3; r++) for (let q = -4; q <= 4; q++) { const D = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (D === 2) hex(X * (q + r / 2), h * 1.5 * r, '#ffffff'); else if (D > 2) hex(X * (q + r / 2), h * 1.5 * r, '#5cc058'); }
    for (const [q, r] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]) hex(X * (q + r / 2), h * 1.5 * r, '#ff5ca4', W6); hex(0, 0, '#ffd23a'); })],
 ['Flying Geese', g => qBlock(g, '#e4fbf8', '#0c7480', g => { for (let i = 0; i < 4; i++) qP(g, 4, [[0, i + 1], [2, i], [4, i + 1]], ['#0c8a96', '#18b4b8', '#0c8a96', '#18b4b8'][i], W6); })],
 ['Maple Leaf', g => qBlock(g, CR, '#c8501c', g => { const c = '#ff7a1c'; for (const [x, y] of [[1, 1], [0, 1], [1, 2]]) qR(g, 3, x, y, x + 1, y + 1, c, W6); for (const t of [[[0,1],[1,1],[1,0]],[[1,1],[2,1],[2,0]],[[2,1],[2,2],[3,1]],[[2,2],[2,3],[3,2]]]) qP(g, 3, t, c, W6); qP(g, 3, [[0, 2.82], [.82, 2], [1, 2], [1, 2.18], [.18, 3], [0, 3]], '#b8481c'); })],
 ['Orange Peel', g => qBlock(g, '#fff3da', '#c81c3c', g => { qTurn(g, () => qCloth(g, new Path2D('M0 0C.03 -.20 .16 -.34 .385 -.385C.34 -.16 .20 -.03 0 0Z'), '#ee3450', W6, [[0, -.385], [.385, 0]])); })],
 ['Basket', g => qBlock(g, '#e8f2ff', '#3c4a8c', g => { for (const [w, c] of [[.082, 'rgba(28,20,32,.75)'], [.054, '#c88a3c']]) cPath(g, 'M-.25 -.02C-.25 -.42 .25 -.42 .25 -.02', null, c, w);
    const y = [4, 5.35, 6.7]; for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { const x = .9 + r * .78 + i * 1.55; qP(g, 8, [[x, y[r]], [x + 1.55, y[r]], [x + .78, y[r + 1]]], '#a8602c', null); if (i < 3 - r) qP(g, 8, [[x + 1.55, y[r]], [x + .78, y[r + 1]], [x + 2.33, y[r + 1]]], '#ffd27a'); } qP(g, 8, [[2.3, 6.7], [5.7, 6.7], [6.2, 7.6], [1.8, 7.6]], '#7a3c18'); })],
 ['Schoolhouse', g => qBlock(g, '#cfeaff', '#a81c24', g => { const c = '#e8323c'; qR(g, 8, 1.5, .5, 2.3, 2.2, '#7a1c1c'); qR(g, 8, 5.2, .5, 6, 2.2, '#7a1c1c'); qP(g, 8, [[.4, 3.6], [1.9, 1.5], [3.4, 3.6]], c); qP(g, 8, [[1.9, 1.5], [6.4, 1.5], [7.7, 3.6], [3.4, 3.6]], '#5a6a84', 'rgba(255,255,255,.35)');
    qR(g, 8, .6, 3.6, 3.2, 7.5, c); qR(g, 8, 3.4, 3.6, 7.5, 7.5, c); qR(g, 8, 1.4, 4.7, 2.4, 7.5, '#fff3da'); qR(g, 8, 4.1, 4.6, 5.1, 6.4, '#ffe26a'); qR(g, 8, 5.8, 4.6, 6.8, 6.4, '#ffe26a'); })],
 ['Honey Bee', g => qBlock(g, '#fff3da', '#c88a08', g => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) qR(g, 9, 2.7 + x * 1.2, 2.7 + y * 1.2, 3.9 + x * 1.2, 3.9 + y * 1.2, (x + y) % 2 ? '#fff8e8' : '#ffb81c');
    qTurn(g, () => { for (const [a, c] of [[0, '#2c2430'], [-.75, '#ffb81c'], [.75, '#ffb81c']]) { g.save(); g.translate(-.165, -.165); g.rotate(-Math.PI / 4 + a); qCloth(g, new Path2D('M0 0C-.075 -.07 -.075 -.17 0 -.235C.075 -.17 .075 -.07 0 0Z'), c, null, [[-.07, -.235], [.07, 0]]); g.restore(); } }); })],
 ['Lone Star', g => qBlock(g, '#23306c', '#141c48', g => { const L = .1115, C = ['#ffe26a', '#ff9a2c', '#ee3444']; for (let k = 0; k < 8; k++) { const A = [Math.cos(k * Math.PI / 4 + .3927 * 1), Math.sin(k * Math.PI / 4 + .3927)], B = [Math.cos((k + 1) * Math.PI / 4 + .3927), Math.sin((k + 1) * Math.PI / 4 + .3927)]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(p => [L * (p[0] * A[0] + p[1] * B[0]), L * (p[0] * A[1] + p[1] * B[1])]); qCloth(g, new Path2D('M' + q.map(p => p.join(' ')).join('L') + 'Z'), C[i + j], null, q); } } })]
];
