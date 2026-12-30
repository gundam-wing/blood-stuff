#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world;
in vec3 flow;
in vec3 barkNormal;
uniform mat4 view;
uniform sampler2D bank;
in float tint;
in vec2 leafUV;
in vec3 sunCoord;
flat in int type;
uniform sampler2D field,leaves;
uniform sampler2DShadow shade;
uniform sampler2D fishTex,fishDepth;
uniform vec4 wake;
in vec2 wash;
uniform float present;
uniform vec3 eye;
uniform float time;
out vec4 frag;
float n(vec2 v){return texture(field,v).r-.5;}
float reach(float d){return .10015/(1.0015-d);}
float shadow(float key){
 if(any(lessThan(sunCoord,vec3(.005)))||any(greaterThan(sunCoord,vec3(.995))))return 1.;
 vec3 p=sunCoord;
 p.z-=.00054+.0012*(1.-key);
 vec2 w=vec2(.00063,.00024);
 float lit=texture(shade,p);
 for(int i=0;i<4;i++){
  lit+=texture(shade,p+vec3(w,0.));
  w=vec2(-w.y,w.x);
 }
 return lit*.2;
}
void main(){
 vec3 d=world-eye;
 float r=length(d);
 vec3 V=normalize(-d);
 vec3 N=normalize(cross(dFdx(world),dFdy(world)));
 vec3 L=normalize(vec3(-.55,-.27,1.));
 float key=max(dot(N,L),0.);
 float sun=shadow(key);
 float light=.69+.25*N.z+.17*key+.13*key*sun;
 vec2 uv=world.xy+world.z*vec2(.38,.63);
 vec2 side=vec2(world.x+.72*world.y,world.z);
 vec3 rgb;
 if(type==6){
  // Rounded, glinting spray. Let the depth buffer bury the droplets as
  // they fall back into the moving surface.
  float radius=dot(leafUV,leafUV);
  if(radius>1.) discard;
  float glint=1.-smoothstep(.04,.58,length(leafUV-vec2(-.31,.32)));
  rgb=mix(vec3(.46,.51,.55),vec3(1.,.995,.963),
          clamp(.60+.36*tint+.39*glint-.44*radius*radius-.15*leafUV.y,0.,1.));
 }else if(type==0){
  vec2 screen=gl_FragCoord.xy/vec2(textureSize(bank,0));
  float core=smoothstep(.21,.82,tint);
  float plunge=flow.z;
  vec2 q=flow.xy;
  // Slowly rotating backwash at the margins, with faster threads in the
  // current. Each scale has a different travel time, not one rigid scroll.
  vec2 bend=vec2(n(q*.17+vec2(.021,-.062)*time),n(q*.23+vec2(.012,.091)*time));
  q+=bend*(.105+.27*(1.-core)+.16*plunge);
  vec2 p=q*vec2(.35,.29)+vec2(0.,.34*time);
  vec2 warp=vec2(n(p*1.31+time*vec2(-.016,.048)),n(p*.87+time*vec2(.013,-.042)));
  p+=warp*(.052+.027*plunge);
  float surge=n(p)+.57*n(p*2.34+warp*.12+vec2(.016,.12)*time);
  vec2 micro=p*7.15+.24*warp+vec2(.06,-.14)*time;
  float lace=n(micro)+.59*n(micro*2.1+surge*.22);
  float roil=n(p*vec2(4.7,2.1)+warp*.45+vec2(-.026,.18)*time);
  float spindrift=1.-smoothstep(.01,.14,abs(lace+.15*roil));
  // Break long streaks into irregular foam cells in the aerated water.
  // Include height in the coordinate to keep detail on the vertical curtains.
  vec2 sheet=vec2(flow.x+.12*world.z,flow.y+.32*world.z);
  vec2 churn=sheet*vec2(1.12,.92)+vec2(.026,.98)*time;
  vec2 tumble=vec2(n(churn*.85),n(churn*1.15+vec2(.042,.036)*time));
  vec3 smallBubbles=texture(field,churn*6.2+tumble*.25).rgb;
  float frothGrain=smallBubbles.r-.5+.65*n(churn*13.4+.12*warp);
  // A broad patch of entrained air below each fall, with a frayed
  // edge and dark water between the separate rafts of bubbles.
  float impact=leafUV.x;
  float boil=leafUV.y;
  vec2 drifting=vec2(flow.x*2.37,flow.y*1.98+1.74*time);
  vec3 bubbles=texture(field,drifting+.115*tumble+.055*warp+.038*roil+.043*frothGrain).rgb;
  // Torn, intermittent rims. In calm areas only isolated bubbles survive.
  float film=(1.-smoothstep(.015,.135,bubbles.b))*smoothstep(-.14,.32,roil+.72*lace+.82*frothGrain);
  film*=smoothstep(.10,.62,tint);
  float fizz=1.-smoothstep(.018,.18,smallBubbles.b);
  float pocket=1.-smoothstep(.07,.49,bubbles.g);
  float streaks=n(churn*vec2(2.7,.46)+warp*.07);
  float lip=exp(-pow(abs(world.y-9.56)*1.72,2.))+exp(-pow(abs(world.y-14.72)*2.03,2.));
  float sheetFace=smoothstep(.10,.87,lip)*(1.-impact);
  // Rings and broken water around anything at the surface.
  float gap=length(world.xy-wake.xy);
  float stir=wake.w*exp(-gap*gap*3.4);
  float rings=wake.w*exp(-gap*1.5)*sin(27.*gap-8.5*time+4.*warp.x);
  float body=tint+.24*stir+.08*rings+.25*surge+.13*roil+.08*lace+.11*frothGrain;
  float tide=.127*(bubbles.r-.5)+.036*film+.035*fizz-.038*pocket;
  float pool=1.-sheetFace;
  float fill=body+pool*(tide+.15*impact+.12*boil)+sheetFace*.19*streaks;
  // Dark seams open behind the rolling crest as clear water wells up.
  float seams=smoothstep(.16,.51,-surge-.34*boil-.25*roil);
  fill-=.19*seams*pool*(1.-impact)*core;
  // Show the wet cut against white water, with a broken foam edge.
  float cut=min(1.2,wash.x)*(.91+.51*lace+.18*roil);
  float comb=min(1.2,wash.y)*(1.+.39*roil+.42*lace);
  // Thin sections of the rising sheet reflect the bank between
  // streaks of foam instead of saturating to solid white.
  float filmEdge=smoothstep(.08,.72,wash.y)*(1.-smoothstep(.32,.96,N.z));
  fill+=.48*comb-1.06*cut-filmEdge*(.48+.30*pocket-.28*fizz-.34*lace);
  float foam=smoothstep(.27,.69,fill);
  float fringe=smoothstep(.13,.43,fill)*(1.-smoothstep(.43,.68,fill));
  float web=fringe*(.17*film+.16*fizz+.29*spindrift);
  foam=mix(foam,1.,clamp(web,0.,1.));
  // Ripples pick up a broken reflection of the dark banks and cool sky.
  vec3 meanN=normalize(vec3(.19*surge,-2.35*lip,1.));
  // Roll reflections over the steep displaced faces of a breaking wave.
  float broken=smoothstep(.04,.75,wash.x+wash.y);
  vec3 surface=normalize(mix(N,meanN,.78-.51*broken)+vec3(.64*warp.x,.52*roil,.15*lace)+.16*rings*vec3((world.xy-wake.xy)/(gap+.05),0.));
  float fresnel=pow(1.-clamp(dot(surface,V),0.,1.),3.);
  vec2 ray=clamp(screen+vec2(.038*roil,.084+.054*surge)+surface.xy*.06,vec2(.002),vec2(.998));
  // Open water has nothing behind it in the bank layer. Carry the ray on up
  // the frame until it meets a bank or leaves for the sky.
  vec4 mirror=texture(bank,ray);
  for(int i=0;i<6&&mirror.a<.5;i++){ray.y=min(ray.y+.11,.998);mirror=texture(bank,ray);}
  vec3 trees=mirror.rgb;
  vec3 water=mix(vec3(.089,.084,.065),trees*vec3(.58,.66,.71),.65);
  water=mix(water,vec3(.79,.846,.93),clamp(.13+.81*fresnel+.25*warp.y+.23*lace,0.,1.));
  // Cream light in aerated depths, cooler whites on broken films.
  // Keep headroom for bright flecks, even at the base of the column.
  float crown=smoothstep(.03,.43,roil+.59*surge+.52*boil+.38*frothGrain);
  float grain=n(p*19.15+vec2(.11,.73)*time+warp);
  float frothLight=.56+.25*impact+.25*crown+.14*tumble.y+.28*surge+.18*streaks;
  vec3 froth=mix(vec3(.774,.738,.637),vec3(.994,.998,1.),clamp(frothLight,0.,1.));
  float walls=.069*film+.081*fizz-.050*pocket+.088*(smallBubbles.g-.4);
  froth+=mix(walls,.095*streaks,sheetFace)+.117*frothGrain+.065*grain+.047*lace;
  froth+=.069*(surface.z-.78)+.21*boil*impact+.022*sheetFace+.047*crown*pool;
  water+=.065*lace+.05*surge+.055*fresnel+.025*grain;
  water*=1.-.44*clamp(cut,0.,1.);
  water=mix(water,vec3(.64,.77,.82)+.21*grain+.13*fizz,.64*filmEdge);
  froth+=.10*comb+.24*min(1.,wash.y)*fizz-.19*cut-.15*filmEdge;
  rgb=mix(water,froth,foam);
  rgb+=.057*web+.075*smoothstep(.29,.55,lace)*smoothstep(.24,.66,tint);
  // The trout is drawn to its own target. Look it up through the refracting
  // surface and lose it with depth and beneath foam.
  vec2 look=clamp(screen+surface.xy*.012+vec2(warp.x,roil)*.007,vec2(.001),vec2(.999));
  float here=reach(gl_FragCoord.z);
  float below=reach(texture(fishDepth,look).x)-here;
  if(below<0.){look=screen;below=reach(texture(fishDepth,look).x)-here;}
  vec4 sunk=texture(fishTex,look);
  if(present>.5&&sunk.a>.5&&below>0.){
   float seen=exp(-3.1*below)*(1.-.86*foam*(1.-.28*stir));
   vec3 brown=sunk.rgb*mix(vec3(1.),vec3(.70,.66,.46),clamp(below*2.6,0.,1.));
   rgb=mix(rgb,brown*(.90+.5*lace)+.34*fresnel*vec3(.79,.846,.93),seen);
   rgb+=(.30+.7*lace)*exp(-38.*below)*vec3(.80,.83,.85);
  }
 }else if(type==7){
  // The cached riverbank behind the ice provides transmitted color. Facets
  // bend the sample and graze the winter sky on opposite sides of a drip.
  vec2 screen=gl_FragCoord.xy/vec2(textureSize(bank,0));
  float rings=n(vec2(side.x*7.6,world.z*12.));
  vec3 cylinder=normalize(flow);
  float facets=n(vec2(side.x*21.,world.z*1.17));
  vec3 facet=normalize(mix(cylinder,N,.097)+vec3(rings*.14,facets*.18,rings*.23));
  vec2 across=(facet*mat3(view)).xy;
  vec3 transmitted=texture(bank,clamp(screen-across*.012,vec2(0.),vec2(1.))).rgb;
  float rim=pow(1.-clamp(dot(V,facet),0.,1.),2.);
  float streak=pow(abs(dot(facet,normalize(vec3(.62,-.77,.15)))),24.);
  float ice=clamp(.235+.59*rim+.14*tint+.21*rings+.11*facets+.16*smoothstep(.88,1.,tint),.10,.96);
  rgb=mix(transmitted*vec3(.84,.93,1.),vec3(.746,.847,.915),ice);
  rgb+=vec3(.49,.52,.55)*streak+vec3(.16,.2,.23)*max(0.,facet.z);
  rgb+=.12*(1.-smoothstep(.01,.19,tint));
  rgb+=.29*pow(abs(dot(facet,normalize(vec3(-.22,-.97,.04)))),40.);
  rgb+=vec3(.26,.29,.30)*smoothstep(.74,.99,abs(across.x));
 }else if(type==1||type==4){
  float k=type==1?.32+.22*n(uv*1.4):tint;
  float vein=0.;
  if(type==4){
   vec4 sampleLeaf=texture(leaves,leafUV);
   if(sampleLeaf.a<.42) discard;
   vein=sampleLeaf.r-.52;
  }
  vec3 dark=vec3(.177,.111,.096),red=vec3(.415,.214,.147);
  vec3 pigment=mix(dark,red,smoothstep(.08,.73,k));
  rgb=mix(pigment,vec3(.686,.453,.254),smoothstep(.68,1.,k));
  rgb=mix(rgb,vec3(.36,.276,.24),.45*smoothstep(.14,.39,n(uv*.34)));
  rgb+=.095*n(uv*2.)+.108*n(uv*7.1)+.064*n(uv*18.)+.30*vein;
  rgb*=light*(type==1?.85:1.12);
  // Wet edges reflect the overshadowing sky.
  rgb+=vec3(.15,.16,.18)*pow(1.-max(0.,dot(N,V)),5.)*smoothstep(-.34,.32,n(uv*3.));
 }else if(type==2){
  // World-space sediment follows the same dip as the mesh. Weathering
  // exposes thin light rims, darker seams, and moss on upward-facing beds.
  float grade=world.z-.046*world.y-.77*smoothstep(13.,18.,world.y);
  float along=world.x*.58+world.y*.83;
  vec2 q=vec2(along,grade);
  float mass=n(world.xy*.58+grade*.24)+.49*n(q*1.87);
  float splits=n(vec2(along*.57,grade*1.72));
  float plane=grade+.03*mass+.008*splits+.003*n(uv*6.);
  vec2 beds=vec2(along*.47,plane*4.8);
  float bedding=n(beds)+.59*n(beds*vec2(3.3,2.67))+.32*n(beds*vec2(6.,5.7));
  float seam=smoothstep(.15,.43,bedding);
  float mineral=smoothstep(.15,.42,-bedding+.24*mass);
  float grit=n(uv*12.3)+.47*n(side*26.);
  float flake=n(vec2(along*2.2,plane*10.4));
  float up=clamp(N.z,0.,1.);
  float fissure=abs(n(vec2(along*.49,plane*1.06)+splits*.044));
  float cracks=(1.-smoothstep(.009,.029,fissure))*smoothstep(-.1,.15,mass+splits);
  float fissile=n(vec2(along*2.14,plane*21.)+vec2(.04,.14)*flake);
  float damp=1.-smoothstep(.4,1.85,grade);
  float recess=1.-smoothstep(-.66,.32,N.z);
  vec3 shale=mix(vec3(.17,.178,.183),vec3(.415,.40,.35),tint);
  shale+=.127*mass+.14*grit+.151*flake+.119*fissile;
  shale-=.14*cracks;
  shale+=.06+.055*up;
  float grains=n(vec2(along*29.,plane*41.))+.48*n(side*59.);
  shale+=grains*.137;
  shale+=mineral*vec3(.178,.172,.151)-seam*.148;
  shale+=vec3(.065,.058,.048)*up;
  // Small grain normals catch light on wet cleavage planes.
  vec3 wetNormal=normalize(N+vec3(.24*flake,.18*grit,.34*bedding));
  float sheen=pow(1.-clamp(dot(wetNormal,V),0.,1.),4.);
  float film=clamp(.25+damp*.53+.61*splits,0.,1.);
  rgb=shale*light*(1.-.28*film)*(1.-.48*recess);
  rgb+=vec3(.142,.173,.209)*sheen*film*(.27+.73*up);
  float stain=n(uv*.93)+.46*n(side*3.3)+.21*grit;
  float moss=smoothstep(.18,.51,stain+.24*up-.155*damp);
  vec3 tuft=mix(vec3(.141,.167,.067),vec3(.42,.452,.20),clamp(.51+grit+.47*mass,0.,1.));
  rgb=mix(rgb,tuft*light,moss*.91);
  rgb+=vec3(.245,.25,.215)*smoothstep(.35,.55,grit+stain*.37)*(.33+.67*up);
 }else if(type==3){
  // Blend two tangential projections on the branch cylinder. The
  // centreline distance follows bends, even on nearly horizontal limbs.
  vec3 radial=normalize(barkNormal);
  vec3 normal=normalize(mix(N,radial,.84));
  float age=smoothstep(.022,.175,length(flow.xy));
  float h=flow.z+37.*tint;
  float weight=smoothstep(.32,.80,abs(flow.y)/max(.001,length(flow.xy)));
  vec2 a=vec2(flow.x,h),b=vec2(flow.y,h+4.);
  float mottle=mix(n(b*.73),n(a*.73),weight);
  float chip=mix(n(b*5.6),n(a*5.6),weight);
  float grain=mix(n(b*15.7),n(a*15.7),weight);
  // A healed branch scar diverts the fibres around an oval eye.
  float phase=floor(h*.72);
  float bearing=phase*2.4+13.*tint;
  vec2 axis=vec2(cos(bearing),sin(bearing));
  vec2 oval=vec2(dot(flow.xy,vec2(axis.y,-axis.x)),(fract(h*.72)-.5)*.78);
  float ring=length(oval)+.005*chip;
  float knot=age*smoothstep(.03,.086,dot(flow.xy,axis))*(1.-smoothstep(.05,.122,ring));
  vec2 warp=vec2(.025*mottle+.007*chip+.002*grain,.013*chip);
  warp.x-=knot*oval.x*.89;
  a+=warp; b+=warp;
  vec2 broad=vec2(2.8,.41);
  vec2 fine=vec2(9.7,1.9);
  float flutes=mix(n(b*broad),n(a*broad),weight);
  float fibre=mix(n(b*fine),n(a*fine),weight);
  float plate=flutes+.49*fibre+.19*chip;
  float split=1.-smoothstep(.015,.095,abs(plate+.11));
  float fissure=split*smoothstep(-.27,.09,fibre+chip*.41);
  float scars=smoothstep(.28,.47,mix(n(b*vec2(4.,22.)),n(a*vec2(4.,22.)),weight)+.23*grain);
  // Young smooth hazel and weathered grey-brown bark on large stems.
  vec3 wood=mix(vec3(.235,.205,.185),vec3(.624,.575,.51),tint);
  wood+=.087*mottle+.12*chip+.14*grain;
  wood+=mix(.10*flutes-.175*scars,.225*plate+.14*fibre-.19*fissure,age);
  wood+=knot*(.072*cos(275.*ring)-.17*(1.-smoothstep(.017,.031,ring)));
  float crust=mix(n(b*1.68),n(a*1.68),weight)+.6*chip+.47*grain+.18*mottle;
  float lichen=smoothstep(.26,.4,crust+.085*age);
  vec3 flakes=mix(vec3(.395,.433,.269),vec3(.762,.762,.676),smoothstep(-.29,.26,mottle+grain));
  wood=mix(wood,flakes+.21*grain,lichen*(.48+.44*age));
  float moss=smoothstep(.21,.45,-mottle+.36*chip+.32*grain-.16*radial.x)*age;
  wood=mix(wood,vec3(.295,.317,.176)+grain*.34+.12*fibre,moss*.76);
  float relief=age*(plate-.61*fissure)+.32*lichen+.18*grain;
  float ridge=clamp(dFdx(relief)-.45*dFdy(relief),-.5,.5);
  rgb=wood*(.74+.47*max(dot(normal,L),0.)+.13*normal.z)+ridge*.145;
 }else if(type==5){
  rgb=mix(vec3(.21,.267,.093),vec3(.611,.63,.263),tint)*(.98+key*.21);
  if(leafUV.x>0.){
   vec4 blade=texture(leaves,leafUV);
   if(blade.a<.36)discard;
   rgb+=(blade.r-.52)*.32;
  }
  rgb+=.09*n(uv*7.)+.052*key;
 }else{rgb=vec3(1.);}
 float shadowing=(type==0||type==6?.073:type==7?.04:.215)*(1.-sun);
 rgb*=vec3(1.)-vec3(1.,.94,.78)*shadowing;
 float air=1.-exp(-.00067*max(0.,r-5.)*max(0.,r-5.));
 frag=vec4(mix(rgb,vec3(.797,.826,.869),air),1.);
}
