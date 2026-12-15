/* Exact return for each bingo mode. Not simulated: every one of the 2^24
   patterns of marked card numbers, each weighted by its true probability
   C(51, B-k)/C(75, B) -- the card's 24 numbers are 24 distinct numbers out of
#include <math.h>
   75, so the column structure does not enter. The free centre is always
   marked, so four of the twelve lines need only four marks. */
#include <stdio.h>
#include <string.h>

int main(void) {
  /* 25 cells, index = col*5 + row; cell 12 is the free centre.
     Map the other 24 cells onto bits 0..23. */
  int bit[25]; int nb = 0;
  for (int i = 0; i < 25; i++) bit[i] = (i == 12) ? -1 : nb++;

  unsigned int line[12]; int nl = 0;
  for (int r = 0; r < 5; r++) { unsigned m = 0;
    for (int c = 0; c < 5; c++) { int i = c*5+r; if (bit[i] >= 0) m |= 1u << bit[i]; }
    line[nl++] = m; }
  for (int c = 0; c < 5; c++) { unsigned m = 0;
    for (int r = 0; r < 5; r++) { int i = c*5+r; if (bit[i] >= 0) m |= 1u << bit[i]; }
    line[nl++] = m; }
  { unsigned m = 0; for (int i = 0; i < 5; i++) { int j = i*5+i; if (bit[j] >= 0) m |= 1u << bit[j]; } line[nl++] = m; }
  { unsigned m = 0; for (int i = 0; i < 5; i++) { int j = i*5+(4-i); if (bit[j] >= 0) m |= 1u << bit[j]; } line[nl++] = m; }

  /* pay tables, in multiples of the buy-in, indexed by lines completed */
  const int BALLS[3] = { 30, 40, 50 };
  double pay[3][13]; memset(pay, 0, sizeof pay);
  pay[0][1]=4;  pay[0][2]=25; pay[0][3]=184;
  for (int n=4;n<=12;n++) pay[0][n]=184;
  pay[1][1]=1;  pay[1][2]=3;  pay[1][3]=8; pay[1][4]=21; pay[1][5]=56; pay[1][6]=152;
  for (int n=7;n<=12;n++) pay[1][n]=152;
  pay[2][2]=1;  pay[2][3]=1;  pay[2][4]=1; pay[2][5]=6;  pay[2][6]=16;  pay[2][7]=48;
  for (int n=8;n<=12;n++) pay[2][n]=48;

  /* probability that exactly k of the card's 24 numbers are drawn, by mode:
     w[k] = C(51, B-k)/C(75, B), the weight of ONE such pattern */
  double w[3][25];
  for (int m = 0; m < 3; m++) {
    int B = BALLS[m];
    for (int k = 0; k <= 24; k++) {
      /* log C(51, B-k) - log C(75, B) by ratios, to stay in range */
      int need = B - k;
      if (need < 0 || need > 51) { w[m][k] = 0; continue; }
      double lg = 0;
      for (int i = 0; i < need; i++) lg += log((double)(51 - i)) - log((double)(i + 1));
      for (int i = 0; i < B;    i++) lg -= log((double)(75 - i)) - log((double)(i + 1));
      w[m][k] = exp(lg);
    }
  }

  double tot[3] = {0,0,0}, hit[3] = {0,0,0}, chk[3] = {0,0,0};
  double lines_hist[3][13]; memset(lines_hist, 0, sizeof lines_hist);
  for (unsigned s = 0; s < (1u << 24); s++) {
    int n = 0;
    for (int l = 0; l < 12; l++) if ((s & line[l]) == line[l]) n++;
    int k = __builtin_popcount(s);
    for (int m = 0; m < 3; m++) {
      double p = w[m][k];
      chk[m] += p;
      tot[m] += p * pay[m][n];
      lines_hist[m][n] += p;
      if (pay[m][n] > 0) hit[m] += p;
    }
  }
  for (int m = 0; m < 3; m++)
    printf("%2d balls: return %7.4f%%   pays on %6.3f%% of cards   (probabilities sum to %.6f)\n",
           BALLS[m], tot[m]*100, hit[m]*100, chk[m]);
  printf("\nlines completed, by mode (%% of cards):\n");
  for (int m = 0; m < 3; m++) {
    printf("%2d balls:", BALLS[m]);
    for (int n = 0; n <= 8; n++) printf(" %d:%.2f", n, lines_hist[m][n]*100);
    printf("\n");
  }
  return 0;
}
