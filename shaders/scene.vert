#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec2 attr;
uniform vec3 eye;
uniform mat4 view;
uniform vec2 scale;
uniform float time;
uniform vec4 parting;
out vec2 wash;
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
 wash=vec2(0.);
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
  float impact=attr.x/.875;
  float y=point.y;
  float bend=-1.47+4.42*smoothstep(4.65,14.65,y)-2.4*smoothstep(16.,26.,y);
  float offset=point.x-bend;
  float drop1=smoothstep(8.63,10.82,y),drop2=smoothstep(13.87,15.65,y);
  float travel=y-.84*drop1-.68*drop2;
  float surge=exp(-pow(abs(y-8.86)*1.23,2.))+exp(-pow(abs(y-14.04)*1.56,2.));
  flow=vec3(offset,travel,surge);
  vec2 p=vec2(offset*.34,travel*.28+time*.33);
  float swell=textureLod(field,p,1.9).r-.5;
  float chop=textureLod(field,p*vec2(2.53,2.15)+time*vec2(.072,.124),2.65).r-.5;
  // A low rolling hydraulic jump at the toe, broken by separate boils.
  // The crest and the rear eddies move on different time scales.
  float boil=textureLod(field,vec2(offset*.51,y*.47+time*.21)+.014*chop,2.3).r-.5;
  float crest=impact*(.089+.125*boil+.041*swell);
  leafUV=vec2(impact,boil);
  world.z+=crest+(.042+.076*attr.y+.018*surge)*(swell+.20*chop);
  world.y+=surge*.077*chop;
  // Depress the sheet under the fish and roll displaced water up
  // along its flanks. Let the current close behind the fish.
  float force=length(parting.zw);
  vec2 delta=point.xy-parting.xy;
  if(force>.001 && dot(delta,delta)<.81){
   vec2 forward=parting.zw/force;
   vec2 side=vec2(-forward.y,forward.x);
   float along=dot(delta,forward);
   float lateral=dot(delta,side)+.048*chop+.045*boil;
   float behind=max(-along,0.);
   float halfWidth=.115+.44*behind+.068*swell;
   float breadth=.052+.16*behind;
   float edge=(abs(lateral)-halfWidth)/breadth;
   float reach=force*(1.-smoothstep(.03,.31,along))*(1.-smoothstep(.08,.62,behind));
   float ridge=exp(-edge*edge)*reach*(1.+.65*boil);
   float hollow=exp(-lateral*lateral/(.014+.03*behind))*reach;
   world.z+=.147*ridge-.116*hollow;
   world.xy+=side*(lateral*.31*hollow);
   wash=vec2(hollow,ridge);
  }
 }
 if(type==6){
  // Continuous bursts at each waterfall. A shared clock fans several
  // drops out of one pocket. Randomize again between flights while hidden.
  float id=floor(tint*.125);
  float drop=mod(tint,8.);
  vec2 h=fract((id+1.)*vec2(.75487767,.56984029));
  float clock=time*(1.06+.32*h.x)+h.y;
  float cycle=floor(clock);
  vec3 group=fract((cycle+id)*vec3(.34781,.89137,.62143));
  vec3 grain=fract((cycle+id+drop*29.)*vec3(.21793,.39347,.11719));
  float strength=(point.y<11.?1.:.8)*(1.16+1.48*group.z*group.z);
  float age=fract(clock)/(1.06+.32*h.x)-.011*drop;
  float up=strength*(.84+.38*grain.z);
  float flight=2.*up/9.81;
  float t=clamp(age,0.,flight);
  vec2 fan=vec2((group.x-.5)*1.63+.5*(grain.x-.5),-.41-.83*group.y-.27*grain.y);
  world+=vec3(fan*t,t*(up-4.905*t)+.063);
  int k=int(fract(attr.x)*4.);
  leafUV=vec2(k==0||k==3?-1.:1.,k<2?-1.:1.);
  vec2 vel=(vec3(fan,up-9.81*t)*mat3(view)).xy;
  vec2 along=normalize(vel+vec2(.00001,0.));
  float rad=(.0031+.0086*grain.x*grain.x)*(1.-.055*drop);
  rad*=smoothstep(0.,.018,t)*(1.-smoothstep(.74,1.,t/flight));
  vec2 sprite=along*leafUV.y*(1.+.48*length(vel))+vec2(along.y,-along.x)*leafUV.x;
  world+=mat3(view)*vec3(rad*sprite,0.);
  tint=grain.y;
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
