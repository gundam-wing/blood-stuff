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
uniform float time,size;
out vec3 world,normal,axis,skin,selfCoord,sunCoord;
out float change,aux;
flat out int kind;
vec3 turn(vec4 q,vec3 p){vec3 t=2.*cross(q.xyz,p);return p+q.w*t+cross(q.xyz,t);}
void main(){
 kind=int(attr.x+.5);
 aux=attr.y;
 skin=tex;
 int a=int(rig.x+.5),b=int(rig.y+.5);
 float body=mix(grown.w,grown.x,smoothstep(.17,.27,fishAt.x));
 float m=b>=41?grown.z:b>=15?grown.y:kind==5?nerve.x:body;
 change=smoothstep(0.,1.,m*1.4-.4*rig.w);
 vec3 p=mix(fishAt,huskAt,change);
 vec3 n=normalize(mix(fishN,huskN,change)+vec3(0.,0.,1e-6));
 // Slow lumps travel under the skin while it is between shapes.
 float turning=change*(1.-change)*4.;
 if(kind==0||kind==7){
  float roam=sin(tex.x*52.-time*3.1+3.*sin(tex.y*31.+time*.9))*sin(tex.y*44.+time*2.3+tex.x*17.);
  p+=n*(turning*.0085*roam+nerve.y*.0022*roam)*(1.-clamp(aux,0.,1.)*float(kind==0));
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
}
