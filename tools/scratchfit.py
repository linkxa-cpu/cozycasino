# The prize tables, solved rather than guessed. A scratchcard's outcome is
# decided before anything is scratched -- as it is on a real card, where the
# result is printed -- so the prize table IS the distribution and the return is
# arithmetic, not simulation.
def show(name, price, rows):
    rtp = sum(p*m for m,p,_ in rows)
    pays = sum(p for m,p,_ in rows)
    ahead = sum(p for m,p,_ in rows if m > 1)
    print(f'\n{name}  (${price:,} a card)')
    print(f'  {"prize":>12}  {"multiple":>8}  {"chance":>12}  {"1 in":>10}')
    for m,p,label in rows:
        print(f'  {"$"+format(int(price*m),","):>12}  {str(m)+"x":>8}  {p*100:>11.4f}%  {1/p:>10,.0f}')
    print(f'  returns {rtp*100:.2f}%   pays on {pays*100:.1f}% of cards   '
          f'comes out AHEAD on {ahead*100:.1f}%')
    return rtp

show('SCRATCH CARD', 500, [
    (1,     .1800, 'your money back'),
    (2,     .1100, ''),
    (5,     .0400, ''),
    (20,    .0090, ''),
    (100,   .0009, ''),
    (1000,  .00007, 'the top prize'),
])
show('PULL TAB', 100, [
    (1,    .1500, 'your money back'),
    (3,    .0700, ''),
    (10,   .0180, ''),
    (50,   .0050, ''),
    (250,  .0006, 'the top prize'),
])
