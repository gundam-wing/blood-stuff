#version 300 es
precision highp float;
layout(location=0) in vec3 seed;
layout(location=1) in vec2 corner;
uniform vec4 burst,jet;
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
 if(power>0. && jet.z>0.){
  // Six neighbouring drops peel away from each lobe of the splash.
  // Stagger both origin and launch angle. A few jets break almost
  // vertically, while the heavier fragments carry down the sheet.
  float id=float(gl_VertexID/36)+burst.y;
  vec3 h=fract(id*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  h=fract((h.xxy+h.yzz)*h.zyx);
  float delay=jet.z*(.92*h.x+.08*seed.y),t=max(0.,burst.w-delay);
  vec2 side=vec2(-jet.y,jet.x)*(h.y<.5?-1.:1.);
  float radial=fract(h.y*2.);
  float muscle=sin(3.14159*delay/jet.z);
  float force=(.72+.56*power)*(.73+.30*muscle);
  float out1=(.05+2.60*radial+.68*(seed.x-.5))*force;
  float up=(.52+3.42*h.z*h.z+.88*(seed.z-.5))*force;
  vec2 drift=jet.xy*(.20+1.96*k-.65*h.z)+side*out1;
  vec2 origin=burst.xy+jet.xy*(.56*delay+.23*(k-.5))+side*(.024+.10*radial+.02*muscle);
  p=vec3(origin+drift*t,burst.z+.032+up*t-4.905*t*t);
  v=vec3(drift,up-9.81*t);
  r=(.0015+.0073*seed.y*seed.y)*(.68+.42*muscle)*(1.-.43*h.z);
  r*=smoothstep(0.,.017,t)*(1.-smoothstep(.115,.33,t));
  gleam=.62+.38*k;
 }else if(power>0.){
  float t=max(0.,burst.w-.10*seed.y);
  vec2 way=vec2(cos(a),sin(a));
  float out1=power*(.12+.95*seed.y*seed.y),up=power*(.9+2.7*seed.z*(1.-.55*seed.y));
  v=vec3(way*out1,up-9.81*t);
  p=burst.xyz+vec3(way*(.07+.13*k+out1*t),up*t-4.905*t*t);
  r=(.0016+.0068*k*k*k)*sqrt(power)*mix(1.,.72,smoothstep(7.,8.5,burst.y))*smoothstep(0.,.02,t);
  // Late drops shrink into the pool instead of crossing the silhouette.
  r*=1.-smoothstep(.50,.96,t);
  if(p.z<burst.z-.02)r=0.;
 }else{
  // Brief runoff on each exit from the pool.
  float rate=.81+.38*k,t=fract(time*rate+seed.y*7.)/rate;
  p=burst.xyz+vec3((seed.x-.5)*.46,(k-.5)*.26,(seed.z-.62)*1.05);
  p.z-=4.905*t*t+.2*t;
  v=vec3(0.,0.,-9.81*t-.2);
  r=(.0012+.0016*seed.y)*smoothstep(0.,.10,burst.w-seed.z)*smoothstep(0.,.08,t);
  if(p.z<0.)r=0.;
 }
 vec3 along=normalize(v+vec3(0.,0.,1e-4)),side=normalize(cross(along,eye-p));
 p+=(along*corner.y*(1.+.62*length(v))+side*corner.x)*r;
 vec3 q=(p-eye)*mat3(view);
 gl_Position=vec4(q.xy*scale,q.z*1.003-0.2003,q.z);
}
