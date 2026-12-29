#include <math.h>
/* t: n*3*(u,v,z) ; keeps max z */
void zb(const float*t,int n,int W,int H,float*z){
 for(int i=0;i<n;i++){const float*a=t+9*i,*b=a+3,*c=a+6;float x0=fminf(a[0],fminf(b[0],c[0])),x1=fmaxf(a[0],fmaxf(b[0],c[0])),y0=fminf(a[1],fminf(b[1],c[1])),y1=fmaxf(a[1],fmaxf(b[1],c[1]));
  int X0=(int)fmaxf(0,floorf(x0)),X1=(int)fminf(W-1,ceilf(x1)),Y0=(int)fmaxf(0,floorf(y0)),Y1=(int)fminf(H-1,ceilf(y1));
  float d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(fabsf(d)<1e-9f)continue;
  for(int y=Y0;y<=Y1;y++)for(int x=X0;x<=X1;x++){float px=x+.5f,py=y+.5f,l0=((b[1]-c[1])*(px-c[0])+(c[0]-b[0])*(py-c[1]))/d,l1=((c[1]-a[1])*(px-c[0])+(a[0]-c[0])*(py-c[1]))/d,l2=1-l0-l1;
   if(l0<-1e-4f||l1<-1e-4f||l2<-1e-4f)continue;float q=l0*a[2]+l1*b[2]+l2*c[2];if(q>z[y*W+x])z[y*W+x]=q;}}}
