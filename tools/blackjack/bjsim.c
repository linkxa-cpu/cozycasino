#include <stdlib.h>
/* The published return, measured on the shoe the game actually deals.
 *
 * 78 cards: six suits of thirteen ranks, because the symbol sets have six
 * symbols. Rank proportions are identical to a standard deck, so the strategy
 * is the same; what differs is depth -- it plays 1.5 decks deep, reshuffled
 * at 20% remaining.
 *
 * Two players measured:
 *   MARKED  follows the line the game marks on the button, every hand
 *   FEEL    never splits, never doubles, hits until 17 -- going by feel
 * The cabinet publishes both, because this is the only game on the floor
 * whose return depends on the player, and saying only the good number would
 * be the kind of half-truth this place exists not to tell.
 */
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#define TEN 9
static double pr[10]; static int val[10]={11,2,3,4,5,6,7,8,9,10}; static int add[10]={1,2,3,4,5,6,7,8,9,10};
static int total_of(int h,int a){ return h + ((a && h+10<=21)?10:0); }
static void dealerFrom(int h,int a,double w,double o[6]){ int t=total_of(h,a);
  if(t>21){o[5]+=w;return;} if(t>=17){o[t-17]+=w;return;}
  for(int r=0;r<10;r++) dealerFrom(h+add[r],a||(r==0),w*pr[r],o); }
static double dd[10][6];
static void ddFor(int up,double o[6]){ double tot=0;
  for(int h=0;h<10;h++){ if(up==0&&h==TEN)continue; if(up==TEN&&h==0)continue; tot+=pr[h]; }
  for(int h=0;h<10;h++){ if(up==0&&h==TEN)continue; if(up==TEN&&h==0)continue;
    dealerFrom(add[up]+add[h],(up==0)||(h==0),pr[h]/tot,o); } }
static double standEV(int t,int u){ if(t>21)return -1; double e=dd[u][5];
  for(int i=0;i<5;i++){int d=17+i; if(t>d)e+=dd[u][i]; else if(t<d)e-=dd[u][i];} return e; }
static double mh[32][2][10]; static int hh[32][2][10];
static double hitEV(int h,int a,int u);
static double bestEV(int h,int a,int u){ int t=total_of(h,a); if(t>21)return -1;
  double s=standEV(t,u); if(t==21)return s; double x=hitEV(h,a,u); return x>s?x:s; }
static double hitEV(int h,int a,int u){ if(h>21)return -1; if(hh[h][a][u])return mh[h][a][u];
  double e=0; for(int r=0;r<10;r++) e+=pr[r]*bestEV(h+add[r],a||(r==0),u);
  hh[h][a][u]=1; mh[h][a][u]=e; return e; }
static double dblEV(int h,int a,int u){ double e=0;
  for(int r=0;r<10;r++){int h2=h+add[r],a2=a||(r==0); e+=pr[r]*2.0*standEV(total_of(h2,a2),u);} return e; }
static double splEV(int p,int u){ double per=0;
  for(int r=0;r<10;r++){ int h=add[p]+add[r],a=(p==0)||(r==0); double b;
    if(p==0) b=standEV(total_of(h,a),u);
    else { b=bestEV(h,a,u);
           /* doubling after a split takes ONE MORE CARD. Scoring it as
              'stand on the two-card total at twice the bet' made doubling
              on a 20 look free, so splitting was overvalued and the bot
              split hands it should not have -- which cost 1.35 points
              where splitting should gain about 0.5. */
           double d=dblEV(h,a,u); if(d>b)b=d; }
    per+=pr[r]*b; } return 2.0*per; }
enum { ST,HIT,DBL,SPL };
static int decide(int h,int a,int u,int pair,int pr_rank,int canD,int canP){
  int t=total_of(h,a); double best=standEV(t,u); int act=ST;
  if(t<21){ double x=hitEV(h,a,u); if(x>best){best=x;act=HIT;} }
  if(canD){ double d=dblEV(h,a,u); if(d>best){best=d;act=DBL;} }
  if(pair&&canP){ double p=splEV(pr_rank,u); if(p>best){best=p;act=SPL;} }
  return act; }

/* ---------- the real shoe ---------- */
#define NC 78
static int shoe[NC], pos;
static uint64_t rs=88172645463325252ULL;
static uint32_t rnd(void){ rs^=rs<<13; rs^=rs>>7; rs^=rs<<17; return (uint32_t)(rs>>32); }
static void reshuffle(void){ int k=0;
  for(int r=0;r<13;r++) for(int s=0;s<6;s++) shoe[k++] = (r<9)?r:TEN;
  for(int i=NC-1;i>0;i--){int j=rnd()%(i+1),t=shoe[i];shoe[i]=shoe[j];shoe[j]=t;} pos=0; }
static int draw(void){ if(pos>=NC) reshuffle(); return shoe[pos++]; }

/* one round; returns net units, and adds what was staked to *staked */
static int ALLOW_D=1, ALLOW_P=1;
static double round_(int marked, double *staked) {
  if (NC - pos < NC/5) reshuffle();          /* 20% remaining */
  int ph[2]={0,0}, pa[2]={0,0}, nh=1; double bet[2]={1,1};
  int c1=draw(), c2=draw(), up=draw(), hole=draw();
  ph[0]=add[c1]+add[c2]; pa[0]=(c1==0)||(c2==0);
  int pairRank = (c1==c2) ? c1 : -1;
  int dh=add[up]+add[hole], da=(up==0)||(hole==0);
  int pBJ = total_of(ph[0],pa[0])==21, dBJ = total_of(dh,da)==21;
  *staked += 1;
  if (dBJ) return pBJ ? 0 : -1;              /* peek: settles at once */
  if (pBJ) return 1.5;                       /* 3:2 */

  for (int i=0;i<nh;i++) {
    int first=1;
    while (1) {
      int t=total_of(ph[i],pa[i]);
      if (t>21) break;
      int act;
      if (marked) {
        int isPair = first && nh==1 && pairRank>=0;
        act = decide(ph[i],pa[i],up,isPair&&ALLOW_P,pairRank<0?0:pairRank,first&&ALLOW_D,nh==1);
      } else {
        act = (t>=17) ? ST : HIT;             /* by feel: no split, no double */
      }
      if (act==ST) break;
      if (act==DBL) { bet[i]*=2; *staked+=1; int c=draw(); ph[i]+=add[c]; pa[i]=pa[i]||(c==0); break; }
      if (act==SPL) {
        nh=2; ph[1]=add[pairRank]; pa[1]=(pairRank==0); bet[1]=1; *staked+=1;
        ph[0]=add[pairRank]; pa[0]=(pairRank==0);
        int a=draw(), b=draw();
        ph[0]+=add[a]; pa[0]=pa[0]||(a==0);
        ph[1]+=add[b]; pa[1]=pa[1]||(b==0);
        if (pairRank==0) { i=nh; break; }     /* one card to split aces */
        first=1; pairRank=-1; continue;
      }
      int c=draw(); ph[i]+=add[c]; pa[i]=pa[i]||(c==0); first=0;
    }
  }
  while (total_of(dh,da) < 17) { int c=draw(); dh+=add[c]; da=da||(c==0); }
  int dt=total_of(dh,da);
  double net=0;
  for (int i=0;i<nh;i++) {
    int t=total_of(ph[i],pa[i]);
    if (t>21) net -= bet[i];
    else if (dt>21 || t>dt) net += bet[i];
    else if (t<dt) net -= bet[i];
  }
  return net;
}

int main(int argc,char**argv){
  for(int r=0;r<10;r++) pr[r]=(r==TEN)?4.0/13.0:1.0/13.0;
  for(int u=0;u<10;u++){ double o[6]={0,0,0,0,0,0}; ddFor(u,o); memcpy(dd[u],o,sizeof o); }
  memset(hh,0,sizeof hh);
  long N = (argc>1)? atol(argv[1]) : 100000000L;
  printf("\nTHE RETURN, measured on the real 78-card shoe\n");
  printf("  %ld rounds each, reshuffled at 20%% remaining\n\n", N);
  struct { int m,d,p; const char *n; } runs[] = {
    {1,1,1,"following the marked play"},
    {0,0,0,"going by feel"},
    {1,0,0,"  (hit and stand only)"},
    {1,1,0,"  (doubling, no splitting)"},
  };
  for (unsigned k=0;k<sizeof runs/sizeof*runs;k++) {
    ALLOW_D=runs[k].d; ALLOW_P=runs[k].p;
    rs=88172645463325252ULL; reshuffle();
    double net=0, staked=0;
    for (long i=0;i<N;i++) net += round_(runs[k].m,&staked);
    printf("  %-30s %8.3f%%   (house edge %+6.3f%%)\n",
      runs[k].n, 100.0*(staked+net)/staked, -100.0*net/staked);
  }
  printf("\n  The lower two are diagnostics, not things a player can choose.\n");
  return 0;
}
