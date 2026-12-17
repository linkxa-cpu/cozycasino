/* Is the dealer DP right, or are the numbers I am checking against the wrong
   ones? Monte Carlo of the SAME infinite-deck model, independently coded. If
   it agrees with the DP, the DP is right and the reference values describe
   something else -- most likely dealer bust rates that INCLUDE blackjack
   hands, which my peek-conditioned figures exclude. */
#include <stdio.h>
#include <stdint.h>
static uint64_t s = 88172645463325252ULL;
static uint32_t rnd(void){ s^=s<<13; s^=s>>7; s^=s<<17; return (uint32_t)(s>>32); }
static int card(void){ int r = rnd() % 13; return r < 9 ? r + 1 : 10; }   /* 1=A */
int main(void) {
  const long N = 20000000;
  for (int up = 1; up <= 10; up++) {
    long bustPeek = 0, nPeek = 0, bustAll = 0, nAll = 0;
    for (long i = 0; i < N; i++) {
      int hole = card();
      int hard = (up==1?1:up) + (hole==1?1:hole), ace = (up==1)||(hole==1);
      int bj = (up==1 && hole==10) || (up==10 && hole==1);
      while (1) {
        int tot = hard + ((ace && hard + 10 <= 21) ? 10 : 0);
        if (tot >= 17) break;
        int c = card(); hard += (c==1?1:c); ace = ace || (c==1);
      }
      int tot = hard + ((ace && hard + 10 <= 21) ? 10 : 0);
      int bust = tot > 21;
      nAll++; if (bust) bustAll++;
      if (!bj) { nPeek++; if (bust) bustPeek++; }
    }
    printf("  up %-3s  all hands %5.2f%%   excluding dealer blackjack %5.2f%%\n",
           up==1?"A":(up==10?"10":(char[]){'0'+up,0}),
           100.0*bustAll/nAll, 100.0*bustPeek/nPeek);
  }
  return 0;
}
