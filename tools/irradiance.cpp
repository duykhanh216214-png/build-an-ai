// Embree 4 C ABI. Uniform disk samples projected onto the surface hemisphere.
#include <algorithm>
#include <cmath>
#include <fstream>
#include <vector>
using namespace std;
struct P{float x,y,z;
 P operator+(P v)const{return {x+v.x,y+v.y,z+v.z};}
 P operator*(float a)const{return {x*a,y*a,z*a};}
};
struct alignas(16) Ray{P o;float near;P d;float time,far;unsigned mask,id,flags;};
extern "C" {
 void* rtcNewDevice(const char*);void* rtcNewScene(void*);void* rtcNewGeometry(void*,unsigned);
 void* rtcSetNewGeometryBuffer(void*,unsigned,unsigned,unsigned,size_t,size_t);
 void rtcCommitGeometry(void*);unsigned rtcAttachGeometry(void*,void*);void rtcCommitScene(void*);
 void rtcOccluded1(void*,Ray*,void*);
}
void* scene;
void render(string name,int w,int h,P center,P u,P v,P n){
 vector<unsigned char> pixels(w*h);
 const int count=96;
 P dirs[count];
 for(int i=0;i<count;i++){float r=sqrt((i+.5)/count),a=i*2.399963;
 dirs[i]={r*cos(a),r*sin(a),sqrt(1-r*r)};}
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
 P p=center+u*((i+.5f)/w-.5f)+v*((j+.5f)/h-.5f)+n*.003f;
 float occ=0;
 for(int k=0;k<count;k++){
 P s=dirs[k],d=n.y?P{s.x,s.z,s.y}:n.x?P{s.z*n.x,s.y,s.x}:P{s.x,s.y,s.z*n.z};
 Ray ray={p,.0005f,d,0,.065f+.94f*float((k*37)%count)/count,~0u,0,0};
 rtcOccluded1(scene,&ray,nullptr);if(ray.far<0)occ++;
 }
 pixels[j*w+i]=clamp(int(255*exp(-1.95*occ/count)),0,255);
 }
 ofstream out("/tmp/"+name+".pgm",ios::binary);out<<"P5\n"<<w<<" "<<h<<"\n255\n";out.write((char*)pixels.data(),pixels.size());
}
int main(){
 ifstream in("/tmp/workshop.tri",ios::binary|ios::ate);int bytes=in.tellg();in.seekg(0);
 auto device=rtcNewDevice(nullptr);scene=rtcNewScene(device);auto geo=rtcNewGeometry(device,0);
 auto pts=rtcSetNewGeometryBuffer(geo,1,0,0x9003,12,bytes/12);
 auto indices=(unsigned*)rtcSetNewGeometryBuffer(geo,0,0,0x5003,12,bytes/36);
 in.read((char*)pts,bytes);for(int i=0;i<bytes/12;i++)indices[i]=i;
 rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcCommitScene(scene);
 render("slab",768,768,{0,0,0},{8,0,0},{0,0,8},{0,1,0});
 render("table",768,256,{-1.34,.95,-3.39},{3.34,0,0},{0,0,1.11},{0,1,0});
 render("peg",768,384,{-1.34,1.83,-3.89},{3.244,0,0},{0,-1.566,0},{0,0,1});
 render("north",512,256,{0,1.9,-4},{8,0,0},{0,-3.8,0},{0,0,1});
 render("west",512,256,{-4,1.9,0},{0,0,-8},{0,-3.8,0},{1,0,0});
 render("east",512,256,{4,1.9,0},{0,0,8},{0,-3.8,0},{-1,0,0});
 render("south",512,256,{0,1.9,4},{-8,0,0},{0,-3.8,0},{0,0,-1});
}
