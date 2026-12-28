#version 300 es
precision highp float;
in vec2 leafUV;
uniform sampler2D leaves;
void main(){ if(leafUV.x>0. && texture(leaves,leafUV).a<.42)discard; }
