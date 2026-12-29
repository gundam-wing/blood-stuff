#version 300 es
precision highp float;
uniform sampler2D fishTex;
out vec4 frag;
void main(){
 frag=texelFetch(fishTex,ivec2(gl_FragCoord.xy),0);
 if(frag.a<.5)discard;
}
