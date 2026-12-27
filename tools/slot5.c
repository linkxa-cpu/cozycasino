/* The five-reel slot, measured. The same rules as slotTurn/slotPlay in slot.js.
     gcc -O3 -march=native tools/slot5.c -o /tmp/slot5 -lm && /tmp/slot5 300000000 0 3
   The third number is the seed. 26 December 2026: 99.40, 99.26 and 99.29% over 100
   million each, standard error .05. Change SLOT_BAG, SLOT_PAYS or the free spins in cfg.js
   and this table has to change with them, and the figures in cfg.js after it. */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
static uint64_t s; static inline double R(){s^=s<<13;s^=s>>7;s^=s<<17;return (s>>11)*(1.0/9007199254740992.0);}
static double C[9];static double P[8][6];static int bombs,tum;
static inline int draw(){double r=R();int i=0;while(r>=C[i])i++;return i;}
static double spin(int*m,int cap){int g[5][3];for(int r=0;r<5;r++)for(int k=0;k<3;k++)g[r][k]=draw();double tot=0;bombs=0;tum=0;
 for(;;){double w=0;int kill[8]={0};int any=0;for(int k=0;k<3;k++){int q=g[0][k];if(q==8||kill[q])continue;int len=1;for(int r=1;r<5;r++){if(g[r][0]==q||g[r][1]==q||g[r][2]==q)len++;else break;}if(len>=3){w+=P[q][len];kill[q]=len;any=1;}}
  if(!any)break;tot+=w**m;tum++;if(*m<cap)++*m;
  for(int r=0;r<5;r++){int o=2;for(int k=2;k>=0;k--){int q=g[r][k];if(q<8&&kill[q]>r)continue;g[r][o--]=q;}while(o>=0)g[r][o--]=draw();}}
 for(int r=0;r<5;r++)for(int k=0;k<3;k++)bombs+=g[r][k]==8;return tot;}
int cmp(const void*a,const void*b){double d=*(double*)a-*(double*)b;return d<0?-1:d>0;}
static double fv[4000000];
int main(int c,char**v){long N=atol(v[1]);int only=c>2?atoi(v[2]):-1;s=88172645463325252ull*(c>3?atoi(v[3]):1);
 struct{double w[9];double p[8][3];int fs,start,more;double floor;}T[]={ {{26,26,26,26,26,26,20,14,5},{{1,1.5,2},{1,1.5,2},{1,1.5,2},{1,1.5,2},{1.5,2,3},{1.5,2,3},{1.5,3,8},{2,8,75}},10,3,5,10}};
 for(int q=0;q<1;q++){if(only>=0&&q!=only)continue;double t=0,a=0;for(int i=0;i<9;i++)t+=T[q].w[i];for(int i=0;i<9;i++){a+=T[q].w[i]/t;C[i]=a;}C[8]=1.1;for(int i=0;i<8;i++)for(int k=0;k<3;k++)P[i][k+3]=T[q].p[i][k];
 double base=0,feat=0,mx=0,v2=0;long hit=0,ah=0,ev=0,tr=0,b20=0,b100=0,t2=0,nf=0;
 for(long i=0;i<N;i++){int m=1;double w=spin(&m,3);t2+=tum>=2;base+=w;if(bombs>=3){tr++;int left=T[q].fs,mm=T[q].start;double f=0;while(left-->0){f+=spin(&mm,1000);if(bombs>=3)left+=T[q].more;}if(f<T[q].floor)f=T[q].floor;feat+=f;if(nf<4000000)fv[nf++]=f;w+=f;}
  hit+=w>0;ah+=w>1.0001;ev+=w>0&&w<1.0001;b20+=w>=20;b100+=w>=100;v2+=w*w;if(w>mx)mx=w;}
 qsort(fv,nf,8,cmp);double r=(base+feat)/N;
 printf("%d p75 %.0f base %.4f feat %.4f RTP %.4f se %.5f | hit %.2f ahead %.2f even %.2f 2tum 1in%.1f feat 1in%.1f p10 %.0f med %.0f mean %.1f p90 %.0f | 20x 1in%.0f 100x 1in%.0f max %.0f\n",q,fv[nf*3/4],base/N,feat/N,r,__builtin_sqrt((v2/N-r*r)/N),100.*hit/N,100.*ah/N,100.*ev/N,(double)N/t2,(double)N/tr,fv[nf/10],fv[nf/2],feat/tr,fv[nf*9/10],(double)N/b20,(double)N/b100,mx);fflush(stdout);}
}
