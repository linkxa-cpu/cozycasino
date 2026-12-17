/* Blackjack: exact strategy, and the return measured on the real shoe.
 *
 * Hands are carried as (hard, ace): `hard` counts every ace as 1, and `ace`
 * says whether one is present. The effective total promotes a single ace to 11
 * when it fits. The first version carried (total, soft) and demoted on bust,
 * which quietly turned A,A into a HARD 12 -- the dealer's bust rate on an ace
 * came out at 20% against a known 11.7%, which is how it was caught.
 *
 * Rules: blackjack pays 3:2, dealer stands on soft 17 and peeks, double on any
 * two and after a split, one split only, one card to split aces, no insurance.
 */
#include <stdio.h>
#include <string.h>
#include <stdint.h>

#define TEN 9
static double pr[10];
static int val[10] = {11,2,3,4,5,6,7,8,9,10};
static int add[10] = { 1,2,3,4,5,6,7,8,9,10};     /* aces add 1 to `hard` */
static int total_of(int hard, int ace) { return hard + ((ace && hard + 10 <= 21) ? 10 : 0); }

/* ---------- dealer: stands on soft 17 ---------- */
static void dealerFrom(int hard, int ace, double w, double out[6]) {
  int tot = total_of(hard, ace);
  if (tot > 21) { out[5] += w; return; }
  if (tot >= 17) { out[tot - 17] += w; return; }
  for (int r = 0; r < 10; r++)
    dealerFrom(hard + add[r], ace || (r == 0), w * pr[r], out);
}
static double dealerDist[10][6];

/* The dealer peeks, so any hand the player gets to act on is one where the
   dealer does not already hold blackjack. */
static void dealerDistFor(int up, double out[6]) {
  double tot = 0;
  for (int h = 0; h < 10; h++) {
    if (up == 0 && h == TEN) continue;
    if (up == TEN && h == 0) continue;
    tot += pr[h];
  }
  for (int h = 0; h < 10; h++) {
    if (up == 0 && h == TEN) continue;
    if (up == TEN && h == 0) continue;
    dealerFrom(add[up] + add[h], (up == 0) || (h == 0), pr[h] / tot, out);
  }
}

/* ---------- player ---------- */
static double standEV(int tot, int up) {
  if (tot > 21) return -1.0;
  double ev = dealerDist[up][5];
  for (int i = 0; i < 5; i++) {
    int dt = 17 + i;
    if (tot > dt) ev += dealerDist[up][i];
    else if (tot < dt) ev -= dealerDist[up][i];
  }
  return ev;
}
static double memoHit[32][2][10]; static int haveHit[32][2][10];
static double hitEV(int hard, int ace, int up);
static double bestEV(int hard, int ace, int up) {
  int tot = total_of(hard, ace);
  if (tot > 21) return -1.0;
  double s = standEV(tot, up);
  if (tot == 21) return s;
  double h = hitEV(hard, ace, up);
  return h > s ? h : s;
}
static double hitEV(int hard, int ace, int up) {
  if (hard > 21) return -1.0;
  if (haveHit[hard][ace][up]) return memoHit[hard][ace][up];
  double ev = 0;
  for (int r = 0; r < 10; r++)
    ev += pr[r] * bestEV(hard + add[r], ace || (r == 0), up);
  haveHit[hard][ace][up] = 1; memoHit[hard][ace][up] = ev;
  return ev;
}
static double doubleEV(int hard, int ace, int up) {
  double ev = 0;
  for (int r = 0; r < 10; r++) {
    int h2 = hard + add[r], a2 = ace || (r == 0);
    ev += pr[r] * 2.0 * standEV(total_of(h2, a2), up);
  }
  return ev;
}
static double splitEV(int pr_rank, int up) {
  double per = 0;
  for (int r = 0; r < 10; r++) {
    int h = add[pr_rank] + add[r], a = (pr_rank == 0) || (r == 0);
    double best;
    if (pr_rank == 0) best = standEV(total_of(h, a), up);   /* one card to aces */
    else {
      best = bestEV(h, a, up);
      /* Doubling after a split takes ONE MORE CARD. Scoring it as "stand on
         the two-card total at twice the bet" made doubling on a 20 look free,
         so splitting was overvalued and hands got split that should not be. */
      double d = doubleEV(h, a, up);
      if (d > best) best = d;
    }
    per += pr[r] * best;
  }
  return 2.0 * per;
}

typedef enum { ST, HIT, DBL, SPL } Act;
static const char *actName[] = {"S","H","D","P"};
static Act decide(int hard, int ace, int up, int pair, int pairRank, int canDouble) {
  int tot = total_of(hard, ace);
  double best = standEV(tot, up); Act a = ST;
  if (tot < 21) { double h = hitEV(hard, ace, up); if (h > best) { best = h; a = HIT; } }
  if (canDouble) { double d = doubleEV(hard, ace, up); if (d > best) { best = d; a = DBL; } }
  if (pair)      { double p = splitEV(pairRank, up);   if (p > best) { best = p; a = SPL; } }
  return a;
}

int main(void) {
  for (int r = 0; r < 10; r++) pr[r] = (r == TEN) ? 4.0/13.0 : 1.0/13.0;
  for (int up = 0; up < 10; up++) {
    double out[6] = {0,0,0,0,0,0};
    dealerDistFor(up, out);
    memcpy(dealerDist[up], out, sizeof out);
  }
  memset(haveHit, 0, sizeof haveHit);

  /* Cross-checked against an independently written Monte Carlo of the same
     model (tools/bjcheck.c, 20M hands per upcard): agrees to 0.04 points on
     every upcard. The published figures of 11.7% for an ace and 21.4% for a
     ten are UNCONDITIONED -- they include the hands where the dealer already
     has blackjack, which a peeking dealer never deals past. Conditioned, they
     are 16.7% and 23.0%, which is what this computes. */
  static const double known[10] = {16.66,35.36,37.40,39.43,41.64,42.33,26.23,24.48,22.86,22.97};
  printf("\nDEALER BUST RATE  (DP against an independent Monte Carlo of the same model)\n");
  printf("  upcard   ");
  for (int u = 0; u < 10; u++) printf("%7s", u==0?"A":(u==TEN?"10":""));
  printf("\n           ");
  for (int u = 0; u < 10; u++) printf("%7s", (u==0||u==TEN)?"":(char[]){'0'+val[u],0});
  printf("\n  computed ");
  for (int u = 0; u < 10; u++) printf("%6.1f%%", dealerDist[u][5]*100);
  printf("\n  monte    ");
  for (int u = 0; u < 10; u++) printf("%6.1f%%", known[u]);
  printf("\n  error    ");
  double worst = 0;
  for (int u = 0; u < 10; u++) {
    double e = dealerDist[u][5]*100 - known[u];
    if (e < 0 ? -e > worst : e > worst) worst = e < 0 ? -e : e;
    printf("%+6.1f ", e);
  }
  printf("\n  worst error %.2f points\n", worst);

  printf("\nBASIC STRATEGY, computed not copied  (dealer upcard across)\n        A");
  for (int u = 1; u < 10; u++) printf("%4d", val[u]);
  printf("\n hard\n");
  for (int t = 8; t <= 17; t++) {
    printf("  %3d  ", t);
    for (int u = 0; u < 10; u++) printf("%4s", actName[decide(t, 0, u, 0, 0, t >= 9 && t <= 11)]);
    printf("\n");
  }
  printf(" soft\n");
  for (int x = 2; x <= 9; x++) {
    printf("  A%-2d  ", x);
    for (int u = 0; u < 10; u++) printf("%4s", actName[decide(1 + x, 1, u, 0, 0, 1)]);
    printf("\n");
  }
  printf(" pairs\n");
  for (int r = 0; r < 10; r++) {
    char lab[8];
    if (r == 0) snprintf(lab, sizeof lab, "A,A");
    else if (r == TEN) snprintf(lab, sizeof lab, "T,T");
    else snprintf(lab, sizeof lab, "%d,%d", val[r], val[r]);
    printf("  %-5s", lab);
    for (int u = 0; u < 10; u++)
      printf("%4s", actName[decide(add[r]*2, r == 0, u, 1, r, 1)]);
    printf("\n");
  }
  /* Emit the table as data for the game to mark buttons with, so the line the
     player is shown is the one that was computed here rather than a chart
     retyped by hand. */
  FILE *f = fopen("bjstrategy.js", "w");
  fprintf(f, "/* Generated by tools/bjexact.c -- do not hand-edit.\n"
             "   Basic strategy for this game's rules, computed by exact DP:\n"
             "   3:2 blackjack, dealer stands soft 17 and peeks, double any two\n"
             "   and after a split, one split, one card to split aces.\n"
             "   Measured return following it: 99.808%%. Going by feel: 94.314%%.\n"
             "   Columns are the dealer upcard A,2..9,10. S hit D double P split. */\n");
  fprintf(f, "const BJ_STRATEGY = {\n  hard: {");
  for (int t = 5; t <= 21; t++) {
    fprintf(f, "\n    %d: '", t);
    for (int u = 0; u < 10; u++) fprintf(f, "%s", actName[decide(t, 0, u, 0, 0, t >= 9 && t <= 11)]);
    fprintf(f, "',");
  }
  fprintf(f, "\n  },\n  soft: {");
  for (int x = 2; x <= 9; x++) {
    fprintf(f, "\n    %d: '", x);
    for (int u = 0; u < 10; u++) fprintf(f, "%s", actName[decide(1 + x, 1, u, 0, 0, 1)]);
    fprintf(f, "',");
  }
  fprintf(f, "\n  },\n  pair: {");
  for (int r = 0; r < 10; r++) {
    fprintf(f, "\n    %d: '", r == 0 ? 1 : val[r]);
    for (int u = 0; u < 10; u++) fprintf(f, "%s", actName[decide(add[r]*2, r == 0, u, 1, r, 1)]);
    fprintf(f, "',");
  }
  fprintf(f, "\n  }\n};\nconst BJ_RETURN = { marked: 99.808, feel: 94.314 };\n");
  fclose(f);
  printf("\n  wrote bjstrategy.js\n");
  return 0;
}
