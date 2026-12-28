#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec2 attr;
uniform vec3 eye;
uniform mat4 view;
uniform vec2 scale;
uniform float time;
out vec3 world;
out vec3 flow;
out vec3 barkNormal;
uniform sampler2D field;
out float tint;
out vec2 leafUV;
out vec3 sunCoord;
flat out int type;
void main(){
 world=point;
 type=int(attr.x);
 tint=attr.y;
 leafUV=vec2(0.);
 if(type>=170){
  int code=type-170;
  leafUV=(vec2(3.)+vec2(.02+.96*float(code%2),.028+.40*float(code/2)))*.25;
  type=5;
 }else if(type>=10){
  int tile=(type-10)%16;
  int code=(type-10)/16;
  leafUV=(vec2(tile%4,tile/4)+.012+.488*vec2(code%3,code/3))*.25;
  type=4;
 }
 // Approximate travel time along the channel. Compress distances over the
 // steep lips to accelerate the surface, then spread them in the pools.
 flow=vec3(0.);
 barkNormal=vec3(0.);
 if(type==3){
  // See Mesh.segment. Interpolate the unit circle across the closing
  // facet so the longitudinal wood grain has no wrap seam.
  int bits=int(fract(attr.x)*2097152.);
  int code=int(attr.y);
  barkNormal=vec3((bits>>16)&31,(bits>>11)&31,(bits>>6)&31)/15.5-1.;
  float angle=float(bits&63)*.09817477;
  float radius=float((code>>13)&31)/64.;
  flow=vec3(radius*vec2(cos(angle),sin(angle)),float(code&8191)/256.);
  tint=float(code>>18)/63.;
 }
 if(type==7){
  float azimuth=13.*fract(attr.x);
  flow=vec3(cos(azimuth),sin(azimuth),-.11);
 }
 if(type==0){
  float y=point.y;
  float bend=-1.47+4.42*smoothstep(4.65,14.65,y)-2.4*smoothstep(16.,26.,y);
  float offset=point.x-bend;
  float drop1=smoothstep(8.63,10.82,y),drop2=smoothstep(13.87,15.65,y);
  float travel=y-.84*drop1-.68*drop2;
  float surge=exp(-pow(abs(y-8.86)*1.23,2.))+exp(-pow(abs(y-14.04)*1.56,2.));
  flow=vec3(offset,travel,surge);
  vec2 p=vec2(offset*.34,travel*.28+time*.33);
  float swell=textureLod(field,p,0.).r-.5;
  float chop=textureLod(field,p*vec2(2.53,2.15)+time*vec2(.072,.124),0.).r-.5;
  world.z+=(.045+.117*attr.y+.092*surge)*(swell+.37*chop);
  world.y+=surge*.077*chop;
 }
 if(type==6){
  float phase=fract(time*(1.42+.45*tint)+tint*8.);
  world.z+=(.16+.33*tint)*4.*phase*(1.-phase)-.06;
  world.x+=phase*sin(47.*tint)*.16;
  world.y-=phase*(.28+.23*tint);
 }
 vec2 l=(world.xy+world.z*vec2(.55,.27)-vec2(2.,10.))/13.;
 vec3 projected=vec3(l,(9.-world.z)/14.);
 sunCoord=projected*.5+.5;
#ifdef SHADOW
 gl_Position=vec4(projected,1.);
#else
 vec3 p=(world-eye)*mat3(view);
 gl_Position=vec4(p.xy*scale,p.z*1.003-0.2003,p.z);
#endif
}
