# Cozy Casino

A small casino floor you play in a browser. Fourteen cabinets, one wallet, nothing
to buy and nothing to wait for.

It was built as a deliberate alternative to the free-to-play social casino
apps — the ones that sell coins, run timers, and dress losses up as wins.

## The rules it holds itself to

- **Nothing costs real money.** There is no shop that takes a card, no coins to buy, no ads.
- **Nothing runs on a timer.** You are never waiting, and nothing is sold to skip a wait.
- **Every cabinet publishes the return it actually pays** — measured, not estimated. The numbers below are computed from the shipped code by the scripts in `test/`, and the test suite fails if the code and the published figure drift apart.
- **No losses disguised as wins.** A spin that pays back less than it took does not flash green, play a win sound, or light up its paylines. On the slot nothing pays less than the bet at all, and its panel states that 27% of spins pay something and 20% come out ahead.
- **Stopping is always one tap away**, and the bank is never put at risk by a bad run.
- **An account is optional, and holds very little.** Everything is kept in your browser first. Sign in, and a copy of your casino, a username, an icon and your daily scores are kept on the server too: no email, no real name, no tracking. The password is scrambled before it leaves your device, and an account can be deleted from the scoreboard screen.

## What each cabinet returns

| Cabinet | Returns | How it was measured |
| --- | --- | --- |
| Match board | free to play, and it pays | difficulty soaked over 150 runs through the real frame loop |
| Solitaire | free to play, Ƶ2,600 for a finished deal | every deal is won once by the game before it is dealt |
| Keno | 99.0–99.9% | exact, by how many numbers are picked |
| Five-reel slot | 99.3% | 300 million spins, `tools/slot5.c` |
| Roulette | 99.93% | all 154 bets, single zero, one gold number a spin that doubles |
| The races | 99.2% on every runner | exactly, from the six prices |
| Plinko | 98.6 to 99.6%, by where you drop | exactly, every path from all eleven gaps |
| Bingo | 99.22% / 99.26% / 99.25% | exactly, over all 2²⁴ mark patterns |
| Blackjack | 99.808% following the hint, 94.314% going by feel | exactly, against the published strategy table |
| Scratch cards | 99% | exactly, the prize table is the odds |
| Pull tabs | 98% for the whole box, ~145% if you stop in time | exactly, `tools/pulltab/optimal.c` |
| Video poker | 99.54% following the hint | exactly, every hand and every hold |
| Poker | no rake: every Ƶ in a pot is paid out | the dealer never sees your cards |
| Dice | ~90% played plainly, ~109% with the button's pick, ~117% played well | 150,000 games per standard |

Dice, blackjack and poker are the games where judgment moves the money,
so they have no single honest return and each cabinet publishes both ends.

## Running it

It is a static page with no build step and no dependencies.

```sh
python3 -m http.server 8000     # then open http://localhost:8000
```

Opening `index.html` directly works too.

## Running the checks

From the repository root:

```sh
node test/test.js          # the unit suite
node test/sim.js 150       # difficulty: level reached and cash taken, over 150 runs
node test/rouexact.js      # every roulette bet's true return
node test/striprange.js    # every strip the builder can make, and what each pays
python3 tools/a11y.py      # contrast, tap targets and text size on every screen and palette
python3 tools/clip.py      # any box whose content is taller than the box
python3 tools/smoke.py     # does it load and play, on every palette
```

The Python tools need Playwright (`pip install playwright && playwright install chromium`).

## Layout

```
index.html        the page; loads the modules below in order
move.js           carries a saved casino from an old address to the new one
cfg.js            all tuning constants and shared state
board.js          the match-3 engine: runs, clusters, cascades, the run loop
art.js            canvas rendering, symbol sets, palettes
states.js         the state sets: real outlines, state birds and flowers (shelved: see SHELVED in art.js)
lookshop.js       the looks page: tiles, search, and one look opened
sets2.js          the painters for fourteen more symbol sets
audio.js music.js synthesised sound — the page carries no audio files
tunes.js juke.js  the jukebox: 97 public-domain songs as packed notes, and its list
slot.js roulette.js dice.js bingo.js scratch.js blackjack.js    the cabinets
days.js           the date, and what is the same for everybody on one day
pusher.js pushercab.js pcoins.js        the coin pusher: physics, cabinet, coins
bigpusher.js                            the coin pusher: one shared deck when signed in, your own when not
holdem.js livepoker.js                  poker: the table's rules and dealer, and how it looks
poker.js vpoker.js                      hand ranking, and video poker (off the floor)
klondike.js solitaire.js                the rules, and the table
plinko.js                               drop anywhere, ten rows of fair pegs
racers.js race.js                       who runs for each set, and the race
keno.js                                 forty numbers, ten balls
avatar.js people.js                     your profile: the account, and your icons with their maker
net.js                                  accounts, one casino on every device, and the scoreboards
live.js                                 the live tables: seats, bingo and blackjack
livecab.js                              roulette, races and keno with other people
chat.js                                 the one chat the whole casino shares
pot.js, live/pot.js                     the jackpot the whole casino shares
server/ functions/ host.html            the server (Cloudflare Pages and D1), and the host's page
live/                                   the table server, a Cloudflare Worker of its own
house.js                                where your icon turns up around the casino
guide.js                                the match board's "?"
daily.js                                the day's first match board, the same for everyone, and its score
boards.html                             every symbol set on a match board, for looking at
floor.js          the floor, the wallet and the shop
SETS.md           the rules every symbol set follows
loop.js input.js boot.js                frame loop, input, startup and saves
test/             the unit suite and the measurement scripts
tools/            browser-driven audits (accessibility, layout, smoke)
```

## Status

Playable and in active development. Fourteen cabinets and 87 looks
work, with optional accounts, daily, weekly and monthly scoreboards, one chat, and
blackjack, poker, roulette, bingo, races, keno and a coin pusher with other people.

## Music

The jukebox plays 97 pieces written before 1931, all in the public domain, and
each one comes with a look (the states share theirs, a region at a time). Twinkle, Twinkle was arranged here, and Smile and Show Your Dimple
was copied from its 1917 printing. The rest of the notes come from scores at the [Mutopia Project](https://www.mutopiaproject.org)
whose typesetters released them under CC0. No recordings are used: the page plays
the notes itself. Composers and years are listed in `tunes.js` and in the game.
