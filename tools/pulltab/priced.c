// If the fee cannot fix it, price the tab instead: charge what is left in the
// box, divided by the published return. Then every tab is the same 94%
// whatever the state, there is nothing to cherry-pick, and the price visibly
// climbs as the box gets good -- which is the drama the design was after.
#include <stdio.h>
static unsigned long long rs = 88172645463325252ULL;
static double rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (rs>>11)*(1.0/9007199254740992.0); }
typedef struct { int n, kinds, pay[8], cnt[8]; } Box;
static double evleft(Box*b,int*l,int r){ if(r<=0) return 0; double s=0;
  for(int k=0;k<b->kinds;k++) s+=(double)l[k]*b->pay[k]; return s/r; }

int main(void){
  Box bx = { 100, 4, {5000,1000,300,100}, {1,2,8,0} }; Box *b = &bx;
  const double RTP = 0.94;
  int l[8], remain, blanks; double staked=0, won=0;
  double lo=1e9, hi=0;
  double fresh=0; for(int k=0;k<b->kinds;k++) fresh+=(double)b->cnt[k]*b->pay[k]; fresh/=b->n;
  for(int k=0;k<b->kinds;k++) l[k]=b->cnt[k];
  remain=b->n; blanks=b->n; for(int k=0;k<b->kinds;k++) blanks-=b->cnt[k];
  for(long i=0;i<20000000L;i++){
    double here = evleft(b,l,remain);
    // a reader abandons whenever a fresh box is the better buy; with the price
    // tracking the contents there is never a reason to, which is the point
    if(remain==0 || here/RTP < 1e-9){
      for(int k=0;k<b->kinds;k++) l[k]=b->cnt[k];
      remain=b->n; blanks=b->n; for(int k=0;k<b->kinds;k++) blanks-=b->cnt[k];
      here = evleft(b,l,remain);
    }
    double price = here / RTP;
    if(price<lo) lo=price; if(price>hi) hi=price;
    staked += price;
    int pick=(int)(rnd()*remain), acc=blanks;
    if(pick<acc){ blanks--; remain--; continue; }
    for(int k=0;k<b->kinds;k++){
      if(pick<acc+l[k]){ won+=b->pay[k]; l[k]--; remain--; goto nx; }
      acc+=l[k];
    }
    nx:;
  }
  printf("\nPRICED BY WHAT IS LEFT  (100-tab box, $9,400 of prizes)\n\n");
  printf("  return, buying every tab      %.2f%%\n", 100.0*won/staked);
  printf("  fresh-box tab costs           $%.0f\n", fresh/RTP);
  printf("  cheapest tab ever offered     $%.0f\n", lo);
  printf("  dearest tab ever offered      $%.0f\n", hi);
  printf("\n  the return does not move with the state, so there is nothing to\n");
  printf("  cherry-pick and no reason to abandon a box -- the price does the work\n\n");
  return 0;
}
