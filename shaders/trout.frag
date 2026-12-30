#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world,normal,axis,skin,selfCoord,sunCoord;
in float change,aux;
flat in float arm;
uniform float heart;
in vec3 rest;
flat in int kind;
uniform sampler2D field;
uniform sampler2DShadow shade,self;
uniform vec3 eye;
uniform vec2 slant;
uniform float time,dread;
out vec4 frag;
float n(vec2 v){return texture(field,v).r-.5;}
vec3 paint(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
vec3 hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yxz+33.33);
 return fract((q.xxy+q.yzz)*q.zyx);
}
// Distance to the nearest of a jittered field of spots, in spot radii.
vec2 spots(vec2 q,float cell,float chance,vec2 size){
 q=mat2(.81,.59,-.59,.81)*q;
 vec2 g=floor(q/cell);
 vec2 best=vec2(9.,0.);
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
  vec2 at=g+vec2(i,j);
  vec3 h=hash(at+91.);
  if(h.z>chance)continue;
  vec2 d=q-(at+.5+.74*(h.xy-.5))*cell;
  float r=mix(size.x,size.y,fract(h.z*31.7+h.x*3.1));
  float k=length(d*mix(vec2(1.,.82),vec2(.84,1.),h.x))/r;
  if(k<best.x)best=vec2(k,h.y);
 }
 return best;
}
struct Coat{vec3 color,marks;vec2 bump;float rough,metal,wet,height,glint;};
Coat trout(vec3 t,float v,float headed){
 Coat o;
 o.height=0.;o.glint=0.;
 float x=t.x,arc=abs(t.y);
 vec2 q=vec2(x,t.y);
 vec2 flank=vec2(x,arc+step(t.y,0.)*3.7);
 float mottle=n(flank*vec2(1.7,2.3))+.55*n(flank*vec2(5.3,6.1));
 float h=v+.34*mottle;
 vec3 c=mix(paint(.90,.87,.76),paint(.89,.78,.50),smoothstep(-1.02,-.74,h));
 c=mix(c,paint(.74,.575,.285),smoothstep(-.82,-.36,h));
 c=mix(c,paint(.545,.425,.205),smoothstep(-.44,.02,h));
 c=mix(c,paint(.335,.285,.150),smoothstep(-.02,.44,h));
 c=mix(c,paint(.175,.155,.095),smoothstep(.38,.90,h));
 // Cheek and gill plate: burnished, with a green-blue cast.
 float plate=smoothstep(.075,.12,x)*(1.-smoothstep(.195,.215,x))*headed;
 c=mix(c,paint(.62,.52,.27)*(1.+.5*mottle),plate*smoothstep(-.85,-.3,v)*(1.-smoothstep(.35,.8,v))*.75);
 c=mix(c,paint(.42,.47,.40),plate*smoothstep(.02,.30,n(flank*3.1)+.12)*.42);
 float snout=(1.-smoothstep(.03,.11,x))*headed;
 c=mix(c,paint(.27,.235,.135),snout*smoothstep(-.35,.45,v)*.75);
 // Scales lie in offset rows and thin out to bare skin on the head.
 float cover=mix(1.,smoothstep(.205,.245,x),headed)*(1.-smoothstep(.885,.93,x));
 vec2 g=vec2(x/.0074,arc/.0062);
 float blur=max(fwidth(g.x),fwidth(g.y));
 float row=floor(g.y);
 g.x+=.5*mod(row,2.);
 vec2 f=fract(g)-.5;
 vec3 each=hash(floor(g)+vec2(step(t.y,0.)*57.,11.));
 float crisp=cover*(1.-smoothstep(.22,.75,blur));
 float edge=length(f*vec2(1.,1.12)+vec2(.16,0.));
 float lap=smoothstep(.40,.60,edge);
 c*=1.+crisp*(.20*each.x-.07-.27*lap+.10*(1.-edge));
 o.bump=crisp*(f*vec2(.42,.34)+.13*(each.xy-.5));
 o.metal=cover*smoothstep(-.95,-.2,v)*(1.-smoothstep(.45,.95,v))*(.40+.35*crisp*each.y)+plate*.34;
 // Fine sensory line from gill to tail.
 float line=abs(v-.075+.05*(1.-smoothstep(.25,.45,x)))/max(fwidth(v)*1.2,.022);
 c*=1.-.24*(1.-smoothstep(.4,1.,line))*cover;
 // Dark spots with pale halos over the back, big and round on the plates.
 vec2 wob=vec2(n(q*13.),n(q*13.+.37))*.0026+vec2(n(q*3.1+.2),n(q*3.1+.6))*.011;
 float density=smoothstep(-.52,-.08,v+.2*mottle)*(1.-.35*smoothstep(.62,.9,x));
 vec2 dark=spots(q+wob,mix(.0205,.0190,plate),mix(.40,.60,density),mix(vec2(.0036,.0064),vec2(.0040,.0072),plate));
 // A second, finer scatter breaks up any sense of a grid.
 vec2 fine=spots(q.yx*vec2(1.,-1.)+wob.yx+.31,.0157,mix(.05,.50,smoothstep(-.1,.75,v)),vec2(.0018,.0040));
 if(fine.x<dark.x)dark=fine;
 float show=density*mix(1.,smoothstep(.035,.08,x),headed);
 float halo=(1.-smoothstep(1.35,2.3,dark.x))*smoothstep(.8,1.2,dark.x);
 c=mix(c,paint(.80,.69,.41),halo*show*.17*(1.-smoothstep(.5,.95,v)));
 float ink=1.-smoothstep(.72,1.12,dark.x);
 c=mix(c,mix(paint(.085,.062,.045),paint(.19,.12,.075),dark.y*.6),ink*show*.96);
 // Scarlet spots ringed in chalk blue straddle the lateral line.
 float band=(1.-smoothstep(.22,.50,abs(v+.10)))*mix(1.,smoothstep(.23,.29,x),headed)*(1.-smoothstep(.84,.9,x));
 vec2 red=spots(q*vec2(1.,1.)+wob*.7+.013,.036,.46,vec2(.0036,.0054));
 float ring=(1.-smoothstep(1.35,2.0,red.x))*band;
 c=mix(c,paint(.80,.78,.72),ring*.55);
 c=mix(c,paint(.76,.19,.07),(1.-smoothstep(.75,1.08,red.x))*band);
 // Keep the original spots before the pale trout belly fades them.
 o.marks=vec3(ink,halo,1.-smoothstep(.69,1.15,red.x));
 o.metal*=1.-max(ink*show,ring);
 // Mucus film.
 o.rough=.34+.10*n(q*21.);
 o.wet=1.;
 o.color=c;
 return o;
}
#include "vessels.glsl"
void pulse(inout Coat o,float k){
 Vessel v=vesselAt(rest,aux,k,kind==7,arm>.5);
 float pixel=clamp(fwidth(v.offset)*.55,.00025,.005);
 float ridge=vesselRelief(v,pixel);
 // Retain the underlying mottling. Only a slight cool tint follows the
 // pressure wave; its shape is carried by displacement and the wet film.
 float base=vesselRelief(v,pixel+.0045);
 float fold=max(0.,base-ridge);
 o.color*=mix(vec3(1.),vec3(.59,.73,.76),ridge)*(1.-.56*fold);
 o.rough=mix(o.rough,.276,.58*ridge);
 o.height=(ridge-.18*fold)*(.0022+.0049*v.beat);
}

// Skin is sampled in the grown rest shape, so marks follow the bones.
// A continuous 3D projection avoids a hard texture break down the belly.
void corrupt(inout Coat o,vec3 t,float v,float k){
 bool limb=kind==7;
 vec3 p=rest;
 vec2 q=vec2(p.x+.41*p.z,p.y+.69*p.z);
 vec2 warp=vec2(n(q*.76),n(q*1.04+.39));
 vec2 veinUV=q+.048*warp;
 float marbling=n(veinUV*1.66)+.54*n(q*4.8)+.23*n(q*12.);
 float pore=n(q*23.)+.45*n(q*50.);
 float head=limb?0.:1.-smoothstep(.21,.32,p.x);
 // Resolve the muzzle front-on, where a flank projection stretches.
 vec2 muzzle=vec2(p.y+.19*p.x,p.z-.24*p.x);
 float mottling=n(muzzle*3.1)+.56*n(muzzle*8.4)+.28*n(muzzle*21.);
 marbling=mix(marbling,mottling,head*.68);
 float mottled=smoothstep(-.33,.34,marbling);
 pore=mix(pore,n(muzzle*19.3)+.49*n(muzzle*51.2),head*.69);
 float back=smoothstep(.16,.88,v+.32*marbling);
 float rib=limb?0.:smoothstep(.435,.53,p.x)*(1.-smoothstep(.69,.775,p.x));
 float joint=limb?max(exp(-abs(aux-.36)*26.),exp(-abs(aux-.69)*37.)):0.;
 float face=length((vec2(p.x,abs(p.y))-vec2(.10,.048))*vec2(1.,.83));
 float orbit=length(vec2(face,p.z-.047));
 float socket=head*(1.-smoothstep(.021,.045,orbit));
 float mouth=head*(1.-smoothstep(.006,.028,abs(p.z+.033)))*(1.-smoothstep(.11,.19,p.x));
 // Cool olive shadows, translucent ochre over cartilage and a plum flush
 // at thin skin. Keep a scattering of the original trout's rusty ocelli.
 vec3 pallor=mix(paint(.65,.626,.46),paint(.305,.431,.383),mottled);
 vec3 blood=paint(.42,.18,.159);
 vec3 flesh=mix(pallor,blood,clamp(.31*joint+.25*smoothstep(.14,.5,marbling)+.55*mouth,0.,.84));
 vec3 hide=mix(paint(.084,.142,.131),paint(.264,.313,.196),mottled);
 float mantle=smoothstep(-.74,.42,v+.23*marbling+.11*pore);
 vec3 c=mix(flesh,hide,mantle);
 c=mix(c,o.color*vec3(.68,.78,.70),.10+.16*mantle);
 float dark=1.-smoothstep(.016,.07,dot(o.color,vec3(.26,.6,.14)));
 c*=1.-.39*dark*mantle;
 c=mix(c,paint(.58,.21,.095),.74*smoothstep(.12,.3,o.color.r-2.*o.color.g)*mantle);
 // Veins meander along the muscles, with thin capillary tributaries.
 float vessel=n(veinUV*vec2(.98,2.45)+.022*n(q*4.8))+.24*n(veinUV*4.);
 float width=clamp(fwidth(vessel),.008,.11);
 float capillary=n(veinUV*vec2(2.59,5.87)+.031*n(q*9.)+.4);
 float stem=1.-smoothstep(.011,.026+width,abs(vessel));
 float twigs=(1.-smoothstep(.005,.025+width,abs(capillary)))*(1.-smoothstep(.04,.22,abs(vessel)));
 float veins=(.50*stem+.29*twigs)*(1.-smoothstep(.08,.245,width))*(1.-.76*mantle);
 veins*=.28+.72*smoothstep(-.4,.24,n(q*1.35+.3));
 c*=mix(vec3(1.),vec3(.58,.72,.76),veins);
 // Staggered, chipped scales. Filter the grooves as they go subpixel.
 vec2 cells=vec2(t.x*85.,t.y*75.)+warp*.44;
 float blur=max(length(dFdx(cells)),length(dFdy(cells)));
 float detail=(1.-smoothstep(.34,1.1,blur))*(1.-.85*head);
 cells.x+=.5*mod(floor(cells.y),2.);
 vec2 f=fract(cells)-.5;
 vec3 each=hash(floor(cells)+8.);
 float arc=length((f+vec2(.21,0.))*vec2(.89,1.13));
 float groove=smoothstep(.43,.64,arc);
 float plates=detail*(.15+.61*mantle)*smoothstep(-.40,-.06,marbling+.35*each.y);
 c*=1.+plates*(.30*each.x-.46*groove+.1);
 vec2 bumps=plates*vec2(.61,.44)*f;
 // A hollow under each rib; creases follow the throat, lids and jaw.
 float channel=cos(6.283185*(p.x-.045*(1.-v))/.037);
 float crease=sin(280.*p.x+18.*p.z+2.1*marbling);
 float lid=sin(orbit*652.+.75*marbling)*socket;
 // Speckled patches remain on the snout where scales thin out.
 vec2 plateUV=p.xy+.37*p.z+warp*.009;
 vec2 fleck=spots(plateUV,.012,.47,vec2(.0016,.0038));
 float spotsLeft=head*smoothstep(-.24,.2,v)*(1.-socket);
 c+=paint(.46,.39,.212)*spotsLeft*(1.-smoothstep(.9,1.8,fleck.x))*.43;
 c*=1.-.72*spotsLeft*(1.-smoothstep(.65,1.1,fleck.x));
 c*=1.+.18*channel*rib+.075*crease*head+.185*pore+.20*lid;
 c=mix(c,paint(.128,.049,.058),socket*.74);
 c*=1.-.31*exp(-abs(p.x-.079)*240.-abs(p.z-.04)*110.)*head;
 c=mix(c,paint(.073,.094,.085)*(1.+.49*pore),.49*back);
 // Mucus runs along the relaxed long axis of each limb. The film
 // stays attached to the moving skin, even between bone transforms.
 // Keep the film continuous with the chest, then turn the
 // rivulets down the length of the upper arm.
 float forelimb=limb && arm>.5?smoothstep(.0,.19,aux):0.;
 float down=mix(p.x,.445+aux,forelimb);
 float lateral=p.y-sign(p.y)*.643*aux*forelimb;
 vec2 filmUV=mix(vec2(lateral+.28*p.z,down+.14*p.z),vec2(p.y+.25*p.x,-p.z+.12*p.x),head);
 filmUV.x+=.006*n(filmUV*vec2(2.9,1.3))+.0016*n(q*4.7);
 filmUV.x+=head*(.006*n(muzzle*2.25)+.004*mottling);
 float flow=n(filmUV*vec2(6.3,.63))+.27*n(filmUV*vec2(14.3,1.3));
 float streak=smoothstep(.145,.38,flow+.23*marbling+.065*head*pore);
 float pool=smoothstep(.06,.42,.73*marbling+.4*flow+.28*mouth+.25*socket-.16*channel*rib);
 // Scattered convex droplets with a soft meniscus. One random centre
 // inside each cell leaves a margin at the boundary with no wrap seam.
 vec2 grid=filmUV*vec2(52.,38.)+.42*warp;
 vec3 drop=hash(floor(grid)+.42);
 vec2 local=fract(grid)-.5-.53*(drop.xy-.5);
 local.y*=.89+.29*drop.x;
 float d=length(local)/(.068+.14*drop.z);
 float aa=min(.78,length(fwidth(grid))*3.);
 float bead=(1.-smoothstep(.22,1.02+aa,d))*smoothstep(.43,.79,drop.y)*(1.-smoothstep(.33,.72,aa));
 vec2 glintUV=local/(.068+.14*drop.z);
 float pin=length(glintUV-vec2(.28,-.31));
 float lens=(1.-smoothstep(.09,.36+.33*aa,pin))*smoothstep(.39,.77,drop.y);
 float glaze=smoothstep(.19,.44,flow+.15*pore);
 o.glint=k*(lens*(1.-smoothstep(.35,.74,aa))+.11*glaze);
 float slime=clamp(.35+.47*pool+.46*streak+.6*bead+.29*mouth+.21*socket,0.,1.);
 c*=mix(vec3(.93,.91,.92),vec3(.61,.73,.72),slime);
 c=mix(c,paint(.219,.091,.093),.31*smoothstep(.12,.54,marbling)*smoothstep(.06,.41,-flow));
 c*=1.-.26*bead-.065*streak;
 c*=1.+head*(.19*mottling+.14*pore);
 c=mix(c,paint(.22,.077,.088),head*.33*smoothstep(.18,.44,mottling)*smoothstep(-.1,.5,-v));
 // Carry the head's deep olive into the shoulders. Preserve a lighter
 // sternum and let the original trout markings show through at the sides.
 float limbMask=limb?smoothstep(.0,.19,aux):0.;
 float shoulder=mix(1.-smoothstep(.48,.84,p.x),1.-smoothstep(.12,.52,aux),limbMask);
 float flank=mix(smoothstep(.012,.115,abs(p.y)),.76,limbMask);
 float reach=(1.-head)*(1.-mix(smoothstep(.83,1.06,p.x),smoothstep(.61,.80,aux),limbMask));
 float shadeBody=reach*(.48+.32*shoulder+.20*flank);
 c=mix(c,c*vec3(.58,.68,.655)+hide*.055,shadeBody);
 float pattern=reach*(.22+.78*flank)*(.37+.63*shoulder)*(.8+.36*marbling);
 c*=1.-.48*o.marks.x*pattern;
 c=mix(c,paint(.63,.634,.522),.094*o.marks.y*pattern);
 c=mix(c,paint(.47,.184,.09),.35*o.marks.z*pattern);
 if(arm<.5 && p.x>.60 && p.x<1.22){
  float d=abs(p.y);
  float ventral=smoothstep(-.008,.034,-p.z);
  float base=smoothstep(.82,.964,p.x)*(1.-smoothstep(.022,.070,d));
  float medial=smoothstep(.03,.115,aux)*(1.-smoothstep(.17,.30,aux));
  c*=1.-.50*base*(1.-.78*medial);

  float angle=sqrt(d*d+.000065);
  float arc=p.x-.62*angle+2.55*angle*angle+.004*sin(46.*p.y)+.002*warp.x;
  float track=d-.044-.23*(p.x-.786)+.004*warp.y;
  float tendon=exp(-pow(abs(track)/.012,2.));
  float zone=ventral*exp(-pow(abs(p.x-.795)/.12,2.));
  float groove=0.;
  for(int j=0;j<4;j++){
   float b=float(j);
   float h=arc-(.698+.040*b-.00083*b*b);
   groove+=exp(-pow(abs(h-.014)/.0044,2.));
  }
  float inner=1.-smoothstep(-.014,.012,track);
  float fibre=n(vec2(track*72.,p.x*2.));
  c=mix(c,paint(.061,.152,.13)*(.75+.53*marbling),.48*zone*(1.-inner));
  c=mix(c,paint(.57,.55,.406)*(.86+.60*fibre),.48*zone*tendon);
  c*=1.-zone*(.54*groove*inner+.32*exp(-pow(abs(track+.015)/.006,2.)));
  o.height+=k*zone*(.0019*tendon-.0014*groove*inner);

 }
 o.color=mix(o.color,c,k);
 o.metal=mix(o.metal,.017+.042*mantle,k);
 o.rough=mix(o.rough,clamp(.365-.11*mantle+.085*pore-.09*veins+.10*groove*plates,.21,.57),k);
 o.wet=mix(1.,slime,k);
 o.rough=mix(o.rough,.182+.045*pore,.84*slime*k);
 bumps+=.29*vec2(n(q*vec2(20.,7.)),n(q*vec2(9.,21.)+.4));
 bumps.x+=.06*crease*head+.14*lid+.068*veins;
 o.bump=mix(o.bump,bumps*(.88-.49*slime),k);
 pulse(o,k);
 o.height+=k*(.00086*streak+.00038*flow+.00162*bead+.00014*pore);
}
vec3 surroundings(vec3 r,float rough){
 float trunks=n(vec2(atan(r.x,r.y)*.62,r.z*.16))*(1.-rough);
 vec3 low=mix(vec3(.075,.040,.024),vec3(.17,.16,.155),smoothstep(-.55,-.05,r.z));
 vec3 e=mix(low,vec3(.66,.74,.86),smoothstep(.02-rough*.5,.52+rough*.4,r.z+.9*trunks));
 return e;
}
float occlusion(sampler2DShadow map,vec3 p,float bias,float spread){
 if(any(lessThan(p,vec3(.005)))||any(greaterThan(p,vec3(.995))))return 1.;
 p.z-=bias;
 vec2 w=vec2(spread,spread*.4);
 float lit=texture(map,p);
 for(int i=0;i<4;i++){lit+=texture(map,p+vec3(w,0.));lit+=texture(map,p+vec3(w*.5+w.yx*vec2(-.5,.5),0.));w=vec2(-w.y,w.x);}
 return lit/9.;
}
float lobe(float nh,float rough){float a=rough*rough;float d=nh*nh*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
void main(){
 vec3 V=normalize(eye-world);
 vec3 N=normalize(normal);
 if(kind==1||kind==3){if(dot(N,V)<0.)N=-N;}
 vec3 T=normalize(axis-N*dot(axis,N)+1e-5);
 vec3 B=cross(N,T);
 Coat o;
 o.height=0.;o.glint=0.;
 o.bump=vec2(0.);o.metal=0.;o.rough=.4;o.wet=1.;o.color=vec3(.5);
 float through=0.,hollow=1.,gleam=1.;
 float k=change;
 if(kind==0){
  o=trout(skin,skin.z,1.);
  corrupt(o,skin,skin.z,k);
  float inside=smoothstep(.12,.62,aux);
  vec2 q=vec2(skin.x,skin.y);
  float fold=n(q*vec2(9.,31.))+.5*n(q*vec2(31.,60.));
  vec3 meat=mix(paint(.86,.72,.60),paint(.50,.17,.16),k)*(1.+.8*fold);
  // Human lips, painted by nobody, on the rim of both jaws.
  float rim=smoothstep(.0,.10,aux)*(1.-smoothstep(.35,.75,aux))*(1.-smoothstep(.095,.13,skin.x));
  o.color=mix(o.color,meat,inside);
  o.color=mix(o.color,paint(.60,.33,.31)*(1.+.9*n(q*vec2(70.,9.))),rim*k*.92);
  o.metal*=1.-inside;
  hollow=mix(1.,mix(.92,.10,smoothstep(.035,.150,skin.x)),inside);
  // Open gill slits.
  float neck=smoothstep(.205,.222,skin.x)*(1.-smoothstep(.258,.272,skin.x))*k;
  float slit=.5+.5*cos(6.2831853*(mix(.26,.34,(skin.x-.21)/.06)-.012*skin.z)/.0185);
  float gash=neck*slit*slit*(1.-smoothstep(.25,.6,abs(skin.z)));
  o.color=mix(o.color,paint(.40,.045,.045),gash*.92);
  hollow*=1.-.5*gash;
 }else if(kind==7){
  float x=mix(.42,.84,clamp((skin.x-.42)/.62,0.,1.));
  bool shaft=aux<.8;
  o=trout(vec3(shaft?skin.x:x,skin.y,0.),shaft?skin.z:skin.z*.85+.12,0.);
  corrupt(o,vec3(skin.x,skin.y,0.),shaft?skin.z:skin.z*.7+.05,k);
  // Carry the torso colour across the girdles. A little flush
  // travels out along the limb instead of marking a ring at the socket.
  float raw=(arm>.5?.48*smoothstep(.0,.16,aux):.08)*k*(1.-k)*(1.-smoothstep(.03,.26,abs(aux-.52*k)));
  o.color=mix(o.color,paint(.62,.20,.18),clamp(raw,0.,.85));
  o.color=mix(o.color,paint(.13,.12,.13),.55*smoothstep(.74,.98,aux)*k);
 }else if(kind==1){
  int id=int(skin.z+.5);
  float r=skin.x,b=aux;
  float split=mix(cos(6.2831853*r),cos(12.5663706*r),smoothstep(.42,.60,b));
  float ray=smoothstep(.25,.95,split);
  float frayed=n(vec2(r*.31,float(id)*.17));
  if(b>.955+.09*frayed-.05*(1.-ray))discard;
  vec3 c=id==0?paint(.52,.43,.23):id==1?paint(.47,.38,.17):id==4?paint(.50,.39,.20):id==2?paint(.68,.52,.27):paint(.76,.59,.31);
  c*=.80+.34*ray+.5*n(vec2(r*.4,b*1.4));
  c=mix(c,c*.62,.5*smoothstep(.45,1.,b)*float(id==4||id==0));
  if(id==0){vec2 d=spots(vec2(r*.0085,b*.085),.0165,.72,vec2(.0032,.0050));c=mix(c,paint(.10,.07,.05),(1.-smoothstep(.7,1.15,d.x))*.9);}
  // Scaled skin runs a little way out over the tail rays.
  if(id==4)c=mix(paint(.40,.33,.17)*(.85+.4*n(vec2(r*3.,b*9.))),c,smoothstep(.10,.34,b+.10*n(vec2(r*.8,.3))));
  if(id==1){c=mix(c,paint(.86,.30,.10),smoothstep(.55,.85,b)*.9);}
  if(id==5||id==6||id==2)c=mix(c,paint(.92,.88,.78),(1.-smoothstep(.035,.075,skin.y))*.85);
  float tear=n(vec2(r*.23,b*.9+float(id)*.3))+.5*n(vec2(r*.9,b*2.7));
  // The paired fin membranes stretch between the digits. Preserve
  // their roots and the load-bearing rays of the shrinking tail.
  if(id==4)tear*=smoothstep(.52,.89,b);
  if(k>.05&&tear*k>.33-.17*b&&id!=1&&id<5)discard;
  vec3 web=mix(paint(.20,.15,.16),paint(.44,.22,.21),smoothstep(-.1,.3,tear))*(.7+.5*ray);
  float vein=1.-smoothstep(.01,.05,abs(n(vec2(r*.6,b*1.1))));
  o.color=mix(c,web*(1.-.45*vein),k*.9);
  o.bump=vec2(0.,.42*sin(6.2831853*r));
  o.rough=.36;
  through=mix(.62,.40,k)*(1.-.5*ray);
 }else if(kind==2){
  vec3 u=normalize(skin);
  float r=acos(clamp(u.z,-1.,1.)),a=atan(u.y,u.x);
  float fibre=n(vec2(a*.95,r*.35))+.6*n(vec2(a*2.9,r*.5+.4));
  // Trout: jet pupil, thin gold ring, bronze iris.
  float pr=.46+.05*cos(a);
  vec3 fish=mix(paint(.50,.38,.15),paint(.13,.095,.05),smoothstep(-.10,.22,fibre+.45*(r-.75)));
  fish=mix(paint(.93,.74,.34),fish,smoothstep(pr+.03,pr+.15,r));
  fish=mix(vec3(.0015),fish,smoothstep(pr-.02,pr+.025,r));
  fish=mix(fish,paint(.07,.055,.04),smoothstep(.98,1.22,r));
  // Afterwards: a small, pale, entirely human iris in a bloodshot white.
  float hp=.161+.012*sin(time*.7)+.009*sign(rest.y);
  vec3 human=mix(paint(.73,.646,.345),paint(.165,.312,.29),smoothstep(-.14,.23,fibre+.68*(r-.29)));
  human*=.73+.27*smoothstep(.18,.25,r)+.24*fibre;
  human=mix(human,paint(.05,.07,.09),smoothstep(.41,.49,r));
  human=mix(vec3(.001),human,smoothstep(hp-.015,hp+.02,r));
  vec2 w=vec2(a*.46,r*.62);
  float red=1.-smoothstep(.003,.035,abs(n(w*vec2(3.,1.1)+.16*n(w*4.))));
  red+=.7*(1.-smoothstep(.003,.028,abs(n(w*vec2(6.5,2.)+.3+.12*n(w*9.)))));
  vec3 white=mix(paint(.80,.75,.62),paint(.66,.09,.07),clamp(red*smoothstep(.50,1.15,r)*.92,0.,1.));
  white=mix(white,paint(.55,.12,.10),smoothstep(.95,1.5,r)*.8)*(1.-.72*smoothstep(.62,1.35,r));
  float flush=smoothstep(.53,1.35,r+.12*fibre);
  white*=vec3(.94,.94,.90)-vec3(.18,.42,.42)*flush;
  human=mix(human,white,smoothstep(.48,.524,r));
  o.color=mix(fish,human,smoothstep(.25,.75,k));
  o.rough=.09;gleam=1.8;
 }else if(kind==3){
  vec2 q=skin.xy;
  if(aux<-.5){
   o.color=mix(paint(.78,.60,.50),paint(.52,.19,.20),k)*(1.+1.3*n(skin.xy*vec2(17.,29.)));
   hollow=mix(.85,.22,smoothstep(.12,.19,skin.x));
   o.bump=vec2(n(skin.xy*47.),n(skin.xy*47.+.5))*.8;
  }else{
   float strand=n(vec2(q.x*31.,q.y*.35))+.5*n(vec2(q.x*70.,q.y*.6));
   vec3 cheek=mix(paint(.80,.68,.36),paint(.55,.45,.25),smoothstep(-.1,.3,strand));
   vec3 sinew=mix(paint(.55,.16,.14),paint(.20,.05,.05),smoothstep(-.15,.2,strand));
   o.color=mix(cheek,sinew,k);
   if(k>.4&&strand>.24-.18*sin(q.y*3.1416)*(k-.4))discard;
   // Inside the gape, the wet membrane sees little of the open sky.
   // Break up its grazing reflection along the stretched fibres.
   hollow=mix(.72,.47,k);
   o.wet=mix(1.,.16+.21*smoothstep(-.12,.41,strand),k);
   o.bump=k*vec2(.24*strand,.11*n(q*vec2(21.,.5)));
   gleam=mix(1.,.46,k);
  }
  o.rough=.30;through=.25;
  hollow*=1.-.20*k;
 }else if(kind==4){
  // Stained dentine below an enamel shell. UV runs across the
  // tooth face and up its length, so small pits cannot encircle it.
  vec3 id=hash(vec2(skin.x,11.7));
  float u=skin.y,h=aux;
  vec2 uv=vec2(u*.46,h)+id.xy*8.;
  float grit=n(uv*2.3);
  float fibre=n(uv*vec2(1.65,.17))+.44*n(uv*vec2(3.7,.43));
  float neck=1.-smoothstep(.09,.53,h+.075*fibre);
  float corner=smoothstep(.68,.96,abs(u));
  float edge=smoothstep(.72,.99,h+.06*grit);
  float craze=abs(u-.53*sign(id.z-.5)+.23*(h-.8)+.037*n(uv*.62));
  float split=(1.-smoothstep(.008,.019+fwidth(u)*.5,craze))*smoothstep(.55,.91,h)*step(.67,id.y);
  vec3 ivory=mix(paint(.85,.785,.658),paint(.785,.68,.507),id.x);
  ivory=mix(ivory,paint(.52,.34,.187),neck*(.48+.33*id.y)+corner*.17);
  ivory=mix(ivory,paint(.745,.79,.746),edge*.52);
  ivory*=1.+.092*fibre+.052*grit-.36*split;
  float socket=1.-smoothstep(.105,.226,h-.098*u*u+.046*grit);
  o.color=mix(paint(.93,.90,.80),mix(ivory,paint(.355,.077,.085),socket),k);
  hollow=mix(1.,(.94-.29*neck-.23*corner)*(1.-.51*smoothstep(.072,.135,rest.x)),k);
  o.rough=.225+.043*fibre+.061*neck;
  o.height=k*(.000044*fibre-.000065*split);
  through=.15*edge;
 }else if(kind==8){
  o.color=paint(.31,.305,.24);
  o.rough=.14;
  o.wet=1.1;
  gleam=1.65;
  through=.48;
  hollow=.66;
 }else if(kind==5){
  o.color=paint(.090,.088,.095)*(.45+.9*aux)+.02*n(skin.xy*vec2(9.,60.));
  o.metal=.32;o.rough=.24;hollow=.30+.70*aux;
 }else{
  o.color=mix(paint(.70,.55,.30),paint(.11,.085,.075),k)*(1.+n(skin.xy*31.));
  o.rough=.20;
 }
 // Convert the rounded vessel height to a surface gradient, so the
 // lamp highlight rolls over the swelling instead of flashing in place.
 vec3 dx=dFdx(world),dy=dFdy(world);
 vec3 u=cross(dy,N),v=cross(N,dx);
 float area=dot(dx,u);
 vec3 grad=(u*dFdx(o.height)+v*dFdy(o.height))*sign(area)/max(abs(area),1e-8);
 N=normalize(N+T*o.bump.x+B*o.bump.y-grad*inversesqrt(1.+dot(grad,grad)));
 vec3 L=normalize(vec3(-slant,1.));
 float face=dot(N,L);
 float sun=mix(occlusion(shade,sunCoord,.0016,.0007),1.,dread*.85);
 float own=occlusion(self,selfCoord,.0065+.008*(1.-max(face,0.)),.0022);
 float lit=min(sun,own);
 float shy=clamp(dot(N,V),0.,1.);
 vec3 R=reflect(-V,N);
 vec3 H=normalize(L+V);
 float nh=max(dot(N,H),0.);
 // Overcast sky by day. As the scene turns, one hard lamp and a red ember.
 vec3 keyColor=mix(vec3(1.05,1.0,.93)*1.05,vec3(1.,.963,.873)*2.14,dread);
 vec3 sky=mix(vec3(.72,.80,.92)*.78,vec3(.109,.172,.22)*.78,dread);
 vec3 bounce=mix(vec3(.40,.33,.27)*.62,vec3(.060,.058,.060),dread);
 float up=.5+.5*N.z;
 vec3 ambient=mix(bounce,sky,up)*mix(.45,1.,own)*hollow;
 vec3 F0=mix(vec3(.035),o.color*1.15+.03,o.metal);
 vec3 diffuse=o.color*(1.-.55*o.metal);
 // Light bleeds a little way past the terminator in wet flesh.
 vec3 wrap=clamp((face+vec3(.24,.13,.09))/(1.+vec3(.24,.13,.09)),0.,1.);
 vec3 c=diffuse*(ambient+keyColor*wrap*mix(.10,1.,lit)*hollow*.80);
 c+=diffuse*through*keyColor*max(-face*.8+.35,0.)*.55*mix(.4,1.,sun);
 float broad=lobe(nh,clamp(o.rough+.16,.2,.9)),film=lobe(nh,clamp(o.rough*.55,.05,.5));
 float grazing=max(face,0.)*lit*hollow;
 float mucosa=(kind==0||kind==7)?k:0.;
 // A broad, damp substrate sits under a smoother dielectric film.
 // Limit the pin-light peak on the film, then reflect an extended strip
 // of cold sky so rivulets stay legible even away from the key light.
 float direct=mix(film*.02475,min(film,60.)*(.009+.035*o.wet),mucosa);
 c+=keyColor*grazing*(F0*broad*.42+direct*gleam);
 // Narrow warm scattering through thin areas and a cool edge from
 // the sky across the wet side of the skull, forearms and knuckles.
 if(kind==0 || kind==7){
  float edge=pow(1.-shy,1.85);
  float spill=max(0.,dot(N,normalize(vec3(-.82,.47,.39))));
  c+=k*hollow*(vec3(.32,.092,.048)*edge*(.33+.67*max(-face,0.))
    +vec3(.23,.49,.58)*spill*(.08+.52*edge));
 }
 if(mucosa>0. || kind==4 || kind==2){
  float filmMask=kind==2?.81:kind==4?.36:pow(o.wet,1.38);
  vec3 strip=normalize(vec3(-.54,-.79,.38));
  vec3 right=normalize(cross(strip,vec3(0.,0.,1.)));
  vec3 upStrip=cross(right,strip);
  vec2 l=vec2(dot(R,right),dot(R,upStrip));
  float width=mix(.165,.052,filmMask);
  float line=exp(-dot(l*l,vec2(3.7,1./(width*width))))*smoothstep(.38,.84,dot(R,strip));
  float returnLight=pow(max(0.,dot(R,normalize(vec3(.87,-.47,.22)))),24.);
  float wetEdge=pow(1.-shy,3.);
  float strength=k*filmMask*hollow*(.4+.6*own);
  c+=strength*(vec3(.54,.78,.88)*line+vec3(.36,.42,.39)*returnLight);
  // A second, vertical strip picks out convex ribs and the meniscus
  // of each bead as the creature sways under the pool light.
  vec3 wall=normalize(vec3(.36,-.93,.025));
  float arc=dot(R,normalize(vec3(.93,.36,0.)));
  float sheen=exp(-arc*arc*82.-R.z*R.z*1.8)*smoothstep(.36,.81,dot(R,wall));
  c+=strength*vec3(.46,.63,.66)*sheen;
  c+=strength*vec3(.078,.136,.151)*(.19+wetEdge);
  c+=o.glint*vec3(.47,.71,.82)*hollow*(.12+.64*max(face,0.)+.42*wetEdge+.35*sheen);
 }
 if(kind==8){
  c+=vec3(.18,.25,.26)*(.37+pow(1.-shy,2.)+.25*skin.x);
 }
 float quiet=mix(1.,.22,dread);
 c+=surroundings(R,.55)*F0*hollow*o.metal*1.1*quiet;
 float ripple=n(skin.xy*vec2(5.,9.)+vec2(time*.03,0.))*.10;
 c+=surroundings(normalize(R+ripple*T),.12)*(.022+.62*pow(1.-shy,4.2))*hollow*gleam*o.wet*quiet;
 vec3 ember=normalize(vec3(.72,.62,.12));
 float rim=pow(1.-shy,2.4)*max(dot(N,ember)*.7+.45,0.);
 float sheltered=kind==3?1.-.82*k:1.;
 if((kind==0 || kind==7)&&arm<.5)rim*=1.-.94*smoothstep(.81,.94,rest.x)*(1.-smoothstep(.025,.072,abs(rest.y)));
 rim*=sheltered;
 c+=dread*dread*rim*vec3(.62,.045,.028)*.95*mix(.35,1.,hollow);
 vec3 cold=normalize(vec3(-.85,.40,.25));
 c+=sheltered*dread*pow(1.-shy,3.)*max(dot(N,cold)*.8+.2,0.)*vec3(.20,.30,.36)*.9;
 if(kind==2){
  vec3 lamp=normalize(L+vec3(0.,0.,.25));
  c+=vec3(1.)*smoothstep(.979,.993,dot(R,lamp))*mix(.75,1.2,dread);
  c+=k*vec3(.71,.88,.99)*smoothstep(.992,.998,dot(R,normalize(vec3(-.33,-1.,.21))));
 }
 if((kind==0||kind==7)&&arm<.5){
  float fold=(1.-smoothstep(.94,1.10,rest.x))*smoothstep(.801,.907,rest.x)*(1.-smoothstep(.022,.070,abs(rest.y)));
  float seam=1.-smoothstep(.002,.037,abs(rest.y));
  c*=1.-vec3(.69,.62,.59)*fold*k*mix(.24,.75,seam);
 }
 c=c/(1.+.22*c);
 vec3 rgb=pow(max(c,0.),vec3(1./2.2));
 float far=max(0.,length(eye-world)-5.);
 frag=vec4(mix(rgb,vec3(.797,.826,.869),1.-exp(-.00067*far*far)),1.);
}
