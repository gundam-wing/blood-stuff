#version 300 es
precision highp float;
layout(location=0) in vec3 fishAt;
layout(location=1) in vec2 attr;
layout(location=2) in vec3 huskAt;
layout(location=3) in vec3 fishN;
layout(location=4) in vec3 huskN;
layout(location=5) in vec4 rig;
layout(location=6) in vec4 tex;
uniform vec4 bones[94];
uniform vec4 grown;
uniform vec2 nerve;
uniform vec3 eye,focus;
uniform mat4 view;
uniform vec2 scale,slant;
uniform float time,size,heart;
#include "vessels.glsl"
out vec3 world,normal,axis,skin,selfCoord,sunCoord;
out float change,aux;
flat out float arm;
out vec3 rest;
flat out int kind;
vec3 turn(vec4 q,vec3 p){vec3 t=2.*cross(q.xyz,p);return p+q.w*t+cross(q.xyz,t);}
void main(){
 kind=int(attr.x+.5);
 aux=attr.y;
 skin=tex.xyz;
 rest=huskAt;
 int a=int(rig.x+.5),b=int(rig.y+.5);
 arm=float(b>=15 && b<41);
 // Match the pose solver's joint origins. The jaw, eyes, webbing
 // and digits must move at the exact rate of their supporting bones.
 float body=mix(grown.w,grown.x,smoothstep(.145,.21,fishAt.x));
 if(a==12 || b==12 || a==13 || a==14)body=grown.w;
 float m=b>=41?grown.z:b>=15?grown.y:kind==5?nerve.x:body;
 change=smoothstep(0.,1.,m*1.4-.4*(kind==5?rig.w:.5));
 // Negative aux on the torso grid blends the spine with a limb.
 // Each socket has its own bone pair and growth curve.
 bool shoulder=kind==0 && aux<=-2.;
 float socket=kind==0?(shoulder?-aux-2.:max(-aux,0.)):0.;
 float weight=smoothstep(0.,1.,socket);
 float limb=smoothstep(0.,1.,(shoulder?grown.y:grown.z)*1.4-.2);
 float torso=smoothstep(0.,1.,grown.x*1.4-.2);
 bool shaft=kind==7 && b>=41 && aux<.80;
 bool sleeve=kind==7 && arm>.5 && aux<.80;
 change=mix(change,limb,weight);
 vec3 p=mix(fishAt,huskAt,change);
 vec3 n=normalize(mix(fishN,huskN,change)+vec3(0.,0.,1e-6));
 // Slow lumps travel under the skin while it is between shapes.
 float turning=change*(1.-change)*4.;
 // The fourth skin coordinate stores the swelling radius in metres.
 // Widen the girdles first, then fill each emerging limb. The two
 // endpoints and the longitudinal spacing of the body stay unchanged.
 if(kind==0)p.yz+=fishN.yz*tex.w*turning;
 if(kind==7)p+=fishN*tex.w*turning*(1.-change)*(shaft?smoothstep(.155,.31,aux):sleeve?smoothstep(.122,.265,aux):1.);
 // Fill the deltoid across the shared ring as the forearm thickens.
 // Only displace the skin perpendicular to the bone, keeping the
 // shoulder pivot and the elbow track fixed.
 if(shoulder || sleeve){
  float side=sign(fishAt.y);
  vec3 dir=vec3(.766,side*.643,0.);
  vec3 offset=huskAt-vec3(.445,side*.126,.004);
  float support=sleeve?1.-smoothstep(.122,.265,aux):weight;
  p+=(offset-dir*dot(offset,dir))*.24*turning*(1.-change)*support;
 }
 // Let the volume of the pelvis flow into the early thigh. Fade
 // the correction out well above the knee so it cannot move the foot.
 if((!shoulder && socket>0.)||shaft){
  vec2 offset=huskAt.yz-vec2(sign(fishAt.y)*(.060+.083*(huskAt.x-.872)),-.004);
  float support=shaft?1.-smoothstep(.155,.31,aux):weight;
  p.yz+=offset*support*smoothstep(0.,.13,torso)*(.08+1.26*limb*(1.-limb))*(1.-limb);
 }
 if(kind==0||kind==7){
  // Lift the actual surface in all three passes, including self-shadow.
  // Broaden the base to span adjacent vertices. The fragment shader
  // preserves the finer contour where the mesh is coarser than a vein.
  if(change>.27){
   Vessel v=vesselAt(huskAt,aux,change,kind==7,arm>.5);
   p+=n*vesselRelief(v,.0035)*(.0012+.0023*v.beat);
  }
  float phase=dot(huskAt,vec3(29.,19.,23.))+rig.w*4.;
  float roam=sin(phase-time*2.3)*sin(dot(huskAt,vec3(14.,-23.,27.))+time*1.8);
  p+=n*((turning*.005+nerve.y*.001)*roam*smoothstep(.17,.29,huskAt.x)*(1.-smoothstep(.62,.80,aux)))*(1.-clamp(aux,0.,1.)*float(kind==0));
 }
 // Soft rays trail and flutter. The tips lag behind the roots.
 if(kind==1){
  float flutter=tex.z>=5.?1.-smoothstep(.0,.42,change):1.-.55*change;
  p+=n*aux*aux*(.0062*sin(time*7.3-aux*2.6+tex.x*.55)+.0030*sin(time*12.1+tex.x*1.3))*flutter;
 }
 vec4 qa=bones[a*2+1],qb=bones[b*2+1];
 vec3 pa=turn(qa,p)*size+bones[a*2].xyz,pb=turn(qb,p)*size+bones[b*2].xyz;
 world=mix(pa,pb,rig.z);
 normal=normalize(mix(turn(qa,n),turn(qb,n),rig.z));
 axis=mix(turn(qa,vec3(1.,0.,0.)),turn(qb,vec3(1.,0.,0.)),rig.z);
 if(socket>0.){
  int bone=shoulder?(fishAt.y>0.?15:28):(fishAt.y>0.?41:44);
  vec4 q=bones[bone*2+1];
  // Account for the separate moving origins before skinning.
  vec3 delta=(huskAt-fishAt)*size;
  world+=mix(turn(qa,delta),turn(qb,delta),rig.z)*(torso-change);
  world=mix(world,turn(q,p+(limb-change)*(huskAt-fishAt))*size+bones[bone*2].xyz,weight);
  normal=normalize(mix(normal,turn(q,n),weight));
  axis=mix(axis,turn(q,vec3(1.,0.,0.)),weight);
 }
 // Smooth contact on the plane between the two moving hip joints.
 // Saturate only the innermost surface so the adductors compress when
 // the knees fold in, and release again when the thighs spread.
 if(((!shoulder && socket>0.) || (shaft && aux<.33)) && limb>.86){
  vec3 l=turn(bones[83],vec3(.872,.060,-.004))*size+bones[82].xyz;
  vec3 r=turn(bones[89],vec3(.872,-.060,-.004))*size+bones[88].xyz;
  vec3 across=normalize(l-r)*sign(fishAt.y);
  // The leading thigh rolls over the trailing one. Curve their contact
  // surface with the stride, using the same surface on both sides.
  vec3 rel=world-.5*(l+r);
  vec3 leftAxis=turn(bones[83],vec3(.9965,.083,0.));
  vec3 rightAxis=turn(bones[89],vec3(.9965,-.083,0.));
  float along=dot(rel,normalize(leftAxis+rightAxis))/size;
  float skew=dot(leftAxis-rightAxis,vec3(0.,0.,1.));
  float drift=.014*size*skew*smoothstep(.05,.175,along);
  // Keep the inner thigh anchored to the pelvis as the femurs fan out.
  // Follow the widening angle progressively below the muscle belly.
  float sep=dot(rel,across)+sign(fishAt.y)*drift;
  float spread=max(0.,.5*dot(leftAxis-rightAxis,normalize(l-r))-.06);
  float distanceOnLeg=shaft?aux:.155*socket;
  float anchor=(shaft?1.:weight)*(1.-smoothstep(.073,.213,distanceOnLeg));
  float medial=1.-smoothstep(.035,.110,abs(huskAt.y));
  float tuck=smoothstep(.86,1.,limb)*spread*anchor*medial*max(0.,along)*size;
  world-=across*tuck;
  sep-=tuck;
  float contactWeight=smoothstep(.86,1.,limb)*(shaft?1.-smoothstep(.22,.33,aux):smoothstep(.0,.34,socket));
  float rounded=.5*(sqrt(sep*sep+.000016)-sep);
  world+=contactWeight*rounded*across;
  float press=contactWeight*(1.-smoothstep(-.008,.014,sep));
  normal=normalize(normal-.28*press*across);
 }
 // Unfold the fin markings along with the skin. The fish and
 // grown shoulder occupy different sections of the trunk.
 if(shoulder || sleeve){
  float side=sign(fishAt.y);
  float along=huskAt.x-.445;
  vec3 upper=vec3(.33+.54*along,side*(.17+.29*along-.56*(abs(huskAt.y)-.126)),clamp(huskAt.z*13.-.08,-1.,1.));
  vec3 fin=vec3(.222,side*.194,-.636);
  if(shoulder){
   // Carry the arc on the trout into the collar. At the outside
   // of the patch both angles and both positions coincide.
   float angle=rig.w*3.14159265;
   float arc=skin.y+side*(.09*(angle-acos(clamp(skin.z,-1.,1.)))+.10*angle*(skin.x-fishAt.x));
   vec3 collar=vec3(skin.x,arc,cos(angle));
   upper=mix(collar,upper,smoothstep(.0,.91,socket));
   fin=vec3(fishAt.x,skin.yz);
  }
  skin=mix(fin,upper,change);
  // Compensate for the temporary extra surface around the muscle
  // so the scales do not balloon along with the forearm.
  float fill=(sleeve?1.:weight)*turning*(1.-change);
  skin.xy+=vec2(.54*along,upper.y-side*.17)*.34*fill;
  if(socket>0.){
   kind=7;
   arm=1.;
   aux=.122*socket;
  }else if(shoulder)aux=0.;
 }else if(kind==0 || shaft){
  float band=smoothstep(.41,.49,fishAt.x)*(1.-smoothstep(.56,.68,fishAt.x));
  // Fade into the limb coordinates across the unfolding fin, even
  // while the rest of the torso still carries its original scales.
  float blend=shaft?1.:mix(band*smoothstep(.0,.38,torso),1.,weight);
  float side=shaft?sign(fishAt.y):sign(skin.y);
  float span=mix(.41,1.,smoothstep(.0,.86,torso));
  vec3 thigh=vec3(.51+.43*span*(huskAt.x-.86),side*(.278-.68*abs(huskAt.y)*span),clamp(huskAt.z*9.-.24,-1.,1.));
  skin=mix(skin,thigh,blend);
  if(socket>0.){
   kind=7;
   aux=.155*socket;
  }
 }
 vec3 rel=world-focus;
 vec3 lit=vec3((rel.xy+rel.z*slant)/1.7,-rel.z/3.6);
 selfCoord=lit*.5+.5;
 vec2 l=(world.xy+world.z*vec2(.55,.27)-vec2(2.,10.))/13.;
 sunCoord=vec3(l,(9.-world.z)/14.)*.5+.5;
#ifdef SHADOW
 gl_Position=vec4(lit,1.);
#else
 vec3 q=(world-eye)*mat3(view);
 gl_Position=vec4(q.xy*scale,q.z*1.003-0.2003,q.z);
#endif
 // Keep the collapsed mouth threads out of both shadow and colour passes.
 if(kind==8 && change<.92)gl_Position=vec4(2.,2.,2.,1.);
}
