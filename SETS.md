# How a symbol set is made

These come from J's notes on 65 finished sets (December 24 2026). Each rule is
something that made a set better, or something missing from one she marked down.

## Picking the six

1. **Six things you could name from across the room.** No parts of things, no
   scenes. (The mermaid's tail became the whole mermaid.)
2. **One idea, and every piece belongs to it.** The diner's jukebox became a soda,
   because everything else there is food.
3. **Six different bodies.** Aim for one tall, one wide, one round, one spiky, one
   diagonal and one with a hole or a gap through it.
4. **Few faces and few limbs.** Six creatures waving their arms all look alike.
   Mix in objects, or give each creature a very different body.
5. **If a piece is weak, swap it.** If two or more are weak, rethink the set.

## Color

6. **One main color each, and no two the same.** Choose the six colors before
   drawing anything.
7. **Mix warm and cool.** No more than two browns, golds or oranges in a set.
8. **Real things may change color to help.** A blue tent, a purple chest, a silver
   thimble.
9. **Don't borrow a neighbor's color for a small part.** Too much pink on the cow's
   nose made it the pig.
10. **Dark pieces get a bright edge**, and nothing matches the board behind it.

## Shape and space

11. **Told apart by outline first**, with the color taken away.
12. **Leave open space.** A symbol should not fill its square corner to corner.
    Gaps between parts count. Smaller often reads better.
13. **Turn things.** Long objects sit on a diagonal, and two long objects lean
    opposite ways. Leave one or two upright so the set doesn't look tipped over.
14. **Face them different ways.** Mirror one if two have the same lean or handle.

## Detail

15. **Extras belong to one piece only.** Water lines, bubbles, sparks and lightning
    each appear on a single symbol in the set.
16. **Cut what the outline doesn't need.** Loose film, a stripe on a mug, a pillow
    on a sled.
17. **Parts have to touch and work.** Chain links join, harp strings reach the
    bottom, glasses clink at the rim, legs bend the right way.
18. **Things sit on or in something when they would.** Pancakes on a plate.
19. **Same finish throughout:** dark outline, soft shading, one shine.

## Always

20. BAR, 7 and the bomb keep their shapes. Only their materials change.
21. No pips on anything but dice. No real brands. Known characters only when they
    are old enough to belong to everyone, drawn our own way.
22. Every set comes with a palette, dice, three pusher coins, a race rider, a bingo
    dauber and at least one song.

## Order of work

1. Write the six names with a color, a body shape and a lean beside each. If two
   rows match, change one before drawing.
2. Draw them, then look at them at board size, not large.
3. Run `python3 tools/setrules.py <set>`, then `setaudit.py`, `symcontrast.py` and
   `palcheck.py`.
4. J looks at it.

The checker measures rules 6, 11 and 12. On the art as it stood before J's notes it
caught six of the sets she marked for looking alike, and missed more than that. It
is a first pass and does not replace looking.

## Example: Mythical Beasts

| Piece | Color | Body | Lean |
|---|---|---|---|
| Medusa | green | round, spiky all over | upright |
| Phoenix | red and orange | wings and a trailing tail | climbing right |
| Kraken | pink | dome with curling arms | upright |
| Yeti | white | tall and shaggy | one arm up |
| Mermaid | purple and gold | a U, open in the middle | tail to the right |
| Nessie | blue | long neck and two humps, mostly open space | facing right |
