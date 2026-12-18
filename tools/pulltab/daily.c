// Commit to the box, and a fresh box each day. The question that decides the
// rule: can a player abandon a soured box simply by WAITING? A daily refresh
// is an escape hatch on a timer, and an escape hatch is what paid 143%.
//
// Two rules compared:
//   REPLACE  a fresh box every day, whatever state the old one was in
//   FINISH   a fresh box every day, but only once the current one is empty
#include <stdio.h>
#define PRICE 100
static unsigned long long rs = 88172645463325252ULL;
static double rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (rs>>11)*(1.0/9007199254740992.0); }

#define N 50
static const int PAY[3]  = {2500, 500, 100};
static const int CNT[3]  = {   1,   3,   7};

typedef struct { int left[3], blanks, remain; } St;
static void fill(St *s){ for(int k=0;k<3;k++) s->left[k]=CNT[k];
  s->blanks=N; for(int k=0;k<3;k++) s->blanks-=CNT[k]; s->remain=N; }
static double ev(St *s){ if(!s->remain) return 0; double v=0;
  for(int k=0;k<3;k++) v+=(double)s->left[k]*PAY[k]; return v/s->remain; }
static int draw(St *s){ int p=(int)(rnd()*s->remain), a=s->blanks;
  if(p<a){ s->blanks--; s->remain--; return 0; }
  for(int k=0;k<3;k++){ if(p<a+s->left[k]){ s->left[k]--; s->remain--; return PAY[k]; } a+=s->left[k]; }
  return 0; }

// patient = waits for tomorrow rather than buying a soured box
static double run(int replace, int patient, long days, double *tabsPerDay){
  St s; fill(&s);
  double staked=0, won=0; long tabs=0;
  double fresh=0; for(int k=0;k<3;k++) fresh+=(double)CNT[k]*PAY[k]; fresh/=N;
  for(long d=0; d<days; d++){
    if(replace || s.remain==0) fill(&s);        // the day's box arrives
    // up to N buys in a day; a patient player stops when the box sours
    for(int i=0;i<N && s.remain;i++){
      if(patient && ev(&s) < fresh) break;
      staked += PRICE; won += draw(&s); tabs++;
    }
  }
  *tabsPerDay = (double)tabs/days;
  return 100.0*won/staked;
}

int main(void){
  int pool=0; for(int k=0;k<3;k++) pool+=CNT[k]*PAY[k];
  printf("\nA DAILY BOX  (%d tabs at $%d, prizes $%d = %.0f%%)\n", N, PRICE, pool, 100.0*pool/(N*PRICE));
  printf("  one $2,500, three $500, seven $100 \u2014 11 winners in %d\n\n", N);
  printf("  %-44s %9s %12s\n", "rule and player", "return", "tabs a day");
  struct { int rep, pat; const char *s; } C[4] = {
    {1,0,"REPLACE daily, player opens the whole box"},
    {1,1,"REPLACE daily, player waits out a soured box"},
    {0,0,"FINISH first, player opens the whole box"},
    {0,1,"FINISH first, player waits out a soured box"},
  };
  for(int i=0;i<4;i++){
    double tpd, r = run(C[i].rep, C[i].pat, 4000000L, &tpd);
    printf("  %-44s %8.1f%% %11.1f\n", C[i].s, r, tpd);
  }
  printf("\n  'waits out a soured box' buys only while what is left beats a fresh box\n\n");
  return 0;
}
