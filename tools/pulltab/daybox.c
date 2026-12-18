// One finite box of 50 a day, tabs bought one at a time, and NO second box
// until tomorrow. That removes the churn that paid 143%: a player can still
// stop, but stopping ends the day rather than dealing a fresh box.
//
// The question is what a player who reads the box takes out of it, and how
// much that is worth per day in absolute terms -- a daily cap bounds an edge
// in a way an endless supply never could.
#include <stdio.h>
#define PRICE 100
#define N 50
static const int PAY[3] = {2500, 500, 100};
static const int CNT[3] = {   1,   3,   7};

static unsigned long long rs = 88172645463325252ULL;
static double rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (rs>>11)*(1.0/9007199254740992.0); }

typedef struct { int left[3], blanks, remain; } St;
static void fill(St*s){ for(int k=0;k<3;k++) s->left[k]=CNT[k];
  s->blanks=N; for(int k=0;k<3;k++) s->blanks-=CNT[k]; s->remain=N; }
static double ev(St*s){ if(!s->remain) return 0; double v=0;
  for(int k=0;k<3;k++) v+=(double)s->left[k]*PAY[k]; return v/s->remain; }
static int draw(St*s){ int p=(int)(rnd()*s->remain), a=s->blanks;
  if(p<a){ s->blanks--; s->remain--; return 0; }
  for(int k=0;k<3;k++){ if(p<a+s->left[k]){ s->left[k]--; s->remain--; return PAY[k]; } a+=s->left[k]; }
  return 0; }

// floor = the EV at or above which the player will buy. 0 buys the lot.
static void day(double floor_, long days, double *ret, double *tabs, double *profit){
  double staked=0, won=0; long t=0;
  for(long d=0; d<days; d++){
    St s; fill(&s);
    for(int i=0;i<N;i++){
      if(floor_ > 0 && ev(&s) < floor_) break;   // stopping ends the DAY
      staked += PRICE; won += draw(&s); t++;
    }
  }
  *ret = staked ? 100.0*won/staked : 0;
  *tabs = (double)t/days;
  *profit = (won-staked)/days;
}

// buy the first k tabs whatever they are worth, then carry on only while a
// tab is worth at least `floor_`. If no k beats 100% there is nothing to
// exploit: you cannot reach the rich tail without paying for the dull front.
static void wade(int k, double floor_, long days, double *ret, double *tabs, double *profit){
  double staked=0, won=0; long t=0;
  for(long d=0; d<days; d++){
    St s; fill(&s);
    for(int i=0;i<N;i++){
      if(i >= k && ev(&s) < floor_) break;
      staked += PRICE; won += draw(&s); t++;
    }
  }
  *ret = staked ? 100.0*won/staked : 0;
  *tabs = (double)t/days; *profit = (won-staked)/days;
}

int main(void){
  printf("\nONE BOX OF 50 A DAY, BOUGHT A TAB AT A TIME\n");
  printf("  $%d a tab, prizes 1x$2,500 3x$500 7x$100 = $4,700 of $5,000 (94%%)\n\n", PRICE);
  printf("  %-34s %9s %9s %14s\n", "player", "return", "tabs/day", "profit/day");
  struct { double f; const char *s; } P[] = {
    {   0, "buys the whole box"},
    { 100, "buys while a tab is worth $100"},
    { 120, "buys while a tab is worth $120"},
    { 150, "buys while a tab is worth $150"},
    { 200, "buys while a tab is worth $200"},
    { 400, "buys while a tab is worth $400"},
  };
  for(int i=0;i<6;i++){
    double r,t,p; day(P[i].f, 3000000L, &r, &t, &p);
    printf("  %-34s %8.1f%% %9.1f %13.0f\n", P[i].s, r, t, p);
  }
  printf("\n  WADING IN FIRST: buy k tabs regardless, then only while worth $100+\n\n");
  printf("  %-10s %9s %9s %14s\n", "k", "return", "tabs/day", "profit/day");
  double best = 0; int bestk = 0;
  for(int k=0;k<=N;k++){
    double r,t,p; wade(k, 100.0, 400000L, &r, &t, &p);
    if(r > best){ best = r; bestk = k; }
    if(k%5==0 || k==N) printf("  %-10d %8.1f%% %9.1f %13.0f\n", k, r, t, p);
  }
  printf("\n  best over every k: %.1f%% at k=%d\n", best, bestk);
  printf("  a day's whole box is $%d in and $4,700 out, so the day is capped either way\n\n", N*PRICE);
  return 0;
}
