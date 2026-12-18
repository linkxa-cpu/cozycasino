// The box design pays 143% to a player who abandons depleted boxes, because
// the losing tail is simply never bought. The decision has to cost something.
// A FEE to open a box is the natural charge: it makes "is this box still
// better than paying to escape it" a real question, and it is the one knob
// that restores the published return without taking the decision away.
#include <stdio.h>
#define PRICE 100
static unsigned long long rs = 88172645463325252ULL;
static double rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (rs>>11)*(1.0/9007199254740992.0); }

typedef struct { int n, kinds, pay[8], cnt[8]; } Box;

static double evleft(Box*b,int*l,int r){ if(r<=0) return 0; double s=0;
  for(int k=0;k<b->kinds;k++) s+=(double)l[k]*b->pay[k]; return s/r; }

// returns the return %, and fills *abandons with boxes opened per 1000 tabs
static double run(Box *b, double fee, long rounds, double *opened, double *seen){
  int l[8], remain=0, blanks; double staked=0, won=0; long boxes=0; double evsum=0;
  for(int k=0;k<b->kinds;k++) l[k]=b->cnt[k];
  remain=0; blanks=b->n; for(int k=0;k<b->kinds;k++) blanks-=b->cnt[k];
  double fresh=0; for(int k=0;k<b->kinds;k++) fresh+=(double)b->cnt[k]*b->pay[k]; fresh/=b->n;
  remain=b->n;
  staked+=fee; boxes++;
  for(long i=0;i<rounds;i++){
    // escaping costs the fee, so a box is worth staying in while what is left
    // beats a fresh box by more than the fee spread over the tabs to come
    double here = evleft(b,l,remain);
    if(remain==0 || here < fresh - fee/(double)b->n){
      for(int k=0;k<b->kinds;k++) l[k]=b->cnt[k];
      remain=b->n; blanks=b->n; for(int k=0;k<b->kinds;k++) blanks-=b->cnt[k];
      staked+=fee; boxes++;
    }
    evsum += evleft(b,l,remain);
    staked+=PRICE;
    int pick=(int)(rnd()*remain), acc=blanks;
    if(pick<acc){ blanks--; remain--; continue; }
    for(int k=0;k<b->kinds;k++){
      if(pick<acc+l[k]){ won+=b->pay[k]; l[k]--; remain--; goto nx; }
      acc+=l[k];
    }
    nx:;
  }
  *opened = 1000.0*boxes/rounds;
  *seen = evsum/rounds;
  return 100.0*won/staked;
}

int main(void){
  Box b = { 100, 4, {5000,1000,300,100}, {1,2,8,0} };   // "few and fat"
  printf("\nWHAT A BOX FEE DOES  (100-tab box, $100 a tab, $9,400 of prizes)\n\n");
  printf("  %9s %12s %14s %16s\n","box fee","return","boxes/1000 tabs","avg tab worth");
  for(int f=0; f<=1200; f += (f<300?50:150)){
    double op, sn;
    double r = run(&b, f, 20000000L, &op, &sn);
    printf("  %9d %11.1f%% %15.1f %15.0f\n", f, r, op, sn);
  }
  printf("\n  a fee of 0 is the doc's design as written\n");
  printf("  'avg tab worth' is what the tabs the player actually buys are worth,\n");
  printf("  against the $%d they pay -- above it, the player is reading the box\n\n", PRICE);
  return 0;
}
