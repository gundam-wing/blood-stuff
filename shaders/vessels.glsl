// Two pressure peaks travel from the sternum to the hands and feet.
// The vessels stay fixed in the rest mesh while swelling under the skin.
struct Vessel {float offset,dist,radius,beat,visible;};
Vessel vesselAt(vec3 p,float aux,float k,bool limb,bool upper){
 float side=sign(p.y);
 float x=limb?aux:p.x;
 float travel=limb?.11+.28*x:abs(x-.48)*.47;
 float phase=fract(heart-travel-.017*side+.08);
 float beat=exp(-pow(abs(phase-.22)/.095,2.))+.38*exp(-pow(abs(phase-.43)/.081,2.));
 float onset=smoothstep(.27,.81,k);
 float y=abs(p.y);
 float reach;
 float drift=.0035*sin(57.*x+side)+.0015*sin(147.*x-2.*side);
 if(limb){
  // Lateral distance from the long axis of the upper arm or thigh.
  y-=upper ? .126+.643*x : .060+.083*x;
  y-=.009*sin(x*16.+side)+drift;
  reach=smoothstep(.01,.085,x)*(1.-smoothstep(.56,.69,x));
 }else{
  float collar=smoothstep(.28,.49,x)*(1.-smoothstep(.50,.77,x));
  y-=.026+.041*collar+.008*sin(24.*x+side)+drift;
  reach=smoothstep(.21,.32,x)*(1.-smoothstep(.71,.84,x));
 }
 float visible=onset*reach*(1.-smoothstep(.005,.048,p.z));
 float radius=mix(.0042,.0078,beat)*(limb?.88:1.);
 float phaseY=fract(5.6*x+.17*side);
 float twig=abs(y-(phaseY-.52)*.083);
 float branch=smoothstep(.12,.48,phaseY)*(1.-smoothstep(.64,.97,phaseY));
 float dist=min(abs(y),twig*1.75+.017*(1.-branch));
 return Vessel(y,dist,radius,beat,visible);
}
float vesselRelief(Vessel v,float blur){
 float d=v.dist/(v.radius+blur);
 return v.visible*exp(-d*d);
}
