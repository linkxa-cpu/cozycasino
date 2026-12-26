# How a symbol set is made

These come from J's notes on 65 finished sets (December 24 2026). Each rule is
something that made a set better, or something missing from one she marked down.

**These are soft rules.** Good sets break some of them. Little Monsters is six
creatures, Under the Sea is busy, and the Card Room's suits have close outlines, and
all three work. Play with breaking a rule when it suits the theme, or when it makes
a piece different from a similar one in another set. Try at least one such idea in
every new set, and say which rule it bends and why. Only the last section, "Always",
is fixed.

## Picking the six

1. **Six things you could name from across the room.** No parts of things, no
   scenes.
2. **One idea, and every piece belongs to it.** The diner's jukebox became a soda,
   because everything else there is food.
3. **Six different bodies.** Aim for one tall, one wide, one round, one spiky, one
   diagonal and one with a hole or a gap through it.
4. **Few faces and few limbs.** Six creatures waving their arms all look alike.
   Mix in objects, or give each creature a very different body. Mythical Beasts was
   dropped for this even with six clear colors: Medusa's snakes and the Kraken's
   arms were too busy. A whole set of creatures is the hardest kind to do.
5. **Check the other sets.** If a piece already exists somewhere, draw this one its
   own way: another pose, color or angle, even if that bends a rule here.
6. **If a piece is weak, swap it.** If two or more are weak, rethink the set.

## Color

7. **One main color each, and no two the same.** Choose the six colors before
   drawing anything.
8. **Mix warm and cool.** No more than two browns, golds or oranges in a set.
9. **Real things may change color to help.** A blue tent, a purple chest, a silver
   thimble.
10. **Don't borrow a neighbor's color for a small part.** Too much pink on the cow's
   nose made it the pig.
11. **Dark pieces get a bright edge**, and nothing matches the board behind it.
    A look is only ever worn with its own colors, so the board can be chosen for
    these six: `tools/clarity.py` measures how far each one stands off it.

## Shape and space

12. **Told apart by outline first**, with the color taken away.
13. **Leave open space.** A symbol should not fill its square corner to corner.
    Gaps between parts count. Smaller often reads better.
14. **Turn things.** Long objects sit on a diagonal, and two long objects lean
    opposite ways. Leave one or two upright so the set doesn't look tipped over.
15. **Face them different ways.** Mirror one if two have the same lean or handle.

## Detail

16. **Extras belong to one piece only.** Water lines, bubbles, sparks and lightning
    each appear on a single symbol in the set.
17. **Cut what the outline doesn't need.** Loose film, a stripe on a mug, a pillow
    on a sled.
18. **Parts have to touch and work.** Chain links join, harp strings reach the
    bottom, glasses clink at the rim, legs bend the right way.
19. **Things sit on or in something when they would.** Pancakes on a plate.
20. **Same finish throughout:** dark outline, soft shading, one shine.

## Always

21. BAR, 7 and the bomb keep their shapes. Only their materials change.
22. No pips on anything but dice. No real brands. Known characters only when they
    are old enough to belong to everyone, drawn our own way.
23. Every set comes with a palette, dice, three pusher coins, a race rider, a bingo
    dauber and at least one song.

## Order of work

1. Write the six names with a color, a body shape and a lean beside each. If two
   rows match, change one or have a reason. Mark the rule this set plays with.
2. Draw them, then look at them at board size, not large.
3. Run `python3 tools/setrules.py <set>`, then `setaudit.py`, `symcontrast.py`,
   `clarity.py` and `palcheck.py`.
4. J looks at it.

The checker measures rules 7, 12 and 13. What it prints is something to look at,
not something to fix. On the art as it stood before J's notes it
caught six of the sets she marked for looking alike, and missed more than that. It
is a first pass and does not replace looking.

## Example of a bent rule: the Quilting Bees

Twenty-four real quilt blocks in four sets, sorted by J. Every one has the same square
outline (bends rules 3, 12 and 13). It works because inside a set each block has one
color nobody else has and its own pattern. A square is also the truth about a quilt
block. The checker lists every pair as alike, and that is expected here.

In the first set each background is a very light tint of the block's own color, not a
shared cream, so at a glance a block reads as "the green one" (J).

1. Ohio Star, Pinwheel, Churn Dash, Flying Geese, Friendship Star, Orange Peel
2. Schoolhouse, Sunbonnet Sue, Card Trick, Basket, Sailboat, Dresden Plate
3. Bear's Paw, Honey Bee, Maple Leaf, Wedding Ring, Grandmother's Fan, Carolina Lily
4. Lone Star, Irish Chain, Flower Garden, Tumbling Blocks, Log Cabin, Jacob's Ladder
