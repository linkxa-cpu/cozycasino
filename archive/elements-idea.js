// A draft for the Elements set, not loaded by the game: lightning, water, air, earth, ice, fire.
const NP = SYMBOLSETS.element.paint, OLD = Object.assign({}, NP);
const NW = { 3: NP[3] };
NW[0] = inCell(g => {                    // lightning
  const d = 'M.12 -.47L-.31 .07H-.055L-.17 .47L.32 -.11H.055L.25 -.47Z';
  cPath(g, d, cGrad(g, -.2, -.4, .2, .4, '#fff7b0', '#ffd62e', '#f29a00'), '#6b4300', .034);
  cPath(g, 'M.10 -.40L-.18 -.02M.0 .02L-.09 .30', null, 'rgba(255,255,255,.8)', .032);
});
NW[1] = inCell(g => {                    // water
  const d = 'M0 -.47C.08 -.28 .335 -.08 .335 .145C.335 .33 .19 .46 0 .46C-.19 .46 -.335 .33 -.335 .145C-.335 -.08 -.08 -.28 0 -.47Z';
  cPath(g, d, cGrad(g, -.2, -.4, .2, .45, '#a5e2ff', '#2f9bf0', '#0f4fae'), '#082c66', .03);
  g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.4 .18Q-.27 .06 -.13 .16T.13 .16T.4 .12V.5H-.4Z', 'rgba(10,60,160,.55)', 'rgba(190,235,255,.85)', .026); g.restore();
  cPath(g, 'M-.17 -.06C-.23 .02 -.245 .08 -.24 .15', null, 'rgba(255,255,255,.9)', .045);
});
NW[2] = inCell(g => {                    // air
  g.lineCap = 'round';
  const B = [[-.36, .0, .40, .105], [-.215, .03, .335, .095], [-.075, -.01, .255, .085], [.06, .04, .185, .075], [.185, .0, .12, .065], [.30, .05, .065, .055], [.40, .10, .02, .045]];
  for (const [y, x, w, h] of B) { cPath(g, `M${x - w} ${y}Q${x} ${y + .07} ${x + w} ${y}`, null, '#3b3466', h + .062); }
  B.forEach(([y, x, w, h], i) => { cPath(g, `M${x - w} ${y}Q${x} ${y + .07} ${x + w} ${y}`, null, i % 2 ? '#b9a9ee' : '#ece6ff', h);
    if (w > .1) cPath(g, `M${x - w * .8} ${y - h * .12}Q${x - w * .4} ${y + .03} ${x} ${y + .02}`, null, 'rgba(255,255,255,.85)', .022); });
}, 0, -.005);
NW[4] = inCell(g => {                    // ice
  const p = new Path2D(); const arm = new Path2D('M0 0V-.42M0 -.17L-.12 -.29M0 -.17L.12 -.29M0 -.31L-.08 -.39M0 -.31L.08 -.39');
  for (let i = 0; i < 6; i++) p.addPath(arm, new DOMMatrix().rotate(i * 60));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#0d5570'; g.lineWidth = .125; g.stroke(p); g.strokeStyle = cGrad(g, -.3, -.4, .3, .4, '#ffffff', '#c4fbff', '#6fe0ee'); g.lineWidth = .07; g.stroke(p);
  cPath(g, 'M0 -.10L.087 -.05V.05L0 .10L-.087 .05V-.05Z', '#ffffff', '#0d5570', .02);
});
NW[5] = inCell(g => {                    // fire
  cPath(g, 'M.03 -.48C.08 -.29 .35 -.17 .35 .12C.35 .34 .19 .47 0 .47C-.21 .47 -.36 .33 -.35 .11C-.34 -.03 -.27 -.10 -.22 -.22C-.18 -.13 -.14 -.08 -.09 -.06C-.11 -.22 -.07 -.37 .03 -.48Z', cGrad(g, 0, -.45, 0, .45, '#ff7a2e', '#f2371f', '#b3101c'), '#5c0610', .03);
  cPath(g, 'M.04 -.20C.08 -.06 .235 .01 .235 .18C.235 .33 .13 .42 0 .42C-.14 .42 -.24 .33 -.235 .18C-.23 .10 -.19 .05 -.155 -.01C-.12 .05 -.08 .07 -.05 .08C-.05 -.02 -.02 -.12 .04 -.20Z', '#ffa62b');
  cPath(g, 'M.01 .06C.04 .13 .13 .17 .13 .27C.13 .36 .07 .41 0 .41C-.08 .41 -.13 .36 -.13 .27C-.13 .18 -.03 .14 .01 .06Z', '#fff0a0');
});
