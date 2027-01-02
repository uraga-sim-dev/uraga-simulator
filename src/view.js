import {canalProfile} from './canal-profile.js';
import {readFinish} from './quay-finish.js';
import {fisheryView} from './fishery.js';
import {netBuoyDisplay,nearestNetBuoy} from './net-buoys.js';
import {makeWinterView} from './winter-view.js';
import {scoutDisplay} from './scout-display.js';
import {rotorDisplay} from './rotor-display.js';
import {shodoTide} from './shodo.js';
import {bayTransit} from './bay-transit.js';
import {nagoyaTags} from './nagoya-navigation.js';
import {ghostView} from './ghost-view.js';
import {jetfoilFinish} from './jetfoil-finish.js';
import {jetfoilSpray} from './jetfoil-spray.js';
import {loadParts} from './pier-parts.js';
import {hoseView} from './bunker-hose.js';
import {receiverId} from './bunker-service.js';
import {quayFittings} from './quay-fittings.js';
import {bindHullSection} from './hull-gap.js';
import {ikiScenery} from './iki-scenery.js';
import {kimitsuShed} from './kimitsu-shed.js';
import {bayLandmarks} from './bay-landmarks.js';
import {ariakeWaterfront} from './ariake.js';
import {harbourMarkers} from './harbour-guide.js';
import {islandMarkers} from './island-labels.js';
import * as islandPanel from './island-panel.js';
import {aircraftScene} from './air-scene.js';
import {openRenderer,releaseRenderer,renderRatio,sailingBuffers,tryFullRenderer} from './webgl.js';
import {makeCompatRenderer} from './compat-view.js';
import {opticFov} from './optics.js';
import {bridgeLook,panBridge,bridgePose,sightLabel} from './bridge-camera.js';
import {showWheelhouse,wheelhouse} from './wheelhouse.js';
import * as T from 'three';
import {Group,CanvasTexture,Vector4,ShaderMaterial,MeshLambertMaterial,Object3D,
  Color,BoxGeometry,CylinderGeometry,InstancedMesh} from 'three';
import {makeShore,makeCity,cityBlock} from './city.js';
import {uragaSun} from './uraga-sun.js';
import {cadetModels} from './cadet-model.js';
import {woodedBanks} from './wooded-banks.js';
import {shoreBuildings} from './shore-buildings.js';
import {makeYokosukaWalls} from './yokosuka-wall.js';
import {makeBoundaries} from './route-lines.js';
import {makeShoals} from './shoal-view.js';
import {projectedMarks,yokosukaLine,firstFort,offersWestExit} from './zones.js';
import {KNOT,isMerchant} from './dynamics.js';
import {contactProjection,contactTier} from './contact-detail.js';
import {vesselLodStyle} from './vessel-lod.js';
import {makeBoat,boatIdentity,hullSurface} from './boats.js';
import {coastView} from './coast-view.js';
import {trafficAppearance,trafficDesign} from './vessel-kind.js';
import {coastalAppearance} from './coastal-merchant.js';
import {foreign} from './passage-rules.js';
import {departure} from './departure.js';
import {prepareVerny,westWaterfront} from './verny.js';
import {makeHistoric132} from './historic132.js';
import {historic132Site,memorialPark,prepareHistoric132Ground} from './historic132-park.js';
import {project,unproject} from './coordinates.js';
import {readPack} from './area-loader.js';
import {environment,wake} from './environment.js';
import {uragaWater} from './uraga-sea.js';
import {shelfWater} from './cuba-coast.js';
import {rainfall} from './rain.js';
import {predictCPA,formatCPA} from './cpa.js';
import {labelContacts,reserveLabel} from './traffic-labels.js';
import {seaTracks,ownSeaTracks} from './sea-tracks.js';
import {speedLabel,sampleSynthetic} from './traffic-traces.js';
import {seaConditions,nearDeparture} from './weather.js';
import {daylight} from './marks.js';
import {pickAid} from './aid-pick.js';
import {drawRouteFlags} from './route-flags.js';
import {drawBowColours} from './bow-colours.js';
import {drawWorks} from './works-view.js';
import {navigationLights} from './navigation-lights.js';
import {asdScene} from './asd-view.js';
import {tugView} from './tug-view.js';
import {makeKure} from './kure.js';
import {addHorizon} from './horizon.js';
import {westernScene} from './west-scene.js';
import {makeChannelGuide} from './channel-guide.js';
import {courseGuide} from './passage.js';
import {sceneCourses} from './course-scene.js';
import {clamp,dist,RAD,PLACES,STEP} from './simulation.js';
import {formatDistance} from './distance.js';

// Select the design once, independently of the current screen coverage.
function trafficIdentity(t,domestic){
  const {spec,id}=t;
  let key=trafficDesign(t);
  if(domestic)key=coastalAppearance(key,spec.length,id,true);
  return boatIdentity(key,spec.length,spec.beam,spec.variant);
}

// Interpolate only the last fraction of a physics step. More than one tick
// may have elapsed between paints, so the previous frame is not necessarily
// the previous tick. Keep the same visual object for the wake's path cache.
export function renderPoses(){
  const history=new WeakMap();
  return (ship,sim)=>{
    if(sim.cover||sim.atPark||sim.ended||!Number.isFinite(sim.frameRemainder)){
      history.delete(ship);
      return ship;
    }
    const {x,z,heading}=ship,now=sim.time;
    let p=history.get(ship);
    if(!p){
      const writable={writable:true,enumerable:true};
      const pose=Object.create(ship,{x:writable,z:writable,heading:writable});
      p={pose,x,z,heading,now,dx:0,dz:0,dh:0};
      history.set(ship,p);
    }
    if(now!==p.now||x!==p.x||z!==p.z||heading!==p.heading){
      const dt=now-p.now,dx=x-p.x,dz=z-p.z,dh=heading-p.heading;
      // Skip discontinuities such as a rewind, relocation or long absence.
      const f=dt>STEP*.99&&dt<=.25&&dx*dx+dz*dz<=(dt*80)**2?STEP/dt:0;
      p.dx=dx*f;p.dz=dz*f;
      p.dh=(Math.abs(dh)>Math.PI?Math.atan2(Math.sin(dh),Math.cos(dh)):dh)*f;
      p.now=now;p.x=x;p.z=z;p.heading=heading;
    }
    const lag=1-clamp(sim.frameRemainder,0,1);
    p.pose.x=x-p.dx*lag;p.pose.z=z-p.dz*lag;p.pose.heading=heading-p.dh*lag;
    return p.pose;
  };
}

import {tenderView} from './tender-panel.js';
import {rescueView} from './rescue-view.js';
export function makeView(canvas,terrain,coast,reduced=false,backend='webgl2') {
  canvas.dataset.renderer=backend;
  const renderer=backend==='webgl2'?openRenderer(canvas,T.WebGLRenderer,reduced):makeCompatRenderer(canvas,backend);
  try{return buildView(canvas,terrain,coast,reduced,renderer);}
  catch(error){
    try{releaseView(renderer);}catch(cleanup){console.warn('3D init cleanup',cleanup);}
    throw error;
  }
}

function releaseView(renderer){
  if(renderer.compat)renderer.dispose();
  else releaseRenderer(renderer);
}

function buildView(canvas,terrain,coast,reduced,renderer){
  const controls=document.getElementById('dash');
  const tools=document.getElementById('seaTools');
  let streaming=false;
  const scene=new T.Scene();
  scene.userData.quayFinish={};
  const drawAircraft=aircraftScene(T,scene,canvas);
  const rotors=rotorDisplay(T,scene),scout=scoutDisplay(T,scene);
  let flightFrame;
  function updateFlight(frame){
    rotors.draw(frame);
    if(!frame.sim.ended)scout.draw(frame);
  }
  function stepAir(sim){
    if(flightFrame?.sim===sim&&(rotors.active()||scout.active())){
      updateFlight({...flightFrame,clean:true,camera:null});
    }
  }
  const islandRoot=new T.Group();scene.add(islandRoot);
  let polarView,polarLoading=false;
  const loopCentre=project(139.7564,35.63735);
  let shibaura,shibauraLoading=false;
  let tokyoWorks,tokyoWorksLoading=false;
  let tatsumi,tatsumiLoading=false;
  let isePorts,iseLoading=false;
  let nagoya,nagoyaLoading=false;
  let mainland,fishery,loadingMainland=false,loadingFishery=false;
  let shodoPorts,shodoSights,loadingPorts=false,loadingSights=false;
  let osaka,osakaLoading=false;
  let ryukyuHarbors,ryukyuLoading=false;
  const quayRoot=new T.Group();scene.add(quayRoot);
  // Share one GLTFLoader/Meshopt runtime, even if the crew and port are
  // requested in the same frame. The title screen does not fetch it.
  let runtime,decoder,finished=false;
  function modelTools(){
    return runtime??=readPack(MODEL_RUNTIME).then(factory=>{
      if(finished)throw Error('View closed');
      decoder=factory(T,{readPack});
      scene.userData.useNavForms?.(decoder.surfaceForms);
      decoder.surfaceForms('land').then(kit=>{if(!finished&&kit)scene.userData.useLandForms?.(kit);});
      return decoder;
    });
  }
  async function loadModelLayer(pack){
    const [tools,factory]=await Promise.all([modelTools(),readPack(pack)]);
    if(finished)throw Error('View closed');
    return factory(T,{scene,readPack,...tools});
  }
  let landmarks=0;
  scene.userData.decodeLandmark=async pack=>{
    landmarks++;
    try{return await (await modelTools()).decode(pack,readPack);}
    finally{landmarks--;}
  };
  const winter=makeWinterView(T,scene);
  const smallCraft=tenderView(T,scene);
  const patrol=coastView(T,async()=>(await modelTools()).decode(AIS_WHITE_GLB,readPack));
  const rescue=rescueView(T,scene,async()=>(await modelTools()).decode(RESCUE_GLB,readPack));
  const hose=hoseView(T,quayRoot,async()=>(await modelTools()).decode(HOSE_GLB,readPack));
  const fittings=quayFittings(quayRoot,async pack=>(await modelTools()).decode(pack,readPack));
  let islandPorts;
  let interior;
  const bayScenery=bayLandmarks(scene),bayRail=bayTransit(scene),kimitsu=kimitsuShed(scene);
  const ariake=ariakeWaterfront(scene);
  const rainField=rainfall(scene),weatherTint=new T.Color();
  const camera=new T.PerspectiveCamera(47,1,.12,32000);
  scene.fog=new T.FogExp2(0xb4d2e3,.00020);
  const nightFog=new T.Color(0x162331),sunlitFog=scene.fog.color.clone();
  const hemi=new T.HemisphereLight(0xe5f3ff,0x7795a1,1.65);
  const sun=new T.DirectionalLight(0xfff1d7,2.34);
  // Shadow only the own ship. Keep the light aligned with the sea glint,
  // and reuse the depth pass between the mirror and the main view.
  function configureShadows(){
    if(renderer.compat)return;
    renderer.toneMapping=reduced?T.NoToneMapping:T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.93;
    renderer.shadowMap.enabled=!reduced;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
  }
  configureShadows();
  sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.055;
  sun.shadow.bias=-.00012;
  const lightCamera=sun.shadow.camera;
  Object.assign(lightCamera,{near:12,far:485,left:-108,right:108,top:108,bottom:-108});
  lightCamera.updateProjectionMatrix();
  scene.add(hemi,sun,sun.target);
  prepareHistoric132Ground(terrain);
  prepareVerny(terrain);
  const west=westWaterfront(T,scene);
  const env=environment(scene,terrain,coast),defaultWind=env.wind;
  // Only the Chiba Central Wharf comparison uses this daylight treatment.
  // Shading follows the simulated sun; neither the clock nor the weather changes.
  const chiba=scene.userData.chibaQuayLight=env.land.material.uniforms.chibaLight=
    env.uniforms.chibaLight={value:0};
  scene.userData.chibaQuayTex=env.uniforms.tex;
  const clearAir=new T.Color(0xc3d9e9),lateSun=new T.Color(0xffe3c3);
  const normalSun=sun.color.clone(),normalSky=hemi.color.clone(),normalGround=hemi.groundColor.clone();
  const skyBlue=new T.Color(0xcce4ff),bounce=new T.Color(0x899399);
  const bayWater=uragaWater(scene,env,coast);
  const shelf=shelfWater(T,env.water);
  const drawDrill=asdScene(scene),drawTugs=tugView(scene),kurePort=project(132.5564,34.24067);
  let kure;
  const horizon=addHorizon(scene,env);
  const western=westernScene(scene,env);
  const channelGuide=makeChannelGuide();
  const shore=makeShore(scene,terrain);
  const coastSun=uragaSun(scene,env);
  let portLayer,portFactory,loading=false;
  let harbor,harborLoading=false,fleet,equipment,fleetPending=false,equipmentPending=false,shipDetail=false;
  function nearFleet(){
    if(!finished&&fleet===undefined&&!fleetPending&&typeof FLEET_PACK!=='undefined'){
      fleetPending=true;
      loadModelLayer(FLEET_PACK).then(value=>{
        if(finished){value.dispose();return;}
        fleet=value;
        hullSurface(decoder.loadSurface());
      }).catch(err=>{fleet=false;console.warn('Fleet models',err);}).finally(()=>{fleetPending=false;});
    }
    return finished?null:fleet;
  }
  function portDetails(sim,plan,inBay){
    // The Antarctic landing has its own materials. Yokosuka and Fremantle
    // on that same passage still receive the port layer.
    const coast=sim.mode==='syowa'&&sim.own.z< -800000?null:inBay?'tokyo':sim.mode;
    const wanted=coast&&!sim.cover&&!plan&&!renderer.compat&&!reduced;
    if(wanted&&harbor===undefined&&!harborLoading&&typeof HARBOR_PACK!=='undefined'){
      harborLoading=true;
      loadParts(async()=>(await modelTools()).decode(PIER_GLB,readPack));
      loadModelLayer(HARBOR_PACK).then(value=>{
        if(finished){value.dispose();return;}
        harbor=value;
        // Rebuild only the local Havana layer if it beat the model cache.
        if(portLayer&&scene.userData.coastalStats?.mode==='cuba'){portLayer.dispose();portLayer=null;}
      }).catch(err=>{harbor=false;console.warn('Port models',err);}).finally(()=>{harborLoading=false;});
    }
    if(harbor)harbor.update(wanted?coast:null,camera,sim.time);
    if(wanted&&equipment===undefined&&!equipmentPending&&typeof EQUIPMENT_PACK!=='undefined'){
      equipmentPending=true;
      loadModelLayer(EQUIPMENT_PACK).then(value=>{
        if(finished)value.dispose();else equipment=value;
      }).catch(err=>{equipment=false;console.warn('Port equipment',err);}).finally(()=>{equipmentPending=false;});
    }
    if(equipment)equipment.update(wanted?coast:null,camera);
    return !!wanted&&(harborLoading||equipmentPending);
  }
  let havanaFactory,loadingHavana=false;
  function surroundings(sim,overview){
    // Uraga has its own photo atlas. Stream only outside its inner extent.
    const {x,z}=camera.position;
    const wanted=!sim.cover&&!renderer.compat&&sim.mode!=='syowa'&&(sim.west||z< -13400||z>10800||x< -11500||x>14100);
    if(!wanted){
      portLayer?.dispose();portLayer=null;
      return false;
    }
    const cuba=sim.mode==='havana';
    if(cuba&&havanaFactory===undefined&&!loadingHavana){
      loadingHavana=true;
      readPack(SCENERY_PACK.havana).then(f=>{havanaFactory=f;}).catch(()=>{havanaFactory=false;})
        .finally(()=>{loadingHavana=false;});
    }
    if(!portFactory){
      if(!loading&&portFactory!==false){
        loading=true;
        readPack(SCENERY_PACK).then(f=>{portFactory=f;}).catch(()=>{portFactory=false;})
          .finally(()=>{loading=false;});
      }
      return loading;
    }
    const source=sim.west&&sim.west.geography.mode!=='bay'?scene.userData.coastalLand:env.land;
    if(!source)return false;
    if(cuba&&loadingHavana)return true;
    if(portLayer?.source!==source||portLayer.vessel!==sim.own){
      portLayer?.dispose();
      portLayer=portFactory({Group,CanvasTexture,Vector4,ShaderMaterial,MeshLambertMaterial,Object3D,
        Color,BoxGeometry,CylinderGeometry,InstancedMesh,SphereGeometry:T.SphereGeometry,BufferGeometry:T.BufferGeometry,
        Matrix4:T.Matrix4,Float32BufferAttribute:T.Float32BufferAttribute,DoubleSide:T.DoubleSide},
        {scene,env,source,sim,coast,unproject,project,cityBlock,
          detail:cuba&&havanaFactory?ctx=>havanaFactory({...ctx,hull:groups.get('own-'+sim.own.spec.model),
            T:{Group,CanvasTexture,Vector4,ShaderMaterial,MeshLambertMaterial,Object3D,Color,BoxGeometry,
              CylinderGeometry,InstancedMesh,Mesh:T.Mesh,SphereGeometry:T.SphereGeometry,BufferGeometry:T.BufferGeometry,Vector3:T.Vector3,
              Float32BufferAttribute:T.Float32BufferAttribute,DoubleSide:T.DoubleSide,RepeatWrapping:T.RepeatWrapping,
              SRGBColorSpace:T.SRGBColorSpace,DodecahedronGeometry:T.DodecahedronGeometry}}):null});
      portLayer.vessel=sim.own;
    }
    return portLayer.update(camera.position,reduced,overview);
  }
  const yokosukaWalls=makeYokosukaWalls(scene);
  const banksRoot=new T.Group();
  const cadets=cadetModels(T,scene,canvas);
  scene.add(banksRoot);
  let bankLoad,bankPending=false;
  const site={...project(historic132Site.lon,historic132Site.lat),heading:historic132Site.heading*RAD};
  let park,exhibit;
  function showMemorial(offset,visible,showShip){
    if(visible&&!park){
      park=memorialPark(scene);
      park.traverse(part=>{if(part.isMesh)part.receiveShadow=true;});
    }
    if(park){
      park.visible=visible;
      park.position.y=-offset;
    }
    if(visible&&showShip&&!exhibit){
      exhibit=makeHistoric132(true);
      exhibit.rotation.y=-site.heading;
      exhibit.traverse(part=>{if(part.isMesh)part.castShadow=part.receiveShadow=true;});
      scene.add(exhibit);
    }
    if(exhibit){
      exhibit.visible=visible&&showShip;
      exhibit.position.set(site.x,historic132Site.deckBase-offset,site.z);
    }
  }
  let city;
  const route=makeBoundaries(scene);
  const shoals=makeShoals(scene,env);
  const reflected=new T.PerspectiveCamera();
  const target=new T.WebGLRenderTarget(2,2);
  let detail=0;
  let lastMirror=null,mirrorWidth=2,mirrorHeight=2;
  const groups=new Map();
  const shipLights=navigationLights(scene);
  const works=drawWorks(scene,makeBoat);
  const ownWake=wake(scene,env.uniforms);
  const foilPaint=jetfoilFinish(),foilSpray=jetfoilSpray(T,scene);
  const trails=Array.from({length:6},()=>wake(scene,env.uniforms,36));
  let orbit=0,zoom=1,pitch=0,overview=false;
  const look=bridgeLook();
  let lastSpec, optics=1,wing=1,normalTilt=0;
  function resize(previewRatio=0,level=0,mirrorOnly=false){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const natural=previewRatio||renderRatio(w,h,window.devicePixelRatio,reduced&&!renderer.compat);
    detail=level;
    canvas.dataset.detail=String(level);
    const shadowPixels=level===3?384:level===2?768:1536;
    if(sun.shadow.mapSize.x!==shadowPixels){
      sun.shadow.mapSize.set(shadowPixels,shadowPixels);
      sun.shadow.map?.dispose();sun.shadow.map=null;
      const limit=level===3?1:level===2?2:8;
      scene.traverse(o=>{
        for(const m of Array.isArray(o.material)?o.material:[o.material]){
          for(const tex of [m?.map,m?.normalMap,...Object.values(m?.uniforms||{}).map(x=>x?.value)]){
            if(!tex?.isTexture||tex.isRenderTargetTexture)continue;
            const hi=tex.userData.defaultAF??=tex.anisotropy;
            if(tex.anisotropy!==Math.min(hi,limit)){tex.anisotropy=Math.min(hi,limit);tex.needsUpdate=true;}
          }
        }
      });
    }
    const {ratio,mirror}=sailingBuffers(w,h,natural,reduced||renderer.compat||previewRatio?0:level);
    if(!mirrorOnly)renderer.setDrawingBufferSize(w,h,ratio);
    mirrorWidth=Math.max(1,Math.round(w*mirror));
    mirrorHeight=Math.max(1,Math.round(h*mirror));
    lastMirror=null;
    camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  resize();
  const ghostMaterials=new Map();
  function ghost(material){
    if(!ghostMaterials.has(material)){
      const copy=material.clone();
      if(material.userData.matteEnamel){
        copy.onBeforeCompile=material.onBeforeCompile;
        copy.customProgramCacheKey=material.customProgramCacheKey;
      }
      copy.transparent=true;copy.opacity=.32;copy.depthWrite=false;
      ghostMaterials.set(material,copy);
    }
    return ghostMaterials.get(material);
  }
  function place(b,id,t,domestic,distance=null,workTime=0,draw=null){
    const previous=groups.get(id);
    const base=draw?.identity??(distance===null?(b.spec.appearance??b.spec.model):trafficAppearance(b,distance,renderer.compat));
    const appearance=draw||!domestic?base:coastalAppearance(base,b.spec.length,distance===null?null:id,
      distance===null||distance<(renderer.compat?460:1100));
    if(previous && (previous.userData.appearance!==appearance||previous.userData.length!==b.spec.length||
        previous.userData.beam!==b.spec.beam||previous.userData.coastKey!==b.spec.coastKey||previous.userData.reference!==!!b.reference)){
      scene.remove(previous);groups.delete(id);
    }
    if(!groups.has(id)){
      const {model,length,beam}=b.spec;
      const body=makeBoat(appearance,length,beam,b.spec.variant,!!draw&&draw.tier!=='near');
      body.userData.coastKey=b.spec.coastKey;
      body.userData.reference=!!b.reference;
      if(b.reference)body.traverse(p=>{
        if(p.material)p.material=Array.isArray(p.material)?p.material.map(ghost):ghost(p.material);
      });
      if(typeof id==='string' && id.startsWith('own-'))body.traverse(part=>{
        if(part.isMesh&&!part.userData.lettering)part.castShadow=part.receiveShadow=true;
      });
      body.userData.appearance=appearance;
      body.userData.model=model;body.userData.length=length;body.userData.beam=beam;
      groups.set(id,body); scene.add(body);
    }
    const body=groups.get(id);
    body.userData.drawTier=draw?.tier;
    // The first placement can start a model request after the frame's pending check.
    // Keep the stationary departure preview drawing until the hull can be swapped.
    if(b.spec.cadet||b.spec.model==='pinnace'){
      if(cadets.apply(body,b,distance,!shipDetail))streaming=true;
    }else if(b.spec.coastKey&&distance!==null){
      if(!renderer.compat&&patrol.apply(body,b.spec,Math.hypot(camera.position.x-b.x,camera.position.y,camera.position.z-b.z),detail===3))streaming=true;
    }else if(fleet&&shipDetail&&!b.reference){
      // The works can be seen from the quay. Request whole working groups
      // at the same distance, including the smaller warning boats.
      const range=b.workSite&&distance<850?0:distance;
      body.userData.workSite=b.workSite;
      if(fleet.apply(body,range,draw?.tier))streaming=true;
      if(b.workSite)body.userData.workRig?.animate(workTime);
    }
    body.visible=true;
    const knots=(b.spec.model==='jetfoil30'?b.speed:Math.abs(b.speed))*(b.giveWayFactor??1)/KNOT;
    if(id==='own-jetfoil30')foilPaint.paint(body);
    const lift=body.userData.setLift?.(knots)??0;
    body.userData.stroke?.(b);
    body.userData.turnPaddles?.(b.speed,t);
    body.userData.setAnchored?.(b.navStatus===1||b.navStatus===5);
    const scale=Math.min(1,11/b.spec.length);
    const motion=env.motion?.(b.x,b.z,t,b.spec.length,b.heading);
    const damping=1-.83*lift,rate=b.yawRate||0;
    const bank=lift?clamp(-Math.atan(rate*b.speed/9.80665),-12*RAD,12*RAD)*lift:0;
    body.position.set(b.x,.015+damping*(motion?.y??Math.sin(t*1.61)*.034*scale),b.z);
    body.rotation.set(damping*(motion?.pitch??Math.cos(t*1.61)*.008*scale),-b.heading,
      damping*(motion?.roll??Math.sin(t*.91)*.011*scale)+(b.turnHeel??(1-lift)*clamp(rate*-.11,-.11,.11))+(b.sailHeel||0)+bank,'YXZ');
  }

  const contactQueue=[],projectionPool=[];
  const frustum=new T.Frustum(),vp=new T.Matrix4(),bounds=new T.Sphere();
  const labels=[],layer=document.getElementById('labels');
  const fishingMode=fisheryView({scene,loadModelLayer});
  const players=ghostView(T,scene,makeBoat,env,layer,null,async pack=>(await modelTools()).decode(pack,readPack));
  const portsInView=harbourMarkers(layer);
  const islandsInView=islandMarkers(layer,islandPanel);
  let inSight=[],labelled=[];
  // Use the hull's projected centre line for touch hits even on a single-pixel
  // silhouette. Never hit a ship behind the camera or outside the frustum.
  function pickContact(x,y){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    if(players.pick(x,y,rect))return 'ghost-tap';
    const project=(body,offset)=>new T.Vector3(0,body.userData.length*.04,offset)
      .applyMatrix4(body.matrixWorld).applyMatrix4(vp);
    let best=Infinity,id;
    for(const t of inSight){
      const body=groups.get(t.id);
      if(!body?.visible||t.reference||t.active===false)continue;
      const half=t.spec.length*.46;
      const a=project(body,-half),b=project(body,half);
      if(a.z<0||b.z<0||a.z>1||b.z>1)continue;
      const dx=(b.x-a.x)*rect.width*.5,dy=(a.y-b.y)*rect.height*.5;
      const px=x-rect.left-(1+a.x)*rect.width*.5,py=y-rect.top-(1-a.y)*rect.height*.5;
      const k=clamp((px*dx+py*dy)/(dx*dx+dy*dy||1),0,1);
      const distance=Math.hypot(px-k*dx,py-k*dy);
      const radius=Math.max(11,t.spec.beam*rect.height*camera.projectionMatrix.elements[5]*.36/
        Math.max(1,camera.position.distanceTo(body.position)));
      if(distance<radius&&distance<best){id=t.id;best=distance;}
    }
    return id;
  }
  const traces=document.createElement('canvas'),pen=traces.getContext('2d');
  traces.className='traceLayer';
  const sight=document.createElement('div');
  sight.className='bridgeSight';sight.hidden=true;
  layer.append(traces,sight);
  function newLabel(){
    const el=document.createElement('button');el.type='button';el.className='aim';
    const name=document.createElement('b'), range=document.createElement('span');
    const forecast=document.createElement('small');
    el.append(name,range,forecast);el.hidden=true;
    return {el,name,range,forecast};
  }
  const exitMarks=[
    {...yokosukaLine[1],ja:'第一海堡 235°線',en:'235° limit',rule:true},
    ...projectedMarks.filter(m=>/浦賀水道航路(中央第[45]|第[57])号灯浮標/.test(m.name)).map(m=>({
      ...m,ja:m.name.replace('浦賀水道航路','').replace('灯浮標','')+(m.color==='green'?'・緑':'・赤白'),
      en:(m.color==='green'?'Lateral ':'Centre ')+m.name.match(/第(\d+)号/)[1]})),
    {...firstFort,ja:'第一海堡南西端',en:'Dai-ichi Kaiho SW'}];
  const points=exitMarks.concat(PLACES);
  const locations=points.map(()=>{
    const el=document.createElement('div');
    el.className='landmark';document.getElementById('labels').append(el);
    return el;
  });
  const locator=document.createElement('div');locator.className='locator';
  document.getElementById('labels').append(locator);
  const updateTracks=seaTracks(scene,env.uniforms);
  const updateOwnTrack=ownSeaTracks(scene,env.uniforms);
  function markers(candidates,sim,en,bow,yoko,{minutes,pending,available,count},guide,visibility) {
    const own=sim.own;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const distant=!bow && zoom>45;
    const plan=!bow && zoom>112;
    const radio=document.getElementById('radioPanel');
    const status=(radio&&!radio.hidden?radio:document.getElementById('training')).getBoundingClientRect();
    const ocean=document.getElementById('oceanData').getBoundingClientRect();
    const contact=document.getElementById('bridgeReadout').getBoundingClientRect();
    // Keep the centre clear for the ship and the bottom strip for touch controls.
    // Hidden contacts remain available in AIS details.
    const mobile=w<=680||h<=530;
    const autopilot=mobile&&document.getElementById('apControl')?.getBoundingClientRect();
    const bottom=mobile&&tools?tools.getBoundingClientRect().top:h;
    const ownY=mobile&&!bow&&!distant?(1-new T.Vector3(own.x,0,own.z).project(camera).y)*h/2:null;
    const blocked=(x,y)=> (x<status.right+106&&y<status.bottom+68)||(x>ocean.left-106&&y<ocean.bottom+68)
      ||(contact.width&&x>contact.left-106&&x<contact.right+106&&y>contact.top-26&&y<contact.bottom+26)
      ||(autopilot?.width&&x>autopilot.left-94&&x<autopilot.right+94&&y>autopilot.top-23&&y<autopilot.bottom+31)
      ||(mobile&&(y>bottom-24||(ownY!==null&&Math.abs(y-ownY)<h*.16+14&&Math.abs(x-w/2)<w*.17+90)));
    const drawn=[];
    locator.hidden=!distant;
    let pinX,pinY;
    if(distant){
      const p=new T.Vector3(own.x,0,own.z).project(camera);
      pinX=Math.round((p.x+1)*w/2);pinY=Math.round((1-p.y)*h/2);
      locator.style.transform='translate('+pinX+'px,'+pinY+'px) rotate('+(overview?own.heading:17*RAD-orbit)+'rad)';
    }
    locations.forEach((el,i)=>{
      const p=points[i],land=i>=exitMarks.length;
      const pt=new T.Vector3(p.x,p.name==='観音埼灯台'?env.lightY:4,p.z).project(camera);
      const x=Math.round((pt.x+1)*w/2),y=Math.round((1-pt.y)*h/2);
      const detail=overview&&!bow&&yoko&&!land&&i<5;
      const west=p.color==='green';
      el.className=detail?'landmark ruleLabel '+(west?'west':'east'):'landmark';
      if(detail){
        const left=west?x-98:x+98;
        el.hidden=pt.z<0||pt.z>1||y<90||y>h-185||left<45||left>w-45;
        if(!el.hidden){
          drawn.push({x:left,y});
          el.style.color=p.rule?'#ffdf67':west?'#75ffb0':'#fff';
          el.style.marginLeft=p.rule?'172px':'';
          el.classList.toggle('ruleLimit',!!p.rule);
          el.style.transform='translate('+x+'px,'+y+'px) translate('+(west?'-100%':'0')+',-50%)';
          el.textContent=en?p.en:p.ja;
        }
        return;
      }
      el.style.marginLeft='';
      el.hidden=(land?!plan:!yoko||(!plan&&dist(p,own)>5400))||pt.z<0||pt.z>1||x<65||x>w-65||y<125||y>h-230||blocked(x,y)||drawn.some(a=>Math.abs(a.x-x)<163&&Math.abs(a.y-y)<31);
      if(!el.hidden){
        // Move the caption clear of the own-ship ring. Its dot stays at the
        // projected position, even when the screen rotates during a pause.
        let labelX=x;
        if(mobile&&plan&&Math.abs(y-24-pinY)<33){
          const half=en?87:72;
          if(Math.abs(x-pinX)<half+20)
            labelX=clamp(pinX+(x<pinX?-1:1)*(half+20),half+3,w-half-3);
        }
        drawn.push({x:labelX,y,lift:12});
        el.style.color=p.rule?'#ffdf67':p.color==='green'?'#75ffb0':'';
        el.style.setProperty('--mark-anchor',(x-labelX)+'px');
        el.style.transform='translate('+labelX+'px,'+y+'px) translate(-50%,-100%)';
        el.textContent=(en?p.en:p.ja)+'　'+formatDistance(dist(p,own));
      }
    });
    const used=[],rects=[],vector=new T.Vector3();
    const mode=document.getElementById('trafficLabels')?.value??'near';

    const ratio=Math.min(2,window.devicePixelRatio||1);
    if(traces.width!==Math.round(w*ratio)||traces.height!==Math.round(h*ratio)){
      traces.width=Math.round(w*ratio);traces.height=Math.round(h*ratio);
    }
    pen.setTransform(ratio,0,0,ratio,0,0);
    pen.clearRect(0,0,w,h);
    labelled=[];
    let shown=0;
    for(const {ship,metres,prediction} of labelContacts(sim,candidates,mode)){
      // Anchor above the fishing lights / day cones, not halfway up the
      // wheelhouse. A fixed pixel gap alone hides the mast at close range.
      if(ship.spec.model==='fishing'&&ship.navStatus===7){
        const {length,beam}=ship.spec,forward=.058*length;
        const top=9.96*Math.sqrt(beam/6*length/24)+2*(length<20?1.1:2.1)+1;
        vector.set(ship.x+forward*Math.sin(ship.heading),top,ship.z-forward*Math.cos(ship.heading));
      }else vector.set(ship.x,ship.spec.length*.105+2,ship.z);
      vector.applyMatrix4(vp);
      const x=(1+vector.x)*w/2,y=(1-vector.y)*h/2;
      if(vector.z<0||vector.z>1||x<0||x>w||y<0||y>h)continue;
      const a=clamp(Math.round(x),108,w-108),b=clamp(Math.round(y)-40,107,Math.round(h*.54));
      const detail=ship.reference||(shown<2&&w>620);
      if(blocked(a,b)||(mobile&&bow&&a+105>w-185&&b+25>bottom-56))continue;
      if(drawn.some(r=>Math.abs(a-r.x)<185&&Math.abs(b-r.y)<(detail?40:27)))continue;
      if(!reserveLabel(rects,a,b,detail))continue;
      used.push(a);
      const {el,name,range,forecast}=labels[shown]??=newLabel();
      shown++;
      el.hidden=false;
      if(el.parentNode!==layer)layer.append(el);
      el.style.transform='translate('+a+'px,'+b+'px) translate(-50%,-50%)';
      pen.strokeStyle='#d5fbffb3';pen.lineWidth=1;
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(a,b);pen.stroke();
      if(!ship.reference)labelled.push(ship);
      if(el.dataset.shipId!==String(ship.id))el.dataset.shipId=ship.id;
      el.disabled=!!ship.reference;
      el.dataset.sim=String(!ship.observed);
      if(name.textContent!==ship.name)name.textContent=ship.name;
      const text=(ship.reference?(en?'Ref ':'参考 '):'')+speedLabel(ship,en);
      if(text!==range.textContent)range.textContent=text;
      const distance=formatDistance(metres);
      el.title=ship.name+' · '+text+' · '+distance;
      forecast.hidden=!detail;
      if(ship.reference){
        forecast.textContent=en?'Initial fix · no collision':'出航時の船位 · 衝突判定外';
        continue;
      }
      if(!forecast.hidden){
        const result=prediction??predictCPA(sim,ship);
        const {cpa,tcpa,jst,status}=formatCPA(result,en);
        const valid=result.state==='closing'||result.state==='now';
        const line=valid?'CPA '+cpa+' · TCPA '+tcpa:distance+' · '+status;
        if(forecast.textContent!==line)forecast.textContent=line;
        if(valid)el.title+=' · CPA '+cpa+' · '+jst;
      }
    }
    const net=mode!=='off'&&nearestNetBuoy(sim,450);
    if(net){
      vector.set(net.point.x,.55,net.point.z).applyMatrix4(vp);
      const x=(1+vector.x)*w/2,y=(1-vector.y)*h/2-10;
      if(vector.z>0&&vector.z<1&&x>60&&x<w-60&&y>24&&y<h-20&&!blocked(x,y)&&reserveLabel(rects,x,y,false)){
        const text=en?'Fishing net buoy':'魚網ブイ';
        pen.save();pen.font='bold 12px sans-serif';pen.textAlign='center';
        pen.strokeStyle='#09181f';pen.lineWidth=3;pen.strokeText(text,x,y);
        pen.fillStyle='#fff0ca';pen.fillText(text,x,y);pen.restore();
      }
    }
    for(let n=shown;n<labels.length;n++)labels[n].el.hidden=true;
    const counter=document.getElementById('trafficVisibility');
    if(counter){
      const real=sim.feed.real||sim.feed.morning;
      const total=real?sim.feed.received:sim.traffic.length;
      const visible=candidates.filter(t=>groups.get(t.id)?.visible).length;
      const heading=real?(en?'AIS received ':'AIS取得 '):(en?'Simulated ':'架空 ');
      const tally=heading+total+(en?' · In view ':' · 視野内 ')+candidates.length+(en?' · 3D shown ':' · 3D表示 ')+visible;
      const suffix=!minutes?'':real?(en?'AIS tracks ':'実航跡 ')+available+
        (pending?(en?' · loading ':' · 順次照会 ')+pending:'')+
        (count>available+pending?(en?' · no data ':' · 未取得 ')+(count-available-pending):''):
        (en?'Simulated tracks · ':'模擬航跡 · ')+minutes+(en?' min':'分');
      const text=tally+(suffix?'\n'+suffix:'');
      if(counter.textContent!==text)counter.textContent=text;
    }
    shoals.mark(camera,en,blocked,drawn,used,canvas);
    if(guide)sceneCourses(pen,sim,guide,camera,candidates,{
      w,h,bow,plan,drawn,rects,panels:[status,ocean,contact],
      bottom:mobile?bottom:controls.getBoundingClientRect().top
    });
    const base=mobile?bottom:controls.getBoundingClientRect().top;
    portsInView(sim,vector,vp,w,h,drawn,rects,blocked,base,en,bow);
    islandsInView.draw(sim,vector,vp,{w,h,drawn,rects,blocked,bottom:base,en,bow,plan,camera,visibility,candidates,marks:projectedMarks});
  }

  const drawNetBuoys=netBuoyDisplay(T,scene);
  const poseAt=renderPoses();
  let lastFleet=null;
  function draw(sim,bow,time,en,clean=false,showInterior=false) {
    // The ordinary Izu voyage ends east of Mikura, facing south into open
    // water. Frame the island only while the destination dialog is active.
    // Do not change the saved helm view, ship position or navigation.
    const mikura=sim.mode==='izuRun'&&sim.west?.arrived&&!sim.freeSailing&&
      sim.west.route.chart?.toLocal(139+36/60+7/3600,33+52/60+28/3600);
    if(mikura)bow=false;
    readFinish(document,scene.userData.quayFinish,reduced||detail===3||document.getElementById('graphicsQuality')?.value==='light');
    lastSpec=sim.own.spec;
    const {own,traffic}=sim,wx=own.rig?.userWind?{...sim.feed.weather,wind:own.rig.ms,from:own.rig.from}:sim.feed.weather;
    const film=sim.atPark?departure(sim.filmClock??0,own,site):null;
    const parked=!!film?.park;
    // A preview only. Keep the actual launch coordinates and dynamics intact.
    const b=film?.ship??poseAt(own,sim);
    const canal=canalProfile(sim.west?.locks);
    const waterY=canal?sim.west.waterLevel:0;
    const sheltered=canal&&(waterY>0||sim.west.lock||
      sim.west.locks.some(l=>Math.hypot(b.x-l.x,b.z-l.z)<l.totalLength*.5+300));
    const {visibility,rain,wave}=seaConditions(wx);
    const forced=sim.anchor?.override?sim.anchor.wind:(own.rig?.userWind||wx?.manualWind)?null:env.windOverride;
    const from=sim.anchor?.override?sim.anchor.from:wx?.from;
    // A local anchor or URL wind override need not discard a chosen wave height.
    const sea=forced==null||wx?.manualWave?wx:null;
    const wind=env.setWind(forced??wx?.wind??defaultWind,sea?wave:null,from,sea);
    const plan=overview&&!bow&&!mikura;
    const inBay=!sim.west||sim.west.geography.mode==='bay';
    const wet=clamp(Math.sqrt(rain/18),0,1);
    const mist=1-T.MathUtils.smoothstep(visibility,500,8500);
    const veil=plan?0:Math.max(mist,wet*.64);
    const cloud=Math.max((wx?.cloud??50)/100,wet>0 ? .72+.28*wet : 0,mist*.9);
    env.uniforms.cloudCover.value=cloud;
    const light=env.uniforms.solarDir.value;
    const day=daylight(sim.epoch+sim.time*1000,b,light);
    const local=inBay&&!plan&&!reduced&&!renderer.compat&&!sim.cover
      ?1-T.MathUtils.smoothstep(Math.hypot(b.x-31423,b.z+38210),600,1550):0;
    scene.userData.chibaLight=local>0;
    const sunlight=local*T.MathUtils.smoothstep(light.y,.035,.29)*(1-.83*veil)*(1-.85*cloud*cloud);
    chiba.value=local*day;
    env.setDaylight(day);
    env.updateSky(sim.epoch+sim.time*1000,unproject(b));
    scene.fog.color.lerpColors(nightFog,sunlitFog,day*day);
    // Sea and sky use display RGB. Standard materials use the linear fog colour.
    const air=env.uniforms.weatherFog.value;
    air.set(.68-.16*wet,.74-.15*wet,.78-.14*wet).multiplyScalar(day);
    air.x+=.075*(1-day);air.y+=.115*(1-day);air.z+=.166*(1-day);
    weatherTint.setRGB(air.x,air.y,air.z,T.SRGBColorSpace);
    scene.fog.color.lerp(weatherTint,veil);
    env.uniforms.veil.value=veil;
    env.uniforms.shower.value=wet;
    env.uniforms.extraHaze.value=plan?0:Math.max(0,2.8/visibility-.00021);
    hemi.intensity=(.23+1.42*day)*(1-.25*wet);
    sun.intensity=(.08+2.26*day)*(1-.75*Math.max(0,(cloud-.5)*2))*(1-.83*veil);
    hemi.color.lerpColors(normalSky,skyBlue,sunlight);
    hemi.groundColor.lerpColors(normalGround,bounce,sunlight);
    sun.color.lerpColors(normalSun,lateSun,sunlight*(1-.65*light.y));
    sun.intensity*=1+.42*sunlight;
    hemi.intensity*=1-.21*sunlight;
    scene.fog.color.lerp(clearAir,.64*sunlight);
    if(sim.syowa)hemi.intensity+=day*(sim.syowa.thickness ? .62:.3);
    // Keep the whole silhouette while concentrating texels around small ferries.
    const shadowSize=Math.max(42,Math.hypot(b.spec.length,b.spec.beam)*(detail>=2?.5:.57));
    if(lightCamera.right!==shadowSize){
      // Scale the shadow offset with the actual texel footprint. A fixed
      // bias left moving PCF stripes on the long sides of large ships.
      sun.shadow.normalBias=1.65*(2*shadowSize)/sun.shadow.mapSize.x;
      Object.assign(lightCamera,{left:-shadowSize,right:shadowSize,top:shadowSize,bottom:-shadowSize,far:700});
      lightCamera.updateProjectionMatrix();
    }
    sun.position.set(b.x+light.x*290,Math.max(.055,light.y)*290,b.z+light.z*290);
    sun.target.position.set(b.x,0,b.z);
    if(!renderer.compat)renderer.shadowMap.needsUpdate=bow||!overview;
    route.lines.visible=!clean&&(!sim.west||sim.west.geography?.mode==='bay')&&!sim.hideRoutes;
    env.land.visible=inBay;
    bayWater(inBay&&!renderer.compat,local);
    shelf(renderer.compat?null:sim.west?.geography);
    env.uniforms.extent.value.fromArray(sim.west?.geography.bounds??coast.bounds);
    const h=b.heading,escort=b.spec.model==='escort'||b.spec.appearance==='historic263',foil=b.spec.model==='jetfoil30',civil=foil||isMerchant(b.spec);
    // Keep the sea, floating marks, hulls and eye in a sea-relative frame.
    // MSL is not chart datum. It may move scenery only, never UKC or depth.
    const offset=sim.level?.offset??(Number.isFinite(wx?.seaLevel)&&nearDeparture(wx,b)?wx.seaLevel:0);
    showMemorial(offset,inBay&&dist(b,site)<9500,parked||b.spec.appearance!=='historic132');
    env.land.position.y=-offset;
    scene.userData.tideOffset=offset;
    fishingMode.draw(sim,offset,day,en,clean,!!sim.cover||!!film);
    streaming=shore(b,overview&&!bow,offset,reduced||detail===3,inBay&&!sim.cover);
    streaming=west.update(inBay&&!sim.cover?b:null,offset,sim.epoch+sim.time*1000,day,reduced||detail>=2,wave)||streaming;
    streaming=env.surface.updateYokosuka(inBay&&!sim.cover,b,reduced||detail>=2||(canvas.dataset.quality!=='high'&&Math.min(canvas.clientWidth,canvas.clientHeight)<540))||streaming;
    streaming=env.surface.updateBay(inBay&&!sim.cover&&!renderer.compat,b,reduced||detail>=2||canvas.clientWidth<820)||streaming;
    streaming=env.surface.update(inBay&&!sim.cover&&!renderer.compat,reduced||detail>=2||canvas.clientWidth<820,b.z< -11600)||streaming;
    if(!city && inBay && b.z<-29500)city=makeCity(scene);
    if(city){
      city.visible=inBay&&b.z<-27600;
      const pending=city.userData.stream(b,overview&&!bow,offset,reduced||detail>=2);
      streaming=streaming||pending;
    }
    drawNetBuoys(sim);
    const contacts=sim.feed.references?.length?traffic.concat(sim.feed.references):traffic;
    if(lastFleet!==traffic){
      lastFleet=traffic;
      const present=new Set(contacts.map(t=>t.id));
      for(const [key,obj] of groups){
        // Render geometry is shared by all instances of a vessel class.
        if(!present.has(key)&&key!=='own-'+b.spec.model){scene.remove(obj);groups.delete(key);}
      }
    }
    for(const body of groups.values())body.visible=false;
    const ownId='own-'+b.spec.model;
    shipLights.restorePaint();
    foilPaint.restore();
    foilPaint.show(foil&&!sim.cover&&!parked,en);
    // Selecting a vessel in setup must not stream its voyage model.
    shipDetail=!sim.cover&&!parked&&!plan&&!renderer.compat;
    if(shipDetail){
      nearFleet();
      if(reduced)loadParts(async()=>(await modelTools()).decode(PIER_GLB,readPack));
    }
    if(fleetPending||fleet?.pending)streaming=true;
    const domestic=!foreign(sim.mode)&&!foreign(sim.own.chartKey);
    if(!parked){
      place(b,ownId,time,domestic);
      const hull=groups.get(ownId);
      if(sheltered&&hull)hull.position.y=waterY+.015;
    }
    const flagWeather=renderer.compat?null:{wind,from,eye:camera.position,low:reduced||detail===3||canvas.dataset.quality==='light'};
    if(winter.draw(sim,groups.get(ownId),offset,day,flagWeather))streaming=true;
    if(!parked&&!sim.cover&&(sim.berthFace||sim.mooring))bindHullSection(sim.own,groups.get(ownId));
    const cabin=showWheelhouse(look,bow,optics,film||sim.cover||renderer.compat,showInterior);
    const side=bow&&!film&&!clean?sightLabel(look,en):'';
    const direction=cabin?[side,en?'Bridge · estimated layout':'船橋 · 推定配置'].filter(Boolean).join(' · '):side;
    if(sight.textContent!==direction){sight.textContent=direction;sight.hidden=!direction;}
    if(mikura&&!film){
      const yaw=Math.atan2(mikura.x-b.x,b.z-mikura.z);
      const radius=Math.max(90,b.spec.length*2.25)*Math.max(1,1/camera.aspect);
      camera.position.set(b.x-radius*Math.sin(yaw),10+radius*.095,b.z+radius*Math.cos(yaw));
      camera.rotation.set(-.009,-yaw,0,'YXZ');
      camera.fov=43;
    }else if(film){
      const yaw=h+film.yaw*RAD;
      const radius=film.range*Math.max(1,1.4/camera.aspect);
      const d=radius*Math.cos(film.elevation);
      camera.position.set(b.x-d*Math.sin(yaw),film.aim+radius*Math.sin(film.elevation),b.z+d*Math.cos(yaw));
      camera.rotation.set(-film.elevation,-yaw,0,'YXZ');
      camera.fov=film.fov;
    }else if(bow) {
      const hull=groups.get(ownId);
      const pose=bridgePose(b.spec,look,hull.userData.setLift?hull.children[0].position.y:0);
      if(b.spec.squareRig&&b.sailView){
        const windSide=Math.sign(Math.sin((b.rig?.from??0)*RAD-b.heading))||1;
        if(b.spec.cutter){
          pose.x=b.sailView==='wheel'?-.274:.74*windSide;pose.y=1.51;pose.z=3.08;
        }else{
          pose.x=b.sailView==='wheel'?0:3.5*windSide;
          pose.y=6.32;pose.z=b.sailView==='wheel'?48.2:46.8;
        }
      }
      normalTilt=look.rise-pose.pitch;
      if(optics===20&&!look.wing)pose.x=wing*(b.spec.beam*.51+.35);
      camera.position.set(pose.x,pose.y,pose.z).applyQuaternion(hull.quaternion).add(hull.position);
      camera.rotation.order='YXZ';
      camera.quaternion.copy(hull.quaternion);
      camera.rotateY(-pose.yaw);
      camera.rotateX(pose.pitch);
      const normal=escort||civil?55:54;
      camera.fov=optics===1?normal:opticFov(normal,optics);
    } else {
      const cutter=b.spec.cutter&&!overview;
      const pin=cutter&&b.spec.model==='pinnace';
      const yaw=h-(pin?73:cutter?58:escort?28:17)*RAD+orbit;
      const lowSea=sim.mode==='havana'&&civil&&!overview;
      const sailView=cutter?Math.min(1,(b.rig?.canvas||0)*4):0;
      const a=clamp((pin?.212:cutter?.435:(escort||civil) ? .248 : .245)+pitch+Math.log(zoom)*.145,lowSea?-.025:.10,1.44);
      const shortView=!overview&&canvas.clientHeight<530;
      const framing=shortView?(controls?.classList.contains('folded')?1.08:1.45):1;
      const r=pin?framing*21.9*Math.max(1,.966/camera.aspect)*zoom:
        cutter?framing*(14.7+sailView*2.1)*Math.max(1,1.08/camera.aspect)*zoom:framing*(19.4*zoom+(escort?1.46*b.spec.length:civil?1.425*b.spec.length:0)*Math.sqrt(zoom))*(1+(Math.max(1,Math.min(1.6,Math.pow(1/camera.aspect,.57)))-1)*clamp(2-zoom/100,0,1));
      const d=Math.cos(a)*r;
      const height=(pin?3.3:.55)+(escort?6:foil?5+groups.get(ownId).children[0].position.y:civil?11:0)+r*Math.sin(a);
      camera.position.set(b.x-d*Math.sin(yaw),lowSea?Math.max(3.6,height):height,b.z+d*Math.cos(yaw));
      camera.rotation.set(-a+(pin?0:cutter?-.047+.114*sailView:(escort||civil) ? -.038 : .038),-yaw,0,'YXZ');
      // Keep a low chase camera clear of large manual crests without
      // bobbing the eye on each wave or changing the bridge viewpoint.
      if(sea?.manualWave&&!overview&&camera.position.y<env.maxCrest+.25){
        const lift=env.maxCrest+.25-camera.position.y;
        camera.position.y+=lift;
        camera.rotateX(-Math.atan2(lift,d));
      }
      camera.fov=47;
      // Frame the whole tidal crossing on arrival. Blend to the ordinary
      // chase camera as the boat leaves, or the player rotates or zooms.
      const stop=sim.west?.route.shodo;
      if(stop?.stop&&!overview){
        const target=project(...stop.points[1]),origin=sim.west.stopOrigin??project(...stop.points[0]);
        const mix=1-clamp(Math.hypot(b.x-origin.x,b.z-origin.z)/85+Math.abs(orbit)/1.7+Math.abs(pitch)/.34+Math.abs(Math.log(zoom))/1.25,0,1);
        if(mix>0){
          const yaw0=(stop.see==='rafts'?130:stop.see==='park'?28:stop.see==='night'?149:24)*RAD+orbit;
          const range=({park:96,rafts:128,pickup:26,night:16,unload:125}[stop.see])*Math.max(1,1/camera.aspect)*Math.sqrt(zoom);
          camera.position.lerp(new T.Vector3(target.x-range*Math.sin(yaw0),range*(.65+pitch)+3,target.z+range*Math.cos(yaw0)),mix);
          camera.rotation.set(camera.rotation.x*(1-mix)-Math.atan(.65+pitch)*mix,-yaw+(yaw-yaw0)*mix,0,'YXZ');
        }
      }
      if(sim.west?.route.shodo?.tide&&!overview){
        const target=project(134.188385,34.477031),p=project(...sim.west.route.shodo.points[0]);
        const blend=1-clamp(Math.hypot(p.x-b.x,p.z-b.z)/120+Math.abs(orbit)/1.6+Math.abs(pitch)/.32+Math.abs(Math.log(zoom))/1.15,0,1);
        if(blend>0){
          const range=Math.max(218,185/camera.aspect)*Math.sqrt(zoom);
          const yaw0=Math.PI/2+orbit;
          camera.position.lerp(new T.Vector3(target.x-range*Math.sin(yaw0),range*(.54+pitch),target.z+range*Math.cos(yaw0)),blend);
          camera.rotation.set(camera.rotation.x*(1-blend)-Math.atan(.54+pitch)*blend, -yaw+(yaw-yaw0)*blend,0,'YXZ');
        }
      }
      // A north-up view of the full Uraga lane, with space for the helm below.
      if(overview&&sim.west){
        camera.position.set(b.x,21300,b.z+3700);
        camera.rotation.set(-Math.PI/2,0,0,'YXZ');camera.fov=50;
      }else if(overview){
        const bay=b.z>-23500;
        const margin=clamp(260/canvas.clientHeight,.265,.415);
        const southern=bay&&(b.z>4300||(sim.mode==='outbound'&&b.z>0));
        const altitude=(southern?27500:23000)/(.865-margin)/.9326;
        camera.position.set(bay?20:b.x,bay?altitude:14100,bay?(southern?-2100:-17600)+altitude*.9326*.39:b.z+2000);
        camera.rotation.set(-Math.PI/2,0,0,'YXZ');
        camera.fov=50;
      }
    }
    if(canal&&!bow&&!overview)camera.position.y+=canal.chase(sim.west,b.x,b.z);
    flightFrame={sim,body:groups.get(ownId),fleet,day,wind,from:from??322,visibility,wave,
      active:!sim.cover&&!parked&&!film,domestic:domestic&&!sim.cover&&!parked&&!film,en,clean,camera:!bow&&!overview?camera:null};
    updateFlight(flightFrame);
    if(sim.ended==='air')return;
    if(sim.asd)nearFleet();
    drawDrill(sim.asd,camera,fleet);
    camera.far=overview?100000:40000;
    camera.near=bow ? .075 : Math.max(.26,zoom*.26);
    const hasRange=wx?.visibility!=null||rain>0||mist>0;
    const haze=plan||!hasRange ? .00014 : clamp(1.68/visibility,.000052,.0035);
    const dusk=Math.max(0,1-Math.abs(day-.52)*2.3)*(1-veil);
    scene.fog.color.lerp(new T.Color(0xffbb89),dusk*.34);
    scene.fog.density=(haze+.000093*sunlight)/(1+camera.position.y*.00135);
    const compact=canvas.clientHeight<530,portrait=camera.aspect<.84;
    // The compact toolbar leaves more room below the ship than the open controls.
    const handset=canvas.clientWidth<=680||canvas.clientHeight<=530;
    const toolbar=controls?.classList.contains('folded');
    // In a short landscape viewport the folded deck leaves room to frame
    // the hull near mid-screen. Keep clearance above the open touch panels.
    const landscape=compact&&camera.aspect>1;
    const lift=handset&&!bow&&!clean
      ?(toolbar?(landscape?-.015:.035):clamp(160/canvas.clientHeight-.13,.065,landscape?.17:.205))
      :compact?.269:portrait?.01:clamp((950-canvas.clientHeight)*.00038,0,.105);
    smallCraft(sim.tender,camera);
    const shift=sim.asd?sim.asd.lift:sim.tender||optics>1||clean||overview&&!bow?0:Math.round(canvas.clientHeight*(bow?Math.min(.08,lift):lift));
    if(shift)camera.setViewOffset(canvas.clientWidth,canvas.clientHeight,sim.asd?.split?canvas.clientWidth*.25:0,shift,canvas.clientWidth,canvas.clientHeight);
    else if(camera.view?.enabled)camera.clearViewOffset();
    camera.updateProjectionMatrix();
    if(!bow&&!overview)winter.setCamera(camera,sim);
    env.update(camera,b,time,sim.tender,reduced||detail===3||canvas.dataset.quality==='light');
    // A common still-water datum at the gates. The fragment normal map
    // still draws ripples. Open-sea wave displacement stays outside.
    if(sheltered)env.uniforms.waveOrigin?.value.set(0,0);
    rainField.update(camera,time,rain*(detail===3?.24:detail===2?.6:1),wind,from,day,plan,reduced||detail>=2);
    yokosukaWalls(camera,sim.time,day,offset,!inBay,renderer.getPixelRatio());
    banksRoot.visible=inBay&&!sim.cover&&!plan&&Math.hypot(camera.position.x+8830,camera.position.z+5700)<5400;
    banksRoot.position.y=-offset;
    if(banksRoot.visible){
      if(!bankLoad){
        bankPending=true;
        bankLoad=Promise.allSettled([woodedBanks(T,banksRoot,scene),shoreBuildings(T,banksRoot,scene)]).then(results=>{
          bankPending=false;
          for(const res of results)if(res.status==='rejected')console.warn('Using base shore',res.reason);
          canvas.dataset.shoreState=banksRoot.children.length&&scene.userData.uragaCity?.shoreOverrides?.size===27?'ready':'base';
        });
      }
      if(bankPending)streaming=true;
    }
    horizon(camera,hasRange?{visibility}:wx,sim.epoch+sim.time*1000,plan||!inBay);
    const guide=clean||sim.hideRoutes?null:courseGuide(sim);
    streaming=western(sim,camera,clean,overview,reduced||canvas.dataset.quality==='light',guide)||streaming;
    if(sim.mode==='syowa'&&!renderer.compat&&!polarLoading&&polarView===undefined&&typeof POLAR_PACK!=='undefined'){
      polarLoading=true;
      loadModelLayer(POLAR_PACK).then(view=>{polarView=view;})
        .catch(err=>{polarView=false;console.warn('Polar scene',err);})
        .finally(()=>{polarLoading=false;});
    }
    if(polarView)streaming=polarView.update(sim,b,camera,groups.get(ownId),plan,day)||streaming;
    if(polarLoading)streaming=true;
    bayScenery(sim,camera,day,offset,plan,reduced||renderer.compat);
    bayRail(sim,camera,day,offset,plan,reduced||renderer.compat);
    kimitsu(sim,camera,day,offset,plan,reduced||renderer.compat);
    quayRoot.visible=!plan&&!sim.cover;
    // Preserve close hardware on approach, in binoculars and on full quality.
    quayRoot.userData.smallGearLOD=(reduced||canvas.dataset.quality==='light')&&camera.fov>=32&&!overview;
    quayRoot.userData.landingVisible=west.landingVisible;
    if(rescue(sim,camera,day))streaming=true;
    hose.update(sim,groups.get(ownId),groups.get(receiverId));
    if(quayRoot.visible&&fittings.update(sim,offset,day,groups.get(ownId)))streaming=true;
    islandRoot.visible=!plan&&sim.mode==='ikiTsushima';
    if(islandRoot.visible){
      islandRoot.position.y=-offset;
      islandPorts??=ikiScenery(islandRoot);
      islandPorts.update(b,1-day);
    }
    ariake(camera,b,sim.time,offset,inBay&&!sim.cover&&!plan&&!renderer.compat,sim.epoch);
    const nearLoop=inBay&&!sim.cover&&!plan&&!renderer.compat&&
      Math.hypot(camera.position.x-loopCentre.x,camera.position.z-loopCentre.z)<5000;
    if(nearLoop&&!shibauraLoading&&shibaura===undefined&&typeof SHIBAURA_PACK!=='undefined'){
      shibauraLoading=true;
      loadModelLayer(SHIBAURA_PACK).then(layer=>{
        if(finished)layer.dispose();else shibaura=layer;
      }).catch(e=>{shibaura=false;console.warn('Shibaura',e);}).finally(()=>{shibauraLoading=false;});
    }
    if(shibauraLoading)streaming=true;
    if(shibaura)shibaura.update(nearLoop,loopCentre,offset,day);
    const nearWorks=inBay&&!sim.cover&&!plan&&!renderer.compat&&
      Math.hypot(camera.position.x-4100,camera.position.z+40300)<8400;
    if(nearWorks&&!tokyoWorksLoading&&tokyoWorks===undefined&&typeof TOKYO_WORKS_PACK!=='undefined'){
      tokyoWorksLoading=true;
      loadModelLayer(TOKYO_WORKS_PACK).then(layer=>{
        if(finished)layer.dispose();else tokyoWorks=layer;
      }).catch(e=>{tokyoWorks=false;console.warn('Tokyo coast',e);}).finally(()=>{tokyoWorksLoading=false;});
    }
    if(tokyoWorksLoading)streaming=true;
    if(tokyoWorks)tokyoWorks.update(nearWorks,offset,day);
    const tatsumiRange=inBay&&!sim.cover&&!plan&&!renderer.compat?
      Math.hypot(camera.position.x-5849,camera.position.z+43405):Infinity;
    const nearTatsumi=tatsumiRange<3200;
    if(nearTatsumi&&!tatsumiLoading&&tatsumi===undefined&&typeof TATSUMI_PACK!=='undefined'){
      tatsumiLoading=true;
      loadModelLayer(TATSUMI_PACK).then(layer=>{
        if(finished)layer.dispose();else tatsumi=layer;
      }).catch(e=>{tatsumi=false;console.warn('Tatsumi',e);}).finally(()=>{tatsumiLoading=false;});
    }
    if(tatsumiLoading)streaming=true;
    if(tatsumi)tatsumi.update(nearTatsumi,offset,day,tatsumiRange);
    const bayPoint=sim.west&&!sim.west.route.chart&&!sim.cover&&!plan&&!renderer.compat?unproject(b):null;
    const hanshin=bayPoint&&bayPoint.lon>135.09&&bayPoint.lon<135.65&&bayPoint.lat>34.48&&bayPoint.lat<34.85;
    if(hanshin&&!osakaLoading&&osaka===undefined&&typeof OSAKA_PACK!=='undefined'){
      osakaLoading=true;
      loadModelLayer(OSAKA_PACK).then(layer=>{
        if(finished)layer.dispose();else osaka=layer;
      }).catch(e=>{osaka=false;console.warn('Osaka Bay',e);}).finally(()=>{osakaLoading=false;});
    }
    if(osakaLoading)streaming=true;
    if(osaka)osaka.draw(hanshin?{...bayPoint,projection:project,ground:scene.userData.kureGround,offset}:null,sim.time);
    const irago=sim.mode==='irago'&&!sim.cover&&!plan&&!renderer.compat;
    const shodo=sim.west?.route.shodo,nearIsland=shodo&&bayPoint&&bayPoint.lon>134.11&&bayPoint.lon<134.43&&bayPoint.lat>34.38&&bayPoint.lat<34.62;
    const nearOgata=shodo?.atata&&bayPoint&&bayPoint.lon<132.261;
    const nearAtata=shodo?.atata&&bayPoint&&bayPoint.lon>132.252;
    if(nearOgata&&!loadingMainland&&mainland===undefined&&typeof OGATA_PACK!=='undefined'){
      loadingMainland=true;
      loadModelLayer(OGATA_PACK).then(layer=>{if(finished)layer.dispose();else mainland=layer;})
        .catch(e=>{mainland=false;console.warn('Ogata',e);}).finally(()=>{loadingMainland=false;});
    }
    if(nearAtata&&!loadingFishery&&fishery===undefined&&typeof ATATA_PACK!=='undefined'){
      loadingFishery=true;
      loadModelLayer(ATATA_PACK).then(layer=>{if(finished)layer.dispose();else fishery=layer;})
        .catch(e=>{fishery=false;console.warn('Atata',e);}).finally(()=>{loadingFishery=false;});
    }
    if(loadingMainland||loadingFishery)streaming=true;
    const seto=(nearAtata||nearOgata)?{...bayPoint,projection:project,ground:scene.userData.kureGround,offset,day,epoch:sim.epoch,moored:!!shodo.stop}:null;
    if(mainland)mainland.draw(nearOgata?seto:null,sim.time);
    if(fishery)fishery.draw(nearAtata?seto:null,sim.time);
    if(nearIsland&&!loadingPorts&&shodoPorts===undefined&&typeof SHODO_PORTS!=='undefined'){
      loadingPorts=true;
      loadModelLayer(SHODO_PORTS).then(layer=>{
        if(finished)layer.dispose();else shodoPorts=layer;
      }).catch(e=>{shodoPorts=false;console.warn('Shodoshima harbours',e);}).finally(()=>{loadingPorts=false;});
    }
    if(nearIsland&&!loadingSights&&shodoSights===undefined&&typeof SHODO_SIGHTS!=='undefined'){
      loadingSights=true;
      loadModelLayer(SHODO_SIGHTS).then(layer=>{
        if(finished)layer.dispose();else shodoSights=layer;
      }).catch(e=>{shodoSights=false;console.warn('Shodoshima coast',e);}).finally(()=>{loadingSights=false;});
    }
    if(loadingPorts||loadingSights)streaming=true;
    if(shodoPorts&&shodoPorts.update(!!nearIsland,camera.position,day,project))streaming=true;
    if(shodoSights)shodoSights.draw(nearIsland?{...bayPoint,projection:project,ground:scene.userData.kureGround,offset,sandOffset:shodoTide(shodo,sim.epoch,sim.time),tide:shodo.tide??'auto'}:null,sim.time);
    if(irago&&!nagoyaLoading&&nagoya===undefined&&typeof NAGOYA_PACK!=='undefined'){
      nagoyaLoading=true;
      loadModelLayer(NAGOYA_PACK).then(layer=>{
        if(finished)layer.dispose();else nagoya=layer;
      }).catch(e=>{nagoya=false;console.warn('Ise Bay',e);}).finally(()=>{nagoyaLoading=false;});
    }
    if(irago&&camera.position.z>-2800&&camera.position.z<16600&&!iseLoading&&isePorts===undefined&&typeof ISE_PORTS!=='undefined'){
      iseLoading=true;
      loadModelLayer(ISE_PORTS).then(layer=>{
        if(finished)layer.dispose();else isePorts=layer;
      }).catch(e=>{isePorts=false;console.warn('Ferry terminals',e);}).finally(()=>{iseLoading=false;});
    }
    if(iseLoading||isePorts&&isePorts.update(irago,camera.position,day,project))streaming=true;
    if(nagoyaLoading)streaming=true;
    if(nagoya)nagoya.update(irago,camera.position,day,sim.time,reduced,project);
    const ryukyuChart=sim.mode==='ryukyu'&&!sim.cover&&!plan&&!renderer.compat&&sim.west?.route.chart;
    if(ryukyuChart&&!ryukyuLoading&&ryukyuHarbors===undefined&&typeof RYUKYU_HARBORS!=='undefined'){
      ryukyuLoading=true;
      loadModelLayer(RYUKYU_HARBORS).then(layer=>{
        if(finished)layer.dispose();else ryukyuHarbors=layer;
      }).catch(e=>{ryukyuHarbors=false;console.warn('Ferry harbors',e);}).finally(()=>{ryukyuLoading=false;});
    }
    if(ryukyuLoading||ryukyuHarbors&&ryukyuHarbors.update(ryukyuChart,camera.position,day,sim.epoch+sim.time*1000))streaming=true;
    streaming=env.surface.updateAriake(scene.userData.ariake?.visible,reduced||detail>=2||canvas.clientWidth<820)||streaming;
    streaming=surroundings(sim,overview)||streaming;
    streaming=portDetails(sim,plan,inBay)||streaming;
    streaming=coastSun.update(renderer,camera,inBay&&!sim.cover&&!renderer.compat,offset,plan,reduced)||streaming;
    // Place the terminal after the selected port's ground mesh is available.
    const dock=!!sim.west&&dist(b,kurePort)<11000;
    if(!kure&&dock)kure=makeKure(scene);
    if(kure){kure.visible=dock;kure.position.y=-offset;}
    scene.userData.updateLights?.(sim.time,camera,sim.epoch+sim.time*1000,sim.feed?.weather);
    env.skyBox.visible=!overview||bow;
    if(overview&&!bow&&!renderer.compat)renderer.setClearColor(0x0a1e2c,1);
    drawTugs(sim,shipDetail?fleet:null);
    if(works(sim,shipDetail?fleet:null))streaming=true;
    if(sim.tender)ownWake(sim.tender,sim.tender.clock,sim.tender.phase==='ride');
    else ownWake(b,film?film.clock-13:sim.time,!parked,waterY,sim.west?.locks?.[sim.west.nextLock-1]);
    foilSpray.update(foil&&!sim.tender&&!parked&&!sim.cover&&!renderer.compat?b:null,
      film?film.clock-13:sim.time,reduced||detail>=2||canvas.dataset.quality==='light',groups.get(ownId));
    const near=[];
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    drawAircraft(sim,camera,day,visibility,plan,shipDetail?fleet:null);
    contactQueue.length=0;
    for(const t of contacts) {
      if(!t.active)continue;
      sampleSynthetic(t,sim.time);
      const d=dist(b,t);
      bounds.center.set(t.x,t.spec.length*.07,t.z);
      bounds.radius=t.spec.length*.56;
      if(!plan&&Math.hypot(camera.position.x-t.x,camera.position.z-t.z)>visibility+bounds.radius)continue;
      if(!frustum.intersectsSphere(bounds))continue;
      const pose=poseAt(t,sim);
      const draw=projectionPool[contactQueue.length]??={};
      draw.t=pose;draw.distance=d;draw.identity=null;draw.rank=10;
      if(shipDetail&&!t.reference&&!t.spec.cadet&&t.spec.model!=='pinnace'&&!t.spec.coastKey&&!t.workSite){
        const identity=trafficIdentity(t,domestic);
        if(vesselLodStyle(identity)){
          draw.identity=identity;
          contactProjection(draw,vp,canvas.width,canvas.height,pose);
          draw.tier=contactTier(draw.pixels,groups.get(t.id)?.userData.drawTier);
        }
      }
      contactQueue.push(draw);
      near.push(t);
    }
    // Only reorder the requests. Lights, traces and labels use the original list.
    contactQueue.sort((a,b)=>a.rank-b.rank);
    for(const draw of contactQueue){
      place(draw.t,draw.t.id,time,domestic,draw.distance,sim.time,draw.identity?draw:null);
      if(canal){
        const body=groups.get(draw.t.id);
        if(body)body.position.y+=canal.surface(sim.west,draw.t.x,draw.t.z);
      }
      draw.t=null;
    }
    inSight=near;
    players.draw(sim.cover||sim.ended||film?null:sim,camera,canvas,shipDetail?fleet:null,time,
      domestic,plan?camera.far:visibility,en,clean);
    drawRouteFlags(T,sim,groups,day,bow,near,flagWeather);
    drawBowColours(T,sim,groups,near,domestic,light.y,from);
    shipLights(sim,camera,groups,ownId,day,overview&&!bow,renderer.getPixelRatio());
    near.sort((a,c)=>Number(!!c.line)-Number(!!a.line)||dist(a,b)-dist(c,b));
    let k=0;
    if(sim.visit&&!sim.cover){
      for(const m of [...sim.visit.tugs,sim.visit.launch]){
        const speed=m.speed??Math.hypot(m.vx,m.vz);
        const heading=m.speed!=null?m.heading:Math.atan2(m.vx,-m.vz);
        m.water??={spec:m===sim.visit.launch?{length:7.8,beam:2.8}:{length:28.4,beam:8.6}};
        Object.assign(m.water,{speed,heading,x:m.x,z:m.z});
        trails[k++](m.water,sim.time);
      }
    }
    for(const other of near) {
      if(dist(b,other)<3000&&other.speed*(other.giveWayFactor??1)>1.1 && k<(detail===3?2:detail===2?5:trails.length)&&k<trails.length) trails[k++](poseAt(other,sim),sim.time,true,canal?.surface(sim.west,other.x,other.z)??0);
    }
    // Clear the old high-detail slots as well when switching down mid-voyage.
    while(k<trails.length) trails[k++](b,sim.time,false);
    route.update(camera,canvas.clientWidth,canvas.clientHeight,offersWestExit(sim.mode));
    shoals.root.visible=false; // Do not reflect the simulated depth overlay.
    if(env.uniforms.mirrorOn){
      const enabled=camera.position.y<200&&!reduced&&detail<3;
      env.uniforms.mirrorOn.value=enabled?1:0;
      // Ripples still animate every frame. In Havana we can reuse the
      // reflected skyline briefly while the camera is nearly stationary.
      const port=enabled&&(detail===2?scene:sim.mode==='havana'&&portLayer);
      if(!port)lastMirror=null;
      const reuse=port&&lastMirror?.layer===port&&lastMirror.shift===shift&&
        lastMirror.fov===camera.fov&&Math.abs(sim.time-lastMirror.time)<.06&&
        performance.now()-lastMirror.frame<50&&
        camera.position.distanceToSquared(lastMirror.eye)<.09&&
        camera.quaternion.angleTo(lastMirror.look)<.001;
      if(enabled&&!reuse){
        const scale=port?Math.min(1,840/mirrorWidth,480/mirrorHeight):1;
        target.setSize(Math.max(1,Math.round(mirrorWidth*scale)),Math.max(1,Math.round(mirrorHeight*scale)));
        reflected.copy(camera);
        if(shift)reflected.setViewOffset(canvas.clientWidth,canvas.clientHeight,0,-shift,canvas.clientWidth,canvas.clientHeight);
        reflected.position.y=2*waterY-camera.position.y;
        reflected.rotation.set(-camera.rotation.x,camera.rotation.y,0,'YXZ');
        const hidden=scene.children.filter(o=>o.visible&&(o.userData.isRain||o.userData.isWake||o.userData.isTrack||o===route.lines||o===env.water||o===env.skyBox));
        const pool=scene.userData.canalPaint;
        if(pool?.visible)hidden.push(pool);
        for(const o of hidden)o.visible=false;
        try{
          renderer.setRenderTarget(target);
          renderer.setClearColor(0,0);
          renderer.render(scene,reflected);
        }finally{
          // A failed mirror pass must not leave the sky and water hidden
          // when the same scene is retried on a restored context.
          for(const o of hidden)o.visible=true;
          renderer.setRenderTarget(null);renderer.setClearColor(0,1);
        }
        env.uniforms.mirror.value=target.texture;
        renderer.getDrawingBufferSize(env.uniforms.viewport.value);
        if(port){
          lastMirror??={eye:new T.Vector3(),look:camera.quaternion.clone()};
          Object.assign(lastMirror,{layer:port,shift,fov:camera.fov,time:sim.time,frame:performance.now()});
          lastMirror.eye.copy(camera.position);
          lastMirror.look.copy(camera.quaternion);
        }
      }
    }
    shoals.update(sim,clean);
    const tracks=updateTracks(sim,near,clean?0:Number(document.getElementById('trackMinutes')?.value??30));
    const motion=updateOwnTrack(sim,b,camera,canvas,clean);
    if(renderer.compat){
      renderer.render(scene,camera,b,near,route,shoals,{
        motion,day,visibility,plan,sun:light.toArray(),seaY:0,time,wind,wave,rain,cloud,
        fog:scene.fog.color.clone().convertLinearToSRGB().toArray().map(x=>255*x)
      },env.land);
    }else{
      // Keep the inside of the bridge out of the water reflection pass.
      if(cabin){
        interior??=wheelhouse(scene);
        interior.update(camera,look,b,contacts,day,!toolbar&&!clean,shift/canvas.clientHeight);
      }
      renderer.render(scene,camera);
      if(cabin)interior.cabin.visible=false;
    }
    channelGuide(sim,camera,canvas,en,clean,plan,guide);
    nagoyaTags(sim,T,project,camera,canvas,en,clean);
    if(!clean) {
      markers(near,sim,en,bow,offersWestExit(sim.mode),tracks,guide,visibility);
      if(sim.west)for(const node of locations)node.hidden=true;
    }else islandsInView.hide();
  }
  // Keep the camera, hulls, clock and controls in this view. Render one
  // complete normal frame before replacing a working fallback canvas.
  function upgrade(next,frame){
    const previous=renderer;
    const reuse=!previous.compat&&previous.getContext().getContextAttributes()?.antialias;
    const full=reuse?previous:tryFullRenderer(next,T.WebGLRenderer);
    if(!full)return false;
    renderer=full;
    reduced=false;
    try{
      configureShadows();
      resize();
      draw(...frame);
      if(full.getContext().isContextLost())throw Error('WebGL 2 context lost during upgrade');
    }catch(error){
      reduced=true;
      renderer=previous;
      env.uniforms.mirror.value=null;
      env.uniforms.mirrorOn.value=0;
      target.dispose();
      sun.shadow.dispose();sun.shadow.map=null;
      configureShadows();
      if(!reuse)releaseView(full);
      resize();
      draw(...frame);
      throw error;
    }
    if(!reuse){
      canvas=next;
      canvas.dataset.renderer='webgl2';
      try{releaseView(previous);}catch(error){console.warn('Renderer cleanup',error);}
    }
    return canvas;
  }
  return {draw,stepAir,resize,upgrade,defaultWind,windOverride:env.windOverride,nearFleet,
    pickContact,
    pickAid:(x,y)=>pickAid(scene,camera,canvas.getBoundingClientRect(),x,y),
    get visibleContacts(){return labelled.length?labelled:inSight;},
    highlightContact(id){
      for(const {el} of labels)if(!el.hidden)el.classList.toggle('target',id!=null&&el.dataset.shipId===String(id));
    },
    get reduced(){return reduced;},
    get streaming(){return streaming||landmarks>0;},
    isLost:()=>renderer.compat?renderer.isLost():renderer.getContext().isContextLost(),
    recover(native=false){
      coastSun.reset();
      if(renderer.compat){renderer.recover();resize();return;}
      renderer.resetState();
      renderer.setRenderTarget(null);
      env.uniforms.mirror.value=null;
      env.uniforms.mirrorOn.value=0;
      if(!reduced)target.dispose();
      reduced=!(native&&renderer.getContext().getContextAttributes()?.antialias);
      sun.shadow.dispose();sun.shadow.map=null;
      configureShadows();
      resize();
    },
    dispose(){
      try{
        foilPaint.dispose();foilSpray.dispose();
        finished=true;rotors.dispose();scout.dispose();patrol.dispose();players.dispose();harbor?.dispose?.();equipment?.dispose?.();fleet?.dispose?.();
        shibaura?.dispose?.();
        tokyoWorks?.dispose?.();
        tatsumi?.dispose?.();
        isePorts?.dispose?.();
        mainland?.dispose?.();
        fishery?.dispose?.();
        shodoPorts?.dispose?.();
        shodoSights?.dispose?.();
        nagoya?.dispose?.();
        osaka?.dispose?.();
        ryukyuHarbors?.dispose?.();
        if(decoder){hullSurface(null);decoder.dispose();}
        fishingMode.dispose();islandsInView.dispose();
        cadets.dispose();
        west.dispose();hose.dispose();fittings.dispose();islandPorts?.dispose();
        portLayer?.dispose();
        coastSun.dispose();
        rainField.dispose();shoals.dispose();
        for(const m of ghostMaterials.values())m.dispose();
        target.dispose();
        sun.shadow.dispose();
        // Some geometry and materials survive across voyages in ship templates.
        // Drop this renderer's registrations even if the driver is already gone.
        const resources=new Set();
        scene.traverse(part=>{
          if(part.geometry)resources.add(part.geometry);
          if(part.material)for(const mat of [part.material].flat()){
            resources.add(mat);
            if(mat.map)resources.add(mat.map);
            if(mat.alphaMap)resources.add(mat.alphaMap);
          }
        });
        for(const resource of resources)resource.dispose();
      }finally{releaseView(renderer);}
    },
    saveSight(){return {...look,overview,orbit,pitch,zoom};},
    restoreSight(s){look.wing=s.wing??0;look.yaw=s.yaw;look.rise=s.rise;({overview,orbit,pitch,zoom}=s);},
    opticalZoom(n){
      if(optics===1&&n>1){
        const spec=lastSpec;
        if(!look.wing&&look.rise===0)look.rise=spec?-bridgePose(spec,look).pitch:normalTilt;
        wing=look.yaw<0?-1:1;
      }
      optics=n;
    },
    get opticalContacts(){return inSight;},
    opticalState(){
      const dir=camera.getWorldDirection(new T.Vector3());
      return {yaw:Math.atan2(dir.x,-dir.z),fov:camera.fov,eye:camera.position};
    },
    inScope(t,field){
      const p=new T.Vector3(t.x,Math.min(16,t.spec.length*.066),t.z).project(camera);
      return Math.abs(p.z)<=1&&field.contains(p.x*canvas.clientWidth/2,p.y*canvas.clientHeight/2);
    },
    resetLook(side=0){Object.assign(look,bridgeLook(side));},
    orbit(dx,dy,bridge=false){
      if(bridge){panBridge(look,dx/optics,dy/optics,canvas.clientWidth,canvas.clientHeight);return;}
      overview=false;orbit+=dx*.005; pitch=clamp(pitch+dy*.003,portLayer?.lowSea?-.273:-.156,1.05);
    },
    zoom(by){overview=false;zoom=clamp(zoom*by,.215,920);},
    wide(){orbit=pitch=0;overview=!overview;zoom=overview?920:1;},
    center(){overview=false;orbit=pitch=0;zoom=1;}
  };
}
