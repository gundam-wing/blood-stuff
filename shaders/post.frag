#version 300 es
precision highp float;
uniform sampler2D colorTex,depthTex;
uniform vec3 eye,focus;
uniform mat4 view;
uniform vec2 scale;
uniform float time,dread;
in vec2 v_uv;
out vec4 frag;
float depth(vec2 p){return .10015/(1.0015-texture(depthTex,p).x);}
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 float center=depth(v_uv);
 vec2 factor=vec2(textureSize(depthTex,0));
 vec2 stepSize=.55*factor.y/factor/max(center,2.);
 float ao=0.;
 vec2 v=vec2(.27,.96);
 for(int i=0;i<12;i++){
  v=mat2(-.737,.676,-.676,-.737)*v;
  float delta=center-depth(v_uv+v*stepSize*(.011+.025*float(i)));
  ao+=smoothstep(.008,.16,delta)*(1.-smoothstep(.17,1.3,delta));
 }
 vec3 c=texture(colorTex,v_uv).rgb;
 c*=1.-ao*.048;
 c*=1.-.23*dot(v_uv-.5,v_uv-.5);
 if(dread>.001){
  // One lamp hangs over the pool and everything outside it is lost. The
  // flicker is a slow, shallow drift, well under three changes a second.
  vec3 ray=vec3((v_uv*2.-1.)/scale*center,center);
  vec3 world=eye+mat3(view)*ray;
  vec3 off=(world-focus)*vec3(1.,.8,.62);
  float pool=exp(-dot(off,off)*.62);
  float drift=1.+.05*sin(time*2.1)+.04*sin(time*3.7+1.3);
  vec3 night=pow(c,vec3(1.55))*vec3(.115,.150,.185);
  float smoke=dot(c,vec3(.3,.55,.15));
  night+=vec3(.105,.008,.006)*smoke*smoothstep(8.6,10.6,world.y)*(1.-smoothstep(13.,17.,world.y));
  vec3 lamp=mix(vec3(smoke),c,.78)*vec3(.93,1.,.985);
  vec3 dark=mix(night,lamp,clamp(pool*1.12,0.,1.)*drift);
  dark*=1.-1.05*dot(v_uv-.5,v_uv-.5);
  dark+=(hash(gl_FragCoord.xy+fract(time*7.)*311.)-.5)*.034;
  c=mix(c,dark,dread);
 }
 frag=vec4(c,1.);
}
