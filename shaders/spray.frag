#version 300 es
precision highp float;
in vec2 disc;
in float gleam;
uniform float dread,power;
out vec4 frag;
void main(){
 float r=dot(disc,disc);
 if(r>1.)discard;
 // Each drop shows the scene upside down: dark above, sky pooled below.
 float lens=.30+.42*(1.-smoothstep(-.9,.5,disc.y))+.75*(1.-smoothstep(.05,.34,length(disc-vec2(-.28,.36))));
 vec3 c=mix(vec3(.27,.30,.31),vec3(.95,.98,1.),clamp(lens+.22*gleam-.25*r*r,0.,1.));
 // Nearby hand spray catches the overhead light against the dark pool.
 float lit=power< -1.5?.98:.72;
 frag=vec4(c*mix(1.,lit,dread),1.);
}
