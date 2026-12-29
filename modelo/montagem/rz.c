
#include <math.h>
void rz(const float*T,int n,int W,int H,float*z,float*o){for(int t=0;t<n;t++){const float*a=T+t*18,*b=a+6,*c=a+12;float A=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(A)<1e-9f)continue;
int x0=floorf(fminf(a[0],fminf(b[0],c[0]))),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=floorf(fminf(a[1],fminf(b[1],c[1]))),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=W)x1=W-1;if(y1>=H)y1=H-1;
for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;float u=((b[0]-px)*(c[1]-py)-(c[0]-px)*(b[1]-py))/A,v=((c[0]-px)*(a[1]-py)-(a[0]-px)*(c[1]-py))/A,w=1-u-v;if(u<-1e-4f||v<-1e-4f||w<-1e-4f)continue;float d=u*a[2]+v*b[2]+w*c[2];int i=y*W+x;if(d<=z[i])continue;z[i]=d;for(int k=0;k<3;k++)o[i*4+k]=u*a[3+k]+v*b[3+k]+w*c[3+k];o[i*4+3]=1;}}}
