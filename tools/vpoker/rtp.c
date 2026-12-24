#include <stdio.h>
#include <stdlib.h>
#include <string.h>
// card = rank*4+suit, rank 0=2 .. 12=A. cats: 0 none 1 jacks 2 twopair 3 trips 4 straight 5 flush 6 full 7 quads 8 sf 9 royal
static int PAY[10]={0,1,2,3,4,6,9,25,50,800};
static inline int cat(const int*c){int m=0,x=0;for(int i=0;i<5;i++){int b=1<<(c[i]>>2);m|=b;x^=b;}
 int n=__builtin_popcount(m);
 if(n==5){int f=1;for(int i=1;i<5;i++)f&=((c[i]&3)==(c[0]&3));int low=m&-m;int st=(m==low*31)||m==0x100F;
  if(f&&st)return m==0x1F00?9:8;if(f)return 5;if(st)return 4;return 0;}
 if(n==4)return (m&~x)>=(1<<9)?1:0;
 if(n==3)return __builtin_popcount(x)==1?2:3;
 int k=0;for(int i=0;i<5;i++)k+=(c[i]>>2)==(c[0]>>2);return (k==1||k==4)?7:6;}
static int C[53][6];
static int idx(const int*c,int n){int r=0;for(int i=0;i<n;i++)r+=C[c[i]][i+1];return r;} // ascending
static int *W[6];
int main(){for(int i=0;i<53;i++){C[i][0]=1;for(int j=1;j<6;j++)C[i][j]=i?C[i-1][j-1]+C[i-1][j]:0;}
 for(int n=0;n<6;n++)W[n]=calloc((size_t)C[52][n]*10,4);
 int c[5];
 #define EACH for(c[0]=0;c[0]<52;c[0]++)for(c[1]=c[0]+1;c[1]<52;c[1]++)for(c[2]=c[1]+1;c[2]<52;c[2]++)for(c[3]=c[2]+1;c[3]<52;c[3]++)for(c[4]=c[3]+1;c[4]<52;c[4]++)
 EACH{int k=cat(c);for(int h=0;h<32;h++){int s[5],n=0;for(int i=0;i<5;i++)if(h>>i&1)s[n++]=c[i];W[n][idx(s,n)*10+k]++;}}
 double den[6]={1533939,178365,16215,1081,47,1};
 double opt=0,simp=0;double cats[10]={0};long none=0;
 EACH{int id[32],nn[32];for(int h=0;h<32;h++){int s[5],n=0;for(int i=0;i<5;i++)if(h>>i&1)s[n++]=c[i];nn[h]=n;id[h]=idx(s,n)*10;}
  double ev[32];static double q[32][10];int best=0;
  for(int h=0;h<32;h++){int d=31^h;long w[10]={0};for(int t=d;;t=(t-1)&d){int*a=W[nn[h|t]]+id[h|t];int sg=__builtin_popcount(t)&1?-1:1;for(int k=1;k<10;k++)w[k]+=sg*a[k];if(!t)break;}
   double e=0;for(int k=1;k<10;k++){q[h][k]=w[k]/den[nn[h]];e+=q[h][k]*PAY[k];}ev[h]=e;if(e>ev[best]+1e-12)best=h;}
  // simple: keep what pays or pairs, else four of a suit, else high cards
  opt+=ev[best];none+=best==0;for(int k=1;k<10;k++)cats[k]+=q[best][k];
  int k=cat(c),h=0;if(k>=4)h=31;else{int cnt[13]={0},su[4]={0};for(int i=0;i<5;i++)cnt[c[i]>>2]++,su[c[i]&3]++;
   for(int i=0;i<5;i++)if(cnt[c[i]>>2]>1)h|=1<<i;
   if(!h)for(int s=0;s<4;s++)if(su[s]==4)for(int i=0;i<5;i++)if((c[i]&3)==s)h|=1<<i;
   if(!h)for(int i=0;i<5;i++)if((c[i]>>2)>=9)h|=1<<i;}
  simp+=ev[h];}
 double N=2598960;printf("optimal %.4f%% simple %.4f%% discard-all %.2f%%\n",opt/N*100,simp/N*100,none/N*100);
 double hit=0;for(int k=1;k<10;k++){hit+=cats[k]/N;printf("cat %d 1 in %.1f\n",k,N/cats[k]);}printf("pays %.2f%% ahead %.2f%%\n",hit*100,(hit-cats[1]/N)*100);}
