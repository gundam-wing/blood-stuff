#version 300 es
precision highp float;
layout(location=0) in vec3 fishAt;
layout(location=1) in vec2 attr;
layout(location=2) in vec3 huskAt;
layout(location=3) in vec3 fishN;
layout(location=4) in vec3 huskN;
layout(location=5) in vec4 rig;
layout(location=6) in vec3 tex;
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
 skin=tex;
 rest=huskAt;
 int a=int(rig.x+.5),b=int(rig.y+.5);
 arm=float(b>=15 && b<41);
 // Match the pose solver's joint origins. The jaw, eyes, webbing
 // and digits must move at the exact rate of their supporting bones.
 float body=mix(grown.w,grown.x,smoothstep(.145,.21,fishAt.x));
 if(a==12 || b==12 || a==13 || a==14)body=grown.w;
 float m=b>=41?grown.z:b>=15?grown.y:kind==5?nerve.x:body;
 change=smoothstep(0.,1.,m*1.4-.4*(kind==5?rig.w:.5));
 vec3 p=mix(fishAt,huskAt,change);
 vec3 n=normalize(mix(fishN,huskN,change)+vec3(0.,0.,1e-6));
 // Slow lumps travel under the skin while it is between shapes.
 float turning=change*(1.-change)*4.;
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
 if(kind==1)p+=n*aux*aux*(.0062*sin(time*7.3-aux*2.6+tex.x*.55)+.0030*sin(time*12.1+tex.x*1.3))*(1.-.55*change);
 vec4 qa=bones[a*2+1],qb=bones[b*2+1];
 vec3 pa=turn(qa,p)*size+bones[a*2].xyz,pb=turn(qb,p)*size+bones[b*2].xyz;
 world=mix(pa,pb,rig.z);
 normal=normalize(mix(turn(qa,n),turn(qb,n),rig.z));
 axis=mix(turn(qa,vec3(1.,0.,0.)),turn(qb,vec3(1.,0.,0.)),rig.z);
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
