#version 300 es
precision highp float;
uniform sampler2D colorTex,depthTex;
in vec2 v_uv;
out vec4 frag;
float depth(vec2 p){return .10015/(1.0015-texture(depthTex,p).x);}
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
 frag=vec4(c,1.);
}
