#include <math.h>
#include <string.h>
// tris: n*3*(u,v,attr[6]) floats ; out: N*N*6 ; mask N*N
void rast(const float*t,int n,int N,float*out,unsigned char*mask){
 for(int k=0;k<n;k++){const float*p=t+k*24;float x[3],y[3];for(int i=0;i<3;i++){x[i]=p[i*8]*N-.5f;y[i]=(1-p[i*8+1])*N-.5f;}
  float A=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(fabsf(A)<1e-9)continue;
  int x0=floorf(fminf(x[0],fminf(x[1],x[2]))-1),x1=ceilf(fmaxf(x[0],fmaxf(x[1],x[2]))+1),y0=floorf(fminf(y[0],fminf(y[1],y[2]))-1),y1=ceilf(fmaxf(y[0],fmaxf(y[1],y[2]))+1);
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=N)x1=N-1;if(y1>=N)y1=N-1;
  for(int r=y0;r<=y1;r++)for(int c=x0;c<=x1;c++){float w0=((x[1]-c)*(y[2]-r)-(x[2]-c)*(y[1]-r))/A,w1=((x[2]-c)*(y[0]-r)-(x[0]-c)*(y[2]-r))/A,w2=1-w0-w1;
   float m=fminf(w0,fminf(w1,w2));long i=(long)r*N+c;if(m>=-1e-4f||(m>-.35f&&!mask[i])){if(m<0&&mask[i]==2)continue;mask[i]=m>=-1e-4f?2:1;float*o=out+i*6;for(int a=0;a<6;a++)o[a]=w0*p[2+a]+w1*p[10+a]+w2*p[18+a];}}}
}
