// A finite pull-tab box: the doc's design, costed before it is built.
//
// The box holds N tabs and a published prize list. Tabs are drawn without
// replacement and the cabinet shows what is LEFT, so the player can work out
// what a tab is worth right now. That is the whole point -- and the thing to
// check first, because a player who abandons every depleted box and only buys
// from rich ones may beat the house, which would turn the cabinet into a
// money fountain.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define PRICE 100

typedef struct { int n; int pay[8]; int cnt[8]; int kinds; } Box;

static unsigned long long rs = 88172645463325252ULL;
static double rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (rs>>11)*(1.0/9007199254740992.0); }

// expected value of ONE tab from a box in this state
static double ev(Box *b, int *left, int remain){
  if (remain <= 0) return 0;
  double s = 0;
  for (int k = 0; k < b->kinds; k++) s += (double)left[k] * b->pay[k];
  return s / remain;
}

// play `rounds` tabs under a policy; return total staked and total won
static void play(Box *b, int greedy, long rounds, double *staked, double *won){
  int left[8]; int remain = 0;
  for (int k = 0; k < b->kinds; k++){ left[k] = b->cnt[k]; remain += b->cnt[k]; }
  remain = b->n;
  int blanks = b->n; for (int k = 0; k < b->kinds; k++) blanks -= b->cnt[k];
  *staked = *won = 0;
  for (long i = 0; i < rounds; i++){
    // You cannot look without buying: the box only changes through your own
    // tabs. So the real decision is never "buy or not", it is "buy from THIS
    // box or from a fresh one". A fresh box is worth its published return per
    // tab; this one is worth whatever is left in it.
    double fresh = 0;
    for (int k = 0; k < b->kinds; k++) fresh += (double)b->cnt[k] * b->pay[k];
    fresh /= b->n;
    if (remain == 0 || (greedy && ev(b, left, remain) < fresh)){
      for (int k = 0; k < b->kinds; k++) left[k] = b->cnt[k];
      remain = b->n;
      blanks = b->n; for (int k = 0; k < b->kinds; k++) blanks -= b->cnt[k];
    }
    *staked += PRICE;
    int pick = (int)(rnd() * remain);
    int acc = blanks;                       // blanks first
    if (pick < acc){ blanks--; remain--; continue; }
    for (int k = 0; k < b->kinds; k++){
      if (pick < acc + left[k]){ *won += b->pay[k]; left[k]--; remain--; goto next; }
      acc += left[k];
    }
    next:;
  }
}

int main(void){
  // three shapes, every one holding exactly the same prize money in a
  // 100-tab box: $9,400 out of $10,000 in, which is the 94% the other
  // scratcher already publishes. The top prize is the SAME in all three --
  // the doc is explicit that varying it turns the rotation into FOMO.
  Box boxes[3] = {
    { 100, {5000,1000,300,100}, {1,2,8,0},  4 },   // few, fat
    { 100, {5000,1000,300,100}, {1,0,10,14}, 4 },  // many, thin
    { 100, {5000,1000,300,100}, {1,4,1,1},  4 },   // sparse, top heavy
  };
  const char *name[3] = {"few and fat", "many and thin", "sparse, top-heavy"};
  printf("\nA 100-TAB BOX AT $%d A TAB  ($10,000 in)\n\n", PRICE);
  printf("  %-20s %7s %8s %9s %10s %10s\n",
         "shape","winners","pool","whole box","buy always","read the box");
  for (int i = 0; i < 3; i++){
    Box *b = &boxes[i];
    int w = 0, pool = 0;
    for (int k = 0; k < b->kinds; k++){ w += b->cnt[k]; pool += b->cnt[k]*b->pay[k]; }
    double s1,w1,s2,w2;
    play(b, 0, 20000000L, &s1, &w1);
    play(b, 1, 20000000L, &s2, &w2);
    printf("  %-20s %7d %8d %8.1f%% %9.1f%% %10.1f%%\n",
           name[i], w, pool, 100.0*pool/(b->n*PRICE), 100.0*w1/s1, 100.0*w2/s2);
  }
  printf("\n  whole box  = buy every tab in the box, which is the published return\n");
  printf("  buy always = never abandon, just keep buying through fresh boxes\n");
  printf("  read the box= buy from this box while what is left beats a fresh one, else start fresh\n\n");
  return 0;
}
