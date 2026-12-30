#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec2 attr;
uniform vec3 eye;
uniform mat4 view;
uniform vec2 scale;
uniform float time;
uniform vec4 parting;
// XY contact, impulse scale, seconds since the surface crossing.
uniform vec4 breach,landing;
out vec2 wash;
out vec3 world;
out vec3 flow;
out vec3 barkNormal;
uniform sampler2D field;
out float tint;
out vec2 leafUV;
out vec3 sunCoord;
flat out int type;
// XY, radius and immersion for the two legs and the two hands.
// The previous twelve pairs of hand contacts also drive the spray.
uniform vec4 limbs[4],marks[24];
uniform float sweeping;
void obstacle(vec4 limb, bool hand, float chop, float boil){
 if(limb.w<=0.)return;
 vec2 delta=point.xy-limb.xy;
 if(dot(delta,delta)>1.21)return;
 vec2 flowDir=vec2(-.3846,-.9231);
 float along=dot(delta,flowDir);
 float across=dot(delta,vec2(-flowDir.y,flowDir.x));
 float r=limb.z, d=length(delta);
 float wet=limb.w*(hand?.74:1.);
 // A small pressure ridge piles up on the upstream side. The
 // separated flow leaves a dark hollow and two aerated shoulders.
 float up=1.-smoothstep(-r,r,along);
 float edge=(d-r-.023-.028*chop)/.052;
 float pile=exp(-edge*edge)*(.45+.70*up)*max(.4,1.+.67*boil+.56*chop);
 float run=max(along,0.);
 float swirl=.024*sin(20.*run-8.*time+limb.x*18.)+.046*boil;
 float lane=abs(across-swirl*smoothstep(0.,.21,run));
 float w=r+.03+.28*run;
 float gate=smoothstep(-.045,.082,along)*(1.-smoothstep(.07,hand?.37:.72,along));
 float lip=(lane-w)/(.052+.09*run);
 float curl=gate*exp(-lip*lip)*(.86+.34*sin(26.*run-12.*time+5.*chop));
 float shadow=gate*(1.-smoothstep(.12*w,w,lane));
 float hollow=1.-smoothstep(.50*r,r+.048,d);
 float trough=max(.66*hollow,shadow*(.76-.32*run+.52*chop));
 float eddy=gate*sin(28.*run-13.*time+7.*boil)*exp(-9.*lane);
 world.z+=wet*(.057*pile+.035*curl-.048*trough+.016*eddy);
 wash+=wet*vec2(.60*trough,.78*pile+.50*curl+.34*max(eddy,0.));
}
void sweep(vec4 mark,float chop){
 if(mark.w<=0.)return;
 float t=mark.z;
 vec2 delta=point.xy-mark.xy+vec2(.16,.38)*t;
 if(dot(delta,delta)>.52)return;
 // Leave the ripple at the emission point and carry it downstream.
 // Older crests spread and lose energy even after the hand lifts.
 float age=smoothstep(0.,.065,t)*(1.-smoothstep(.17,.55,t));
 float d=length(delta)+.030*chop;
 float edge=(d-.062-.77*t)/(.065+.14*t);
 float wave=mark.w*age*exp(-edge*edge)*cos(2.45*edge);
 world.z+=.018*wave;
 wash+=vec2(.21*max(0.,-wave),.18*max(0.,wave));
}
// The confined splash is a short-lived sheet. Its crest breaks into
// fingers, leaving a cavity which rebounds as the sheet falls back.
void splash(vec4 hit,bool entry,float chop,float boil){
 float t=hit.w;
 if(t<=0. || t>=2.25 || hit.z<=0.)return;
 vec2 delta=point.xy-hit.xy;
 if(dot(delta,delta)>16.)return;
 float force=entry?hit.z:.8*hit.z;
 float base=entry?.24:.105;
 // The near field stays with the body. Free waves and foam drift with
 // the slower bulk current below the jet from the falls.
 vec2 current=vec2(-.25,-.56);
 vec2 local=delta-current*(.27*t);
 float d=length(local);
 float a=atan(local.y,local.x+.00001);
 float tips=.58*sin(11.*a+.7)+.42*sin(17.*a-1.4);
 float speed=(entry?2.26:1.78)*force;
 float height=max(0.,t*(speed-4.905*t));
 float front=base+(entry?1.23:.74)*t*force;
 float edge=(d-front-.037*tips-.066*chop)/(.075+.15*t);
 // Tears between fingers expose the darker water behind the sheet.
 float rim=exp(-edge*edge)*max(.08,.75+.56*tips+.86*boil+.35*chop);
 float pit=1.-smoothstep(.18*front,front,d);
 float collapse=smoothstep(.12,.38,t);
 float voidDepth=(entry?.16:.095)*force*smoothstep(0.,.09,t)*(1.-collapse);
 float rebound=(entry?.17:.08)*force*collapse*(1.-smoothstep(.38,.65,t));
 world.z+=height*rim-voidDepth*pit+rebound*exp(-24.*d*d);

 // Gravity wave packet, k = 9 rad/m, omega = sqrt(g*k). The envelope
 // travels at half the phase speed and spreads as the ring expands.
 float dist=length(delta-current*t)-base+.047*boil;
 float u=(dist-.522*t)/(.25+.20*t);
 float wave=exp(-u*u)*cos(9.*dist-9.396*t);
 float energy=force*smoothstep(0.,.16,t)*(1.-smoothstep(1.1,2.25,t))/sqrt(1.+4.*t);
 world.z+=(entry?.104:.058)*energy*wave;
 // Reuse the water shader's wet trough and aerated crest channels.
 wash.x+=4.6*voidDepth*pit+.68*energy*max(0.,-wave);
 wash.y+=3.1*height*rim+.80*energy*max(0.,wave)+2.8*rebound*pit;
}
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
  splash(breach,false,chop,boil);
  splash(landing,true,chop,boil);
  if(landing.z>0. && landing.w>=0. && abs(point.x-landing.x)<2.0 && abs(y-landing.y)<2.0){
   for(int i=0;i<4;i++)obstacle(limbs[i],i>=2,chop,boil);
   if(sweeping>0.)for(int i=0;i<24;i++)sweep(marks[i],chop);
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
