#version 300 es
precision highp float;
layout(location=0) in vec3 seed;
layout(location=1) in vec2 corner;
uniform vec4 burst,jet;
uniform vec4 marks[24],jets[24];
uniform float power,time;
uniform vec3 eye;
uniform mat4 view;
uniform vec2 scale;
out vec2 disc;
out float gleam;
// Six drops share a launch direction and phase, so fast spray breaks up
// into strands. gl_VertexID is stable when the timeline is scrubbed.
vec3 strand(float phase){
 float id=float(gl_VertexID/36)+phase;
 vec3 h=fract(id*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.xxy+h.yzz)*h.zyx);
}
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
  vec3 h=strand(burst.y);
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
 }else if(power>0. && jet.w!=0.){
  // The breach pulls a sheath up with the fish. Reentry throws a
  // wider fan from the stance, then a second jet as the cavity closes.
  bool entry=jet.w<0.;
  float strength=entry?power:.8*power;
  vec3 h=strand(burst.y);
  a=6.2831853*h.x+.084*(seed.x-.5);
  vec2 way=vec2(cos(a),sin(a));
  float tips=.58*sin(11.*a+.7)+.42*sin(17.*a-1.4);
  float delay=.082*h.y+.018*seed.y;
  float rim=(entry?.24:.105)+.037*tips+.044*(k-.5);
  float spread=(entry?1.49:.87)*strength;
  float lift=.53+.43*h.z+.14*tips+.14*(seed.z-.5);
  float up=min(4.5,(entry?4.34:4.28)*strength*lift);
  float speed=spread*(.77+.84*(1.-h.z)+.36*(seed.y-.5));
  if(h.y<.21){
   // Delayed, steeper jet. Limit flight time to drain within SPRAY_LIFE.
   delay=.235+.48*h.y+.022*seed.y;
   rim*=.57;
   spread=0.;
   speed*=.47;
   up=min(3.10,(entry?3.10:2.28)*strength*lift);
  }
  float t=max(0.,burst.w-delay);
  vec2 drift=way*speed+vec2(-.068,-.15);
  vec2 origin=burst.xy+way*(rim+spread*delay);
  p=vec3(origin+drift*t,burst.z+.022+t*(up-4.905*t));
  v=vec3(drift,up-9.81*t);
  r=(.0013+.0072*k*k*k)*(entry?1.10:.91)*sqrt(strength);
  r*=smoothstep(0.,.024,t)*smoothstep(-.075,0.,p.z-burst.z);
  gleam=.48+.52*k;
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
 }else if(power< -1.5){
  // 24 emission samples, 100 drops each. Launch from the original
  // water contact so an airborne drop never follows the moving hand.
  int slot=gl_VertexID/600;
  vec4 mark=marks[slot], kick=jets[slot];
  float age=mark.z-.05*seed.y;
  if(age<=0. || age>=.50 || mark.w<=0.){
   gl_Position=vec4(2.,2.,2.,1.);
   return;
  }
  vec3 h=strand(mark.y);
  float angle=6.2831853*h.x+.28*(seed.x-.5);
  vec2 way=vec2(cos(angle),sin(angle));
  float up=kick.z*(.42+.46*h.z+.12*seed.z);
  vec2 drift=kick.xy+way*(.34+1.2*mark.w)*(.32+.72*h.y)+vec2(-.094,-.22);
  float surface=.017*(mark.y-7.);
  vec2 origin=mark.xy+way*kick.w*(.55+.76*seed.z);
  p=vec3(origin+drift*age,surface+.046+age*(up-4.905*age));
  v=vec3(drift,up-9.81*age);
  r=(.0016+.0064*k*k)*sqrt(mark.w)*smoothstep(0.,.018,age);
  r*=smoothstep(-.02,.048,p.z-surface)*(1.-smoothstep(.43,.50,age));
  gleam=.65+.35*k;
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
