#version 300 es
precision highp float;
layout(location=0) in vec3 seed;
layout(location=1) in vec2 corner;
uniform vec4 burst;
uniform float power,time;
uniform vec3 eye;
uniform mat4 view;
uniform vec2 scale;
out vec2 disc;
out float gleam;
void main(){
 disc=corner;
 float k=fract(seed.x*7.13+seed.y*3.71+seed.z*5.9),a=6.2831853*seed.x;
 gleam=k;
 vec3 p,v;
 float r;
 if(power>0.){
  float t=max(0.,burst.w-.10*seed.y);
  vec2 way=vec2(cos(a),sin(a));
  float out1=power*(.12+.95*seed.y*seed.y),up=power*(.9+2.7*seed.z*(1.-.55*seed.y));
  v=vec3(way*out1,up-7.4*t);
  p=burst.xyz+vec3(way*(.07+.13*k+out1*t),up*t-3.7*t*t);
  r=(.0016+.0068*k*k*k)*sqrt(power)*smoothstep(0.,.02,t);
  if(p.z<burst.z-.02)r=0.;
 }else{
  // Water keeps running off the body after it stands.
  float rate=.55+.35*k,t=fract(time*rate+seed.y*7.);
  p=burst.xyz+vec3((seed.x-.5)*.46,(k-.5)*.26,(seed.z-.62)*1.05);
  p.z-=2.6*t*t;
  v=vec3(0.,0.,-5.2*t-.2);
  r=(.0012+.0016*seed.y)*step(seed.z,burst.w)*smoothstep(0.,.08,t);
  if(p.z<0.)r=0.;
 }
 vec3 along=normalize(v+vec3(0.,0.,1e-4)),side=normalize(cross(along,eye-p));
 p+=(along*corner.y*(1.+.62*length(v))+side*corner.x)*r;
 vec3 q=(p-eye)*mat3(view);
 gl_Position=vec4(q.xy*scale,q.z*1.003-0.2003,q.z);
}
