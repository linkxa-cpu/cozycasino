// The exact best a player can do against one daily box, by dynamic
// programming over the box's state rather than by sweeping heuristics.
// The state is small -- how many of each prize and how many blanks are left
// -- so this is exact, not a sample.
//
// Stopping ends the day: there is no second box, so the choice at every tab
// is buy or stop, never buy-from-somewhere-else.
#include <stdio.h>
#include <string.h>
#define PRICE 100

static int PAY[3], CNT[3], NTAB;
#define NB 6
#define NC 20
#define ND 51
#define IDX(a,b,c,d) ((((a)*NB+(b))*NC+(c))*ND+(d))
static double V[2*NB*NC*ND], S[2*NB*NC*ND], W[2*NB*NC*ND];
static char seen[2*NB*NC*ND];

static void solve(int a,int b,int c,int d){
  int i = IDX(a,b,c,d);
  if (seen[i]) return;
  seen[i] = 1;
  int remain = a+b+c+d;
  if (!remain) { V[i]=S[i]=W[i]=0; return; }
  // value, stake and winnings if we BUY one tab here
  double ev=0, st=PRICE, wn=0;
  if(a){ solve(a-1,b,c,d); int j=IDX(a-1,b,c,d);
         ev += (double)a/remain*(PAY[0]+V[j]); st += (double)a/remain*S[j]; wn += (double)a/remain*(PAY[0]+W[j]); }
  if(b){ solve(a,b-1,c,d); int j=IDX(a,b-1,c,d);
         ev += (double)b/remain*(PAY[1]+V[j]); st += (double)b/remain*S[j]; wn += (double)b/remain*(PAY[1]+W[j]); }
  if(c){ solve(a,b,c-1,d); int j=IDX(a,b,c-1,d);
         ev += (double)c/remain*(PAY[2]+V[j]); st += (double)c/remain*S[j]; wn += (double)c/remain*(PAY[2]+W[j]); }
  if(d){ solve(a,b,c,d-1); int j=IDX(a,b,c,d-1);
         ev += (double)d/remain*(0+V[j]);      st += (double)d/remain*S[j]; wn += (double)d/remain*(0+W[j]); }
  ev -= PRICE;
  if (ev > 0) { V[i]=ev; S[i]=st; W[i]=wn; }       // buying is worth it
  else        { V[i]=0;  S[i]=0;  W[i]=0;  }       // stop, and the day ends
}

static void run(const char *name, int p0,int p1,int p2, int c0,int c1,int c2, int tabs){
  PAY[0]=p0; PAY[1]=p1; PAY[2]=p2; CNT[0]=c0; CNT[1]=c1; CNT[2]=c2; NTAB=tabs;
  memset(seen,0,sizeof seen);
  int blanks = tabs - c0 - c1 - c2;
  solve(c0,c1,c2,blanks);
  int i = IDX(c0,c1,c2,blanks);
  int pool = c0*p0 + c1*p1 + c2*p2;
  printf("  %-16s %8.2f%% %10.2f%% %9.1f %12.0f\n", name,
         100.0*pool/(tabs*PRICE),                       // whole box
         S[i] > 0 ? 100.0*W[i]/S[i] : 0,                // played perfectly
         S[i]/PRICE,                                    // tabs bought
         W[i]-S[i]);                                    // profit a day
}

int main(void){
  printf("\nTHE EXACT BEST AGAINST ONE DAILY BOX  ($%d a tab, 50 tabs)\n\n", PRICE);
  printf("  %-16s %9s %11s %9s %12s\n", "shape", "whole box", "played well", "tabs", "profit/day");
  run("Few and fat",   2500,500,100, 1,3, 7, 50);
  run("Many and thin", 2500,500,100, 1,1,17, 50);
  run("Top heavy",     2500,500,100, 1,4, 2, 50);
  printf("\n  'played well' is the exact optimum by dynamic programming, not a sample\n");
  printf("  stopping ends the day: there is no second box to move to\n\n");
  return 0;
}
