// Offline daylight probes. Grid axes and packing match Daylight.ts.
#include <cmath>
#include <algorithm>
#include <iostream>
#include <vector>
#include <fstream>
using namespace std;
constexpr int W=120,H=33,D=120,N=W*H*D;
int idx(int x,int y,int z){return (z*H+y)*W+x;}
struct Cell {float e=0,x=0,y=0,z=0;};
unsigned char solid[N];
Cell probes[N],scratch[N];
struct Sample {float x,y,z;};
int main(int argc,char**argv){
  float x0,x1,y0,y1,z0,z1;
  int albedo;
  while(cin>>x0>>x1>>y0>>y1>>z0>>z1>>albedo){
    int l=round(x0*10+60),r=max(l+1,(int)round(x1*10+60));
    int a=round(z0*10+60),b=max(a+1,(int)round(z1*10+60));
    for(int z=max(0,a);z<min(D,b);z++)for(int y=max(0,(int)round(y0*10));y<min(H,(int)round(y1*10));y++)
      for(int x=max(0,l);x<min(W,r);x++)solid[idx(x,y,z)]=albedo;
  }
  const int count=192;
  Sample rays[count];
  for(int i=0;i<count;i++){
    float y=(i+.5f)*2/count-1,r=sqrt(1-y*y);
    rays[i]={r*cosf(i*2.399963f),y,r*sinf(i*2.399963f)};
  }
  // Radiance from unobstructed sky, then two diffuse reflections.
  for(int pass=0;pass<3;pass++){
    #pragma omp parallel for schedule(dynamic)
    for(int z=0;z<D;z++)for(int y=0;y<H;y++)for(int x=0;x<W;x++){
      int p=idx(x,y,z);
      if(solid[p])continue;
      Cell c;
      for(auto d:rays){
        float step=.92f/max({abs(d.x),abs(d.y),abs(d.z)});
        float dx=d.x*step,dy=d.y*step,dz=d.z*step;
        float u=x+.5f,v=y+.5f,w=z+.5f;
        int prev=p;
        float light=0;
        for(;;){
          u+=dx;v+=dy;w+=dz;
          if(u<0||w<0||u>=W||w>=D){
            light=d.y>0 ? 1.f+.5f*d.y : .38f;break;
          }
          if(v<0||v>=H){
            light=probes[prev].e*(v<0?.44f:.82f);break;
          }
          int q=idx(int(u),int(v),int(w));
          if(solid[q]){
            if(solid[q]==255) light=d.y>0 ? 1.f+.5f*d.y : .38f;
            else light=probes[prev].e*solid[q]*.01f;
            break;
          }
          prev=q;
        }
        c.e+=light;c.x+=light*d.x;c.y+=light*d.y;c.z+=light*d.z;
      }
      scratch[p]={c.e/count,c.x/count,c.y/count,c.z/count};
    }
    copy(scratch,scratch+N,probes);
  }
  // Extend into solids for trilinear filtering on surface boundaries.
  for(int pass=0;pass<3;pass++){
    for(int z=1;z<D-1;z++)for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){
      int p=idx(x,y,z);
      if(!solid[p] || probes[p].e>0)continue;
      for(int k:{-1,1,-W,W,-W*H,W*H})if(probes[p+k].e>scratch[p].e)scratch[p]=probes[p+k];
    }
    copy(scratch,scratch+N,probes);
  }
  ofstream out(argv[1],ios::binary);
  for(auto c:probes){
    for(float v:{sqrtf(c.e),.5f+c.x,.5f+c.y,.5f+c.z})out.put(char(clamp(roundf(v*255),0.f,255.f)));
  }
}
