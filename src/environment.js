import {setupSky,skyBodies} from './night-sky.js';
import * as T from 'three';
import {baySurface} from './bay-surface.js';
import {uragaSurface} from './uraga-surface.js';
import {ariakeSurface} from './ariake-surface.js';
import {apronShader} from './chiba-apron.js';
import {addMarks} from './marks.js';
import {capePatch} from './cape-patch.js';
import capeSamples from '../data/cape-relief.json' with {type:'json'};
import {fitLightGround} from './light-ground.js';
import {gradeSecondFort,addSecondFort} from './second-fort.js';
import {baySea} from './uraga-sea.js';
import {waterFinish,waterLight} from './quay-water.js';
import {clamp} from './simulation.js';
import {conditionLimits} from './conditions.js';

// A seamless, seeded height field. RG stores slopes and BA carries two
// noise bands used for glints, shore colours, sky and propeller wash.
function makeSurfaceTexture() {
  const size=512, n=size*size;
  const h=new Float32Array(n), bytes=new Uint8Array(n*4);
  let seed=33101;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let f=4;f<=128;f*=2) {
    const g=Float32Array.from({length:f*f},rand);
    const a=(x,y)=>g[(x%f)+(y%f)*f];
    const smooth=t=>t*t*(3-2*t);
    for(let j=0;j<n;j++) {
      const x=j%size*f/size, y=Math.floor(j/size)*f/size, i=x|0,k=y|0;
      const u=smooth(x-i),v=smooth(y-k);
      const value=(a(i,k)*(1-u)+a(i+1,k)*u)*(1-v)+(a(i,k+1)*(1-u)+a(i+1,k+1)*u)*v;
      h[j]+=value*Math.pow(4/f,0.84);
      if(f===4) bytes[j*4+2]=value*106;
      if(f===8 || f===16) bytes[j*4+2]+=value*(f===8?85:63);
      if(f===32) bytes[j*4+3]=value*140;
      if(f===64 || f===128) bytes[j*4+3]+=value*(f===64?67:46);
    }
  }
  for(let j=0;j<n;j++) {
    const i=j%size;
    // Slopes are per unit of water surface, not per texel.
    const gain=1660*size/256;
    bytes[4*j]=clamp(127.5+(h[j-i+(i+1)%size]-h[j-i+(i+size-1)%size])*gain,0,255);
    bytes[4*j+1]=clamp(127.5+(h[(j+size)%n]-h[(j+n-size)%n])*gain,0,255);
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter; tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true; tex.anisotropy=8; tex.needsUpdate=true;
  return tex;
}

// Integer wave vectors make a periodic narrow-band surface. The two slope
// channels, elevation and curvature refer to the SAME crests. A lookup table
// avoids trigonometry in the per-pixel loop. Built once, never per frame.
function waveTile(){
  const size=512,n=size*size, h=new Float32Array(n*4), bytes=new Uint8Array(n*4);
  let seed=70223;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const sin=Float32Array.from({length:size},(_,i)=>Math.sin(i*2*Math.PI/size));
  for(let j=0;j<72;j++){
    const dir=(random()+random()-1)*1.72,f=5+random()*11;
    const x=Math.round(f*Math.sin(dir)),z=Math.round(f*Math.cos(dir));
    const phase=Math.floor(random()*size), amplitude=(.55+.45*random())/f;
    for(let v=0,i=0;v<size;v++){
      for(let u=0,t=phase+z*v;u<size;u++,i+=4,t+=x){
        const grad=-sin[(t+size/4)&(size-1)]*amplitude,rise=sin[t&(size-1)]*amplitude;
        h[i]+=grad*x;h[i+1]+=grad*z;h[i+2]+=rise;h[i+3]+=rise*(x*x+z*z);
      }
    }
  }
  for(let c=0;c<4;c++){
    let e=0;
    for(let i=c;i<h.length;i+=4)e+=h[i]*h[i];
    const k=43*Math.sqrt(n/e);
    for(let i=c;i<h.length;i+=4)bytes[i]=clamp(Math.round(127.5+h[i]*k),0,255);
  }
  const tex=new T.DataTexture(bytes,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=8;tex.needsUpdate=true;
  return tex;
}

// A visual tint based on proximity to mapped coastlines, not bathymetry.
function shoreTint({bounds:[west,north,east,south],polygons}){
  const width=512,height=Math.round(width*(south-north)/(east-west));
  const data=new Uint8Array(width*height),scale=width/(east-west);
  for(const ring of polygons){
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring){
      const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*scale));
      for(let k=0;k<steps;k++){
        const px=Math.floor((x+(u-x)*k/steps-west)*scale),py=Math.floor((z+(v-z)*k/steps-north)*scale);
        if(px>=0&&px<width&&py>=0&&py<height)data[px+py*width]=255;
      }
      x=u;z=v;
    }
  }
  for(const sign of [1,-1]){
    const row=width*sign;
    for(let k=0;k<data.length;k++){
      const i=sign===1?k:data.length-1-k,x=i%width;
      if(i-row<0||i-row>=data.length||x===0||x===width-1)continue;
      data[i]=Math.max(data[i],data[i-sign]-16,data[i-row]-16,
        data[i-row-1]-23,data[i-row+1]-23);
    }
  }
  const tex=new T.DataTexture(data,width,height,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
}

const vertex=`
varying vec3 wp;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`;

// Each wave is [length, amplitude, bearing of travel, phase]. Use the
// same deep-water dispersion and phase for the hull, surface and wake.
const waves=[[24,.092,142,1.2],[13.8,.063,119,2.6],[8.1,.039,166,-1.1],[5.3,.021,87,0]].map(
  ([wavelength,a,deg,phase])=>{
    const k=2*Math.PI/wavelength, direction=deg*Math.PI/180;
    return {a,x:k*Math.sin(direction),z:-k*Math.cos(direction),omega:Math.sqrt(9.81*k),phase};
  });
const coefficients=key=>'vec4('+waves.map(w=>w[key].toFixed(9)).join(',')+')';
// Wind speed in m/s drives the whole sea state: swell height here, chop,
// whitecaps and reflection roughness in the fragment shader. Default 8 m/s
// preserves the original hull motion. Set via env.setWind(ms) or
// a ?wind= URL parameter in the fixed scenario.
// Four times the RMS elevation of the short-wave bands. Extra energy
// belongs to longer swell, not ever-steeper ripples beneath a small boat.
const bandHeight=Math.sqrt(8*waves.reduce((sum,w)=>sum+w.a*w.a,0));
const bandCrest=waves.reduce((sum,w)=>sum+w.a,0);
export const swell=`
uniform float time;
uniform float swellGain;
uniform vec4 longWave;
uniform vec2 waveOrigin;
vec3 surface(vec2 p) {
  const vec4 kx=${coefficients('x')}, kz=${coefficients('z')};
  const vec4 amp=${coefficients('a')}, omega=${coefficients('omega')};
  vec4 angle=p.x*kx+p.y*kz-time*omega+${coefficients('phase')};
  vec4 gradient=-amp*cos(angle);
  vec3 wave=vec3(dot(gradient,kx),dot(amp,sin(angle)),dot(gradient,kz))
    *swellGain;
  if(longWave.z>0.){
    float a=dot(p,longWave.xy)-time*longWave.w;
    wave.y+=longWave.z*sin(a);
    wave.xz-=longWave.xy*longWave.z*cos(a);
  }
  // The outer mesh has coarser cells. Suppress the short waves before
  // their wavelengths fall below the sampling limit.
  return wave*(1.-smoothstep(46.,103.,length(p-waveOrigin)));
}`;
const seaVertex=`
${swell}
varying vec3 wp;
varying vec2 normalSlope;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  vec3 wave=surface(wp.xz);
  wp.y+=wave.y;
  normalSlope=wave.xz;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
}`;

// The vessel samples the wave over its waterline. Filtering the spectrum
// by the hull dimensions prevents a short ripple pitching a large ship.
function hullMotion(x,z,time,length,heading,gain,long) {
  const sn=Math.sin(heading), cs=Math.cos(heading);
  const beam=Math.max(2.4,length*.145);
  let y=0,pitch=0,roll=0;
  for(let i=0;i<waves.length+Number(long.z>0);i++) {
    const w=waves[i],kx=w?w.x:long.x,kz=w?w.z:long.y;
    const phase=kx*x+kz*z-(w?w.omega:long.w)*time+(w?w.phase:0);
    const forward=kx*sn-kz*cs, right=kx*cs+kz*sn;
    const attenuation=1/(1+(forward*length*.20)**2+(right*beam*.24)**2);
    const rise=(w?w.a*gain:long.z)*attenuation;
    y+=Math.sin(phase)*rise;
    const gradient=Math.cos(phase)*rise;
    pitch+=gradient*forward;
    roll+=gradient*right;
  }
  const damp=Math.min(1,Math.sqrt(12/length));
  return {y:y*damp,pitch:pitch*damp*.72,roll:roll*damp*.63};
}

// Sky and water share a horizon colour even when the reflection texture
// contains no geometry. Existing sky/sea colours remain intact by day.
const atmosphere=`
uniform float daylight;
uniform float veil,shower;
uniform vec3 weatherFog,solarDir;
vec3 skyLight(vec3 base,float rise,float cloud,float overcast){
  float low=exp(-7.*rise);
  vec3 night=mix(vec3(.016,.034,.073),vec3(.147,.191,.251),low);
  night+=vec3(.046,.039,.042)*cloud*(.6+overcast*.4);
  float twilight=4.*daylight*(1.-daylight);
  vec3 twilightGlow=vec3(.29,.096,.024)*low*(1.-.78*overcast);
  vec3 light=mix(night,base,daylight*(.65+.35*daylight))+twilightGlow*twilight;
  return mix(light,weatherFog,veil*(.46+.54*low));
}`;
const sky=`
${atmosphere}
uniform vec3 sunVector,galPole,galCentre;
uniform float moonRadius,moonPhase,glow,galaxy;
uniform vec3 moonDir;
uniform float cloudCover;
varying vec3 wp;
uniform sampler2D tex;
uniform float time;
void main() {
  vec3 view=normalize(wp-cameraPosition);
  float rise=max(0.,view.y);
  vec3 col=mix(vec3(.882,.937,.962),vec3(.114,.473,.793),1.-exp(-5.4*rise));
  vec2 q=view.xz/(rise+.072)*vec2(.109,.154)+vec2(.27,-.48)+vec2(.00015,-.00008)*time;
  const mat2 turn=mat2(.8,-.6,.6,.8);
  vec4 bank=texture2D(tex,q);
  vec2 detail=turn*q*2.64+(bank.rg-.5)*.034;
  vec4 puffs=texture2D(tex,detail);
  vec4 fine=texture2D(tex,turn*detail*2.45);
  float cloud=bank.b*.55+puffs.b*.29+fine.b*.12+bank.a*.04;
  float cover=cloudCover-.5;
  float opacity=smoothstep(.493,.636,cloud+cover*.38)*smoothstep(.0,.095,cloudCover)*smoothstep(.012,.099,rise);
  // Reuse the slopes packed with the density to light both cloud layers.
  // This leaves two of the five texture reads for low banks and cirrus.
  float lit=clamp(.59-dot(bank.rg-.5,solarDir.xz)*.54+(fine.a-.5)*.27,.0,1.);
  vec3 vapour=mix(vec3(.708,.79,.87),vec3(1.05,1.037,1.),lit);
  float overcast=smoothstep(.5,1.,cloudCover);
  // A sloping bank of low cumulus and thin high cirrus. Their parallax and
  // lighting vary separately. Keep an open blue sector in fair weather.
  float sun=clamp(dot(view,solarDir),0.,1.);
  vec2 plane=view.xz/(rise+.049);
  vec2 uv=plane*vec2(.066,.078)+vec2(.475,.166)+vec2(.000093,-.000062)*time;
  vec4 plume=texture2D(tex,uv+turn*puffs.rg*.036);
  float density=.54*plume.b+.19*puffs.b+.11*fine.b+.12*plume.a+.04*puffs.a;
  float barrier=.598-.245*cloudCover+smoothstep(.16,.65,rise)*.099;
  float deck=smoothstep(barrier-.043,barrier+.064,density)*smoothstep(.008,.087,rise);
  float sunlight=clamp(.55-dot(plume.rg-.5,solarDir.xz)*.65+(fine.a-.5)*.22-(density-.5)*.91,0.,1.);
  float sunlit=pow(sun,9.);
  vec3 fringe=mix(vec3(.987,1.,1.),vec3(1.1,.944,.807),sunlit);
  vec3 cloudGrey=mix(vec3(.54,.639,.755),fringe,sunlight);
  vec2 cirrus=turn*plane*vec2(.024,.117)-time*vec2(.000071,.000048);
  vec4 streak=texture2D(tex,cirrus+vec2(.029,-.014)*bank.b);
  float filaments=smoothstep(.48,.83,.62*streak.b+.24*streak.a+.14*bank.b)
                 *smoothstep(.055,.26,rise)*(.36+.25*sunlit);
  col=mix(col,vec3(.956,.971,.983),filaments*daylight);
  col=mix(col,cloudGrey,deck*.91*(1.-.68*overcast));
  opacity=max(.22*deck,opacity);
  col=mix(col,vapour,opacity*.91);
  col=mix(col,vec3(.62,.702,.75)*(.93+.135*lit),overcast*.76);
  col=skyLight(col,rise,opacity,overcast);
  ${skyBodies}
  float horizonVeil=exp(-rise*8.9)*daylight*(1.-veil)*(1.-.93*overcast);
  float warm=1.-smoothstep(.0,.39,solarDir.y);
  vec3 haze=mix(vec3(.761,.847,.914),vec3(1.,.88-.115*warm,.714-.157*warm),(.17+.83*warm)*pow(sun,4.));
  col=mix(col,haze,.78*horizonVeil);
  col+=vec3(.098,.064,.031)*pow(sun,34.)*daylight*(1.-veil)*(1.-overcast)*(1.-deck);
  sun*=1.-.31*deck;
  col+=smoothstep(.5,1.,daylight)*(1.-veil)*(1.-.96*overcast)*vec3(1.,.895,.71)*(.145*pow(sun,11.)+.58*pow(sun,280.)+.72*smoothstep(.99969,.99991,sun));
  gl_FragColor=vec4(col,1.);
}`;

const sea=`
${atmosphere}
uniform sampler2D tex, spectral, shore;
uniform sampler2D mirror;
uniform float mirrorOn;
uniform vec2 viewport;
uniform float time;
uniform vec4 hull;
uniform vec4 tenderPose, tenderWater;
uniform vec4 extent;
uniform vec2 hullSize;
uniform float wind;
uniform float waveHeight,extraHaze;
uniform float cloudCover;
varying vec3 wp;
varying vec2 normalSlope;
${baySea}
${waterLight}
void main() {
  vec3 eye=cameraPosition-wp;
  float d=length(eye);
  vec3 v=eye/d;
  vec2 p=wp.xz;
  float rough=clamp(max(wind/16.,waveHeight*.58),0.,1.);
  float overcast=smoothstep(.5,1.,cloudCover);
  vec3 sun=solarDir;

  // Four dispersive bands of travelling crests, from roughly 19 m
  // wavelength down to capillary-scale ripples. A second spreading
  // direction and a slow gust field remove the repeating grid.
  mat2 w=mat2(.819,-.574,.574,.819);
  mat2 c=mat2(.98,.199,-.199,.98);
  vec2 q=p*w, q2=p*c;
  vec4 gust=texture2D(tex,q*.00087-time*vec2(.00015,.0019));
  vec2 shift=vec2(.022,1.)*time*(.68+.50*rough);
  vec4 swell=texture2D(spectral,(q-shift*5.39)/191.+gust.rg*.047);
  vec4 band=texture2D(spectral,(q2-shift*2.69)/46.+swell.rg*.029);
  vec4 chop=texture2D(spectral,(q-shift*1.19)/9.4+band.rg*.025);
  vec4 ripple=texture2D(tex,(q2-shift*.42)*vec2(.145,.217)+chop.rg*.023);
  float energy=(.095+1.48*rough)*(.68+.64*gust.b);
  // Small moving facets remain even in a sheltered anchorage.
  energy+=.127*(1.-smoothstep(.12,.62,rough));
  vec2 slope=normalSlope+
      (w*((swell.rg-.5)*vec2(.22,.40)+(chop.rg-.5)*vec2(.27,.42))+
       c*((band.rg-.5)*vec2(.24,.38)+(ripple.rg-.5)*vec2(.166,.195)))*energy;
  float port=0.;
#ifdef URAGA_WATER
  port=chibaWater*smoothstep(.28,.9,daylight)*(1.-smoothstep(.32,.96,rough));
  if(port>0.){
    // In sheltered water use the same wave phases and mipmaps, with less
    // swell and a separate falloff for the shortest facets at a distance.
    float fine=1.-smoothstep(32.,208.,d);
    float breeze=(.58+.66*gust.b)*(.72+.84*rough);
    vec2 ripples=w*((swell.rg-.5)*vec2(.044,.080)+(chop.rg-.5)*vec2(.115,.195)*(.55+.45*fine))
                +c*((band.rg-.5)*vec2(.093,.157)+(ripple.rg-.5)*vec2(.032,.047)*fine);
    slope=mix(slope,.78*normalSlope+ripples*breeze,port);
  }
#endif
  // Close-range rain strikes interrupt the mirror even on windless water.
  float flecks=0.;
  if(shower>.001&&d<88.){
    vec4 impact=texture2D(tex,p*.075+time*vec2(.33,.19));
    float wet=shower*(1.-smoothstep(14.,88.,d));
    slope+=(impact.rg-.5)*wet*.23;
    flecks=wet*smoothstep(.70,.86,impact.a*.7+ripple.a*.3);
  }
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 r=reflect(-v,n);
  float facing=clamp(dot(n,v),.0,1.);
  float fres=.021+.979*pow(1.-facing,5.);
  // Slopes beneath a pixel mix the reflected sky with the body colour.
  float unresolved=smoothstep(260.,3400.,d);
  fres=mix(fres,.54,unresolved*rough*.73);
  float elevation=.45*swell.b+.34*band.b+.21*chop.b;
  // Absolute lock and lake heights are not per-wave crest amplitudes.
#ifdef CANAL_POOL
  const float surfaceY=0.;
#else
  float surfaceY=wp.y;
#endif
  float crestLight=clamp(.48+(elevation-.5)*1.67+surfaceY*.74,0.,1.);
  vec2 geo=(p-extent.xy)/(extent.zw-extent.xy);
  float littoral=extent.x>50000.?0.:texture2D(shore,geo).r;
#ifdef URAGA_WATER
  vec2 wetEdge=wetDistance(p,d);
  vec3 deep=bayColour(p,crestLight,gust,littoral);
  if(port>0.){
    // Mute the pale coastal tint under the industrial quays. Broad colour
    // variation comes from the chart tint; small facets catch angled light.
    vec3 pigment=vec3(.064,.184,.208)+deep*vec3(.23,.29,.32);
    pigment+=vec3(.026,.054,.05)*(crestLight-.5-dot(slope,sun.xz));
    deep=mix(deep,pigment,port);
  }
#else
  vec3 deep=mix(vec3(.025,.158,.241),vec3(.073,.328,.374),crestLight);
  deep=mix(deep,vec3(.145,.39,.377),littoral*littoral*(.54+.25*gust.a));
#ifdef CUBA_SHELF
  vec2 banks=texture2D(cubaBanks,geo+(gust.xy-.5)*.00021,1.1).rg;
  deep=mix(deep,mix(vec3(.053,.43,.46),vec3(.18,.55,.493),banks.r),min(.78,banks.g*.64+banks.r*.78));
#endif
#endif
  deep=transmittedBed(deep,p,slope,d,crestLight,overcast,rough);
  deep*=.9+.2*gust.b;
  deep=mix(deep,vec3(.118,.239,.261),.43*rough*rough+.24*overcast);
  deep*=mix(vec3(.11,.149,.224),vec3(1.),daylight);
  // Clouded skylight reflected by facets, using the sky's own UV basis.
  float rise=clamp(abs(r.y),0.,1.);
  vec2 skyUV=r.xz/(rise+.072)*vec2(.109,.154)+vec2(.27,-.48)+vec2(.00015,-.00008)*time;
  float cloud=texture2D(tex,skyUV).b;
  vec3 reflectedSky=mix(vec3(.811,.884,.946),vec3(.148,.435,.708),1.-exp(-4.75*rise));
  reflectedSky=mix(reflectedSky,vec3(.855,.901,.943),
    .47*smoothstep(.46,.68,cloud+(cloudCover-.5)*.4)*smoothstep(.04,.38,cloudCover));
  vec3 reflection=mix(reflectedSky,vec3(.56,.649,.697),overcast*.85);
  reflection=skyLight(reflection,rise,cloud,overcast);
  float obscured=0.;
  reflection=mix(reflection,vec3(.834,.889,.934),.095*daylight*(1.-veil)*(1.-overcast)*smoothstep(.39,.73,cloud));
  if(mirrorOn>.5) {
    vec2 screen=gl_FragCoord.xy/viewport;
    vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
    vec2 distortion=tilt.xz*vec2(.074,.240)*(.52+.48*fres)+(chop.gb-.5)*vec2(.008,.025)*(.45+fres);
    distortion*=mix(vec2(1.),vec2(.60,.81),port);
    vec2 uv=vec2(screen.x,1.-screen.y)+distortion;
    vec4 reflected=texture2D(mirror,clamp(uv,.002,.998));
#ifdef URAGA_WATER
    vec2 blur=vec2(.00087,.0031)*(.81+rough+.9*unresolved);
    blur*=1.-.36*port;
    reflected=reflected*.46+
        .27*texture2D(mirror,clamp(uv-blur,.002,.998))+
        .27*texture2D(mirror,clamp(uv+blur,.002,.998));
#endif
    vec2 edge=min(uv,1.-uv);
    obscured=smoothstep(0.,.016,min(edge.x,edge.y))*reflected.a;
    vec3 ship=sqrt(max(vec3(0.),reflected.rgb))*vec3(.845,.928,.98);
    float intact=clamp(.70+.15*(band.b-.5)-.21*rough-.19*unresolved,.34,.77);
    intact+=port*(.23-.07*unresolved);
    reflection=mix(reflection,ship,obscured*intact);
  }
  // Blend approximate linear intensities to keep shadowed facets deep
  // and the skylight glancing highlights bright without cyan saturation.
  float reflectedFraction=clamp(.048+.87*fres,0.,.95);
  reflectedFraction*=1.-.22*obscured*(1.-smoothstep(240.,1050.,d));
  reflectedFraction=mix(reflectedFraction,.077+.82*fres+.087*obscured*(1.-fres),port);
  vec3 col=sqrt(mix(deep*deep,reflection*reflection,reflectedFraction));
  float transmitted=pow(max(dot(v,-sun),0.),2.)*smoothstep(.46,.92,crestLight);
  col+=vec3(.007,.095,.078)*transmitted*(.30+.76*rough)*daylight;
  float shine=clamp(dot(r,sun),0.,1.);
  col+=surfaceSun(shine,r.y,rough,obscured,overcast,d,fres,chop.a,port);
  col+=sunFlecks(shine,ripple.a,chop.a,d,overcast,obscured,rough);
  // White water forms on compressed crests and breaks into short patches,
  // becoming visible around 6 m/s. Coarse mip levels suppress far sparkle.
  float breaking=max(smoothstep(5.6,11.2,wind),smoothstep(.48,1.55,waveHeight));
  float ridge=.51*band.a+.26*chop.a+.23*swell.b+(ripple.b-.5)*.17;
  float caps=smoothstep(.844-.186*rough,.94-.182*rough,ridge)
     +.61*smoothstep(.92-.16*rough,1.02-.14*rough,.54*swell.a+.46*band.b+surfaceY*.12);
  float foam=clamp(caps*breaking*(.58+.61*ripple.a)*(1.-.72*unresolved)*(1.-.64*port)+flecks*.47,0.,.91);
  col=mix(col,mix(vec3(.19,.26,.336),vec3(.847,.925,.945),daylight),foam*(1.-.42*overcast));
#ifdef URAGA_WATER
  if(wetEdge.x<17.)col=bayContact(col,wetEdge,rough,crestLight,overcast,band,chop,ripple,port);
#endif
  vec2 local=mat2(hull.z,-hull.w,hull.w,hull.z)*(p-hull.xy);
  vec2 footprint=local/hullSize+vec2(-.055,.024)+slope*.126;
  float shade=length(footprint/vec2(.772,.651));
  col*=.51+.49*smoothstep(.45,1.24,shade);
#ifdef URAGA_WATER
  if(port>0.&&shade<1.45)col=chibaWaterline(col,local,chop,ripple,rough,port);
#endif
  // The mother ship keeps its own occlusion. Disturb only the patch at
  // the boat, with a short spreading ripple as the falls unload.
  if(tenderWater.w>0. && d<65.){
    vec2 delta=p-tenderPose.xy;
    vec2 boat=mat2(tenderPose.z,-tenderPose.w,tenderPose.w,tenderPose.z)*delta;
    float halfLength=.48*tenderWater.y;
    float beam=.46*tenderWater.x*(1.-.61*smoothstep(.31,1.03,-boat.y/halfLength));
    float rim=length(vec2(boat.x,max(0.,abs(boat.y)-halfLength+beam)))-beam;
    float elapsed=tenderWater.z;
    float edge=rim+.24*(ripple.b-.5)+.19*(chop.a-.5);
    float shadow=(1.-smoothstep(-.25,.88,rim))*tenderWater.w;
    col*=1.-vec3(.54,.42,.32)*shadow;
    float wave=edge-elapsed*.86;
    float lobe=1.-smoothstep(.01,.2,abs(wave));
    float fizz=smoothstep(.38,.71,mix(chop.a,ripple.b,.62));
    float splash=smoothstep(-.08,.15,elapsed)*(1.-smoothstep(.32,2.4,elapsed));
    float froth=(1.-smoothstep(.04,.32,abs(edge)))*(.13+.41*splash)+lobe*.63*splash;
    col+=vec3(.066,.112,.14)*cos(20.*wave)*splash*daylight*(1.-smoothstep(.12,.52,abs(wave)));
    col=mix(col,mix(vec3(.1,.16,.18),vec3(.81,.94,.94),daylight),froth*(.34+.66*fizz)*tenderWater.w);
  }
  float air=d/(1.+cameraPosition.y*.00135);
  vec3 horizon=mix(vec3(.765,.86,.919),vec3(.632,.707,.754),overcast);
  col=mix(col,skyLight(horizon,.025,0.,overcast),1.-exp(-air*.00021));
  if(extraHaze>0.)col=mix(col,weatherFog,1.-exp(-air*extraHaze));
  vec2 coverage=min(wp.xz-extent.xy,extent.zw-wp.xz);
  float outside=(1.-smoothstep(-40.,40.,min(coverage.x,coverage.y)))*smoothstep(5000.,12000.,cameraPosition.y);
  col=mix(col,vec3(.041,.117,.172),outside);
  gl_FragColor=vec4(col,1.);
}`;

const landVertex=`
varying vec3 wp, norm;
void main(){
  norm=normal;
  wp=position;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position+modelMatrix[3].xyz-cameraPosition),1.);
}`;
import {pierMask} from './visit-pier.js';
import {patinaGLSL} from './coast-finish.js';
const landFragment=`
${patinaGLSL}
${pierMask}
varying vec3 wp,norm;
uniform float daylight;
uniform sampler2D tex;
uniform sampler2D quayShade,ariakeMap,ariakeInset;
uniform float ariakeReady;
uniform sampler2D yokoImage,uragaImage;
uniform sampler2D shoreVectors,groundRelief;
uniform float groundReady;
uniform vec4 shoreBounds;
uniform float shoreReady;
uniform float yokoReady,uragaReady;
uniform vec4 uragaExtent;
uniform float cloudCover;
uniform float fogDensity;
uniform float veil;
uniform vec3 weatherFog,solarDir;
${apronShader}
void main(){
  if(showVisitPier&&coveredByFinger(wp.xz))discard;
  float d=length(wp-cameraPosition);
  vec3 n=normalize(norm);
  float sun=dot(n,solarDir);
  mat2 twist=mat2(.842,.539,-.539,.842);
  vec2 uv=wp.xz+75.*(texture2D(tex,twist*wp.xz*.000087).xy-.5);
  vec4 a=.55*texture2D(tex,uv*.002)+.45*texture2D(tex,twist*uv*.0033);
  vec4 b=.5*texture2D(tex,uv*.00038)+.5*texture2D(tex,twist*uv*.00062);
  // Keep steep faces textured even when a horizontal view compresses
  // the planar UVs of the hills behind them.
  vec2 q=vec2(wp.x+.71*wp.z,wp.y);
  vec4 nearRock=texture2D(tex,q*.032);
  vec4 crowns=texture2D(tex,(wp.xz+vec2(.51,-.87)*wp.y)*.0055);
  float foliage=clamp(.46+(b.b-.5)*.96+(a.b-.5)*.64+(crowns.a-.5)*.47,0.,1.);
  vec3 forest=mix(vec3(.053,.133,.112),vec3(.425,.513,.246),foliage*foliage);
  forest*=.89+.18*dot(crowns.rg,vec2(.5,.72))+.58*(crowns.a-.5);
  vec3 rock=mix(vec3(.285,.284,.267),vec3(.813,.77,.641),a.b);
  rock*=.68+.38*nearRock.a+.26*nearRock.b;
  float veg=smoothstep(3.,8.+a.b*6.,wp.y)*smoothstep(.38,.85,n.y);
  vec3 col=mix(rock,forest,veg);
  float overcast=smoothstep(.55,1.,cloudCover);
  col*=.674+mix(sun,.4,overcast)*.53+(a.a-.5)*.66+(b.a-.5)*.32;
  // Water staining and a pale coping on the existing OSM vertical edge.
  if(wp.y<2.11 && abs(n.y)<.08){
    float wet=1.-smoothstep(.23,.48,wp.y-(nearRock.b-.5)*.34);
    col=mix(col,vec3(.132,.182,.166),wet*.83);
    col+=.164*smoothstep(1.86,2.09,wp.y);
  }
  // Only the DEM receives the aerial mosaic. Natural cliff faces keep
  // their rock shading and the water always uses the normal wave shader.
  vec2 uragaUV=(wp.xz-uragaExtent.xy)/uragaExtent.zw;
  vec2 portUV=(wp.xz-vec2(-15851.6845703125,-10462.32155943433))/vec2(10997.314453125,8459.111939209144);
  if(n.y>.19){
    vec2 broad=min(uragaUV,1.-uragaUV);
    vec2 closeUp=min(portUV,1.-portUV);
    float field=uragaReady*smoothstep(.0,.024,min(broad.x,broad.y));
    float local=yokoReady*smoothstep(.0,.025,min(closeUp.x,closeUp.y));
    // Filter the distant photo beyond the vector inset in the Ariake view.
    float bayBias=ariakeReady*smoothstep(850.,1650.,d)*2.25;
    vec3 photo=texture2D(uragaImage,uragaUV,bayBias).rgb;
    // The higher resolution Yokosuka tile uses the same colour convention.
    photo=mix(photo,texture2D(yokoImage,portUV).rgb,local);
    float luma=dot(photo,vec3(.2126,.7152,.0722));
    float valid=smoothstep(.008,.077,luma);
    vec4 detail=texture2D(tex,twist*wp.xz*.045);
    float scrub=smoothstep(.016,.09,photo.g-min(photo.r,photo.b)) * veg;
    // Restore some foliage contrast lost to winter haze. Material tint
    // and sub-pixel surface grain are illustrative, not aerial detail.
    vec3 cover=mix(vec3(luma),photo,1.08);
    cover=mix(cover,forest,.19*scrub);
    cover*=.89+.24*mix(max(sun,0.),.17,overcast)+.15*(crowns.a-.5);
    cover*=1.+(.22*detail.a+.12*detail.g-.17)*(1.-smoothstep(30.,600.,d));
    // The headland is close enough to resolve the upper canopy before
    // individual silhouettes load. Keep a rocky strip at the foot.
    float cape=(1.-smoothstep(620.,935.,length(wp.xz+vec2(650.,660.))))*field;
    vec3 grove=mix(vec3(.109,.183,.132),vec3(.344,.418,.196),foliage);
    grove*=.76+.38*max(0.,sun)+.52*(detail.a-.5)+.21*(nearRock.g-.5);
    cover=mix(cover,grove,cape*smoothstep(5.,18.,wp.y)*.74);
    col=mix(col,clamp(cover,vec3(.025),vec3(.94)),.92*max(local,field)*valid*smoothstep(.19,.62,n.y));
  }
  float air=d*fogDensity;
  vec2 shoreUV=(wp.xz-shoreBounds.xy)/shoreBounds.zw;
  float shoreWeight=shoreReady*(1.-smoothstep(1050.,1710.,length(wp.xz-cameraPosition.xz)))*smoothstep(.34,.83,n.y);
  if(shoreWeight>0. && min(shoreUV.x,shoreUV.y)>0. && max(shoreUV.x,shoreUV.y)<1.){
    vec4 features=texture2D(shoreVectors,shoreUV);
    col=mix(col,features.rgb*(.85+.17*max(0.,sun)+.07*texture2D(tex,wp.xz*.045).a),.82*features.a*shoreWeight);
  }
  // After any optional regional photo layer. The vector map is anchored
  // to the terrain and filtered with mipmaps, including in water reflections.
  vec2 pierUV=(wp.xz-vec2(1280.,-43520.))/4096.;
  vec2 margin=min(pierUV,1.-pierUV);
  float pier=ariakeReady*smoothstep(.0,.048,min(margin.x,margin.y))*smoothstep(.23,.63,n.y);
  if(pier>.0){
    vec3 ground=texture2D(ariakeMap,pierUV).rgb;
    vec2 detailUV=(wp.xz-vec2(3096.,-42900.))/1536.;
    vec2 edges=min(detailUV,1.-detailUV);
    ground=mix(ground,texture2D(ariakeInset,detailUV).rgb,smoothstep(.0,.035,min(edges.x,edges.y)));
    ground*=.79+.31*mix(max(0.,sun),.46,overcast)+.045*(crowns.a-.5)+.055*(nearRock.g-.5);
    col=mix(col,ground,pier);
  }
  float aerial=1.-exp(-air*(.47+.27*air));
  vec2 quayUV=(wp.xz+vec2(3100.,51500.))/12288.;
  if(all(greaterThan(quayUV,vec2(0.)))&&all(lessThan(quayUV,vec2(1.)))){
    float shadow=texture2D(quayShade,quayUV).r;
    col*=1.-vec3(.46,.39,.31)*shadow*(1.-.7*overcast)*(1.-pier);
  }
  if(chibaLight>0.)col=chibaApron(col,wp,n,d,sun);
  // Winter foliage in the two ferry approaches, blended before the
  // coastal wall. Leave low aprons, bare rock and the waterline alone.
  if(wp.z>1440.&&wp.y>12.&&n.y>.36){
    float kn=length((wp.xz-vec2(7210.,8975.))*vec2(1.,.91));
    float ku=length((wp.xz-vec2(-3210.,2910.))*vec2(.85,1.));
    float edge=(1.-smoothstep(860.,1460.,min(kn,ku)))*smoothstep(12.,34.,wp.y);
    float growth=.54*crowns.a+.31*crowns.g+.15*nearRock.g;
    vec3 top=mix(vec3(.070,.139,.104),vec3(.325,.356,.18),smoothstep(.23,.78,growth));
    col=mix(col,top*(.69+.55*max(0.,sun)),.81*edge*smoothstep(.36,.69,n.y));
  }
  // Winter hillside layer. Preserve the flat waterline, built apron and vertical quay.
  if(wp.x> -9650.&&wp.x< -8000.&&wp.z> -6760.&&wp.z< -5070.&&wp.y>2.11&&n.y>.2){
    vec2 slopeUV=wp.xz+vec2(.47,-.71)*wp.y;
    vec4 leaf=texture2D(tex,slopeUV*.022);
    vec4 bush=texture2D(tex,twist*slopeUV*.0065);
    float twig=.57*leaf.a+.32*bush.a+.11*nearRock.g;
    float green=smoothstep(.25,.71,bush.b+.32*(leaf.b-.5));
    vec3 hedge=mix(vec3(.337,.292,.192),vec3(.107,.183,.118),green);
    hedge*=.88+1.58*(twig-.5);
    float layer=wp.y*4.+dot(wp.xz,vec2(.32,-.12))+leaf.b*.61;
    float seam=1.-smoothstep(.04,.14+fwidth(layer)*.06,abs(fract(layer)-.5));
    vec3 shale=mix(vec3(.257,.221,.173),vec3(.522,.483,.401),twig);
    shale*=1.-.39*seam*(1.-smoothstep(.5,2.,fwidth(layer)));
    float shrub=smoothstep(3.,7.,wp.y+2.2*(bush.b-.5))*smoothstep(.27,.71,n.y);
    vec3 slope=mix(shale,hedge,shrub)*(.75+.45*mix(max(0.,sun),.28,overcast));
    vec2 edge=min(wp.xz+vec2(9650.,6760.),-vec2(8000.,5070.)-wp.xz);
    float shade=smoothstep(2.15,4.8,wp.y)*smoothstep(0.,44.,min(edge.x,edge.y));
    col=mix(col,slope,.94*shade);
  }
  if(groundReady>.5 && d<1650.){
    vec2 metres=mix(q,wp.xz,smoothstep(.08,.65,abs(n.y)));
    vec4 relief=texture2D(groundRelief,metres/12.);
    float cover=smoothstep(.018,.1,col.g-max(col.r,col.b));
    float road=1.-smoothstep(.18,.41,dot(col,vec3(.29,.58,.13)));
    float surface=mix(mix(relief.b,relief.g,road),relief.r,cover);
    col*=1.+(.26+.09*cover)*(surface-.5)*(1.-smoothstep(170.,1650.,d));
  }
  float bankFootprint=length(fwidth(wp));
  if(d<3600.){
    col=bankFinish(col,wp,bankFootprint);
    if(abs(n.y)<.08 && wp.y<=2.11)col=concreteFace(col,vec2(wp.x+wp.z,wp.y),wp.y,bankFootprint);
  }
  // Second sea fort. A published aerial view shows ochre fill and short,
  // dry cover on the mound, not a concrete slope or a wooded headland.
  // Reuse existing noise bands. Leave the coping and apron edges alone.
  if(wp.x> -975. && wp.x< -480. && wp.z> -7010. && wp.z< -6730. && wp.y>2.45 && n.y>.38){
    float fortSlope=smoothstep(3.95,6.1,wp.y);
    float fortMottle=.50*crowns.a+.30*a.b+.20*b.b;
    float fortGrass=smoothstep(.52,.68,fortMottle)*fortSlope;
    vec3 fill=mix(vec3(.56,.49,.416),vec3(.526,.397,.272),fortSlope);
    fill=mix(fill,vec3(.31,.322,.175),fortGrass*.76);
    fill*=.70+.38*mix(max(0.,sun),.43,overcast)+.64*(fortMottle-.5)+.42*(nearRock.a-.5);
    col=mix(col,fill,smoothstep(2.48,3.46,wp.y)*(.77+.16*fortSlope));
  }
  col*=mix(vec3(.108,.156,.244),vec3(1.),daylight);
  vec3 fogTint=mix(mix(vec3(.089,.136,.192),vec3(.69,.818,.91),daylight),weatherFog,veil);
  col=mix(col,fogTint,mix(aerial,1.-exp(-air*air),veil));
  // The reflection pass stores linear colour in its render target.
  if(cameraPosition.y<0.) col*=col;
  gl_FragColor=vec4(col,1.);
}`;

export function environment(scene,terrain,coast) {
  const finish=waterFinish(T);
  const raw=typeof location==='undefined'?null:new URLSearchParams(location.search).get('wind');
  const param=raw?.trim()?Number(raw):NaN;
  let windSpeed=Number.isFinite(param)&&param>=0?clamp(param,0,30):8;
  const uniforms={
    ...finish.uniforms,
    moonDir:{value:new T.Vector3()},
    tex:{value:makeSurfaceTexture()},spectral:{value:waveTile()},shore:{value:shoreTint(coast)},
    time:{value:0},hull:{value:new T.Vector4()},
    tenderPose:{value:new T.Vector4(0,0,1,0)},tenderWater:{value:new T.Vector4(0,0,0,0)},
    hullSize:{value:new T.Vector2(3.1,10)},mirror:{value:null},mirrorOn:{value:0},
    viewport:{value:new T.Vector2(1,1)},cloudCover:{value:.5},wind:{value:windSpeed},waveOrigin:{value:new T.Vector2()},
    swellGain:{value:1},longWave:{value:new T.Vector4(0,0,0,0)},waveHeight:{value:0},
    veil:{value:0},shower:{value:0},weatherFog:{value:new T.Vector3()},extraHaze:{value:0}
  };
  uniforms.extent={value:new T.Vector4(...coast.bounds)};
  uniforms.solarDir={value:new T.Vector3(0,.5,.866)};
  uniforms.daylight=scene.userData.daylight={value:1};
  scene.userData.bankTerrain=terrain?{terrain,tex:uniforms.tex,sun:uniforms.solarDir}:null;
  const skyBox=new T.Mesh(new T.SphereGeometry(28100,32,20),
    new T.ShaderMaterial({vertexShader:vertex,fragmentShader:sky,uniforms,side:T.BackSide,depthWrite:false}));
  skyBox.renderOrder=-10;
  const updateSky=setupSky(skyBox,uniforms);
  // Keep dense geometry in the first few wave periods, then increase cell
  // size smoothly all the way to the horizon. Distances are in metres.
  const sheet=new T.PlaneGeometry(2,2,206,206);
  const grid=sheet.getAttribute('position');
  function stretch(x) {
    const k=Math.abs(x)*103, t=Math.max(0,k-45),u=Math.max(0,k-84);
    return Math.sign(x)*(.70*k+.017*t*t+29407*(u/19)**5);
  }
  for(let i=0;i<grid.count;i++) grid.setXY(i,stretch(grid.getX(i)),stretch(grid.getY(i)));
  const water=new T.Mesh(sheet,
    new T.ShaderMaterial({vertexShader:seaVertex,fragmentShader:sea,uniforms}));
  water.rotation.x=-Math.PI/2;
  water.material.addEventListener('dispose',finish.dispose);
  scene.add(skyBox,water);

  let land,lightY,surface,updateFort;
  if(terrain){
  const geo=new T.BufferGeometry();
  const xyz=terrain.positions.slice(), indices=terrain.indices.slice();
  const groundRelief={value:null},groundReady={value:0};
  // Compilation of this layer precedes departure and the optional model kit.
  // Reuse these uniform objects in coastal tiles loaded before the kit arrives.
  scene.userData.groundGrain={groundRelief,groundReady};
  for(let i=1;i<xyz.length;i+=3){
    // The ordinary vertical exaggeration pushes Atagoyama through the
    // leading line. Keep the source DEM scale directly beneath the pair.
    const atagoyamaPair=xyz[i-1]>-2890&&xyz[i-1]<-2760&&xyz[i+1]>1000&&xyz[i+1]<1220;
    xyz[i]=2.1+xyz[i]*(atagoyamaPair?1:1.48);
    // Avoid amplifying the coarse DEM through the flat exhibition apron.
    // Retain coast vertices and do not touch bathymetry or the physics mesh.
    const x=xyz[i-1]-4011,z=xyz[i+1]+42156;
    if(x> -320&&x<780&&z> -520&&z<950){
      const u=.833*x-.553*z,v=.553*x+.833*z;
      if(u> -270&&u<730&&v> -210&&v<900)xyz[i]=Math.min(3,xyz[i]);
    }
  }
  // The headland data is indexed on the full bay mesh, not the small
  // alternative shore sets. Only mutate our private position/index copies.
  const headland=terrain.positions.length===305076&&terrain.indices.length===494265;
  if(headland){
    const {vertices}=capePatch(xyz,indices);
    if(vertices.length!==capeSamples.heights.length)throw Error('Cape mesh/sample count mismatch');
    vertices.forEach((v,i)=>{xyz[v*3+1]=capeSamples.heights[i];});
  }
  fitLightGround(xyz,indices);
  const fort=gradeSecondFort(xyz,indices,coast.polygons);
  const shoreStart=xyz.length/3,shoreIndex=indices.length;
  for(const ring of coast.polygons) {
    let [x,z]=ring.at(-1);
    for(const [u,v] of ring) {
      const j=xyz.length/3;
      xyz.push(x,2.1,z, u,2.1,v, u,-2,v, x,-2,z);
      indices.push(j,j+1,j+2,j+2,j+3,j);
      x=u;z=v;
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  // City sampling reuses the displayed triangles, including light platforms,
  // before the coping and the vertical coastal wall. Source data stays intact.
  if(headland)scene.userData.coastMesh={positions:geo.attributes.position.array,
    indices:geo.index.array.subarray(0,shoreIndex)};
  surface=uragaSurface(scene);
  const pierMap=ariakeSurface(scene),bay=baySurface();
  const quayShade=scene.userData.quayShade={value:null};
  land=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:landVertex,fragmentShader:landFragment,
    uniforms:{...uniforms,showVisitPier:scene.userData.visitFinger??={value:false},quayShade,groundRelief,groundReady,...surface.uniforms,...bay.uniforms,...pierMap.uniforms,...T.UniformsUtils.clone(T.UniformsLib.fog)},fog:true,side:T.DoubleSide}));
  scene.userData.useLandForms=kit=>{
    scene.userData.landForms=kit;
    groundRelief.value=kit.atlas;groundReady.value=1;
    // Map the authored crest and toe onto each pair of coastline points.
    // Never remesh the ground itself: moorings and terrain sampling share it.
    const index=geo.index,pattern=kit.shore;
    let base=shoreStart;
    for(let j=shoreIndex;j<index.count;j+=6,base+=4){
      for(let v=0;v<6;v++)index.array[j+v]=base+pattern[v];
    }
    index.needsUpdate=true;
  };
  land.material.addEventListener('dispose',()=>{surface.dispose();pierMap.dispose();bay.dispose();});
  surface.updateAriake=pierMap.update;
  surface.updateBay=bay.update;
  scene.add(land);
  lightY=addMarks(scene,land);
  updateFort=addSecondFort(T,land,fort);
  }
  // Single entry point for weather/UI wiring: m/s, clamped to 0..30.
  function setWind(ms,wave=null,from=null,weather=null) {
    windSpeed=clamp(Number(ms)||0,0,30);
    uniforms.wind.value=windSpeed;
    const measured=Number.isFinite(wave)&&wave>=0;
    const manual=measured&&weather?.manualWave===true;
    const height=measured?clamp(wave,0,manual?conditionLimits.wave:4):0;
    uniforms.waveHeight.value=height;
    // Significant wave height already includes swell. Split the variance,
    // so a high swell fraction does not add the same energy twice.
    // A manual height replaces the whole spectrum, including a forecast
    // swell and the automatic minimum ripple. Zero means no heave.
    const swell=!manual&&weather?.waveTime&&Number.isFinite(weather.swell)?clamp(weather.swell,0,height):0;
    const shortHeight=Math.sqrt(Math.max(0,height*height-swell*swell));
    const gain=measured?clamp(shortHeight/bandHeight,manual||swell?0:.12,2.1):clamp(.25+windSpeed*.094,.25,2.2);
    uniforms.swellGain.value=gain;
    const amplitude=Math.sqrt(Math.max(0,height*height-(bandHeight*gain)**2)/8);
    const direction=(swell?weather.swellFrom:null)??weather?.waveFrom??from??322;
    const period=swell&&weather.swellPeriod;
    const toward=(direction+180)*Math.PI/180,k=period?(2*Math.PI/period)**2/9.81:2*Math.PI/(35+height*12);
    uniforms.longWave.value.set(k*Math.sin(toward),-k*Math.cos(toward),amplitude,Math.sqrt(9.81*k));
    return windSpeed;
  }
  setWind(windSpeed);
  function motion(x,z,time,length,heading){
    return hullMotion(x,z,time,length,heading,uniforms.swellGain.value,uniforms.longWave.value);
  }
  function setDaylight(day){
    return uniforms.daylight.value=Number.isFinite(day)?clamp(day,0,1):1;
  }
  return {uniforms,updateSky,lightY,skyBox,water,land,surface,motion,setWind,setDaylight,windOverride:Number.isFinite(param)&&param>=0?windSpeed:null,get wind(){return windSpeed;},
    get maxCrest(){return bandCrest*uniforms.swellGain.value+uniforms.longWave.value.z;},
    update(camera,b,time,tender,reduced=false) {
    updateFort?.(camera.position,reduced);
    finish.update(scene.userData.quayFinish,camera.position);
    const contact=uniforms.tenderWater.value;
    if(tender){
      const q=tender;
      uniforms.tenderPose.value.set(q.x,q.z,Math.cos(q.heading),Math.sin(q.heading));
      contact.set(q.spec.beam,q.spec.length,q.phase==='lower'?q.stroke-6.05:4,
        Math.max(0,1-q.y/.58));
    }else contact.w=0;
    skyBox.position.copy(camera.position);
    // Keep the fine grid at the hull in chase view, even for the 150 m escort.
    // A close bridge view and a high chart view follow the camera instead.
    const range=Math.hypot(camera.position.x-b.x,camera.position.z-b.z);
    const atHull=range>74&&range<1200;
    water.position.set(atHull?b.x:camera.position.x,0,atHull?b.z:camera.position.z);
    uniforms.waveOrigin.value.set(water.position.x,water.position.z);
    uniforms.time.value=time;
    uniforms.hull.value.set(b.x,b.z,Math.cos(b.heading),Math.sin(b.heading));
    uniforms.hullSize.value.set(b.spec.beam,b.spec.length);
  }};
}

// A strip in world coordinates follows the path already travelled. UVs
// expand with distance astern, retaining a curved wake through a turn.
const foamFragment=`
uniform sampler2D tex;
uniform float daylight;
uniform float cloudCover;
uniform float extraHaze;
uniform float time,drive;
uniform vec3 dimensions;
varying vec2 st;
varying vec3 wp;
float bell(float x){return exp(-x*x);}
void main() {
  float beam=dimensions.x, len=dimensions.y, aft=st.y*dimensions.z;
  float section=aft/len;
  vec2 uv=wp.xz*(.23/sqrt(beam));
  vec4 t=texture2D(tex,uv*.36+time*vec2(.016,.006));
  vec4 n=texture2D(tex,uv*1.44+t.rg*.039-time*.029);
  vec4 detail=texture2D(tex,uv*3.2+n.rg*.019+time*.033);
  float f=t.a*.21+n.a*.23+n.b*.27+detail.a*.15+detail.b*.14;
  float width=.61*beam+.26*aft;
  float stern=max(0.,aft-.955*len);
  // Metre-scale wakes so a long vessel does not produce two straight
  // uniformly white rails. The bow front fans out and loses energy aft.
  float x=abs(st.x*width+beam*(.13*(t.b-.5)+.066*(n.r-.5))+
      (.014*aft)*(t.r-.5));
  float age=clamp(st.y,0.,1.);
  float crest=.53*beam*smoothstep(.01,.245,section)+.204*max(0.,aft-.171*len);
  float fringe=.071*beam+.010*aft;
  float wing=bell((x-crest)/fringe)+.52*bell((x-crest+.21*beam+.031*aft)/fringe)
      +.23*bell((x-crest+.37*beam+.052*aft)/fringe);
  float bow=smoothstep(.015,.14,section)*(1.-smoothstep(.065,.69,age));
  float rail=.53*beam*smoothstep(.0,.26,section);
  float shoulder=bell((x-rail)/(.113*beam))*smoothstep(.0,.16,section)
    *(1.-smoothstep(.32,1.23,section));
  // Two dense propeller plumes, with a ribbon of aerated water that
  // persists and widens after the surface bubbles have dispersed.
  float onset=smoothstep(.81,.97,section);
  // Short-lived white crests diffuse into blue-green aerated water.
  float current=(t.b-.5)*.45+(t.a-.5)*.18;
  float disturbed=abs(st.x*width+current*(beam*.51+.12*stern)+(n.g-.5)*(.075*beam+.013*stern));
  float spread=(.168*beam+.067*stern)*(.62+.85*t.a);
  float screw=beam*(.197+.067*current)*smoothstep(4.,9.,beam);
  float churn=bell((disturbed-screw)/spread)*.69+.33*bell(disturbed/(spread*1.5));
  float wash=bell(disturbed/(.54*beam+.082*stern));
  float trail=clamp(stern/max(1.,dimensions.z-.955*len),0.,1.);
  float run=onset*(1.-smoothstep(.01,.69,trail))*(1.-.39*trail);
  float froth=run*churn+bow*wing*.78+shoulder*.82;
  float bubbles=onset*wash*(1.-smoothstep(.24,1.,trail));
  float cells=.4*t.a+.3*n.b+.3*t.b;
  float lace=1.-smoothstep(.015,.123,abs(cells-.5));
  float spray=(detail.a-.5)*.83+(n.a-.5)*.49;
  float lather=smoothstep(.29,1.29,froth*(.62+.51*t.b)+(f-.49)*3.02+spray+.185*lace)*min(1.,froth*2.65);
  float airy=clamp(.49*bubbles+.25*bow*wing+.2*shoulder,0.,1.)*(.64+.7*cells);
  float alpha=clamp(airy+.77*lather,0.,.92)*(1.-smoothstep(.87,1.,abs(st.x)))*
    smoothstep(.0,.044,section)*(1.-smoothstep(.79,1.,age))*drive;
  vec3 foam=mix(vec3(.285,.58,.576),vec3(.983,.997,.992),clamp(lather*.91+detail.b*.13+.145*lace,0.,1.));
  foam*=mix(vec3(.18,.245,.313),vec3(1.),daylight)*(1.-.18*smoothstep(.5,1.,cloudCover));
  gl_FragColor=vec4(foam,alpha*exp(-length(wp-cameraPosition)*(extraHaze+.00024)));
}`;
export function wake(scene,uniforms,segments=70) {
  const across=segments>36?8:4, stride=across+1;
  const g=new T.BufferGeometry(), pos=new T.BufferAttribute(new Float32Array((segments+1)*stride*3),3);
  const uv=[],indices=[];
  for(let i=0;i<=segments;i++){
    for(let j=0;j<stride;j++){
      uv.push(2*j/across-1,i/segments);
      const k=i*stride+j;
      if(i>0&&j<across) indices.push(k-stride,k-stride+1,k,k,k-stride+1,k+1);
    }
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',pos);g.setIndex(indices);
  const drive={value:1},dimensions={value:new T.Vector3()};
  const mat=new T.ShaderMaterial({uniforms:{...uniforms,drive,dimensions},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`${swell}
      varying vec2 st; varying vec3 wp;
      uniform vec3 dimensions;
      void main(){
        st=uv;wp=position;
        wp.y+=surface(wp.xz).y+min(.092,dimensions.y*.00085);
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(wp-cameraPosition),1.);
      }`,
    fragmentShader:foamFragment});
  const ribbon=new T.Mesh(g,mat); ribbon.frustumCulled=false;
  ribbon.userData.isWake=true;
  mat.forceSinglePass=true;
  scene.add(ribbon);
  let track=[],last=0,previous;
  return function update(b,time,show=true,datum=0,exit=null,originShift=null){
    ribbon.visible=show && Math.abs(b.speed)*(b.giveWayFactor??1)>.18;
    if(!ribbon.visible) {track=[];return;}
    drive.value=Math.min(1,Math.abs(b.speed)*(b.giveWayFactor??1)/Math.max(4,Math.sqrt(b.spec.length)*.55));
    const {length:l,beam:w}=b.spec, step=Math.min(8.6*l,440+1.1*l)/segments;
    dimensions.value.set(w,l,step*segments);
    const h=b.heading+(b.speed<0?Math.PI:0), c=Math.cos(h),s=Math.sin(h);
    const tip={x:b.x+l*.481*s,z:b.z-l*.481*c,c,s};
    // Ocean voyages recenter the world on the ship. Preserve the wake in
    // water coordinates through turns, rather than dragging it with the camera.
    if(originShift)for(const p of track){p.x+=originShift.x;p.z+=originShift.z;}
    if(!track.length||time<last||b!==previous||Math.hypot(track[0].x-tip.x,track[0].z-tip.z)>step*segments){
      track=Array.from({length:segments+2},(_,i)=>({...tip,x:tip.x-i*s*step,z:tip.z+i*c*step}));
    }
    last=time;previous=b;
    let d=Math.hypot(track[0].x-tip.x,track[0].z-tip.z);
    while(d>=step) {
      const a=track[0];
      track.unshift({x:a.x+(tip.x-a.x)*step/d,z:a.z+(tip.z-a.z)*step/d,c,s});
      track.pop();d-=step;
    }
    const f=d/step;
    // On release the synthetic ribbon starts several ship lengths aft.
    // Its far end must not extend backwards through a closed gate.
    const gate=exit&&Math.hypot(b.x-exit.x,b.z-exit.z)<exit.totalLength*.5+step*segments+l?exit:null;
    let limit=segments;
    for(let i=0;i<=segments;i++) {
      const m=track[i],n=track[Math.max(0,i-1)];
      const x=i?m.x+(n.x-m.x)*f:tip.x,z=i?m.z+(n.z-m.z)*f:tip.z;
      const width=.61*w+step*i*.26;
      if(gate){
        const along=(x-gate.x)*gate.sin-(z-gate.z)*gate.cos-gate.totalLength*.5;
        const margin=width*Math.abs(m.c*gate.sin-m.s*gate.cos);
        if(along-margin<6)limit=Math.min(limit,Math.max(0,i-1));
      }
      for(let j=0;j<stride;j++){
        const offset=width*(2*j/across-1);
        pos.setXYZ(i*stride+j,x+offset*m.c,datum+.057,z+offset*m.s);
      }
    }
    g.setDrawRange(0,limit*across*6);
    pos.needsUpdate=true;
  };
}
