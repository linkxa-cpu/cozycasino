"use strict";

/* ============================ the states ============================
   One set to a state: its shape with a star on the capital, its bird, its
   flower, and three more things that are its own. The shapes are the real ones,
   from the Census Bureau's public maps, thinned to what a tile can show. Birds
   and flowers belong to more than one state, so they are drawn once, by name,
   and a state that shares one borrows it. */
const STATE_MAP = {
  st_mi: { d: 'M-.067 .439L0 .334L.004 .245L-.03 .152L-.026 .085L.024 -.044L.053 -.054L.082 -.094L.07 -.038L.076 -.025L.09 -.06L.084 -.023L.101 -.104L.15 -.123L.128 -.151L.14 -.18L.166 -.184L.305 -.119L.325 -.086L.331 -.068L.311 -.07L.332 -.02L.327 .038L.304 .053L.3 .082L.268 .098L.259 .131L.29 .155L.32 .103L.388 .085L.436 .247L.426 .303L.408 .318L.414 .295L.394 .297L.326 .441ZM-.436 -.321L-.278 -.381L-.193 -.447L-.153 -.448L-.145 -.437L-.2 -.408L-.23 -.34L-.192 -.371L-.208 -.351L-.158 -.358L-.11 -.297L-.053 -.286L.02 -.321L.146 -.336L.138 -.291L.184 -.281L.234 -.3L.235 -.254L.221 -.245L.262 -.217L.267 -.234L.293 -.233L.296 -.205L.208 -.207L.178 -.225L.169 -.191L.139 -.218L.086 -.231L.066 -.211L.003 -.208L-.034 -.157L-.045 -.166L-.025 -.2L-.051 -.195L-.071 -.168L-.076 -.193L-.141 -.08L-.158 -.096L-.147 -.122L-.171 -.125L-.16 -.17L-.197 -.194L-.193 -.209L-.407 -.284Z', star: [.193, .29] }
};
const starAt = (g, x, y, r, fill, line, w) => { let p = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .44 : r; p += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(3) + ' ' + (y + Math.sin(a) * q).toFixed(3); } cPath(g, p + 'Z', fill, line, w); };
const stateTile = (k, lite, main, deep, line) => inCell(g => {      // cut out like a sticker, so it stands off any felt
  const m = STATE_MAP[k]; cPath(g, m.d, null, line, .120); cPath(g, m.d, null, '#ffffff', .074); cPath(g, m.d, cGrad(g, -.3, -.42, .3, .42, lite, main, deep), line, .026);
  starAt(g, m.star[0], m.star[1], .098, '#ffe04a', line, .028);
});

/* ---------- birds ---------- */
const birdEye = (g, x, y, r) => { cDot(g, x, y, r || .034, '#140c08'); cDot(g, x - .010, y - .012, .011, '#ffffff'); };
const STATE_BIRD = {
  robin: inCell(g => {                      // up on the lawn, chest out, facing right
    const line = '#3a1c08', b = 'M.13 -.38C.27 -.38 .35 -.28 .33 -.16C.40 .02 .36 .24 .16 .32C-.04 .38 -.24 .28 -.28 .12C-.22 .06 -.14 -.02 -.10 -.14C-.08 -.28 .0 -.38 .13 -.38Z';
    cPath(g, 'M-.18 .06L-.49 .27L-.42 .36L-.10 .26Z', '#4a4650', line, .034); cPath(g, b, cGrad(g, .1, -.1, .2, .35, '#ffa04a', '#f0641c', '#c03c0c'), line, .036);
    inClip(g, b, () => { cPath(g, 'M-.40 -.50H.50V-.19C.34 -.13 .20 -.13 .12 -.07C.02 .02 -.02 .20 -.20 .34H-.5Z', '#5c5864'); cPath(g, 'M.16 .36C.10 .30 .0 .28 -.10 .28V.42H.2Z', '#ffffff'); }); cPath(g, b, null, line, .036);
    cPath(g, 'M.32 -.27L.49 -.215L.33 -.15Q.28 -.21 .32 -.27Z', '#ffc42c', line, .030); cDot(g, .205, -.245, .056, '#ffffff'); birdEye(g, .21, -.245);
    cPath(g, 'M.05 -.03C.10 .08 .02 .20 -.12 .25C-.20 .27 -.30 .28 -.38 .27C-.28 .20 -.22 .10 -.14 .02C-.08 -.05 .02 -.10 .05 -.03Z', cGrad(g, 0, -.05, -.2, .28, '#7c7888', '#46424e'), line, .034); cPath(g, 'M-.02 .06C-.08 .14 -.16 .19 -.26 .21M.0 .13C-.05 .18 -.10 .21 -.16 .225', null, line, .020);
    cPath(g, 'M.05 .33V.42M.16 .31V.42', null, line, .036); cTube(g, 'M-.20 .435H.38', '#0e4414', .036, '#4cb840'); cPath(g, 'M.0 -.27C.02 -.31 .06 -.34 .11 -.345', null, 'rgba(255,255,255,.75)', .026);
  }, .0, .02)
};

/* ---------- flowers ---------- */
const STATE_FLOWER = {
  apple: inCell(g => {                      // apple blossom: pink at the edges, and two buds still shut
    const line = '#6a1238', leaf = (x, y, a, s) => putAt(g, x, y, a, s, () => { cPath(g, 'M0 0C.06 -.14 .24 -.18 .38 -.10C.30 .05 .12 .09 0 0Z', cGrad(g, 0, -.15, .3, .05, '#8ae45a', '#2c9a34'), '#0e4414', .036); cPath(g, 'M.04 -.01C.14 -.05 .24 -.08 .31 -.09', null, 'rgba(14,68,20,.55)', .018); });
    leaf(.14, .20, .55, .92); leaf(-.16, .20, 2.75, .92); cTube(g, 'M.20 -.16C.28 -.24 .30 -.30 .34 -.36', '#0e4414', .026, '#4cb840'); cPath(g, 'M.34 -.29C.24 -.34 .25 -.46 .35 -.49C.46 -.47 .47 -.34 .34 -.29Z', cGrad(g, .25, -.45, .45, -.3, '#ff9ac4', '#e03a80'), line, .032);
    for (let i = 0; i < 5; i++) putAt(g, -.03, .02, i * Math.PI * .4, 1, () => { cPath(g, 'M0 -.05C-.16 -.12 -.24 -.28 -.15 -.37C-.10 -.42 -.04 -.41 0 -.37C.04 -.41 .10 -.42 .15 -.37C.24 -.28 .16 -.12 0 -.05Z', cGrad(g, 0, -.40, 0, -.06, '#ff7ab4', '#ffd0e4', '#ffffff'), line, .034); cPath(g, 'M0 -.13V-.25', null, 'rgba(208,40,112,.45)', .018); });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, x = -.03 + Math.cos(a) * .115, y = .02 + Math.sin(a) * .115; cPath(g, `M-.03 .02L${x} ${y}`, null, '#a8c83a', .018); cDot(g, x, y, .026, '#ffc42c', '#8a5000', .012); } cDot(g, -.03, .02, .045, '#c8e05a', '#5a7a10', .018);
  }, .0, .0)
};

/* ---------- Michigan ---------- */
{
  const P = SET2P('st_mi');
  P[0] = stateTile('st_mi', '#8ac8ff', '#2f7cee', '#1846b0', '#08205c');
  P[1] = STATE_BIRD.robin;
  P[2] = STATE_FLOWER.apple;
  P[3] = inCell(g => {                      // an old white pine, with the wind in it
    const line = '#04321a'; cPath(g, 'M-.055 .46L-.025 -.36H.015L.055 .46Z', cGrad(g, -.05, 0, .05, 0, '#b8743c', '#6a3a14'), '#2c1404', .034);
    const bough = (d, a, b) => cPath(g, d, cGrad(g, -.3, -.4, .3, .3, a, b), line, .034);
    bough('M-.40 .25C-.30 .12 -.12 .13 -.02 .17C.12 .10 .34 .12 .46 .21C.38 .29 .26 .25 .20 .29C.10 .24 .04 .29 -.04 .25C-.14 .31 -.28 .25 -.40 .25Z', '#5cd07a', '#0f7a3a');
    bough('M-.33 .06C-.24 -.05 -.10 -.04 .0 .0C.12 -.07 .32 -.04 .42 .05C.32 .12 .22 .08 .16 .12C.06 .07 -.02 .11 -.10 .08C-.18 .12 -.26 .08 -.33 .06Z', '#5cd07a', '#0f7a3a');
    bough('M-.26 -.12C-.18 -.23 -.06 -.21 .0 -.17C.10 -.24 .26 -.21 .35 -.13C.26 -.07 .18 -.10 .12 -.06C.04 -.10 -.02 -.07 -.08 -.10C-.14 -.07 -.20 -.10 -.26 -.12Z', '#7ae494', '#1c9a4c');
    bough('M-.17 -.28C-.12 -.40 -.04 -.40 .0 -.49C.06 -.40 .16 -.40 .25 -.30C.18 -.25 .12 -.28 .06 -.24C.0 -.28 -.08 -.23 -.17 -.28Z', '#8af0a4', '#28ac5a');
    cPath(g, 'M-.28 .20C-.20 .165 -.12 .17 -.06 .195M-.22 .02C-.16 -.01 -.10 .0 -.04 .02M-.16 -.155C-.11 -.18 -.07 -.175 -.03 -.155', null, 'rgba(255,255,255,.75)', .024);
  }, -.02, .02);
  P[4] = inCell(g => {                      // the Mackinac Bridge: ivory towers, green deck, a mile of water
    const line = '#10343c', w = 'M-.47 .28C-.36 .23 -.28 .33 -.16 .28S.04 .23 .15 .28S.36 .33 .47 .28V.39Q.47 .45 .41 .45H-.41Q-.47 .45 -.47 .39Z'; cPath(g, 'M-.47 .02C-.38 -.04 -.30 -.20 -.25 -.40C-.17 -.10 .17 -.10 .25 -.40C.30 -.20 .38 -.04 .47 .02', null, line, .064); cPath(g, 'M-.47 .02C-.38 -.04 -.30 -.20 -.25 -.40C-.17 -.10 .17 -.10 .25 -.40C.30 -.20 .38 -.04 .47 .02', null, '#7ae0a0', .026);
    cPath(g, 'M-.38 -.02V.10M-.14 -.17V.10M-.05 -.145V.10M.05 -.145V.10M.14 -.17V.10M.38 -.02V.10', null, line, .024);
    for (const k of [-1, 1]) { cPath(g, `M${k * .25 - .085} .36L${k * .25 - .065} -.44H${k * .25 + .065}L${k * .25 + .085} .36Z`, cGrad(g, k * .25 - .08, 0, k * .25 + .08, 0, '#ffffff', '#fff4d8', '#d8c498'), line, .034); for (const y of [-.34, -.20, -.06, .20]) cPath(g, `M${k * .25 - .022} ${y}H${k * .25 + .022}V${y + .085}H${k * .25 - .022}Z`, '#28606a', line, .012); }
    cPath(g, 'M-.47 .08H.47V.155H-.47Z', cGrad(g, 0, .08, 0, .155, '#5ce08a', '#128a48'), line, .032); cPath(g, w, cGrad(g, 0, .25, 0, .45, '#7ad0ff', '#1c6ad0'), '#08305c', .034); cPath(g, 'M-.36 .355C-.28 .325 -.22 .385 -.14 .355M.10 .365C.18 .335 .24 .395 .32 .365', null, '#ffffff', .024);
  }, .0, .0);
  P[5] = inCell(g => {                      // a painted turtle from above, on its way somewhere
    g.rotate(.62); const line = '#1c1004', limb = (x, y, a) => putAt(g, x, y, a, 1, () => { cOval(g, 0, 0, .085, .135, 0, '#5a7a2c', line, .034); cPath(g, 'M0 -.07V.07', null, '#ffd23a', .024); });
    limb(-.29, -.20, -.75); limb(.29, -.20, .75); limb(-.27, .25, .62); limb(.27, .25, -.62); cPath(g, 'M-.035 .38L0 .50L.035 .38Z', '#5a7a2c', line, .030);
    cPath(g, 'M-.10 -.28C-.13 -.42 -.08 -.50 0 -.50S.13 -.42 .10 -.28Z', cGrad(g, 0, -.5, 0, -.3, '#8aac3c', '#4a6a20'), line, .034); cPath(g, 'M-.045 -.31V-.40M.045 -.31V-.40', null, '#ffd23a', .024); for (const k of [-1, 1]) cDot(g, k * .072, -.42, .020, '#140c08');
    cOval(g, 0, .04, .315, .355, 0, '#f0382c', line, .036); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + .22; cPath(g, `M${Math.cos(a) * .245} ${.04 + Math.sin(a) * .28}L${Math.cos(a) * .30} ${.04 + Math.sin(a) * .338}`, null, '#ffd23a', .026); }
    cOval(g, 0, .04, .245, .285, 0, cBall(g, 0, .04, .30, '#6a8a4c', '#2c4a2c', '#142818'), line, .028); cPath(g, 'M-.10 -.12L0 -.17L.10 -.12V-.02L0 .03L-.10 -.02ZM-.10 .10L0 .05L.10 .10V.20L0 .25L-.10 .20ZM-.10 -.02L-.10 .10M.10 -.02V.10M-.10 -.07L-.21 -.06M.10 -.07L.21 -.06M-.10 .16L-.20 .19M.10 .16L.20 .19', null, '#e8c84a', .020); cPath(g, 'M-.17 -.08C-.14 -.14 -.10 -.18 -.05 -.20', null, 'rgba(255,255,255,.8)', .026);
  }, .0, .0);
}
