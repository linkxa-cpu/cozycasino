/* ======================= The pusher's coins =======================
   Three tiers for every symbol set. The rule, J's, is the same in all of them
   so it only has to be learnt once:

       low   EMPTY    hollow, clear or blank, held by its outline
       middle FILLED  the same object with something in it
       high  GLOWING  the only thing on the deck that gives off light

   They are drawn about 23px across on a phone, so each is one big shape and
   one idea. Every empty one carries a pale edge: it is see-through, and the
   deck behind it is dark.

   The potions, the cut stone and the struck coins come from OrbitPusher.
   A set with no entry here uses the struck coins. `n` is what the cabinet
   calls each tier; it must take a plain "s".                              */

const PTAU = Math.PI * 2;
const PGLASS = 'rgba(214,232,244,.20)', PEDGE = '#e4eff6', PDARK = 'rgba(10,8,14,.75)';

// Painted light, not a canvas shadow: a shadow is sized in device pixels, so
// it would be a different glow on every phone.
function pGlow(g, r, rgb, y) {
  const f = g.createRadialGradient(0, (y || 0) * r, r * .5, 0, (y || 0) * r, r * 1.52);
  f.addColorStop(0, 'rgba(' + rgb + ',.95)'); f.addColorStop(.45, 'rgba(' + rgb + ',.5)'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = f; g.beginPath(); g.arc(0, (y || 0) * r, r * 1.52, 0, PTAU); g.fill();
}
function pFill(g, r, top, bot) {
  const f = g.createLinearGradient(-r * .4, -r, r * .4, r);
  f.addColorStop(0, top); f.addColorStop(1, bot); return f;
}
function pPoly(g, r, pts) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] * r, p[1] * r) : g.moveTo(p[0] * r, p[1] * r)); g.closePath();
}
function pDot(g, r, x, y, q, c) { g.fillStyle = c; g.beginPath(); g.arc(x * r, y * r, q * r, 0, PTAU); g.fill(); }
// a dark line under a coloured one: the edge that works on any table
function pEdge(g, r, c, w) {
  g.strokeStyle = PDARK; g.lineWidth = r * (w + .12); g.stroke();
  g.strokeStyle = c; g.lineWidth = r * w; g.stroke();
}

/* ---------- Fruit Machine: struck coins ---------- */
function pcoinDisc(g, r, base, dark, light, rim) {
  const f = g.createLinearGradient(-r * .6, -r, r * .6, r);
  f.addColorStop(0, light); f.addColorStop(.45, base); f.addColorStop(1, dark);
  g.fillStyle = f; g.strokeStyle = rim; g.lineWidth = r * .13;
  g.beginPath(); g.arc(0, 0, r * .93, 0, PTAU); g.fill(); g.stroke();
}
function pcoinBronze(g, r) {
  pcoinDisc(g, r, '#a9632f', '#6d3a17', '#cf8b52', '#3f1f0b');
  g.strokeStyle = '#3f1f0b'; g.lineWidth = r * .2; g.lineCap = 'round';
  const a = r * .34;
  g.beginPath(); g.moveTo(-a, -a); g.lineTo(a, a); g.moveTo(a, -a); g.lineTo(-a, a); g.stroke();
}
function pcoinSilver(g, r) {
  pcoinDisc(g, r, '#dbe3ec', '#98a6b8', '#ffffff', '#4a5666');
  g.strokeStyle = '#7b899b'; g.lineWidth = r * .07;
  g.beginPath(); g.arc(0, 0, r * .74, 0, PTAU); g.stroke();
  g.fillStyle = '#3b4757';
  pPoly(g, r, [[-.46, .34], [-.5, -.26], [-.22, .02], [0, -.44], [.22, .02], [.5, -.26], [.46, .34]]); g.fill();
}
function pScallop(g, r, q, n, d) {
  g.beginPath();
  for (let i = 0; i <= n * 6; i++) {
    const a = i / (n * 6) * PTAU, k = r * (q + d * Math.cos(a * n));
    if (i) g.lineTo(Math.cos(a) * k, Math.sin(a) * k); else g.moveTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  g.closePath();
}
function pcoinGold(g, r) {
  pGlow(g, r, '255,206,70');
  pScallop(g, r, 1.06, 12, .08); g.fillStyle = '#ffd23f'; g.fill();
  g.strokeStyle = '#6b4300'; g.lineWidth = r * .1; g.stroke();
  pcoinDisc(g, r * .84, '#ffcf33', '#d08f00', '#fff3b0', '#8a5a00');
  g.fillStyle = '#6b4300';
  for (const s of [-1, 1]) { pPoly(g, r, [[0, .5 * s], [.43, -.25 * s], [-.43, -.25 * s]]); g.fill(); }
}

/* ---------- Dreamy Nights: the moon, crescent, half and full ---------- */
function pMoon(g, r, tier) {
  if (tier === 0) {                          // the crescent is its own shape: no dark disc behind it
    const a = 1.02, b = Math.atan2(Math.sin(a) * .95, Math.cos(a) * .95 - .42), q = Math.sin(a) * .95 / Math.sin(b);
    g.beginPath(); g.arc(0, 0, r * .95, a, PTAU - a); g.arc(r * .42, 0, r * q, PTAU - b, b, true); g.closePath();
    g.fillStyle = pFill(g, r, '#c9c6ee', '#8f8bc9'); g.fill(); pEdge(g, r, '#e6e4ff', .09); return;
  }
  if (tier === 2) pGlow(g, r, '255,240,190');
  g.beginPath(); g.arc(0, 0, r * .95, 0, PTAU);
  g.fillStyle = tier === 2 ? pFill(g, r, '#fffbe8', '#f3d98c') : '#23214f'; g.fill();
  if (tier === 1) {
    g.fillStyle = pFill(g, r, '#ffffff', '#cfd3ea'); g.beginPath(); g.arc(0, 0, r * .95, -PTAU / 4, PTAU / 4, true); g.closePath(); g.fill();
    pDot(g, r, -.45, -.3, .15, '#aeb4d6'); pDot(g, r, -.35, .35, .2, '#aeb4d6');
  } else for (const [x, y, q] of [[-.35, -.3, .2], [.3, .1, .26], [-.25, .45, .15], [.35, -.5, .12]]) pDot(g, r, x, y, q, '#dfb95f');
  g.beginPath(); g.arc(0, 0, r * .95, 0, PTAU); pEdge(g, r, tier === 2 ? '#fff6cf' : '#aaa6dc', .09);
}

/* ---------- Desert Sunset: a concho, its setting empty, then set ---------- */
function pConcho(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,150,60');
  const [a, b, e, line] = [['#8d5a3c', '#4d2c1b', '#e0a87e', '#3a1f12'], ['#f2f4f6', '#8d99a6', '#ffffff', '#39434e'], ['#ffe08a', '#c98a1c', '#fff2c4', '#5a3500']][tier];
  pScallop(g, r, .95, 8, .1); g.fillStyle = pFill(g, r, a, b); g.fill(); pEdge(g, r, e, .08);
  g.beginPath(); g.ellipse(0, 0, r * .5, r * .5, 0, 0, PTAU);
  g.fillStyle = tier === 0 ? '#1d0e0b' : tier === 1 ? pFill(g, r * .5, '#4fe3d2', '#0f8f8c') : pFill(g, r * .5, '#fff0a0', '#ff5a1e');
  g.fill(); g.strokeStyle = line; g.lineWidth = r * .12; g.stroke();
  if (tier) pDot(g, r, -.17, -.18, .1, 'rgba(255,255,255,.85)');
}

/* ---------- Card Room: chips ---------- */
function pChip(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  const [body, spot, face, mark] = [['#d9d3c7', '#8f887c', '#c4bdb0', ''], ['#c3202f', '#ffffff', '#a51624', '#ffffff'], ['#17141a', '#ffd23f', '#2a242e', '#ffd23f']][tier];
  g.beginPath(); g.arc(0, 0, r * .96, 0, PTAU); g.fillStyle = body; g.fill();
  g.strokeStyle = spot; g.lineWidth = r * .27;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0, 0, r * .81, i * PTAU / 6 - .24, i * PTAU / 6 + .24); g.stroke(); }
  g.beginPath(); g.arc(0, 0, r * .96, 0, PTAU); pEdge(g, r, tier === 2 ? '#ffe79a' : '#f4eee2', .07);
  g.beginPath(); g.arc(0, 0, r * .56, 0, PTAU); g.fillStyle = face; g.fill();
  g.strokeStyle = spot; g.lineWidth = r * .07; g.stroke();
  if (tier === 1) { pPoly(g, r, [[0, -.36], [.27, 0], [0, .36], [-.27, 0]]); g.fillStyle = mark; g.fill(); }
  if (tier === 2) {                          // a crown
    pPoly(g, r, [[-.32, .24], [-.36, -.2], [-.15, .02], [0, -.34], [.15, .02], [.36, -.2], [.32, .24]]); g.fillStyle = mark; g.fill();
  }
}

/* ---------- The Reading: rune stones, blank, carved, and awake ---------- */
function pRune(g, r, tier) {
  if (tier === 2) pGlow(g, r, '70,235,215');
  g.beginPath(); g.moveTo(-.55 * r, -.86 * r);
  g.bezierCurveTo(.1 * r, -1.1 * r, .8 * r, -.85 * r, .82 * r, -.2 * r);
  g.bezierCurveTo(.88 * r, .5 * r, .55 * r, .98 * r, -.05 * r, .96 * r);
  g.bezierCurveTo(-.7 * r, .98 * r, -.9 * r, .4 * r, -.84 * r, -.15 * r);
  g.bezierCurveTo(-.82 * r, -.5 * r, -.75 * r, -.76 * r, -.55 * r, -.86 * r); g.closePath();
  g.fillStyle = tier === 0 ? pFill(g, r, '#8b8f94', '#54585d') : tier === 1 ? pFill(g, r, '#f4ead2', '#bda77c') : pFill(g, r, '#1d4a55', '#0a2129');
  g.fill(); pEdge(g, r, ['#c6cbd0', '#fff8e6', '#a8fff0'][tier], .09);
  if (!tier) { pDot(g, r, -.3, -.35, .09, '#6c7075'); pDot(g, r, .3, .3, .12, '#474b50'); return; }
  g.lineCap = 'round';
  const rune = () => { g.beginPath(); g.moveTo(-.12 * r, .55 * r); g.lineTo(-.12 * r, -.55 * r); g.lineTo(.36 * r, -.18 * r); g.lineTo(-.12 * r, .12 * r); g.lineTo(.38 * r, .52 * r); g.stroke(); };
  g.strokeStyle = tier === 1 ? '#8a2f1d' : '#2fd9c4'; g.lineWidth = r * (tier === 1 ? .2 : .3); rune();
  if (tier === 2) { g.strokeStyle = '#eafffb'; g.lineWidth = r * .14; rune(); }
}

/* ---------- Rainbow: OrbitPusher's brilliant, clear, blue, and all of it ---------- */
function pGem(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,255,255');
  const out = () => pPoly(g, r, [[-.58, -.8], [.58, -.8], [1.02, -.22], [0, 1], [-1.02, -.22]]);
  out();
  if (tier === 2) {
    const f = g.createLinearGradient(-r, 0, r, 0);
    ['#ff4d5e', '#ff9a3c', '#ffe24a', '#4fd66a', '#3fa8ff', '#a45cff'].forEach((c, i) => f.addColorStop(i / 5, c)); g.fillStyle = f;
  } else g.fillStyle = tier ? pFill(g, r, '#7cc4ff', '#1552c4') : PGLASS;
  g.fill(); pEdge(g, r, tier === 1 ? '#cfe8ff' : '#ffffff', .1);
  g.strokeStyle = tier === 0 ? 'rgba(228,239,246,.75)' : 'rgba(255,255,255,.75)'; g.lineWidth = r * .07;
  g.beginPath(); g.moveTo(-r, -.22 * r); g.lineTo(r, -.22 * r);
  g.moveTo(-.58 * r, -.8 * r); g.lineTo(-.36 * r, -.22 * r); g.lineTo(0, r); g.lineTo(.36 * r, -.22 * r); g.lineTo(.58 * r, -.8 * r); g.stroke();
}

/* ---------- Elements: a glass orb, empty, holding water, holding fire ---------- */
function pOrb(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,120,30');
  g.save(); g.beginPath(); g.arc(0, 0, r * .94, 0, PTAU);
  g.fillStyle = tier === 2 ? '#4a0f06' : PGLASS; g.fill(); g.clip();
  if (tier === 1) {
    g.fillStyle = pFill(g, r, '#58d0ff', '#0d5fc0'); g.beginPath(); g.moveTo(-r, -.12 * r);
    g.bezierCurveTo(-.5 * r, -.5 * r, -.3 * r, .2 * r, .2 * r, -.12 * r); g.bezierCurveTo(.5 * r, -.32 * r, .7 * r, -.2 * r, r, -.05 * r);
    g.lineTo(r, r); g.lineTo(-r, r); g.closePath(); g.fill(); g.strokeStyle = '#d6f5ff'; g.lineWidth = r * .1; g.stroke();
  } else if (tier === 2) {
    const flame = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(.05 * r * k, (.8 - 1.55 * k) * r);
      g.bezierCurveTo(.75 * r * k, (.8 - .8 * k) * r, .7 * r * k, .8 * r, 0, .85 * r); g.bezierCurveTo(-.75 * r * k, .8 * r, -.65 * r * k, (.8 - .75 * k) * r, .05 * r * k, (.8 - 1.55 * k) * r); g.fill(); };
    flame(1, '#ff6a1a'); flame(.72, '#ffb52e'); flame(.42, '#fff2b0');
  }
  g.restore();
  g.beginPath(); g.arc(0, 0, r * .94, 0, PTAU); pEdge(g, r, tier === 2 ? '#ffd9a0' : PEDGE, .1);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .12; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r * .66, PTAU * .54, PTAU * .68); g.stroke();
}

/* ---------- Acorns & Bells: a beer mug ---------- */
function pMug(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,196,60');
  const line = tier === 2 ? '#fff3c4' : PEDGE;
  g.beginPath(); g.ellipse(.62 * r, .12 * r, .34 * r, .4 * r, 0, -PTAU / 4, PTAU / 4); pEdge(g, r, line, .15);
  pPoly(g, r, [[-.78, -.72], [.56, -.72], [.5, .92], [-.72, .92]]);
  g.fillStyle = [PGLASS, pFill(g, r, '#a8541a', '#5a2508'), pFill(g, r, '#fff0a0', '#ffb400')][tier]; g.fill(); pEdge(g, r, line, .11);
  g.strokeStyle = tier ? 'rgba(255,255,255,.55)' : 'rgba(228,239,246,.6)'; g.lineWidth = r * .1;
  for (const x of [-.4, -.1, .2]) { g.beginPath(); g.moveTo(x * r, -.3 * r); g.lineTo(x * r, .66 * r); g.stroke(); }
  if (tier) for (const [x, y, q] of [[-.62, -.72, .25], [-.25, -.84, .3], [.15, -.82, .28], [.48, -.7, .23]]) pDot(g, r, x, y, q, '#fffdf4');
}

/* ---------- Hanafuda: old money, a square-holed mon, then a gold koban ---------- */
function pMon(g, r, tier) {
  if (tier === 2) {
    pGlow(g, r, '255,196,60');
    g.beginPath(); g.ellipse(0, 0, r * .72, r * 1.06, 0, 0, PTAU); g.fillStyle = pFill(g, r, '#fff0a0', '#d99a12'); g.fill(); pEdge(g, r, '#fff6cc', .08);
    g.strokeStyle = '#8a4b00'; g.lineWidth = r * .08;
    for (const y of [-.72, -.55, .55, .72]) { const w = .72 * Math.sqrt(1 - (y / 1.06) ** 2) - .14; g.beginPath(); g.moveTo(-w * r, y * r); g.lineTo(w * r, y * r); g.stroke(); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * PTAU - PTAU / 4; pDot(g, r, Math.cos(a) * .2, Math.sin(a) * .2, .16, '#b3261e'); }
    pDot(g, r, 0, 0, .1, '#ffe48a'); return;
  }
  g.beginPath(); g.arc(0, 0, r * .95, 0, PTAU); g.rect(r * .27, -r * .27, -r * .54, r * .54);
  g.fillStyle = tier ? pFill(g, r, '#ffffff', '#9fadbd') : pFill(g, r, '#8a6a55', '#4a3428'); g.fill('evenodd');
  g.beginPath(); g.arc(0, 0, r * .95, 0, PTAU); pEdge(g, r, tier ? '#ffffff' : '#c79f83', .09);
  g.beginPath(); g.rect(-r * .27, -r * .27, r * .54, r * .54); g.strokeStyle = tier ? '#4a5666' : '#d8b397'; g.lineWidth = r * .1; g.stroke();
  if (tier) { g.fillStyle = '#c0282a'; for (const [x, y] of [[0, -.6], [0, .6], [-.6, 0], [.6, 0]]) { g.beginPath(); g.arc(x * r, y * r, r * .14, 0, PTAU); g.fill(); } }
}

/* ---------- Goth: OrbitPusher's potions ---------- */
function pPotion(g, r, tier) {
  if (tier === 2) pGlow(g, r, '120,255,120', .15);
  const flask = () => { g.beginPath(); g.moveTo(-.24 * r, -.62 * r); g.lineTo(-.24 * r, -.36 * r);
    g.bezierCurveTo(-.95 * r, -.1 * r, -.98 * r, .98 * r, 0, .98 * r); g.bezierCurveTo(.98 * r, .98 * r, .95 * r, -.1 * r, .24 * r, -.36 * r); g.lineTo(.24 * r, -.62 * r); g.closePath(); };
  g.save(); flask(); g.fillStyle = PGLASS; g.fill(); g.clip();
  if (tier) { g.fillStyle = tier === 1 ? pFill(g, r, '#c07bff', '#5a1fa8') : pFill(g, r, '#eaffb0', '#2fc944'); g.fillRect(-r, -.12 * r, 2 * r, 2 * r);
    g.fillStyle = tier === 1 ? '#dcb0ff' : '#ffffff'; g.fillRect(-r, -.14 * r, 2 * r, .1 * r); }
  g.restore(); flask(); pEdge(g, r, tier === 2 ? '#eaffdc' : PEDGE, .1);
  if (tier) { pDot(g, r, .2, .42, .13, 'rgba(255,255,255,.6)'); pDot(g, r, -.12, .66, .09, 'rgba(255,255,255,.6)'); }
  pDot(g, r, -.4, .12, .1, 'rgba(255,255,255,.9)');
  g.fillStyle = '#a8703c'; g.strokeStyle = '#3d1f08'; g.lineWidth = r * .08; g.beginPath(); g.rect(-.32 * r, -.98 * r, .64 * r, .36 * r); g.fill(); g.stroke();
}

/* ---------- Veggie Garden: a preserving jar, empty, tomatoes, honey ---------- */
function pTomJar(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,190,40');
  const jar = () => { g.beginPath(); g.moveTo(-.5 * r, -.56 * r); g.quadraticCurveTo(-.8 * r, -.5 * r, -.8 * r, -.15 * r); g.lineTo(-.8 * r, .74 * r); g.quadraticCurveTo(-.8 * r, .96 * r, -.56 * r, .96 * r);
    g.lineTo(.56 * r, .96 * r); g.quadraticCurveTo(.8 * r, .96 * r, .8 * r, .74 * r); g.lineTo(.8 * r, -.15 * r); g.quadraticCurveTo(.8 * r, -.5 * r, .5 * r, -.56 * r); g.closePath(); };
  g.save(); jar(); g.fillStyle = PGLASS; g.fill(); g.clip();
  if (tier === 1) { g.fillStyle = '#7d1410'; g.fillRect(-r, -.3 * r, 2 * r, 2 * r);
    for (const [x, y] of [[-.4, 0], [.4, .02], [0, .4], [-.62, .68], [.62, .68]]) { pDot(g, r, x, y, .37, '#e8402c'); pDot(g, r, x - .1, y - .12, .09, '#ffb3a0'); } }
  if (tier === 2) { g.fillStyle = pFill(g, r, '#fff3a0', '#ff9d00'); g.fillRect(-r, -.34 * r, 2 * r, 2 * r); }
  g.restore(); jar(); pEdge(g, r, tier === 2 ? '#fff4c8' : PEDGE, .1);
  if (tier === 2) { pPoly(g, r, [[0, -.12], [.34, .08], [.34, .46], [0, .66], [-.34, .46], [-.34, .08]]); g.strokeStyle = '#a85a00'; g.lineWidth = r * .12; g.stroke(); }
  g.fillStyle = ['#aeb9c2', '#5fae4a', '#ffd23f'][tier]; g.strokeStyle = '#26303a'; g.lineWidth = r * .08; g.beginPath(); g.rect(-.62 * r, -.94 * r, 1.24 * r, .36 * r); g.fill(); g.stroke();
}

/* ---------- Christmas: a fairy light, clear, red, and switched on ---------- */
function pBulb(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,90', .12);
  const bulb = () => { g.beginPath(); g.moveTo(-.34 * r, -.46 * r);
    g.bezierCurveTo(-.98 * r, -.1 * r, -.72 * r, .62 * r, 0, 1.02 * r); g.bezierCurveTo(.72 * r, .62 * r, .98 * r, -.1 * r, .34 * r, -.46 * r); g.closePath(); };
  bulb(); g.fillStyle = [PGLASS, pFill(g, r, '#ff7a72', '#b30f1e'), pFill(g, r, '#fffbe0', '#ffc21f')][tier]; g.fill();
  pEdge(g, r, [PEDGE, '#ffd2cc', '#fffbe6'][tier], .1);
  if (tier === 0) {                          // the filament, cold
    g.strokeStyle = '#c3d2dc'; g.lineWidth = r * .08;
    g.beginPath(); g.moveTo(-.16 * r, -.4 * r); g.lineTo(-.2 * r, .1 * r); g.lineTo(0, -.08 * r); g.lineTo(.2 * r, .1 * r); g.lineTo(.16 * r, -.4 * r); g.stroke();
  } else if (tier === 1) pDot(g, r, -.3, -.02, .13, 'rgba(255,255,255,.75)');
  g.fillStyle = tier === 2 ? '#e0a83a' : '#4f9a63'; g.strokeStyle = '#15301f'; g.lineWidth = r * .08;
  g.beginPath(); g.rect(-.38 * r, -.98 * r, .76 * r, .5 * r); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-.38 * r, -.73 * r); g.lineTo(.38 * r, -.73 * r); g.stroke();
}

/* ---------- Sewing Box: a bobbin, empty, wound, wound in gold ---------- */
function pBobbin(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  if (tier) {
    g.beginPath(); g.moveTo(-.68 * r, -.6 * r); g.quadraticCurveTo(-.86 * r, 0, -.68 * r, .6 * r);
    g.lineTo(.68 * r, .6 * r); g.quadraticCurveTo(.86 * r, 0, .68 * r, -.6 * r); g.closePath();
    g.fillStyle = tier === 1 ? pFill(g, r, '#ff9ad6', '#b01f77') : pFill(g, r, '#fff6b8', '#f0a400'); g.fill();
    pEdge(g, r, tier === 1 ? '#ffd3ec' : '#fff8d2', .08);
    g.strokeStyle = tier === 1 ? 'rgba(92,11,64,.6)' : 'rgba(140,84,0,.6)'; g.lineWidth = r * .09;
    for (const y of [-.3, 0, .3]) { g.beginPath(); g.moveTo(-.66 * r, (y - .06) * r); g.lineTo(.66 * r, (y + .06) * r); g.stroke(); }
  } else {
    g.fillStyle = PGLASS; g.fillRect(-.66 * r, -.6 * r, 1.32 * r, 1.2 * r);
    g.beginPath(); g.rect(-.2 * r, -.6 * r, .4 * r, 1.2 * r); g.fillStyle = '#5d6c78'; g.fill(); pEdge(g, r, PEDGE, .08);
  }
  for (const s of [-1, 1]) {
    g.beginPath(); g.rect(-.9 * r, (s < 0 ? -.94 : .6) * r, 1.8 * r, .34 * r);
    g.fillStyle = tier === 2 ? '#ffe28a' : '#b9c7d2'; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : '#ffffff', .07);
  }
}

/* ---------- Dress-Up: a ring, no stone, a pink one, a diamond ---------- */
function pRing(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,170,220');
  const band = tier === 2 ? '#ffd23f' : '#c9d3de';
  g.beginPath(); g.arc(0, .3 * r, .58 * r, 0, PTAU); g.strokeStyle = PDARK; g.lineWidth = r * .36; g.stroke();
  g.strokeStyle = band; g.lineWidth = r * .22; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .06; g.beginPath(); g.arc(0, .3 * r, .6 * r, 2.4, 3.6); g.stroke();
  if (tier === 0) { pPoly(g, r, [[-.42, -.72], [-.2, -.3], [.2, -.3], [.42, -.72], [.2, -.5], [-.2, -.5]]); g.fillStyle = band; g.fill(); pEdge(g, r, PEDGE, .08); return; }
  pPoly(g, r, [[-.36, -1.02], [.36, -1.02], [.66, -.68], [0, -.06], [-.66, -.68]]);
  g.fillStyle = tier === 1 ? pFill(g, r, '#ff9ed2', '#d3157c') : pFill(g, r, '#ffffff', '#9fdcff'); g.fill(); pEdge(g, r, '#ffffff', .09);
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = r * .06; g.beginPath(); g.moveTo(-.64 * r, -.68 * r); g.lineTo(.64 * r, -.68 * r); g.moveTo(-.22 * r, -.68 * r); g.lineTo(0, -.1 * r); g.lineTo(.22 * r, -.68 * r); g.stroke();
}

/* ---------- Office: a coffee cup from above ---------- */
function pCup(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  const c = tier === 2 ? ['#fff0a0', '#e0a015', '#7a4a00'] : ['#ffffff', '#c3ced9', '#3f4b58'];
  g.save(); g.rotate(-.6); g.beginPath(); g.rect(.6 * r, -.17 * r, .48 * r, .34 * r); g.fillStyle = c[1]; g.fill(); pEdge(g, r, c[0], .08); g.restore();
  g.beginPath(); g.arc(0, 0, .82 * r, 0, PTAU); g.fillStyle = pFill(g, r, c[0], c[1]); g.fill(); pEdge(g, r, c[0], .08);
  g.beginPath(); g.arc(0, 0, .58 * r, 0, PTAU);
  g.fillStyle = tier === 0 ? '#7f8b98' : tier === 1 ? pFill(g, r, '#8a4a1c', '#3d1c08') : pFill(g, r, '#fffbe0', '#ffbe1f'); g.fill();
  g.strokeStyle = c[2]; g.lineWidth = r * .08; g.stroke();
  if (tier === 1) { g.strokeStyle = 'rgba(255,225,190,.8)'; g.lineWidth = r * .1; g.beginPath(); g.arc(0, 0, .34 * r, 3.4, 4.8); g.stroke(); }
  if (tier === 0) { g.beginPath(); g.arc(0, 0, .34 * r, 0, PTAU); g.fillStyle = '#b4bfca'; g.fill(); }
}

/* ---------- Bakery: a paper case, a cupcake, one with its candle lit ---------- */
function pCake(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,205,90', -.1);
  const top = tier === 0 ? -.3 : .12;
  if (tier) {
    if (tier === 2) {
      g.beginPath(); g.rect(-.1 * r, -.86 * r, .2 * r, .5 * r); g.fillStyle = '#7fe0ff'; g.fill(); pEdge(g, r, '#ffffff', .05);
      g.beginPath(); g.moveTo(0, -1.3 * r); g.quadraticCurveTo(.28 * r, -.98 * r, 0, -.82 * r); g.quadraticCurveTo(-.28 * r, -.98 * r, 0, -1.3 * r); g.fillStyle = '#fff3a0'; g.fill(); g.strokeStyle = '#ff8a1e'; g.lineWidth = r * .1; g.stroke();
    }
    const y = tier === 2 ? .12 : 0;
    g.beginPath(); g.moveTo(-.86 * r, .22 * r); g.bezierCurveTo(-1.08 * r, -.24 * r, -.62 * r, -.32 * r, -.55 * r, (-.34 + y) * r); g.bezierCurveTo(-.5 * r, (-.86 + y) * r, .5 * r, (-.86 + y) * r, .55 * r, (-.34 + y) * r);
    g.bezierCurveTo(.62 * r, -.32 * r, 1.08 * r, -.24 * r, .86 * r, .22 * r); g.closePath();
    g.fillStyle = tier === 1 ? pFill(g, r, '#ffc4e0', '#ea5a9b') : pFill(g, r, '#fff8c8', '#ffb61f'); g.fill(); pEdge(g, r, tier === 1 ? '#ffe3f0' : '#fffbe6', .09);
  }
  pPoly(g, r, [[-.78, top], [.78, top], [.56, .96], [-.56, .96]]);
  g.fillStyle = tier === 2 ? pFill(g, r, '#ffe28a', '#d98c08') : tier === 1 ? pFill(g, r, '#7fe8dc', '#1b958c') : PGLASS; g.fill(); pEdge(g, r, tier === 2 ? '#fff6d0' : PEDGE, .1);
  g.strokeStyle = tier ? 'rgba(20,50,50,.5)' : 'rgba(228,239,246,.7)'; g.lineWidth = r * .08;
  for (const x of [-.4, 0, .4]) { g.beginPath(); g.moveTo(x * r, (top + .1) * r); g.lineTo(x * .74 * r, .88 * r); g.stroke(); }
}

/* ---------- Valentine's: a sweet paper from above, then with its chocolate ---------- */
function pSweet(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,196,60');
  pScallop(g, r, .9, 14, .07); g.fillStyle = tier === 0 ? 'rgba(232,214,220,.28)' : tier === 1 ? '#e8486e' : '#ffd23f'; g.fill(); pEdge(g, r, ['#f0dfe4', '#ffc4d0', '#fff6cc'][tier], .09);
  g.strokeStyle = tier ? 'rgba(80,10,30,.35)' : 'rgba(240,223,228,.6)'; g.lineWidth = r * .05;
  for (let i = 0; i < 14; i++) { const a = i / 14 * PTAU; g.beginPath(); g.moveTo(Math.cos(a) * .6 * r, Math.sin(a) * .6 * r); g.lineTo(Math.cos(a) * .84 * r, Math.sin(a) * .84 * r); g.stroke(); }
  g.beginPath(); g.arc(0, 0, .56 * r, 0, PTAU);
  if (!tier) { pEdge(g, r, '#f0dfe4', .06); return; }
  g.fillStyle = tier === 1 ? pFill(g, r * .6, '#a5602e', '#4a1f0a') : pFill(g, r * .6, '#fffbe0', '#f0a400'); g.fill(); g.strokeStyle = tier === 1 ? '#2e1204' : '#8a5000'; g.lineWidth = r * .1; g.stroke();
  g.fillStyle = tier === 1 ? '#ffd3dc' : '#c2123a'; g.beginPath(); g.moveTo(0, .32 * r); g.bezierCurveTo(-.5 * r, 0, -.36 * r, -.3 * r, -.16 * r, -.3 * r); g.quadraticCurveTo(-.03 * r, -.3 * r, 0, -.14 * r); g.quadraticCurveTo(.03 * r, -.3 * r, .16 * r, -.3 * r); g.bezierCurveTo(.36 * r, -.3 * r, .5 * r, 0, 0, .32 * r); g.fill();
}

/* ---------- Easter: an egg, plain, painted, golden ---------- */
function pEgg(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,70');
  const egg = () => { g.beginPath(); g.moveTo(0, -1.02 * r); g.bezierCurveTo(.44 * r, -1.02 * r, .76 * r, -.32 * r, .76 * r, .24 * r); g.bezierCurveTo(.76 * r, .74 * r, .42 * r, .98 * r, 0, .98 * r); g.bezierCurveTo(-.42 * r, .98 * r, -.76 * r, .74 * r, -.76 * r, .24 * r); g.bezierCurveTo(-.76 * r, -.32 * r, -.44 * r, -1.02 * r, 0, -1.02 * r); g.closePath(); };
  g.save(); egg(); g.fillStyle = tier === 0 ? 'rgba(236,228,240,.24)' : tier === 1 ? pFill(g, r, '#b8a0ff', '#6a3fd0') : pFill(g, r, '#fff6b8', '#f0a400'); g.fill(); g.clip();
  if (tier === 1) { g.fillStyle = '#ff7fbf'; g.fillRect(-r, -.3 * r, 2 * r, .34 * r); g.fillStyle = '#ffe98c'; g.fillRect(-r, .3 * r, 2 * r, .3 * r); }
  g.restore(); egg(); pEdge(g, r, tier === 2 ? '#fffbe6' : '#f3ecf7', .1); pDot(g, r, -.28, -.45, .11, 'rgba(255,255,255,.85)');
}
/* ---------- Pets: the food bowl ---------- */
function pDogBowl(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  if (tier) for (const [x, y] of [[-.5, -.28], [-.17, -.42], [.17, -.42], [.5, -.28], [0, -.2], [-.32, -.14], [.32, -.14]]) { pDot(g, r, x, y, .25, tier === 1 ? '#3d1c08' : '#8a5000'); pDot(g, r, x, y, .18, tier === 1 ? '#c27a3a' : '#fff0a0'); }
  pPoly(g, r, [[-.8, -.1], [.8, -.1], [1, .74], [-1, .74]]); g.fillStyle = [PGLASS, pFill(g, r, '#7fbcf5', '#1f5fae'), pFill(g, r, '#ffe28a', '#e09a10')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
  g.strokeStyle = ['rgba(228,239,246,.85)', '#ffffff', '#8a5000'][tier]; g.lineWidth = r * .15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.28 * r, .32 * r); g.lineTo(.28 * r, .32 * r); g.stroke();
  for (const [x, y] of [[-.34, .23], [-.34, .41], [.34, .23], [.34, .41]]) pDot(g, r, x, y, .11, ['rgba(228,239,246,.85)', '#ffffff', '#8a5000'][tier]);
}
/* ---------- 4th of July: a star, hollow, painted, alight ---------- */
function pStarCoin(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,90');
  const P = [], at = (q, i) => [Math.cos(i * PTAU / 10 - PTAU / 4) * q, Math.sin(i * PTAU / 10 - PTAU / 4) * q + .06]; for (let i = 0; i < 10; i++) P.push(at(i % 2 ? .52 : 1.08, i));
  g.save(); pPoly(g, r, P); g.fillStyle = [PGLASS, '#ffffff', pFill(g, r, '#fffbe0', '#ffbe1f')][tier]; g.fill(); g.clip();
  if (tier === 1) { g.fillStyle = '#2f5fd8'; g.fillRect(-r, -1.2 * r, 2 * r, 1.12 * r); g.fillStyle = '#e02a3a'; g.fillRect(-r, .22 * r, 2 * r, r); }
  g.restore(); pPoly(g, r, P); pEdge(g, r, tier === 2 ? '#fffbe6' : '#eef3ff', .1);
  if (tier === 2) for (let i = 0; i < 5; i++) { const [x, y] = at(.98, i * 2 + 1); pDot(g, r, x, y, .1, '#ffe98c'); }
}
/* ---------- Thanksgiving: a plate from above ---------- */
function pPlate(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  g.beginPath(); g.arc(0, 0, .94 * r, 0, PTAU); g.fillStyle = tier === 2 ? pFill(g, r, '#fff0a0', '#dc9a12') : tier ? pFill(g, r, '#ffffff', '#c6d0da') : 'rgba(228,239,246,.26)'; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .09);
  g.beginPath(); g.arc(0, 0, .62 * r, 0, PTAU); g.strokeStyle = tier === 2 ? '#a86a08' : tier ? '#8e9cab' : 'rgba(228,239,246,.8)'; g.lineWidth = r * .07; g.stroke();
  if (!tier) return;
  const c = tier === 1 ? ['#c26a24', '#5fc24b', '#d81f3a', '#fff3d0'] : ['#fff8d8', '#fff8d8', '#fff8d8', '#fff8d8'], l = tier === 1 ? '#3d1c08' : '#8a5000';
  g.lineWidth = r * .08; g.strokeStyle = l; g.beginPath(); g.ellipse(-.12 * r, -.18 * r, .36 * r, .24 * r, -.5, 0, PTAU); g.fillStyle = c[0]; g.fill(); g.stroke();
  for (const [x, y, q, k] of [[.32, .02, .15, 1], [.2, .24, .15, 1], [-.02, .32, .15, 2], [-.27, .22, .17, 3]]) { g.beginPath(); g.arc(x * r, y * r, q * r, 0, PTAU); g.fillStyle = c[k]; g.fill(); g.stroke(); }
}
/* ---------- Yard Work: a pot, empty, planted, and a sunflower ---------- */
function pPlant(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,210,70', -.1);
  if (tier) {
    const q = tier === 2 ? .62 : .5, n = tier === 2 ? 10 : 6, y = -.42;
    for (let i = 0; i < n; i++) { const a = i * PTAU / n; pDot(g, r, Math.cos(a) * q * .72, y + Math.sin(a) * q * .72, q * .42, tier === 2 ? '#8a5000' : '#7a1246'); }
    for (let i = 0; i < n; i++) { const a = i * PTAU / n; pDot(g, r, Math.cos(a) * q * .72, y + Math.sin(a) * q * .72, q * .31, tier === 2 ? '#ffe45a' : '#ff8dc2'); }
    pDot(g, r, 0, y, q * .44, tier === 2 ? '#7a4010' : '#ffe45a');
  }
  const f = [PGLASS, pFill(g, r, '#f0935a', '#a8441a'), pFill(g, r, '#ffe28a', '#dc9a12')][tier], e = tier === 2 ? '#fffbe6' : tier ? '#ffd3b8' : PEDGE;
  pPoly(g, r, [[-.6, .18], [.6, .18], [.42, .98], [-.42, .98]]); g.fillStyle = f; g.fill(); pEdge(g, r, e, .1);
  pPoly(g, r, [[-.74, -.08], [.74, -.08], [.74, .22], [-.74, .22]]); g.fillStyle = f; g.fill(); pEdge(g, r, e, .1);
}

/* ---------- Halloween: the treat bucket ---------- */
function pBucket(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,170,50');
  g.beginPath(); g.arc(0, -.12 * r, .66 * r, PTAU / 2, 0); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
  if (tier) for (const [x, y, c] of [[-.42, -.24, '#ff6b8a'], [0, -.34, '#7fd4ff'], [.42, -.24, '#b9f25a'], [-.2, -.14, '#ffe45a'], [.22, -.14, '#c79bff']]) { pDot(g, r, x, y, .24, '#3a1400'); pDot(g, r, x, y, .18, tier === 2 ? '#fff3a0' : c); }
  pPoly(g, r, [[-.86, -.12], [.86, -.12], [.64, .94], [-.64, .94]]); g.fillStyle = [PGLASS, pFill(g, r, '#ffa64a', '#c65505'), pFill(g, r, '#ffe28a', '#f08a10')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : tier ? '#ffd9ae' : PEDGE, .1);
  g.fillStyle = ['rgba(228,239,246,.75)', '#2b1200', '#fffbd0'][tier];
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * .16 * r, .3 * r); g.lineTo(k * .46 * r, .3 * r); g.lineTo(k * .32 * r, .04 * r); g.fill(); }
  g.beginPath(); g.moveTo(-.46 * r, .46 * r); g.quadraticCurveTo(0, .62 * r, .46 * r, .46 * r); g.quadraticCurveTo(.3 * r, .84 * r, 0, .82 * r); g.quadraticCurveTo(-.3 * r, .84 * r, -.46 * r, .46 * r); g.fill();
}
/* ---------- Under the Sea: an oyster, empty, with its pearl, and shining ---------- */
function pOyster(g, r, tier) {
  if (tier === 2) pGlow(g, r, '150,235,255');
  const c = tier ? pFill(g, r, '#e9cdf2', '#8a62a8') : 'rgba(228,239,246,.26)', e = tier === 2 ? '#ffffff' : tier ? '#f7e6fb' : PEDGE;
  // the lid: five scallops, fanned up from the hinge
  g.beginPath(); g.moveTo(-.62 * r, .3 * r);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.04 + i * .184), b = a + Math.PI * .184, m = (a + b) / 2;
    if (!i) g.lineTo(Math.cos(a) * .9 * r, (.12 + Math.sin(a) * .9) * r);
    g.quadraticCurveTo(Math.cos(m) * 1.2 * r, (.12 + Math.sin(m) * 1.2) * r, Math.cos(b) * .9 * r, (.12 + Math.sin(b) * .9) * r); }
  g.lineTo(.62 * r, .3 * r); g.closePath(); g.fillStyle = c; g.fill(); pEdge(g, r, e, .09);
  g.strokeStyle = tier ? 'rgba(70,35,95,.55)' : 'rgba(228,239,246,.6)'; g.lineWidth = r * .07;
  for (const x of [-.62, -.22, .22, .62]) { g.beginPath(); g.moveTo(x * .45 * r, .2 * r); g.lineTo(x * r, (-.72 + x * x * .7) * r); g.stroke(); }
  if (tier) { pDot(g, r, 0, .1, .42, '#4a2a5e'); g.fillStyle = tier === 1 ? pFill(g, r * .4, '#ffffff', '#c3bcd6') : pFill(g, r * .4, '#ffffff', '#b8f4ff'); g.beginPath(); g.arc(0, .1 * r, .34 * r, 0, PTAU); g.fill(); pDot(g, r, -.11, -.02, .09, '#ffffff'); }
  // the bottom shell, in front
  g.beginPath(); g.moveTo(-.95 * r, .34 * r); g.quadraticCurveTo(0, .56 * r, .95 * r, .34 * r); g.bezierCurveTo(.86 * r, .82 * r, .45 * r, .98 * r, 0, .98 * r); g.bezierCurveTo(-.45 * r, .98 * r, -.86 * r, .82 * r, -.95 * r, .34 * r); g.closePath(); g.fillStyle = c; g.fill(); pEdge(g, r, e, .09);
}
/* ---------- Music: a record, clear, black, gold ---------- */
function pRecord(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  g.beginPath(); g.arc(0, 0, .95 * r, 0, PTAU); g.fillStyle = [PGLASS, '#17171f', pFill(g, r, '#fff0a0', '#d08a06')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .09);
  g.strokeStyle = ['rgba(228,239,246,.55)', '#50505f', '#a86a08'][tier]; g.lineWidth = r * .05; for (const q of [.76, .6]) { g.beginPath(); g.arc(0, 0, q * r, 0, PTAU); g.stroke(); }
  if (tier) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = r * .1; for (const a of [3.5, .36]) { g.beginPath(); g.arc(0, 0, .68 * r, a, a + .6); g.stroke(); } pDot(g, r, 0, 0, .38, tier === 1 ? '#ff4fa8' : '#fffbe0'); }
  else { g.beginPath(); g.arc(0, 0, .38 * r, 0, PTAU); g.stroke(); }
  pDot(g, r, 0, 0, .1, tier ? '#17171f' : PEDGE);
}
/* ---------- Retro Tech: a battery ---------- */
function pBattery(g, r, tier) {
  if (tier === 2) pGlow(g, r, '120,255,150');
  const e = tier === 2 ? '#f0fff0' : PEDGE;
  g.beginPath(); g.rect(-.26 * r, -1 * r, .52 * r, .24 * r); g.fillStyle = tier === 2 ? '#d6ffd6' : '#b9c7d2'; g.fill(); pEdge(g, r, e, .07);
  g.beginPath(); g.rect(-.58 * r, -.78 * r, 1.16 * r, 1.74 * r); g.fillStyle = [PGLASS, '#22303a', '#0d5a26'][tier]; g.fill(); pEdge(g, r, e, .11);
  if (tier) { g.fillStyle = tier === 1 ? pFill(g, r, '#ffc24a', '#e0760a') : pFill(g, r, '#eaffb0', '#3fe06a'); g.fillRect(-.42 * r, (tier === 1 ? .08 : -.6) * r, .84 * r, (tier === 1 ? .72 : 1.4) * r); }
  if (tier === 2) { pPoly(g, r, [[.1, -.5], [-.3, .16], [-.02, .16], [-.1, .7], [.3, -.02], [.02, -.02]]); g.fillStyle = '#0d5a26'; g.fill(); }
}

/* ---------- Breakfast: a glass of juice ---------- */
function pGlass(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,190,40');
  const G = [[-.7, -.82], [.7, -.82], [.5, .95], [-.5, .95]];
  g.save(); pPoly(g, r, G); g.fillStyle = PGLASS; g.fill(); g.clip();
  if (tier) { g.fillStyle = tier === 1 ? pFill(g, r, '#ffc14a', '#ec7408') : pFill(g, r, '#fffbd0', '#ffc21f'); g.fillRect(-r, -.5 * r, 2 * r, 2 * r); g.fillStyle = tier === 1 ? '#ffe6a0' : '#ffffff'; g.fillRect(-r, -.54 * r, 2 * r, .14 * r); }
  g.restore(); pPoly(g, r, G); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .11); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = r * .1; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.42 * r, -.22 * r); g.lineTo(-.32 * r, .6 * r); g.stroke();
}
/* ---------- Racing: a rim, the same rim with its tire on, and in gold ---------- */
function pTire(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,200,70');
  if (tier) { g.beginPath(); g.arc(0, 0, .96 * r, 0, PTAU); g.fillStyle = tier === 1 ? '#22252b' : pFill(g, r, '#fff0a0', '#d08a06'); g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : '#9aa3b0', .08);
    g.strokeStyle = tier === 1 ? '#ffd93d' : '#a86a08'; g.lineWidth = r * .08; for (const a of [.4, 3.54]) { g.beginPath(); g.arc(0, 0, .76 * r, a, a + 1); g.stroke(); } }
  const q = tier ? .54 : .9; g.beginPath(); g.arc(0, 0, q * r, 0, PTAU); g.fillStyle = tier === 0 ? PGLASS : tier === 1 ? '#dfe6ed' : '#fffbe0'; g.fill(); pEdge(g, r, tier === 2 ? '#a86a08' : PEDGE, .09);
  g.strokeStyle = ['rgba(228,239,246,.85)', '#5d6873', '#a86a08'][tier]; g.lineWidth = r * (tier ? .1 : .13); for (let i = 0; i < 5; i++) { const a = i * PTAU / 5 - PTAU / 4; g.beginPath(); g.moveTo(Math.cos(a) * .16 * r, Math.sin(a) * .16 * r); g.lineTo(Math.cos(a) * q * .9 * r, Math.sin(a) * q * .9 * r); g.stroke(); }
  pDot(g, r, 0, 0, .15, tier === 1 ? '#e02a3a' : tier ? '#a86a08' : PEDGE);
}
/* ---------- Farm: a nest ---------- */
function pNest(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,210,70');
  g.beginPath(); g.ellipse(0, .12 * r, .92 * r, .4 * r, 0, 0, PTAU); g.fillStyle = tier ? '#4a2508' : 'rgba(228,239,246,.16)'; g.fill(); pEdge(g, r, tier === 2 ? '#fff0b0' : tier ? '#e8b468' : PEDGE, .1);
  if (tier) for (const [x, y, k] of [[-.36, -.06, -.25], [.36, -.06, .25], [0, -.2, 0]]) { g.save(); g.translate(x * r, y * r); g.rotate(k); g.beginPath(); g.ellipse(0, 0, .29 * r, .4 * r, 0, 0, PTAU); g.fillStyle = tier === 1 ? pFill(g, r * .4, '#ffffff', '#dcc6a8') : pFill(g, r * .4, '#fffbd0', '#f5a800'); g.fill(); g.strokeStyle = tier === 1 ? '#5a3510' : '#8a5000'; g.lineWidth = r * .08; g.stroke(); g.restore(); }
  g.beginPath(); g.moveTo(-.94 * r, .14 * r); g.quadraticCurveTo(0, .56 * r, .94 * r, .14 * r); g.quadraticCurveTo(.84 * r, .92 * r, 0, .92 * r); g.quadraticCurveTo(-.84 * r, .92 * r, -.94 * r, .14 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#d89a4a', '#7a4410'), pFill(g, r, '#ffe28a', '#c8820c')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : tier ? '#f3cd90' : PEDGE, .1);
  g.strokeStyle = tier ? 'rgba(60,28,4,.6)' : 'rgba(228,239,246,.7)'; g.lineWidth = r * .06; for (const [a, b, c, e] of [[-.62, .42, .1, .66], [-.3, .72, .5, .42], [-.7, .56, -.2, .76], [.2, .76, .72, .5]]) { g.beginPath(); g.moveTo(a * r, b * r); g.lineTo(c * r, e * r); g.stroke(); }
}

/* ---------- New Year's: a wide champagne glass ---------- */
function pCoupe(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,220,110', -.15);
  const e = tier === 2 ? '#fffbe6' : PEDGE;
  g.beginPath(); g.moveTo(0, .1 * r); g.lineTo(0, .84 * r); pEdge(g, r, e, .15); g.beginPath(); g.moveTo(-.46 * r, .9 * r); g.lineTo(.46 * r, .9 * r); pEdge(g, r, e, .15);
  const bowl = () => { g.beginPath(); g.moveTo(-.94 * r, -.74 * r); g.lineTo(.94 * r, -.74 * r); g.bezierCurveTo(.9 * r, -.05 * r, .45 * r, .2 * r, 0, .22 * r); g.bezierCurveTo(-.45 * r, .2 * r, -.9 * r, -.05 * r, -.94 * r, -.74 * r); g.closePath(); };
  g.save(); bowl(); g.fillStyle = PGLASS; g.fill(); g.clip(); if (tier) { g.fillStyle = tier === 1 ? pFill(g, r, '#ff9fd0', '#d8358a') : pFill(g, r, '#fffbd0', '#ffb81c'); g.fillRect(-r, -.5 * r, 2 * r, r); g.fillStyle = '#ffffff'; g.fillRect(-r, -.54 * r, 2 * r, .1 * r); }
  g.restore(); bowl(); pEdge(g, r, e, .1); if (tier) for (const [x, y] of [[-.3, -.26], [.1, -.12], [.38, -.3]]) pDot(g, r, x, y, .08, '#ffffff');
}
/* ---------- Art Studio: a paint tin from above ---------- */
function pTin(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,205,70');
  g.beginPath(); g.arc(0, 0, .94 * r, 0, PTAU); g.fillStyle = tier === 0 ? PGLASS : tier === 1 ? pFill(g, r, '#ffffff', '#8e9cab') : pFill(g, r, '#fff0a0', '#c98a06'); g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .09);
  g.beginPath(); g.arc(0, 0, .68 * r, 0, PTAU); g.fillStyle = ['rgba(20,24,30,.35)', pFill(g, r, '#7fc4ff', '#1c5cc8'), pFill(g, r, '#fffbd0', '#ffb81c')][tier]; g.fill(); g.strokeStyle = ['rgba(228,239,246,.75)', '#33404d', '#8a5000'][tier]; g.lineWidth = r * .08; g.stroke();
  if (tier) { g.strokeStyle = tier === 1 ? '#d6efff' : '#c98a06'; g.lineWidth = r * .13; g.lineCap = 'round'; g.beginPath(); g.moveTo(.06 * r, .02 * r); g.bezierCurveTo(.2 * r, -.14 * r, -.16 * r, -.26 * r, -.24 * r, 0); g.bezierCurveTo(-.3 * r, .34 * r, .3 * r, .42 * r, .42 * r, .06 * r); g.stroke(); }
}
/* ---------- St. Patrick's Day: a shamrock ---------- */
function pClover(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,215,80');
  const e = ['#dff2e4', '#c8ffb8', '#fffbe6'][tier]; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, .1 * r); g.quadraticCurveTo(.05 * r, .7 * r, .34 * r, .98 * r); pEdge(g, r, e, .16);
  const f = [PGLASS, pFill(g, r, '#7fe07a', '#17803a'), pFill(g, r, '#fff6b0', '#eda200')][tier];
  for (const a of [2.02, -2.02, 0]) { g.save(); g.translate(0, .1 * r); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.24 * r, -.18 * r, -.6 * r, -.4 * r, -.56 * r, -.74 * r); g.bezierCurveTo(-.52 * r, -1.06 * r, -.16 * r, -1.1 * r, 0, -.84 * r); g.bezierCurveTo(.16 * r, -1.1 * r, .52 * r, -1.06 * r, .56 * r, -.74 * r); g.bezierCurveTo(.6 * r, -.4 * r, .24 * r, -.18 * r, 0, 0); g.closePath(); g.fillStyle = f; g.fill(); pEdge(g, r, e, .09); g.restore(); }
}

/* ---------- Camping: a jar, and what you caught in it ---------- */
function pJar(g, r, tier) {
  if (tier === 2) pGlow(g, r, '200,255,110', .1);
  const e = tier === 2 ? '#fbffe0' : PEDGE, body = () => { g.beginPath(); g.moveTo(-.46 * r, -.55 * r); g.bezierCurveTo(-.86 * r, -.4 * r, -.78 * r, 0, -.78 * r, .5 * r); g.quadraticCurveTo(-.78 * r, .95 * r, -.4 * r, .95 * r); g.lineTo(.4 * r, .95 * r); g.quadraticCurveTo(.78 * r, .95 * r, .78 * r, .5 * r); g.bezierCurveTo(.78 * r, 0, .86 * r, -.4 * r, .46 * r, -.55 * r); g.closePath(); };
  g.save(); body(); g.fillStyle = PGLASS; g.fill(); g.clip();
  if (tier === 1) for (const [x, y] of [[-.5, .7], [0, .74], [.5, .68], [-.26, .3], [.26, .28], [.62, .2], [-.62, .16]]) { g.fillStyle = '#5a0a2a'; g.beginPath(); g.arc(x * r, y * r, .29 * r, 0, PTAU); g.fill(); g.fillStyle = pFill(g, r, '#ff7a9a', '#c01c48'); g.beginPath(); g.arc(x * r, y * r, .24 * r, 0, PTAU); g.fill(); pDot(g, r, x - .08, y - .09, .06, '#ffd6e0'); }
  if (tier === 2) { g.fillStyle = 'rgba(220,255,120,.4)'; g.fillRect(-r, -r, 2 * r, 2 * r); for (const [x, y] of [[-.36, .56], [.3, .66], [.36, .02], [-.3, -.06], [.0, .3]]) { pDot(g, r, x, y, .2, 'rgba(255,255,170,.65)'); pDot(g, r, x, y, .11, '#ffffff'); } }
  g.restore(); body(); pEdge(g, r, e, .1);
  g.beginPath(); g.rect(-.5 * r, -.92 * r, r, .34 * r); g.fillStyle = tier === 2 ? '#ffe27a' : '#b9c6d0'; g.fill(); pEdge(g, r, e, .07);
}
/* ---------- Birthday: a balloon ---------- */
function pBalloon(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,225,90', -.15);
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, .7 * r); g.quadraticCurveTo(.2 * r, .86 * r, 0, 1.04 * r); pEdge(g, r, e, .08);
  g.beginPath(); g.moveTo(0, .5 * r); g.lineTo(.17 * r, .76 * r); g.lineTo(-.17 * r, .76 * r); g.closePath(); g.fillStyle = [PGLASS, '#d01c5a', '#ffc21c'][tier]; g.fill(); pEdge(g, r, e, .07);
  g.beginPath(); g.moveTo(0, -1.0 * r); g.bezierCurveTo(.56 * r, -1.0 * r, .78 * r, -.62 * r, .78 * r, -.26 * r); g.bezierCurveTo(.78 * r, .2 * r, .36 * r, .54 * r, 0, .6 * r); g.bezierCurveTo(-.36 * r, .54 * r, -.78 * r, .2 * r, -.78 * r, -.26 * r); g.bezierCurveTo(-.78 * r, -.62 * r, -.56 * r, -1.0 * r, 0, -1.0 * r); g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#ff8ab4', '#d01c5a'), pFill(g, r, '#fffbd0', '#ffb81c')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.save(); g.rotate(.45); g.fillStyle = 'rgba(255,255,255,' + (tier ? .85 : .6) + ')'; g.beginPath(); g.ellipse(-.52 * r, -.4 * r, .11 * r, .24 * r, 0, 0, PTAU); g.fill(); g.restore();
}

/* ---------- Flower Shop: a flower head ---------- */
function pBloom(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,215,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE, f = [PGLASS, pFill(g, r, '#ff9cc8', '#d62a7c'), pFill(g, r, '#fffbd0', '#ffb81c')][tier], P = () => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 - Math.PI / 2; g.arc(Math.cos(a) * .56 * r, Math.sin(a) * .56 * r, .40 * r, a - 1.45, a + 1.45); } g.closePath(); };
  P(); g.fillStyle = f; g.fill(); pEdge(g, r, e, .1); g.beginPath(); g.arc(0, 0, .29 * r, 0, PTAU); g.fillStyle = ['rgba(20,24,30,.3)', '#ffd84a', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .07);
}
/* ---------- Beach Day: a pail from above, and what is in it ---------- */
function pPail(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,215,80');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.72 * r, -.2 * r); g.bezierCurveTo(-.6 * r, -1.25 * r, .6 * r, -1.25 * r, .72 * r, -.2 * r); pEdge(g, r, e, .09);
  g.beginPath(); g.moveTo(-.8 * r, -.24 * r); g.lineTo(.8 * r, -.24 * r); g.lineTo(.56 * r, .92 * r); g.lineTo(-.56 * r, .92 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#7cc6ff', '#1f66d0'), pFill(g, r, '#fff6b0', '#f0a40c')][tier]; g.fill(); pEdge(g, r, e, .1);
  if (tier) { g.beginPath(); g.moveTo(-.76 * r, -.24 * r); g.quadraticCurveTo(-.4 * r, -.66 * r, 0, -.5 * r); g.quadraticCurveTo(.4 * r, -.7 * r, .76 * r, -.24 * r); g.closePath(); g.fillStyle = tier === 1 ? '#ffdf9a' : '#ffffff'; g.fill(); pEdge(g, r, e, .07); g.fillStyle = tier === 1 ? '#ffd23a' : '#ffffff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = (i % 2 ? .13 : .32) * r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, .34 * r + Math.sin(a) * q); } g.fill(); }
}
/* ---------- County Fair: a duck from the duck pond ---------- */
function pDuck(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,235,120');
  const e = tier === 2 ? '#fffbe6' : PEDGE;
  g.beginPath(); g.moveTo(.62 * r, -.5 * r); g.quadraticCurveTo(1.12 * r, -.5 * r, 1.06 * r, -.24 * r); g.quadraticCurveTo(.86 * r, -.1 * r, .56 * r, -.2 * r); g.closePath(); g.fillStyle = [PGLASS, '#ff7a1c', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .07);
  g.beginPath(); g.moveTo(-.98 * r, -.12 * r); g.quadraticCurveTo(-.62 * r, .1 * r, -.16 * r, -.04 * r); g.bezierCurveTo(-.36 * r, -.5 * r, -.06 * r, -.96 * r, .34 * r, -.94 * r); g.bezierCurveTo(.76 * r, -.92 * r, .88 * r, -.42 * r, .56 * r, -.08 * r); g.bezierCurveTo(.98 * r, .2 * r, .86 * r, .86 * r, .26 * r, .88 * r); g.lineTo(-.34 * r, .88 * r); g.bezierCurveTo(-.86 * r, .86 * r, -1.06 * r, .34 * r, -.98 * r, -.12 * r); g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#ffe95a', '#f2a80c'), pFill(g, r, '#ffffff', '#ffd84a')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); g.moveTo(-.5 * r, .28 * r); g.quadraticCurveTo(-.1 * r, .66 * r, .34 * r, .3 * r); g.strokeStyle = ['rgba(228,239,246,.8)', '#a86200', '#d08a00'][tier]; g.lineWidth = r * .1; g.lineCap = 'round'; g.stroke();
  pDot(g, r, .42, -.5, .13, tier ? '#1c1408' : PEDGE); if (tier) pDot(g, r, .46, -.55, .045, '#ffffff');
}
/* ---------- Back to School: an apple ---------- */
function pApple(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,220,80');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -.5 * r); g.quadraticCurveTo(.02 * r, -.86 * r, .2 * r, -1.0 * r); pEdge(g, r, e, .11); g.beginPath(); g.moveTo(.1 * r, -.66 * r); g.quadraticCurveTo(.3 * r, -1.04 * r, .72 * r, -.92 * r); g.quadraticCurveTo(.56 * r, -.56 * r, .1 * r, -.66 * r); g.fillStyle = [PGLASS, '#6fd05a', '#fff6b0'][tier]; g.fill(); pEdge(g, r, e, .06);
  g.beginPath(); g.moveTo(0, -.46 * r); g.bezierCurveTo(.3 * r, -.74 * r, .92 * r, -.6 * r, .88 * r, .1 * r); g.bezierCurveTo(.84 * r, .66 * r, .46 * r, 1.0 * r, .2 * r, .92 * r); g.quadraticCurveTo(0, .86 * r, -.2 * r, .92 * r); g.bezierCurveTo(-.46 * r, 1.0 * r, -.84 * r, .66 * r, -.88 * r, .1 * r); g.bezierCurveTo(-.92 * r, -.6 * r, -.3 * r, -.74 * r, 0, -.46 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#ff8074', '#b80f26'), pFill(g, r, '#fffbd0', '#ffb81c')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.fillStyle = 'rgba(255,255,255,' + (tier ? .85 : .55) + ')'; g.beginPath(); g.ellipse(-.46 * r, -.08 * r, .12 * r, .25 * r, .35, 0, PTAU); g.fill();
}

/* ---------- Woodland: an acorn ---------- */
function pAcorn(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,80');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -.7 * r); g.quadraticCurveTo(.02 * r, -.92 * r, .16 * r, -1.04 * r); pEdge(g, r, e, .12);
  g.beginPath(); g.moveTo(-.68 * r, -.16 * r); g.bezierCurveTo(-.74 * r, .46 * r, -.3 * r, .78 * r, 0, 1.02 * r); g.bezierCurveTo(.3 * r, .78 * r, .74 * r, .46 * r, .68 * r, -.16 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#ffb45a', '#c05a14'), pFill(g, r, '#fffbd0', '#ffb81c')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); g.moveTo(-.88 * r, -.14 * r); g.bezierCurveTo(-.96 * r, -.62 * r, -.5 * r, -.8 * r, 0, -.8 * r); g.bezierCurveTo(.5 * r, -.8 * r, .96 * r, -.62 * r, .88 * r, -.14 * r); g.quadraticCurveTo(0, .1 * r, -.88 * r, -.14 * r); g.closePath(); g.fillStyle = [PGLASS, '#6d3c18', '#e08c10'][tier]; g.fill(); pEdge(g, r, e, .1);
  g.fillStyle = 'rgba(255,255,255,' + (tier ? .8 : .5) + ')'; g.beginPath(); g.ellipse(-.36 * r, .24 * r, .1 * r, .24 * r, -.12, 0, PTAU); g.fill();
}
/* ---------- Dinosaurs: an ammonite ---------- */
function pAmmonite(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE;
  g.beginPath(); g.moveTo(.98 * r, .0); g.bezierCurveTo(1.02 * r, -.62 * r, .5 * r, -.98 * r, -.06 * r, -.96 * r); g.bezierCurveTo(-.66 * r, -.94 * r, -1.02 * r, -.44 * r, -.96 * r, .1 * r); g.bezierCurveTo(-.9 * r, .64 * r, -.46 * r, .96 * r, .06 * r, .94 * r); g.lineTo(.84 * r, .92 * r); g.quadraticCurveTo(1.04 * r, .64 * r, .86 * r, .36 * r); g.quadraticCurveTo(.96 * r, .2 * r, .98 * r, 0); g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#ffc9a0', '#b0532c'), pFill(g, r, '#fffbd0', '#ffb41a')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); for (let i = 0; i <= 44; i++) { const a = .5 - i / 44 * PTAU * 1.55, q = r * (.66 - i / 44 * .56); if (i) g.lineTo(Math.cos(a) * q, Math.sin(a) * q); else g.moveTo(.8 * r, .4 * r); }
  g.strokeStyle = ['rgba(228,239,246,.9)', '#5e200c', '#9a5a00'][tier]; g.lineWidth = r * .15; g.lineCap = 'round'; g.stroke();
}

/* ---------- Space: a ringed planet ---------- */
function pPlanet(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,222,110');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.save(); g.rotate(-.4); g.lineCap = 'round';
  const ring = (a, b) => { g.beginPath(); g.ellipse(0, 0, 1.0 * r, .34 * r, 0, a, b); g.strokeStyle = PDARK; g.lineWidth = r * .3; g.stroke(); g.strokeStyle = [e, '#ff8ac0', '#ffffff'][tier]; g.lineWidth = r * .16; g.stroke(); };
  ring(Math.PI, PTAU); g.beginPath(); g.arc(0, 0, .72 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#8fd8ff', '#2458c8'), pFill(g, r, '#fffbd0', '#ffb01a')][tier]; g.fill(); pEdge(g, r, e, .1); ring(0, Math.PI);
  g.fillStyle = 'rgba(255,255,255,' + (tier ? .85 : .5) + ')'; g.beginPath(); g.ellipse(-.24 * r, -.38 * r, .2 * r, .1 * r, -.5, 0, PTAU); g.fill(); g.restore();
}
/* ---------- Pirates: a message in a bottle ---------- */
function pBottle(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE;
  g.beginPath(); g.rect(-.17 * r, -1.08 * r, .34 * r, .3 * r); g.fillStyle = ['rgba(214,232,244,.45)', '#c98444', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .06);
  g.beginPath(); g.moveTo(-.25 * r, -.82 * r); g.lineTo(.25 * r, -.82 * r); g.lineTo(.25 * r, -.5 * r); g.bezierCurveTo(.84 * r, -.36 * r, .92 * r, .1 * r, .86 * r, .5 * r); g.quadraticCurveTo(.78 * r, .96 * r, .3 * r, .96 * r); g.lineTo(-.3 * r, .96 * r); g.quadraticCurveTo(-.78 * r, .96 * r, -.86 * r, .5 * r); g.bezierCurveTo(-.92 * r, .1 * r, -.84 * r, -.36 * r, -.25 * r, -.5 * r); g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#7fe0d0', '#157a78'), pFill(g, r, '#ffe88a', '#e08a0c')][tier]; g.fill(); pEdge(g, r, e, .1);
  if (tier) { g.save(); g.translate(0, .24 * r); g.rotate(-.3); g.beginPath(); g.rect(-.5 * r, -.26 * r, 1.0 * r, .52 * r); g.fillStyle = tier === 2 ? '#ffffff' : '#fff0c4'; g.fill(); g.strokeStyle = '#5a3208'; g.lineWidth = r * .07; g.stroke(); g.beginPath(); g.moveTo(0, -.26 * r); g.lineTo(0, .26 * r); g.strokeStyle = '#e02a3a'; g.lineWidth = r * .2; g.stroke(); g.restore(); }
  g.beginPath(); g.moveTo(-.62 * r, .3 * r); g.quadraticCurveTo(-.66 * r, -.12 * r, -.36 * r, -.28 * r); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .85 : .6) + ')'; g.lineWidth = r * .1; g.lineCap = 'round'; g.stroke();
}

/* ---------- Castle: a shield ---------- */
function pShield(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,216,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE;
  const path = () => { g.beginPath(); g.moveTo(-.82 * r, -.8 * r); g.quadraticCurveTo(-.4 * r, -.72 * r, 0, -.95 * r); g.quadraticCurveTo(.4 * r, -.72 * r, .82 * r, -.8 * r); g.bezierCurveTo(.94 * r, .1 * r, .6 * r, .72 * r, 0, 1.02 * r); g.bezierCurveTo(-.6 * r, .72 * r, -.94 * r, .1 * r, -.82 * r, -.8 * r); g.closePath(); };
  path(); g.fillStyle = [PGLASS, pFill(g, r, '#ff8074', '#b30f2a'), pFill(g, r, '#fff6b8', '#ffae14')][tier]; g.fill();
  if (tier) { g.save(); path(); g.clip(); g.fillStyle = tier === 2 ? '#ffffff' : '#ffd84a'; g.fillRect(-.16 * r, -1.1 * r, .32 * r, 2.3 * r); g.fillRect(-1 * r, -.36 * r, 2 * r, .32 * r); g.restore(); }
  path(); pEdge(g, r, e, .11); g.beginPath(); g.moveTo(-.6 * r, -.55 * r); g.quadraticCurveTo(-.62 * r, .0, -.42 * r, .34 * r); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .8 : .5) + ')'; g.lineWidth = r * .1; g.lineCap = 'round'; g.stroke();
}
/* ---------- Winter Cabin: a snow globe ---------- */
function pGlobe(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,232,150');
  const e = tier === 2 ? '#fffbe6' : PEDGE, ball = () => { g.beginPath(); g.arc(0, -.2 * r, .82 * r, 0, PTAU); };
  ball(); g.fillStyle = [PGLASS, pFill(g, r, '#8fd4ff', '#2260b8'), pFill(g, r, '#fff6c0', '#ffb428')][tier]; g.fill();
  if (tier) { g.save(); ball(); g.clip(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(0, .62 * r, .95 * r, .5 * r, 0, 0, PTAU); g.fill();
    pPoly(g, r, [[0, -.72], [.4, .28], [-.4, .28]]); g.fillStyle = tier === 2 ? '#e07a08' : '#1f8a4c'; g.fill(); for (const [x, y] of [[-.5, -.35], [.5, -.42], [.52, .02], [-.52, .05]]) pDot(g, r, x, y, .085, '#ffffff'); g.restore(); }
  ball(); pEdge(g, r, e, .1); pPoly(g, r, [[-.56, .52], [.56, .52], [.76, .98], [-.76, .98]]); g.fillStyle = ['rgba(150,170,186,.7)', '#b4323e', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .09);
  g.beginPath(); g.arc(0, -.2 * r, .6 * r, Math.PI * 1.08, Math.PI * 1.4); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .9 : .6) + ')'; g.lineWidth = r * .1; g.lineCap = 'round'; g.stroke();
}

const pThree = f => [0, 1, 2].map(t => (g, r) => f(g, r, t));
/* ---------- Garage: a hubcap ---------- */
function pHub(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .92 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#ffffff', '#8ca2c0'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .1);
  if (tier) { g.beginPath(); g.arc(0, 0, .62 * r, 0, PTAU); g.fillStyle = tier === 2 ? '#ffffff' : '#e8283c'; g.fill(); g.strokeStyle = PDARK; g.lineWidth = r * .07; g.stroke(); }
  for (let i = 0; i < 5; i++) { const a = i * PTAU / 5 - PTAU / 4; g.beginPath(); g.moveTo(Math.cos(a) * .2 * r, Math.sin(a) * .2 * r); g.lineTo(Math.cos(a) * .56 * r, Math.sin(a) * .56 * r); g.strokeStyle = ['rgba(228,239,246,.55)', '#ffffff', '#d8760a'][tier]; g.lineWidth = r * .17; g.lineCap = 'round'; g.stroke(); }
}
/* ---------- Train Station: a signal lantern ---------- */
function pSignal(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,216,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, -.55 * r, .42 * r, Math.PI, 0); g.strokeStyle = PDARK; g.lineWidth = r * .24; g.stroke(); g.strokeStyle = e; g.lineWidth = r * .11; g.stroke();
  pPoly(g, r, [[-.34, -.66], [.34, -.66], [.52, -.38], [-.52, -.38]]); g.fillStyle = ['rgba(150,170,186,.7)', '#33486a', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .08);
  g.beginPath(); g.moveTo(-.44 * r, -.38 * r); g.bezierCurveTo(-.92 * r, -.05 * r, -.86 * r, .4 * r, -.5 * r, .62 * r); g.lineTo(.5 * r, .62 * r); g.bezierCurveTo(.86 * r, .4 * r, .92 * r, -.05 * r, .44 * r, -.38 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#ff8a80', '#c01428'), pFill(g, r, '#ffffff', '#ffb014')][tier]; g.fill(); pEdge(g, r, e, .1);
  if (tier) { g.beginPath(); g.moveTo(0, -.22 * r); g.bezierCurveTo(.38 * r, .15 * r, .28 * r, .46 * r, 0, .46 * r); g.bezierCurveTo(-.28 * r, .46 * r, -.38 * r, .15 * r, 0, -.22 * r); g.fillStyle = tier === 2 ? '#e8660a' : '#ffe06a'; g.fill(); }
  pPoly(g, r, [[-.62, .62], [.62, .62], [.62, .96], [-.62, .96]]); g.fillStyle = ['rgba(150,170,186,.7)', '#33486a', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .08);
}
/* ---------- Up North: a fishing bobber ---------- */
function pBobber(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE, ball = () => { g.beginPath(); g.arc(0, .1 * r, .78 * r, 0, PTAU); };
  g.beginPath(); g.rect(-.13 * r, -1.04 * r, .26 * r, .5 * r); g.fillStyle = ['rgba(150,170,186,.7)', '#ffd84a', '#ffffff'][tier]; g.fill(); pEdge(g, r, e, .06);
  ball(); g.fillStyle = [PGLASS, '#ffffff', pFill(g, r, '#fffbe0', '#ffd24a')][tier]; g.fill(); if (tier) { g.save(); ball(); g.clip(); g.fillStyle = tier === 2 ? '#f08a0a' : '#e8283c'; g.fillRect(-r, -r, 2 * r, 1.04 * r); g.fillStyle = PDARK; g.fillRect(-r, .02 * r, 2 * r, .1 * r); g.restore(); }
  ball(); pEdge(g, r, e, .1); if (!tier) { g.beginPath(); g.moveTo(-.76 * r, .07 * r); g.lineTo(.76 * r, .07 * r); g.strokeStyle = e; g.lineWidth = r * .07; g.stroke(); }
  g.beginPath(); g.arc(0, .1 * r, .54 * r, Math.PI * 1.1, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * .12; g.lineCap = 'round'; g.stroke();
}
/* ---------- Candy Shop: a peppermint ---------- */
function pMint(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .9 * r, 0, PTAU); g.fillStyle = [PGLASS, '#ffffff', '#fff8d0'][tier]; g.fill();
  if (tier) pinwheel(g, 0, 0, .86 * r, 10, tier === 2 ? ['#ff9a0a', '#fff6c0'] : ['#e8283c', '#ffffff']);
  else for (let i = 0; i < 5; i++) { const a = i * PTAU / 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a - .75) * .55 * r, Math.sin(a - .75) * .55 * r, Math.cos(a) * .84 * r, Math.sin(a) * .84 * r); g.strokeStyle = 'rgba(228,239,246,.5)'; g.lineWidth = r * .1; g.stroke(); }
  g.beginPath(); g.arc(0, 0, .9 * r, 0, PTAU); pEdge(g, r, e, .1); g.beginPath(); g.arc(0, 0, .66 * r, Math.PI * 1.1, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = r * .12; g.lineCap = 'round'; g.stroke();
}
/* ---------- Safari: a paw print ---------- */
function pPaw(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,84');
  const e = tier === 2 ? '#fffbe6' : PEDGE, f = [PGLASS, pFill(g, r, '#ffb066', '#d84c0a'), pFill(g, r, '#fff6b8', '#ffae14')][tier];
  for (const [x, y, a] of [[-.7, -.1, -.5], [-.27, -.62, -.15], [.27, -.62, .15], [.7, -.1, .5]]) { g.beginPath(); g.ellipse(x * r, y * r, .22 * r, .3 * r, a, 0, PTAU); g.fillStyle = f; g.fill(); pEdge(g, r, e, .07); }
  g.beginPath(); g.moveTo(0, -.18 * r); g.bezierCurveTo(.42 * r, -.18 * r, .82 * r, .46 * r, .56 * r, .76 * r); g.bezierCurveTo(.36 * r, .96 * r, .2 * r, .72 * r, 0, .72 * r); g.bezierCurveTo(-.2 * r, .72 * r, -.36 * r, .96 * r, -.56 * r, .76 * r); g.bezierCurveTo(-.82 * r, .46 * r, -.42 * r, -.18 * r, 0, -.18 * r); g.closePath(); g.fillStyle = f; g.fill(); pEdge(g, r, e, .09);
}
/* ---------- Reading Nook: a book ---------- */
function pBook(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,110');
  const e = tier === 2 ? '#fffbe6' : PEDGE; pPoly(g, r, [[-.66, -.9], [.7, -.9], [.7, .9], [-.66, .9]]); g.fillStyle = [PGLASS, pFill(g, r, '#74b0ff', '#1c4cb8'), pFill(g, r, '#fff6b8', '#ffae14')][tier]; g.fill();
  if (tier) { pPoly(g, r, [[-.6, .62], [.66, .62], [.66, .84], [-.6, .84]]); g.fillStyle = '#ffffff'; g.fill(); g.fillStyle = tier === 2 ? '#d8760a' : '#123a94'; g.fillRect(-.62 * r, -.88 * r, .24 * r, 1.5 * r); }
  pPoly(g, r, [[-.66, -.9], [.7, -.9], [.7, .9], [-.66, .9]]); pEdge(g, r, e, .1); g.beginPath(); g.moveTo(-.12 * r, -.5 * r); g.lineTo(.46 * r, -.5 * r); g.moveTo(-.02 * r, -.2 * r); g.lineTo(.36 * r, -.2 * r); g.strokeStyle = ['rgba(228,239,246,.6)', '#ffe28a', '#ffffff'][tier]; g.lineWidth = r * .14; g.lineCap = 'round'; g.stroke();
}

/* ---------- Diner: a bottle cap ---------- */
function pCap(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; pScallop(g, r, .88, 16, .07); g.fillStyle = [PGLASS, pFill(g, r, '#ff8a80', '#c01428'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .09);
  g.beginPath(); g.arc(0, 0, .56 * r, 0, PTAU); if (tier) { g.fillStyle = '#ffffff'; g.fill(); } g.strokeStyle = tier ? PDARK : 'rgba(228,239,246,.6)'; g.lineWidth = r * .07; g.stroke();
  if (tier) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PTAU / 10 - PTAU / 4, q = (i % 2 ? .18 : .42) * r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = tier === 2 ? '#e8760a' : '#d8203a'; g.fill(); }
}
/* ---------- Movie Night: a reel ---------- */
function pReel(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .92 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#ff9aa8', '#b8143c'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .1);
  for (let i = 0; i < 5; i++) { const a = i * PTAU / 5 - PTAU / 4; g.beginPath(); g.arc(Math.cos(a) * .52 * r, Math.sin(a) * .52 * r, .21 * r, 0, PTAU); g.fillStyle = ['rgba(10,8,14,.35)', '#2a0814', '#ffffff'][tier]; g.fill(); g.strokeStyle = ['rgba(228,239,246,.6)', '#ffd4dc', '#a85a04'][tier]; g.lineWidth = r * .07; g.stroke(); }
  pDot(g, r, 0, 0, .13, ['rgba(228,239,246,.7)', '#ffffff', '#a85a04'][tier]);
}
/* ---------- Rainforest: a raindrop ---------- */
function pRain(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,220,96', .15);
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.moveTo(0, -1.05 * r); g.bezierCurveTo(.3 * r, -.5 * r, .8 * r, -.12 * r, .8 * r, .28 * r); g.bezierCurveTo(.8 * r, .72 * r, .44 * r, .98 * r, 0, .98 * r); g.bezierCurveTo(-.44 * r, .98 * r, -.8 * r, .72 * r, -.8 * r, .28 * r); g.bezierCurveTo(-.8 * r, -.12 * r, -.3 * r, -.5 * r, 0, -1.05 * r); g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#a8ecff', '#1470d0'), pFill(g, r, '#fff8c0', '#ffac14')][tier]; g.fill(); pEdge(g, r, e, .1); g.beginPath(); g.arc(-.02 * r, .3 * r, .52 * r, Math.PI * .62, Math.PI * 1.08); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .95 : .6) + ')'; g.lineWidth = r * .15; g.lineCap = 'round'; g.stroke(); if (tier) pDot(g, r, .3, .05, .1, 'rgba(255,255,255,.9)');
}
/* ---------- Ancient Egypt: an urn ---------- */
function pUrn(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,210,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * .3 * r, -.55 * r); g.bezierCurveTo(k * .98 * r, -.6 * r, k * .92 * r, -.02 * r, k * .55 * r, .05 * r); g.strokeStyle = PDARK; g.lineWidth = r * .24; g.stroke(); g.strokeStyle = e; g.lineWidth = r * .11; g.stroke(); }
  const pot = () => { g.beginPath(); g.moveTo(-.36 * r, -.94 * r); g.lineTo(.36 * r, -.94 * r); g.lineTo(.24 * r, -.62 * r); g.bezierCurveTo(.86 * r, -.3 * r, .74 * r, .42 * r, .3 * r, .72 * r); g.lineTo(.42 * r, .98 * r); g.lineTo(-.42 * r, .98 * r); g.lineTo(-.3 * r, .72 * r); g.bezierCurveTo(-.74 * r, .42 * r, -.86 * r, -.3 * r, -.24 * r, -.62 * r); g.closePath(); }; pot();
  g.fillStyle = [PGLASS, pFill(g, r, '#6ab0ff', '#1838a0'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); if (tier) { g.save(); g.clip(); g.beginPath(); for (let i = 0; i <= 8; i++) g[i ? 'lineTo' : 'moveTo']((-.8 + i * .2) * r, (i % 2 ? -.14 : .12) * r); g.strokeStyle = tier === 2 ? '#d8700a' : '#ffd84a'; g.lineWidth = r * .15; g.stroke(); g.restore(); } pot(); pEdge(g, r, e, .1);
}
/* ---------- Construction Site: a road sign ---------- */
function pRoad(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,220,80');
  const e = tier === 2 ? '#fffbe6' : PEDGE; pPoly(g, r, [[0, -1.02], [1.02, 0], [0, 1.02], [-1.02, 0]]); g.fillStyle = [PGLASS, pFill(g, r, '#ffb45a', '#e8560c'), pFill(g, r, '#fff8b0', '#ffc014')][tier]; g.fill(); pEdge(g, r, e, .1); pPoly(g, r, [[0, -.72], [.72, 0], [0, .72], [-.72, 0]]); g.strokeStyle = ['rgba(228,239,246,.4)', 'rgba(60,20,0,.75)', 'rgba(120,60,0,.7)'][tier]; g.lineWidth = r * .06; g.stroke();
  if (tier) { pPoly(g, r, [[-.13, -.46], [.13, -.46], [.09, .12], [-.09, .12]]); g.fillStyle = '#2a1404'; g.fill(); pDot(g, r, 0, .34, .125, '#2a1404'); }
}
/* ---------- Little Monsters: an eyeball ---------- */
function pEye(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,226,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .92 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#ffffff', '#d4e4d8'), pFill(g, r, '#fffbe0', '#ffc83a')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); g.arc(.06 * r, .06 * r, .5 * r, 0, PTAU); g.fillStyle = ['rgba(10,8,14,.22)', '#4cc42c', '#f0700a'][tier]; g.fill(); g.strokeStyle = ['rgba(228,239,246,.6)', '#14500c', '#7a2c02'][tier]; g.lineWidth = r * .07; g.stroke(); if (tier) { pDot(g, r, .06, .06, .25, '#14101c'); pDot(g, r, -.12, -.14, .14, '#ffffff'); }
}

/* ---------- Bowling Alley: a ball ---------- */
function pBowl(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,84');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .92 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#7ab4ff', '#1c2ca8'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .1);
  for (const [x, y] of [[-.02, -.46], [.34, -.32], [.08, -.06]]) pDot(g, r, x, y, .155, ['rgba(228,239,246,.6)', '#0a0e3a', '#8a4404'][tier]); g.beginPath(); g.arc(0, 0, .64 * r, Math.PI * .85, Math.PI * 1.2); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .9 : .55) + ')'; g.lineWidth = r * .13; g.lineCap = 'round'; g.stroke();
}
/* ---------- Robots: a gear ---------- */
function pGear(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,84');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); for (let i = 0; i < 32; i++) { const a = (i + .5) * PTAU / 32, q = (i % 4 < 2 ? 1.0 : .74) * r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#ffb890', '#b84a1c'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .09);
  g.beginPath(); g.arc(0, 0, .34 * r, 0, PTAU); g.fillStyle = ['rgba(10,8,14,.35)', '#3a1204', '#ffffff'][tier]; g.fill(); g.strokeStyle = ['rgba(228,239,246,.6)', '#ffe0cc', '#a85a04'][tier]; g.lineWidth = r * .09; g.stroke();
}
/* ---------- Bath Time: a bubble ---------- */
function pBubble(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,222,110');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); g.arc(0, 0, .92 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#ffd0ec', '#f05cb0'), pFill(g, r, '#fffad0', '#ffbc2c')][tier]; g.fill(); pEdge(g, r, e, .09);
  g.beginPath(); g.arc(0, 0, .64 * r, Math.PI * 1.02, Math.PI * 1.45); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = r * .18; g.lineCap = 'round'; g.stroke(); pDot(g, r, .42, .42, .13, 'rgba(255,255,255,.85)'); if (tier) { g.beginPath(); g.arc(0, 0, .68 * r, Math.PI * .1, Math.PI * .42); g.strokeStyle = tier === 2 ? 'rgba(232,118,10,.7)' : 'rgba(122,92,240,.7)'; g.lineWidth = r * .13; g.stroke(); }
}
/* ---------- Detective: a badge ---------- */
function pBadge(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,210,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i * PTAU / 14 - PTAU / 4, q = (i % 2 ? .74 : 1.04) * r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#a8c8ff', '#2a4cb0'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .09);
  g.beginPath(); g.arc(0, 0, .5 * r, 0, PTAU); if (tier) { g.fillStyle = '#ffffff'; g.fill(); } g.strokeStyle = tier ? PDARK : 'rgba(228,239,246,.6)'; g.lineWidth = r * .07; g.stroke(); if (tier) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PTAU / 10 - PTAU / 4, q = (i % 2 ? .16 : .38) * r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = tier === 2 ? '#d8700a' : '#1c3c94'; g.fill(); }
}
/* ---------- Mad Science: a vial ---------- */
function pVial(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,220,90');
  const e = tier === 2 ? '#fffbe6' : PEDGE, v = () => { g.beginPath(); g.moveTo(-.26 * r, -.98 * r); g.lineTo(.26 * r, -.98 * r); g.lineTo(.26 * r, -.34 * r); g.lineTo(.82 * r, .62 * r); g.quadraticCurveTo(.9 * r, .98 * r, .54 * r, .98 * r); g.lineTo(-.54 * r, .98 * r); g.quadraticCurveTo(-.9 * r, .98 * r, -.82 * r, .62 * r); g.lineTo(-.26 * r, -.34 * r); g.closePath(); };
  v(); g.fillStyle = tier ? '#f0fff4' : PGLASS; g.fill(); if (tier) { g.save(); v(); g.clip(); g.fillStyle = tier === 2 ? pFill(g, r, '#ffe45a', '#ff9a0a') : pFill(g, r, '#b8ff4a', '#1c9a28'); g.fillRect(-r, .02 * r, 2 * r, r); pDot(g, r, -.2, .5, .15, 'rgba(255,255,255,.8)'); pDot(g, r, .28, .34, .1, 'rgba(255,255,255,.8)'); pDot(g, r, .2, .74, .1, 'rgba(255,255,255,.8)'); g.restore(); } v(); pEdge(g, r, e, .1); g.beginPath(); g.moveTo(-.38 * r, -.98 * r); g.lineTo(.38 * r, -.98 * r); g.lineCap = 'round'; pEdge(g, r, e, .13);
}

/* ---------- Classic Monsters: a coffin ---------- */
function pCoffin(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; pPoly(g, r, [[-.34, -1.0], [.34, -1.0], [.68, -.42], [.38, 1.0], [-.38, 1.0], [-.68, -.42]]); g.fillStyle = [PGLASS, pFill(g, r, '#ff7a80', '#9c0c28'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); g.arc(-.02 * r, -.22 * r, .34 * r, Math.PI * .28, Math.PI * 1.72); g.quadraticCurveTo(-.12 * r, -.22 * r, -.02 * r + .34 * r * Math.cos(Math.PI * .28), -.22 * r + .34 * r * Math.sin(Math.PI * .28)); g.closePath(); g.fillStyle = ['rgba(228,239,246,.6)', '#ffe0a0', '#a85a04'][tier]; g.fill();
}
/* ---------- Fairy Tales: a magic bean ---------- */
function pBean(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,214,96');
  const e = tier === 2 ? '#fffbe6' : PEDGE; g.save(); g.rotate(-.5); g.beginPath(); g.moveTo(-.98 * r, .05 * r); g.bezierCurveTo(-1.0 * r, -.72 * r, -.3 * r, -.74 * r, -.04 * r, -.36 * r); g.bezierCurveTo(.22 * r, -.74 * r, 1.0 * r, -.66 * r, .98 * r, .08 * r); g.bezierCurveTo(.94 * r, .9 * r, -.92 * r, .9 * r, -.98 * r, .05 * r); g.closePath(); g.fillStyle = [PGLASS, pFill(g, r, '#c8ff8a', '#1c9a4c'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, e, .1);
  g.beginPath(); g.moveTo(-.66 * r, -.04 * r); g.quadraticCurveTo(-.62 * r, -.32 * r, -.4 * r, -.34 * r); g.strokeStyle = 'rgba(255,255,255,' + (tier ? .95 : .6) + ')'; g.lineWidth = r * .15; g.lineCap = 'round'; g.stroke(); if (tier) { g.beginPath(); g.moveTo(-.1 * r, .34 * r); g.bezierCurveTo(.2 * r, .5 * r, .5 * r, .3 * r, .4 * r, .08 * r); g.bezierCurveTo(.3 * r, -.08 * r, .12 * r, .06 * r, .22 * r, .18 * r); g.strokeStyle = tier === 2 ? '#c06004' : '#0c5a2c'; g.lineWidth = r * .12; g.stroke(); } g.restore();
}

/* ---------- Quilting Bee: a hexagon patch, basted over its paper ---------- */
function pHexie(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  const hex = q => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * PTAU / 6; g.lineTo(Math.cos(a) * q * r, Math.sin(a) * q * r); } g.closePath(); };
  hex(1); g.fillStyle = [PGLASS, pFill(g, r, '#ff9ac4', '#d8246c'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
  g.save(); g.setLineDash([r * .17, r * .13]); hex(.72); g.strokeStyle = ['rgba(228,239,246,.6)', '#ffffff', '#b8640a'][tier]; g.lineWidth = r * .09; g.stroke(); g.restore();
  if (tier) for (let i = 0; i < 6; i++) { const a = i * PTAU / 6 + PTAU / 12; g.beginPath(); g.arc(Math.cos(a) * .3 * r, Math.sin(a) * .3 * r, .17 * r, 0, PTAU); g.fillStyle = tier === 2 ? '#d8760a' : '#fff0f6'; g.fill(); }
  if (tier) { g.beginPath(); g.arc(0, 0, .16 * r, 0, PTAU); g.fillStyle = tier === 2 ? '#fff6c0' : '#ffc62e'; g.fill(); }
}
/* ---------- Quilting Bee 2: a yo-yo, a round of cloth gathered to its middle ---------- */
function pYoyo(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * PTAU / 12, b = a + PTAU / 12; if (!i) g.moveTo(.92 * r, 0); g.quadraticCurveTo(Math.cos((a + b) / 2) * 1.1 * r, Math.sin((a + b) / 2) * 1.1 * r, Math.cos(b) * .92 * r, Math.sin(b) * .92 * r); } g.closePath();
  g.fillStyle = [PGLASS, pFill(g, r, '#7ac4ff', '#1c5cc8'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
  g.lineCap = 'round'; g.strokeStyle = ['rgba(228,239,246,.5)', '#e4f2ff', '#c8700a'][tier]; g.lineWidth = r * .085;
  for (let i = 0; i < 12; i++) { const a = i * PTAU / 12; g.beginPath(); g.moveTo(Math.cos(a) * .3 * r, Math.sin(a) * .3 * r); g.lineTo(Math.cos(a) * .72 * r, Math.sin(a) * .72 * r); g.stroke(); }
  g.beginPath(); g.arc(0, 0, .24 * r, 0, PTAU); g.fillStyle = ['#5d6c78', '#ee3444', '#fff6c0'][tier]; g.fill(); g.strokeStyle = PDARK; g.lineWidth = r * .07; g.stroke();
}
/* ---------- Quilting Bee 3: a button, tied through to hold the layers ---------- */
function pBtn(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  g.beginPath(); g.arc(0, 0, .96 * r, 0, PTAU); g.fillStyle = [PGLASS, pFill(g, r, '#ff8a7a', '#c01c2c'), pFill(g, r, '#fff6b8', '#ffa814')][tier]; g.fill(); pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
  g.beginPath(); g.arc(0, 0, .64 * r, 0, PTAU); g.strokeStyle = ['rgba(228,239,246,.5)', 'rgba(90,4,16,.55)', 'rgba(150,84,0,.7)'][tier]; g.lineWidth = r * .1; g.stroke();
  for (const k of [-1, 1]) { g.beginPath(); g.arc(k * .24 * r, 0, .12 * r, 0, PTAU); g.fillStyle = PDARK; g.fill(); }
  if (tier) { g.beginPath(); g.moveTo(-.24 * r, 0); g.lineTo(.24 * r, 0); g.strokeStyle = tier === 2 ? '#a8281c' : '#fff2d0'; g.lineWidth = r * .13; g.lineCap = 'round'; g.stroke(); }
}
/* ---------- Quilting Bee 4: a four-patch, the first block anybody learns ---------- */
function pFour(g, r, tier) {
  if (tier === 2) pGlow(g, r, '255,206,96');
  const a = .84 * r, c = [['rgba(228,239,246,.22)', PGLASS], ['#5a6cf0', '#eef0ff'], ['#ffb414', '#fff4b8']][tier];
  g.beginPath(); g.rect(-a, -a, 2 * a, 2 * a); g.fillStyle = c[1]; g.fill(); g.fillStyle = c[0]; g.fillRect(-a, -a, a, a); g.fillRect(0, 0, a, a);
  g.beginPath(); g.moveTo(0, -a); g.lineTo(0, a); g.moveTo(-a, 0); g.lineTo(a, 0); g.strokeStyle = PDARK; g.lineWidth = r * .07; g.stroke();
  g.beginPath(); g.rect(-a, -a, 2 * a, 2 * a); g.lineJoin = 'round'; pEdge(g, r, tier === 2 ? '#fffbe6' : PEDGE, .1);
}
/* ---------- the Christmas Day looks: thirteen more, drawn as paths in units of r ---------- */
const P2E = t => t === 2 ? '#fffbe6' : PEDGE;
const pP = (g, r, d, fill, line, w) => { g.save(); g.scale(r, r); g.lineJoin = g.lineCap = 'round'; const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (line) { g.strokeStyle = line; g.lineWidth = w || .1; g.stroke(p); } g.restore(); };
const pBase = (g, r, t, d, a, b, w) => { if (t === 2) pGlow(g, r, '255,206,96'); g.beginPath(); pP(g, r, d, [PGLASS, pFill(g, 1, a, b), pFill(g, 1, '#fff6b8', '#ffa814')][t], P2E(t), w || .1); };
const P2MARK = ['rgba(228,239,246,.65)', '#ffffff', '#9c5604'];
const P2O = 'M-.92 0a.92 .92 0 1 0 1.84 0a.92 .92 0 1 0 -1.84 0Z';
function pCookie(g, r, t) { pBase(g, r, t, 'M0 -.95C.2 -1.0 .34 -.84 .5 -.8S.86 -.6 .86 -.36S1.0 .1 .92 .3S.7 .6 .56 .76S.14 .98 -.06 .92S-.44 .92 -.6 .74S-.94 .4 -.9 .16S-.98 -.3 -.82 -.46S-.5 -.84 -.3 -.86S-.12 -.98 0 -.95Z', '#f0b46a', '#a86020'); for (const [x, y, q] of [[-.36, -.34, .15], [.3, -.42, .13], [.46, .16, .15], [-.08, .1, .14], [-.46, .36, .12], [.12, .56, .13]]) pDot(g, r, x, y, q, [P2MARK[0], '#4a1c08', '#9c5604'][t]); }
function pHoop(g, r, t) { pBase(g, r, t, P2O, '#8ac4ff', '#1c58c0', .18); pP(g, r, 'M-.16 -1.02H.16V-.8H-.16Z', P2E(t)); pP(g, r, 'M-.36 -.36L.36 .36M.36 -.36L-.36 .36', null, P2MARK[t], .2); }
function pNeonBulb(g, r, t) { pBase(g, r, t, 'M-.3 .44C-.34 .2 -.74 .04 -.74 -.34C-.74 -.76 -.4 -1.0 0 -1.0S.74 -.76 .74 -.34C.74 .04 .34 .2 .3 .44Z', '#ff9ad4', '#e0188a'); pP(g, r, 'M-.3 .5H.3V.84Q.3 .98 .14 .98H-.14Q-.3 .98 -.3 .84Z', t ? '#8a94a8' : PGLASS, P2E(t), .08); pP(g, r, 'M-.24 .4L-.3 -.2L-.1 0L0 -.24L.1 0L.3 -.2L.24 .4', null, P2MARK[t], .1); }
function pLime(g, r, t) { pBase(g, r, t, P2O, '#5ac83a', '#1c7a1c'); pDot(g, r, 0, 0, .72, ['rgba(228,239,246,.12)', '#f0ffd0', '#fffbe0'][t]); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); pP(g, r, 'M.12 0L.54 -.2Q.68 0 .54 .2Z', [P2MARK[0], '#9ae04a', '#ffb42c'][t]); g.restore(); } }
function pCard(g, r, t) { g.save(); g.rotate(.16); pBase(g, r, t, 'M-.5 -.98H.5Q.66 -.98 .66 -.82V.82Q.66 .98 .5 .98H-.5Q-.66 .98 -.66 .82V-.82Q-.66 -.98 -.5 -.98Z', '#ff7a80', '#b8142e'); pP(g, r, 'M0 .5C-.7 .06 -.52 -.48 -.18 -.44Q0 -.4 0 -.2Q0 -.4 .18 -.44C.52 -.48 .7 .06 0 .5Z', P2MARK[t]); g.restore(); }
function pSeed(g, r, t) { g.save(); g.rotate(.5); pBase(g, r, t, 'M0 -1.0C.3 -.66 .64 -.2 .6 .3C.56 .74 .3 .98 0 .98S-.56 .74 -.6 .3C-.64 -.2 -.3 -.66 0 -1.0Z', '#5a6478', '#1c2230'); pP(g, r, 'M0 -.7V.74M-.26 -.24C-.36 .1 -.34 .44 -.22 .66M.26 -.24C.36 .1 .34 .44 .22 .66', null, P2MARK[t], .13); g.restore(); }
function pShell(g, r, t) { pBase(g, r, t, 'M-.95 0a.95 .95 0 1 0 1.9 0a.95 .95 0 1 0 -1.9 0Z', '#ff6a5e', '#b80c24'); pDot(g, r, 0, 0, .66, [P2MARK[0], '#5a2c00', '#9c5604'][t]); pDot(g, r, 0, 0, .58, ['rgba(60,76,92,.75)', '#ffd04a', '#ffe88a'][t]); pDot(g, r, 0, 0, .27, [P2MARK[0], '#8a4c04', '#c06a08'][t]); pDot(g, r, 0, 0, .15, ['rgba(60,76,92,.75)', '#fff2b8', '#fffbe0'][t]); pP(g, r, 'M-.44 -.2Q-.36 -.4 -.16 -.48', null, ['rgba(255,255,255,.6)', '#ffffff', '#ffffff'][t], .1); }   // the brass end
function pMinnow(g, r, t) { pBase(g, r, t, 'M-.98 .02C-.7 -.5 -.1 -.66 .42 -.14L.96 -.54Q.78 0 .96 .56L.42 .18C-.1 .68 -.7 .54 -.98 .02Z', '#8ad8ff', '#1c6ac0'); pDot(g, r, -.58, -.08, .11, [P2MARK[0], '#0a2048', '#7a3c04'][t]); pP(g, r, 'M-.3 -.3Q-.14 .02 -.3 .34M-.02 -.24Q.12 .02 -.02 .28', null, P2MARK[t], .1); }
function pPane(g, r, t) { pBase(g, r, t, 'M0 -1.02L.84 0L0 1.02L-.84 0Z', '#ff6a7a', '#a80c34', .15); pP(g, r, 'M0 -.98V.98M-.8 0H.8', null, t ? 'rgba(26,18,34,.85)' : P2MARK[0], .12); pP(g, r, 'M-.4 -.18L-.14 -.5', null, ['rgba(255,255,255,.5)', '#ffffff', '#ffffff'][t], .12); }
function pDoubloon(g, r, t) { if (t === 2) pGlow(g, r, '255,206,96'); pScallop(g, r, .94, 12, .06); g.fillStyle = [PGLASS, pFill(g, r, '#c88aff', '#5a14a0'), pFill(g, r, '#fff6b8', '#ffa814')][t]; g.fill(); pEdge(g, r, P2E(t), .1); pP(g, r, 'M-.58 .4V-.3L-.28 .02L0 -.5L.28 .02L.58 -.3V.4Z', [P2MARK[0], '#ffd84a', '#8a3cc8'][t]); }
function pParasol(g, r, t) { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 8, b = a + Math.PI / 4, m = a + Math.PI / 8; d += (i ? '' : `M${Math.cos(a) * .98} ${Math.sin(a) * .98}`) + `Q${Math.cos(m) * .78} ${Math.sin(m) * .78} ${Math.cos(b) * .98} ${Math.sin(b) * .98}`; } pBase(g, r, t, d + 'Z', '#ff8ac0', '#d01c70'); for (let i = 0; i < 8; i += 2) { const a = i * Math.PI / 4 - Math.PI / 8, b = a + Math.PI / 4, m = a + Math.PI / 8; pP(g, r, `M0 0L${Math.cos(a) * .88} ${Math.sin(a) * .88}Q${Math.cos(m) * .72} ${Math.sin(m) * .72} ${Math.cos(b) * .88} ${Math.sin(b) * .88}Z`, ['rgba(228,239,246,.32)', '#ffe48a', '#ff7a2c'][t]); } pDot(g, r, 0, 0, .13, P2MARK[t]); }
function pPie(g, r, t) { if (t === 2) pGlow(g, r, '255,206,96'); pScallop(g, r, .95, 14, .06); g.fillStyle = [PGLASS, pFill(g, r, '#ffd08a', '#b8702c'), pFill(g, r, '#fff6b8', '#ffa814')][t]; g.fill(); pEdge(g, r, P2E(t), .09); pDot(g, r, 0, 0, .66, ['rgba(228,239,246,.10)', '#d01c34', '#ff7a1c'][t]); const c = 'M-.66 0a.66 .66 0 1 0 1.32 0a.66 .66 0 1 0 -1.32 0Z'; if (t) { g.save(); g.scale(r, r); g.clip(new Path2D(c)); g.scale(1 / r, 1 / r); pP(g, r, 'M-.34 -.8V.8M.0 -.8V.8M.34 -.8V.8M-.8 -.34H.8M-.8 .0H.8M-.8 .34H.8', null, ['', '#ffd89a', '#fff2a8'][t], .14); g.restore(); } pP(g, r, c, null, P2E(t), .06); }
function pToken(g, r, t) { pBase(g, r, t, P2O, '#8ad0ff', '#1c5ac0'); pP(g, r, 'M-.7 0a.7 .7 0 1 0 1.4 0a.7 .7 0 1 0 -1.4 0Z', null, t ? 'rgba(255,255,255,.55)' : P2MARK[0], .05); pP(g, r, 'M-.5 -.18Q-.25 -.42 0 -.18T.5 -.18M-.5 .2Q-.25 -.04 0 .2T.5 .2', null, P2MARK[t], .16); }
function pRoundel(g, r, t) { pBase(g, r, t, P2O, '#ff7a70', '#b0142a', .16); pP(g, r, 'M0 0V-.84A.84 .84 0 0 1 .84 0ZM0 0V.84A.84 .84 0 0 1 -.84 0Z', ['rgba(228,239,246,.3)', '#fff2dc', '#ff8c1c'][t]); pDot(g, r, 0, 0, .27, P2E(t)); pDot(g, r, 0, 0, .15, P2MARK[t]); }
function pSpool(g, r, t) { if (t === 2) pGlow(g, r, '255,206,96'); pP(g, r, 'M-.5 -.62H.5V.62H-.5Z', [PGLASS, pFill(g, 1, '#ff8a80', '#b8142e'), pFill(g, 1, '#fff6b8', '#ffa814')][t], P2E(t), .1); if (t) pP(g, r, 'M-.46 -.28L.46 -.42M-.46 .02L.46 -.12M-.46 .32L.46 .18', null, P2MARK[t], .1); pP(g, r, 'M-.72 -.96H.72Q.84 -.96 .84 -.78T.72 -.6H-.72Q-.84 -.6 -.84 -.78T-.72 -.96ZM-.72 .6H.72Q.84 .6 .84 .78T.72 .96H-.72Q-.84 .96 -.84 .78T-.72 .6Z', [PGLASS, '#e8b878', '#ffd84a'][t], P2E(t), .1); }
// a quarter with the state's own shape on it
const pState = k => (g, r, t) => { pBase(g, r, t, P2O, '#ffb488', '#b8541c', .12); g.save(); g.scale(r * 1.3, r * 1.3); g.fillStyle = [P2MARK[0], '#5a2008', '#9c5604'][t]; g.fill(new Path2D(STATE_MAP[k].d)); g.restore(); };
const PCOINS = {
  classic:  { n: ['bronze coin', 'silver coin', 'gold coin'],        paint: [pcoinBronze, pcoinSilver, pcoinGold] },
  dreamy:   { n: ['crescent moon', 'half moon', 'full moon'],             paint: pThree(pMoon) },
  desert:   { n: ['empty concho', 'turquoise concho', 'sunstone concho'], paint: pThree(pConcho) },
  casino:   { n: ['blank chip', 'red chip', 'crown chip'],           paint: pThree(pChip) },
  tarot:    { n: ['blank rune', 'carved rune', 'waking rune'],       paint: pThree(pRune) },
  rainbow:  { n: ['clear gem', 'blue gem', 'rainbow gem'],           paint: pThree(pGem) },
  element:  { n: ['empty orb', 'water orb', 'fire orb'],             paint: pThree(pOrb) },
  german:   { n: ['empty mug', 'full mug', 'golden mug'],            paint: pThree(pMug) },
  hanafuda: { n: ['iron mon', 'silver mon', 'gold koban'],           paint: pThree(pMon) },
  goth:     { n: ['empty potion', 'purple potion', 'glowing potion'], paint: pThree(pPotion) },
  veg:      { n: ['empty jar', 'tomato jar', 'honey jar'],           paint: pThree(pTomJar) },
  xmas:     { n: ['clear bulb', 'red bulb', 'glowing bulb'],         paint: pThree(pBulb) },
  sewing:   { n: ['empty bobbin', 'threaded bobbin', 'golden bobbin'], paint: pThree(pBobbin) },
  dressup:  { n: ['bare ring', 'pink ring', 'diamond ring'],         paint: pThree(pRing) },
  office:   { n: ['empty cup', 'full cup', 'golden cup'],            paint: pThree(pCup) },
  bakery:   { n: ['empty case', 'cupcake', 'candle cupcake'],        paint: pThree(pCake) },
  love:     { n: ['empty wrapper', 'chocolate', 'golden chocolate'], paint: pThree(pSweet) },
  easter:   { n: ['plain egg', 'painted egg', 'golden egg'],         paint: pThree(pEgg) },
  pets:     { n: ['empty bowl', 'full bowl', 'golden bowl'],         paint: pThree(pDogBowl) },
  july:     { n: ['hollow star', 'painted star', 'glowing star'],    paint: pThree(pStarCoin) },
  thanks:   { n: ['empty plate', 'full plate', 'golden plate'],      paint: pThree(pPlate) },
  yard:     { n: ['empty pot', 'flower pot', 'sunflower pot'],       paint: pThree(pPlant) },
  hween:    { n: ['empty bucket', 'full bucket', 'glowing bucket'],  paint: pThree(pBucket) },
  sea:      { n: ['empty oyster', 'pearl', 'glowing pearl'],         paint: pThree(pOyster) },
  music:    { n: ['clear record', 'black record', 'gold record'],    paint: pThree(pRecord) },
  retro:    { n: ['flat cell', 'charged cell', 'glowing cell'],    paint: pThree(pBattery) },
  bfast:    { n: ['empty glass', 'juice glass', 'golden glass'],     paint: pThree(pGlass) },
  racing:   { n: ['bare rim', 'racing tire', 'golden tire'],         paint: pThree(pTire) },
  farm:     { n: ['empty nest', 'full nest', 'golden nest'],         paint: pThree(pNest) },
  newyear:  { n: ['empty glass', 'pink fizz glass', 'golden glass'], paint: pThree(pCoupe) },
  studio:   { n: ['empty tin', 'paint tin', 'golden tin'],           paint: pThree(pTin) },
  stpat:    { n: ['clear shamrock', 'green shamrock', 'golden shamrock'], paint: pThree(pClover) },
  camping:  { n: ['empty jar', 'berry jar', 'firefly jar'],            paint: pThree(pJar) },
  bday:     { n: ['clear balloon', 'red balloon', 'golden balloon'],  paint: pThree(pBalloon) },
  flower:   { n: ['clear bloom', 'pink bloom', 'golden bloom'],       paint: pThree(pBloom) },
  beach:    { n: ['empty pail', 'sand pail', 'treasure pail'],        paint: pThree(pPail) },
  fair:     { n: ['clear duck', 'yellow duck', 'glowing duck'],       paint: pThree(pDuck) },
  school:   { n: ['clear apple', 'red apple', 'golden apple'],        paint: pThree(pApple) },
  woods:    { n: ['clear acorn', 'brown acorn', 'golden acorn'],      paint: pThree(pAcorn) },
  dino:     { n: ['clear ammonite', 'stone ammonite', 'golden ammonite'], paint: pThree(pAmmonite) },
  space:    { n: ['clear planet', 'blue planet', 'golden planet'],     paint: pThree(pPlanet) },
  pirate:   { n: ['empty bottle', 'message bottle', 'golden bottle'],  paint: pThree(pBottle) },
  castle:   { n: ['blank shield', 'red shield', 'golden shield'],     paint: pThree(pShield) },
  winter:   { n: ['empty snow globe', 'blue snow globe', 'golden snow globe'], paint: pThree(pGlobe) },
  garage:   { n: ['blank hubcap', 'red hubcap', 'golden hubcap'],     paint: pThree(pHub) },
  train:    { n: ['dark lantern', 'red lantern', 'golden lantern'],    paint: pThree(pSignal) },
  upnorth:  { n: ['clear bobber', 'red bobber', 'golden bobber'],     paint: pThree(pBobber) },
  candy:    { n: ['clear mint', 'peppermint', 'golden mint'],         paint: pThree(pMint) },
  safari:   { n: ['empty paw print', 'orange paw print', 'golden paw print'], paint: pThree(pPaw) },
  nook:     { n: ['blank book', 'blue book', 'golden book'],          paint: pThree(pBook) },
  diner:    { n: ['blank bottle cap', 'red bottle cap', 'golden bottle cap'], paint: pThree(pCap) },
  movie:    { n: ['empty reel', 'full reel', 'golden reel'],          paint: pThree(pReel) },
  jungle:   { n: ['clear raindrop', 'blue raindrop', 'golden raindrop'], paint: pThree(pRain) },
  egypt:    { n: ['empty urn', 'blue urn', 'golden urn'],             paint: pThree(pUrn) },
  build:    { n: ['blank sign', 'orange sign', 'golden sign'],        paint: pThree(pRoad) },
  monster:  { n: ['blank eyeball', 'green eyeball', 'golden eyeball'], paint: pThree(pEye) },
  bowl:     { n: ['clear ball', 'blue ball', 'golden ball'],          paint: pThree(pBowl) },
  robot:    { n: ['blank gear', 'copper gear', 'golden gear'],        paint: pThree(pGear) },
  bath:     { n: ['clear bubble', 'pink bubble', 'golden bubble'],    paint: pThree(pBubble) },
  noir:     { n: ['blank badge', 'blue badge', 'golden badge'],       paint: pThree(pBadge) },
  lab:      { n: ['empty vial', 'green vial', 'golden vial'],         paint: pThree(pVial) },
  quilt:    { n: ['paper hexagon', 'calico hexagon', 'golden hexagon'], paint: pThree(pHexie) },
  quilt2:   { n: ['muslin yo-yo', 'gingham yo-yo', 'golden yo-yo'],  paint: pThree(pYoyo) },
  quilt3:   { n: ['shell button', 'red button', 'golden button'],     paint: pThree(pBtn) },
  quilt4:   { n: ['muslin patch', 'indigo patch', 'golden patch'],    paint: pThree(pFour) },
  horror:   { n: ['empty coffin', 'red coffin', 'golden coffin'],     paint: pThree(pCoffin) },
  gran:     { n: ['sugar cookie', 'ginger cookie', 'golden cookie'], paint: pThree(pCookie) },
  xst:      { n: ['empty hoop', 'blue hoop', 'golden hoop'], paint: pThree(pHoop) },
  neon:     { n: ['dark bulb', 'pink bulb', 'golden bulb'], paint: pThree(pNeonBulb) },
  fruit2:   { n: ['clear slice', 'lime slice', 'golden slice'], paint: pThree(pLime) },
  wonder:   { n: ['blank card', 'red card', 'golden card'], paint: pThree(pCard) },
  birds:    { n: ['empty shell', 'striped seed', 'golden seed'], paint: pThree(pSeed) },
  tackle:   { n: ['clear minnow', 'blue minnow', 'golden minnow'], paint: pThree(pMinnow) },
  glass:    { n: ['clear pane', 'ruby pane', 'golden pane'], paint: pThree(pPane) },
  mardi:    { n: ['tin doubloon', 'purple doubloon', 'golden doubloon'], paint: pThree(pDoubloon) },
  tiki:     { n: ['plain umbrella', 'pink umbrella', 'golden umbrella'], paint: pThree(pParasol) },
  kitch:    { n: ['empty pie tin', 'cherry pie', 'golden pie'], paint: pThree(pPie) },
  laund:    { n: ['blank token', 'blue token', 'golden token'], paint: pThree(pToken) },
  viking:   { n: ['bare shield', 'red shield', 'golden shield'], paint: pThree(pRoundel) },
  xst2:     { n: ['bare spool', 'red spool', 'golden spool'], paint: pThree(pSpool) },
  deer:     { n: ['spent shell', 'red shell', 'golden shell'], paint: pThree(pShell) },
  st_mi:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_mi')) },
  st_oh:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_oh')) },
  st_in:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_in')) },
  st_il:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_il')) },
  st_wi:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_wi')) },
  st_mn:    { n: ['plain quarter', 'copper quarter', 'golden quarter'], paint: pThree(pState('st_mn')) }
};
const pcoinSet = () => PCOINS[theme.symbols] || PCOINS.classic;
function pcoinPaint(g, tier, r) {
  g.save(); g.lineJoin = 'round';
  pcoinSet().paint[tier](g, r);
  g.restore();
}
