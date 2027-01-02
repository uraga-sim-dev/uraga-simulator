import {gulfMarks} from './gulf-marks.js';
import {skiffBoat} from './gulf-skiff.js';
import {gulfMirror} from './gulf-water.js';
import {carrierFinish} from './crude-light.js';
import {oilIsland} from './oil-island.js';
import {maritimeCurtains} from './hormuz-watch.js';
import {hasOilBerth,oilStatus,secured} from './crude-transfer.js';
import {loadMusandam,musandam} from './musandam.js';
import {redSea,redSeaElevation} from './red-sea.js';
import {yanbu} from './yanbu.js';
import {rasTanura} from './ras-tanura.js';
import {muroran} from './muroran.js';
import {tomakomai} from './tomakomai.js';
import {osakaLandmarks} from './osaka-landmarks.js';
import {ghostView} from './ghost-view.js';
import {britishLandmarks} from './british-landmarks.js';
import {supplyLandmarks} from './supply-landmarks.js';
import {voyageTraffic} from './north-traffic.js';
import {windRig} from './wind-lng.js';
import {curtain} from './north-curtain.js';
import {northern} from './north-aurora.js';
import {loadParts} from './pier-parts.js';
import {harbourProfiles} from './port-profiles.js';
import {northLand,isLand,nearestShore} from './north-land.js';
import {shape,clamp,rad,offset,polar,move,kt} from './north-voyage.js';
import {balticRoute} from './nordic-ice.js';
import {floes,weatherGlass} from './north-effects.js';
import {waterfront} from './north-quays.js';
import {ports,routes} from './north-routes.js';
import {chart} from './north-voyage.js';
import {oceanQuality} from './north-quality.js';
import {setTowSignals} from './north-signals.js';

export async function newScene(T,tools,canvas,glass,start,preset='auto'){
  const {makeBoat,readPack,environment,wake}=tools;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.55,38500);
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  scene.fog=new T.FogExp2(0xaccedf,.00012);
  const env=environment(scene,null,{bounds:[-1,-1,1,1],polygons:[]}),u=env.uniforms;
  const sun=new T.DirectionalLight(0xffeed6,2.2),hemi=new T.HemisphereLight(0xedf6ff,0x7892aa,1.68);
  scene.add(sun,hemi);
  const extent=start.ship.length*.69+12;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  const quality=oceanQuality(renderer,canvas,sun,camera,preset);
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:950});
  sun.shadow.normalBias=extent*.003;
  const runtime=(await readPack(tools.runtime))(T,{readPack}),ctx={...tools,...runtime,scene};
  const land=northLand(T,scene,await runtime.surfaceForms('land')),glassFX=weatherGlass(glass);
  const iceDraw=polar(start.region)||balticRoute(start)||start.region==='jp'&&start.lat>=41.5?floes(T,scene,env.water,await runtime.surfaceForms('ice')):null;
  const polarSky=northern(start.region)?curtain(T,env):null;
  const fleet=await (await readPack(tools.fleet))(T,ctx);
  let pier=null,berthing=false,closed=false,breakerModel;
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const locations=start.region==='jp'?osakaLandmarks(T,scene,{runtime,readPack}):start.region==='uk'?britishLandmarks(T,scene,{runtime,readPack}):
    ['ak','nw','me','af'].includes(start.region)?supplyLandmarks(T,scene,{runtime,readPack}):null;
  const yokohama=start.region==='jp'?tools.roadstead?.(scene,pack=>runtime.decode(pack,readPack)):null;
  const profiles=harbourProfiles(T,scene,start.region);
  const hokkaido=start.region==='jp'?[muroran(T,ctx),tomakomai(T,ctx)]:[];
  const west=start.id==='me-yanbu';
  const gulf=start.region==='me'&&['me','me-japan','me-yanbu','me-in','me-oman','me-gulf'].includes(start.id);
  let high=preset==='high';
  const mirror=gulf?gulfMirror(T,scene,env,renderer):null;
  let shore=gulf&&!west?rasTanura(T,scene):null;
  const edges=gulf?maritimeCurtains(T,scene,west):null;
  let relief,island,lightsAtSea;
  if(west){
    const track=chart(routes.find(r=>r.id===start.id));
    relief=redSea(T,scene,{readPack});
    shore=yanbu(T,scene,track,redSeaElevation);
    lightsAtSea=gulfMarks(T,scene,track.points[0],false,start.id);
    if(hasOilBerth(start)&&!start.dock)island=oilIsland(T,scene,start,track,edges);
  }else if(gulf){
    // Render-only data. A network problem must leave the original relief in place.
    try{
      const bytes=Uint8Array.from(atob(await readPack(STRAIT_RELIEF)),c=>c.charCodeAt(0));
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      loadMusandam(await new Response(stream).arrayBuffer());
      relief=musandam(T,scene);
    }catch(e){console.warn('Ocean terrain fallback',e);}
    const terminal=chart(routes.find(r=>r.id==='me'));
    lightsAtSea=gulfMarks(T,scene,terminal.points[0],!!relief);
    if(hasOilBerth(start)&&!start.dock)island=oilIsland(T,scene,start,terminal,edges);
  }
  const surface=runtime.loadSurface();
  const snow={value:0},icing={value:0},side={value:0};
  function coat(material){
    if(material.userData.frosted)return;
    material.userData.frosted=true;
    const compile=material.onBeforeCompile;
    material.onBeforeCompile=function(shader,...rest){
      compile.call(this,shader,...rest);
      Object.assign(shader.uniforms,surface,{snowCover:snow,windIce:icing,upwind:side});
      shader.vertexShader='varying vec3 objectPos,objectNorm;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nobjectPos=position;objectNorm=normal;');
      shader.fragmentShader=`varying vec3 objectPos,objectNorm;
        uniform float snowCover,windIce,upwind,marineReady;
        uniform sampler2D marineAtlas;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 pos=objectPos;
        vec2 panel=abs(objectNorm.y)>.6?pos.xz:vec2(pos.x+pos.z,-pos.y);
        vec3 grain=texture2D(marineAtlas,fract(panel/12.)*.445+.024).rgb;
        diffuseColor.rgb*=mix(vec3(1.),clamp(grain*.45+.78,.8,1.1),marineReady);
        float frost=smoothstep(.32,.72,objectNorm.y)*snowCover;
        float rim=max(-objectNorm.z,upwind*objectNorm.x);
        frost+=windIce*smoothstep(.25,.8,rim)*(.75+.19*cos(pos.x*3.1+pos.z));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.91,.98),clamp(frost,0.,.95));
      `);
    };
    material.needsUpdate=true;
  }
  coat(mat);
  const carrier=start.ship.id==='vlccBlack'?carrierFinish(T,coat):null;
  const rig=start.ship.id==='windlng'?windRig(T,runtime,readPack,WIND_LNG_MODEL,()=>closed):null;
  if(polar(start.region)||start.id==='no-bothnia'||start.ship.id==='breaker'){
    runtime.decode(BREAKER_MODEL,readPack).then(model=>{
      model.traverse(o=>{if(o.isMesh){o.geometry.computeVertexNormals();o.material.dispose();o.material=mat;o.castShadow=true;o.receiveShadow=true;if(closed)o.geometry.dispose();}});
      breakerModel=model;
    }).catch(e=>console.warn('Icebreaker detail',e));
  }
  function nearPort(s){
    if(berthing||!ports.some(p=>p.region===s.region&&offset(s,p).d<34000))return;
    berthing=true;
    loadParts(()=>runtime.decode(PIER_GLB,readPack));
    readPack(tools.harbor).then(open=>open(T,ctx)).then(async kit=>{
      let atlantic;
      if(!closed&&(s.region==='cu'||ports.some(p=>p.region===s.region&&p.coastal))&&typeof ATLANTIC_GLB!=='undefined'){
        try{atlantic=await runtime.decode(ATLANTIC_GLB,readPack);
          if(s.region==='jp'&&!closed)atlantic.add(await runtime.decode(COASTAL_GLB,readPack));
        }
        catch(e){console.warn('Atlantic harbour detail',e);}
      }
      const fittings=!closed?await runtime.decode(MOORING_GLB,readPack).catch(e=>console.warn('Mooring detail',e)):null;
      if(closed){
        fittings?.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose();}});
        kit.dispose();atlantic?.traverse(o=>{if(o.isMesh){o.material.dispose();o.geometry.dispose();}});
      }else pier=waterfront(T,scene,{...ctx,fleet,paint:mat,atlantic,fittings},kit,coat);
    }).catch(e=>console.warn('Harbour detail',e));
  }
  let focus=false,bridge=false,yaw=start.region==='fk'?.59:start.region==='is'?-.56:-.85,pitch=.30,zoom=1.53,look=0,tilt=0,drag;
  // Open on the seaward side so each departure shows its own terminal.
  // This sets the initial view only. The first drag takes over immediately.
  if(start.id?.startsWith('gulf-')&&start.at===0){
    const offshore=start.id.startsWith('gulf-loop-');
    const shore=offshore?null:nearestShore(start.lon,start.lat,2500);
    // The floating buoy would otherwise be hidden by the aft deckhouse.
    if(offshore){yaw=1.40;pitch=.66;zoom=1.26;}
    if(shore){
      const side=((offset(start,shore).heading-start.heading+540)%360-180)*rad;
      yaw=clamp(side,-2.21,2.21);
      pitch=.32;
    }
  }
  if(secured(start)){yaw=-2.28;pitch=.18;zoom=1.06;}
  if(start.dock){yaw=start.dock.buoy?.82:1.03;pitch=.52;zoom=1.32;}
  if(polarSky&&start.season==='aurora'){yaw=-.41;pitch=.118;zoom=1.98;}
  const controls=new AbortController(),signal=controls.signal;
  const players=ghostView(T,scene,makeBoat,env,canvas.parentElement,offset,pack=>runtime.decode(pack,readPack));
  let tap;
  canvas.addEventListener('pointerdown',e=>{
    tap=e.isPrimary&&e.button===0?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(tap&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>=6)tap=null;
  },{signal});
  canvas.addEventListener('pointerup',e=>{
    if(tap?.id===e.pointerId&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<6){
      players.pick(e.clientX,e.clientY,canvas.getBoundingClientRect());
    }
    tap=null;
  },{signal});
  canvas.addEventListener('pointercancel',()=>tap=null,{signal});
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);},{signal});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
    if(bridge){look+=dx*.006;tilt=clamp(tilt+dy*.004,-.6,.7);}
    else{yaw+=dx*.006;pitch=clamp(pitch+dy*.004,.075,1.44);}
  },{signal});
  canvas.addEventListener('lostpointercapture',()=>drag=null,{signal});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(.001*e.deltaY),.67,13);},{signal,passive:false});
  const vessels=new Map(),wakeBoat=wake(scene,u);
  let lastOrigin=null;
  // Share the main renderer and its angular sectors, keeping voyage physics untouched.
  const drawSignals=tools.navigationLights(scene),hulls=new Map();
  const signals={own:null,traffic:[],feed:{}};
  const cable=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe1bd86}));
  cable.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(33),3));
  cable.frustumCulled=false;scene.add(cable);
  function towLine(pair){
    const ends=pair.map(({boat,length},i)=>boat.localToWorld(new T.Vector3(0,Math.min(length*.046,8),length*(i?-.47:.45))));
    const attr=cable.geometry.attributes.position;
    for(let j=0;j<attr.count;j++){
      const t=j/(attr.count-1),p=ends[0].clone().lerp(ends[1],t);
      attr.setXYZ(j,p.x,p.y-5*t*(1-t),p.z);
    }
    attr.needsUpdate=true;cable.visible=true;
  }
  const own={x:0,z:0,spec:start.ship};
  function show(key,spec,x,z,angle,time,isOwn=false){
    let rec=vessels.get(key);
    const style=shape(spec);
    if(!rec){
      const local=style==='skiff'||style==='dhow';
      const black=isOwn&&spec.id==='vlccBlack';
      const boat=local?skiffBoat(T,spec):makeBoat(black?'crude330':style,spec.length,spec.beam);
      const body=boat.children[0];if(!local)body.material=mat;body.castShadow=isOwn;body.receiveShadow=true;
      boat.userData.length=spec.length;
      if(black)body.material=carrier.metal;
      const light={id:key,active:true,spec:{...spec,appearance:style},underSail:spec.underSail===true};
      rec={boat,body,style,light};vessels.set(key,rec);scene.add(boat);hulls.set(key,boat);
    }
    const {boat,body}=rec;
    if(style==='icebreaker'&&breakerModel&&!rec.loaded){
      const copy=breakerModel.clone();copy.scale.copy(body.scale);boat.add(copy);body.visible=false;rec.loaded=true;
    }else if(style!=='icebreaker'&&style!=='dhow'&&style!=='skiff')fleet.apply(boat,
      isOwn||gulf&&Math.hypot(x,z)<(high?3700:2000)?null:Math.hypot(x,z));
    const h=angle*rad,mt=env.motion(x,z,time,spec.length,h);
    const light=rec.light;
    light.x=x;light.z=z;light.heading=h;
    light.speed=(isOwn?start.speed:spec.speed??0)*kt;
    light.towed=false;light.navStatus=spec.navStatus;light.towLengthM=0;
    if(isOwn)signals.own=light;
    else signals.traffic.push(light);
    boat.visible=true;boat.position.set(x,mt.y,z);
    const roll=isOwn?start.heel*rad:0;
    if(isOwn&&(start.dock||secured(start))){boat.position.y=secured(start)?oilStatus(start).lift:0;boat.rotation.set(0,-h,0,'YXZ');return boat;}
    boat.rotation.set(mt.pitch,-h,mt.roll+roll,'YXZ');
    return boat;
  }
  const tender={id:'launch',model:'utility',length:12,beam:3.7};
  let clock=0,lastWall,started=0;
  function draw(s,track,w,ice,now,solar){
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    const detail=quality.update(W,H,devicePixelRatio,s.paused?0:now-(lastWall??now));
    if(!s.paused)clock+=Math.min(.2,now-(lastWall??now))*Math.min(4,Math.sqrt(s.rate));
    lastWall=now;
    const time=clock;
    const h=s.heading*rad,len=s.ship.length,thick=ice?.conc??w.pack?.conc??0;
    const near=ports.some(p=>p.region===s.region&&offset(p,s).d<2700);
    const calm=(near?.31:1)*(1-.078*thick);
    env.setWind(w.windMS*calm,w.wave*calm,w.waveDir,w.manualWave?w:undefined);
    env.updateSky(s.epoch,s);
    const lights=polarSky?.(s,w,solar,now,time,detail);
    const light=u.sunVector.value;
    const day=clamp((light.y+.115)*3.9,.055,1);
    const wet=clamp(w.precip/3,0,1),veil=clamp(1-w.visibility/12500,0,1);
    env.setDaylight(day);u.cloudCover.value=w.cloud*.01;
    u.solarDir.value.copy(light);u.veil.value=veil;u.shower.value=wet;
    u.extraHaze.value=Math.max(0,2.8/w.visibility-.00021);
    u.weatherFog.value.set(.66*day+.055,.70*day+.09,.71*day+.13);
    scene.fog.color.setRGB(.1+.62*day,.15+.68*day,.2+.72*day,T.SRGBColorSpace);
    const clearCoast=gulf&&w.kind==='晴れ'&&w.visibility>=22000;
    scene.fog.density=clearCoast?Math.max(.000034,1.11/w.visibility):Math.max(.000067,1.72/w.visibility);
    sun.position.set(light.x,Math.max(.10,light.y),light.z).multiplyScalar(380);
    sun.intensity=.12+day*2.48*(1-.68*w.cloud*.01)*(1-.92*veil);
    hemi.intensity=.39+1.52*day+(lights?.gain??0)*.23;
    snow.value=s.snow;icing.value=s.icing;side.value=Math.sin(w.windDir*rad-h);
    if(west)relief.draw(s,day,detail,time,w);
    land.update(s.lon,s.lat,s.snow);
    shore?.draw(s,day,detail,time);if(!west)relief?.draw(s,day,detail,time);edges?.draw(s);
    lightsAtSea?.draw(s,day,time);
    profiles.draw(s);
    yokohama?.(s,day,detail>=2);
    nearPort(s);pier?.draw(s,time);
    for(const district of hokkaido)district.draw({lat:s.lat,lon:s.lon,region:s.region,day},time);
    for(const {boat} of vessels.values())boat.visible=false;
    signals.traffic.length=0;signals.feed.weather=w;
    const self=show('own',s.ship,0,0,s.heading,time,true);
    carrier?.apply(self,day,secured(s));
    signals.own.moored=s.dock?.lines>0||secured(s)&&oilStatus(s).lines>0;
    island?.draw(s,day,time,show);
    signals.own.motorSailing=s.ship.id==='windlng'&&s.wing?.extent>.001&&s.order>0;
    if(s.tender&&s.done)signals.own.navStatus=1;
    rig?.(self,s);
    cable.visible=false;
    own.heading=h;own.speed=s.speed*kt;
    iceDraw?.(s,ice??w.pack,time,detail);
    if(ice){
      const pair=[];
      for(const [k,v] of ice.ships.entries()){
        if(v.own){pair.push({boat:self,length:v.length,light:signals.own});continue;}
        const pos=track.position(s.at+v.offset),d=offset(s,pos);
        const onTrack=s.pilot&&!s.rejoining;
        let x=onTrack?d.x:v.offset*Math.sin(h),z=onTrack?d.z:-v.offset*Math.cos(h);
        x+=Math.cos(h)*v.side;z+=Math.sin(h)*v.side;
        const p=move(s,x,z);
        if(isLand(p.lon,p.lat)||Math.hypot(x,z)<Math.min(s.ship.beam+v.beam,60))continue;
        const boat=show(k+':'+v.id,v,x,z,onTrack?pos.heading:s.heading,time);
        pair.push({boat,length:v.length,light:vessels.get(k+':'+v.id).light});
      }
      if(ice.formation==='tow'&&ice.ships.length===2&&pair.length===2){
        towLine(pair);setTowSignals(pair[0].light,pair[1].light);
      }
    }
    locations?.draw(s,time);
    voyageTraffic(s,track,ice,show,time);
    if(s.tender&&s.done){
      if(!started)started=clock;
      const d=35+(clock-started)*3;
      if(d<1100)show('tender',tender,-d,d*.15,262,time);
    }
    const range=(focus?(s.dock.buoy?len*.62:s.dock.linesOnly?clamp(len*.82,24,55):44):Math.max(60,len))*zoom*Math.max(1,(gulf&&s.ship.id==='vlccBlack'?1.12:.86)/camera.aspect);
    const clip=bridge?1.18:clamp(range*.022,1.6,12);
    if(clip!==camera.near){camera.near=clip;camera.updateProjectionMatrix();}
    if(bridge){
      const cargo=['cargo','container','lng','bulk','tanker','crude','vlcc'].includes(s.ship.id);
      // Only the viewpoint follows the model's glazing; navigation and
      // transmitted hull categories always use the voyage specification.
      const [fwd,height]=self.userData.bridgeView??[
        s.ship.id==='windlng'?-90:s.ship.id==='cruise230'?81.3:(cargo?-.20:.32)*len,
        s.ship.id==='windlng'?40:s.ship.id==='cruise230'?30.65:Math.max(s.ship.id==='pleasure'?3.5:8,Math.min(68,len*(cargo?.195:.225)))
      ];
      const eye=height+(secured(s)?oilStatus(s).lift:0);
      camera.position.set(Math.sin(h)*fwd,eye,-Math.cos(h)*fwd);
      camera.lookAt(camera.position.x+Math.sin(h+look)*100,eye-9-tilt*100,camera.position.z-Math.cos(h+look)*100);
    }else{
      camera.position.set(-Math.sin(h+yaw)*range*Math.cos(pitch),range*Math.sin(pitch)+len*.085,
        Math.cos(h+yaw)*range*Math.cos(pitch));
      if(focus){
        const buoy=s.dock.buoy;
        const fwd=buoy?len*.25:s.dock.linesOnly?0:12,side=buoy?s.ship.beam*.55:s.ship.beam/2+s.dock.gap*.45;
        const x=Math.sin(h)*fwd+Math.cos(h)*side,z=-Math.cos(h)*fwd+Math.sin(h)*side;
        const y=buoy?5:s.dock.linesOnly?clamp(len*.047+1.3,2.8,10):s.ship.id==='lng'?15:10;
        camera.position.x+=x;camera.position.z+=z;
        camera.position.y+=y-len*.085;
        if(w.manualWave)camera.position.y=Math.max(camera.position.y,env.maxCrest+.25);
        camera.lookAt(x,y,z);
      }else{
        const rise=gulf&&s.ship.id==='vlccBlack'?(H<=560?.088:W<=900?.055:0):0;
        if(w.manualWave)camera.position.y=Math.max(camera.position.y,env.maxCrest+.25);
        camera.lookAt(0,len*.089-range*rise,0);
      }
    }
    drawSignals(signals,camera,hulls,'own',day,false,renderer.getPixelRatio());
    env.update(camera,own,time);
    const shift=gulf&&lastOrigin?offset(s,lastOrigin):null;
    if(gulf){
      lastOrigin={lon:s.lon,lat:s.lat};
      for(const [id,rec] of vessels){
        if(id==='own')continue;
        const light=rec.light;
        const visible=rec.boat.visible&&light.speed>.18&&Math.hypot(light.x,light.z)<(detail>1?1800:5400);
        if(visible&&!rec.wake)rec.wake=wake(scene,u,28);
        rec.wake?.(light,time,visible,0,null,shift);
      }
    }
    wakeBoat(own,time,true,0,null,shift);
    players.draw(s,camera,canvas,fleet,time,s.region==='jp',w.visibility,document.documentElement.lang==='en');
    mirror?.draw(camera,high&&detail===0);
    renderer.render(scene,camera);glassFX.draw(s,w,bridge,time,detail);
    return lights;
  }
  const reset=()=>{if(focus){focus=false;yaw=start.dock?.buoy?.82:1.03;pitch=.52;zoom=1.32;}};
  const traffic=()=>Array.from(vessels,([key,{boat}])=>key!=='own'&&boat.visible?[boat.position.x,boat.position.z]:null).filter(Boolean);
  return {draw,traffic,resetFocus:reset,focus:()=>{bridge=false;if(focus)reset();else{focus=true;zoom=1.1;yaw=start.dock.buoy?-1.36:start.dock.linesOnly?-1.05:-.42;pitch=.5;}return focus;},view:()=>{reset();look=0;tilt=start.season==='aurora'?-.11:0;return bridge=!bridge;},wiper:glassFX.wiper,
    setQuality(mode){high=mode==='high';quality.set(mode);},
    dispose(){
      closed=true;lightsAtSea?.dispose();mirror?.dispose();carrier?.dispose();island?.dispose();edges?.dispose();shore?.dispose();relief?.dispose();yokohama?.dispose();for(const district of hokkaido)district.dispose();players.dispose();rig?.dispose();locations?.dispose();controls.abort();profiles.dispose();land.dispose();pier?.dispose();
      for(const {boat,body,style} of vessels.values()){
        if(style==='dhow'||style==='skiff'){body.geometry.dispose();body.material.dispose();}
        boat.removeFromParent();
      }
      breakerModel?.traverse(o=>o.geometry?.dispose());
      fleet.dispose();runtime.dispose();mat.dispose();sun.shadow.dispose();
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});
      for(const t of Object.values(u))if(t.value?.isTexture)t.value.dispose();
      renderer.dispose();
    }};
}
