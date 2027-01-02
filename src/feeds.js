import {splitNetReports} from './ais-net.js';
import {placeNetBuoys} from './net-buoys.js';
import {savedWeather} from './preset.js';
import {soloSyowa} from './syowa.js';
import {createTrackLoader} from './traffic-traces.js';
import {morningWeather,captureMorning,historyCandidates,trackBudget} from './morning.js';
import {fetchWeather,fetchWaves,presetWeather,skyText,seaConditions,MIN_VISIBILITY} from './weather.js';
import {METRES_PER_YARD} from './units.js';
import {formatDistance} from './distance.js';
import {pastWeather} from './past-weather.js';
import {fetchAIS,latestAIS,withinDeadline,boundsAt} from './ais.js';
import {project,unproject} from './coordinates.js';
import {readTraffic,setWater,START_CLEARANCE_YD} from './simulation.js';
import {westernFleet} from './training-traffic.js';
import {getCurrent,captureCurrent} from './current.js';
import {fixedEpoch,dateFmt,timeFmt} from './coordinates.js';
import {KNOT} from './dynamics.js';
import {prepareVoyages} from './voyage.js';
import {addFishing} from './seto-fishing.js';
import {scheduleTraffic} from './traffic-calendar.js';
import {regions} from './world.js';
import {trafficFilter,trafficOrigin,civilianContact,cubaChart} from './merchant-port.js';

const date=ms=>dateFmt.format(ms).slice(5).replace('-','/');
const stamp=ms=>date(ms)+' '+timeFmt.format(ms);
const localClocks=new Map();
export function shipClock(epoch,mode){
  const zone=regions[mode].tz;
  if(!localClocks.has(zone))localClocks.set(zone,new Intl.DateTimeFormat('en-GB',{
    timeZone:zone,month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
  const p=Object.fromEntries(localClocks.get(zone).formatToParts(epoch).map(({type,value})=>[type,value]));
  return p.month+'/'+p.day+' '+p.hour+':'+p.minute+':'+p.second;
}
const oldest=s=>Math.min(...s.features.filter(f=>f.properties.kind==='vessel').map(f=>Date.parse(f.properties.seen)).filter(Number.isFinite));
export const minutes=(now,then)=>Math.max(0,Math.floor((now-then)/60000));

// Keep the source capture intact for a replay at a different starting point.
// Retain non-vessel aids and genuine history gaps, but never list an excluded
// ship as an unplaced vessel or as a missing report in the AIS inspector.
import {estimateMooredHeading} from './ais-mooring.js';
import {nearbyQuays} from './quay-edges.js';
function fitMoorings(sim){
  for(const t of sim.traffic)if(t.moored&&t.headingMissing){
    estimateMooredHeading(t,nearbyQuays({own:t,coast:sim.coast,west:sim.west,mode:sim.mode},120));
  }
}
function initialReports(source,traffic,requestedIds){
  const placed=new Set(traffic.map(t=>String(t.id)));
  const omitted=new Set();
  const features=source.features.filter(f=>{
    if(f.properties.kind!=='vessel'||placed.has(String(f.id)))return true;
    omitted.add(String(f.id));
    return false;
  });
  const snapshot={...source,features};
  return {snapshot,latest:latestAIS(snapshot),first:oldest(snapshot),
    received:source.features.length,placed:placed.size,
    requestedIds:requestedIds?.filter(id=>!omitted.has(String(id))),requestCount:requestedIds?.length};
}


export function useSample(sim,sample,failed=false,epoch=fixedEpoch){
  if(soloSyowa(sim))return;
  fitMoorings(sim);
  const {snapshot,netPositions}=splitNetReports(sample);
  sim.feed={real:false,...initialReports(snapshot,sim.traffic),netBuoys:placeNetBuoys(sim,netPositions),failed};
  sim.feed.weather=epoch===fixedEpoch?morningWeather(sim.own):savedWeather(sim.own,epoch);
  setWater(sim,epoch,getCurrent);
}

export class AISLimit extends Error {}

// Keep one request (pending or complete) per area and data selection. The
// simulation never persists these records or uses the browser HTTP cache.
function once(map,key,load){
  if(!map.has(key)){
    const task=Promise.resolve().then(load).catch(error=>{
      // Returning to the title must not restart an offline area download.
      // A rejected budget reservation did not make a request.
      if(key!=='bbox'||error instanceof AISLimit)map.delete(key);
      throw error;
    });
    map.set(key,task);
  }
  return map.get(key);
}

export async function autoWeather(origin,live,epoch){
  // Stop, replay or change route during a request without following a moving boat.
  const at={x:origin.x,z:origin.z};
  const load=task=>withinDeadline(3500,task).catch(()=>null);
  const [air,marine]=await Promise.all([
    load(signal=>live?fetchWeather(at,signal):pastWeather(at,epoch,signal)),
    load(signal=>fetchWaves(at,epoch,signal,live))
  ]);
  const saved=air?null:savedWeather(at,epoch);
  const base=air??saved??presetWeather('fair',at,epoch);
  return Object.freeze({...base,...marine,wave:marine?.wave??base.wave,
    startX:at.x,startZ:at.z,departureTime:epoch,weatherFetched:Date.now(),
    airFallback:!air,airSaved:!!saved,marineFallback:!marine,
    archive:!live&&Date.now()-epoch>7*86400000});
}

export function createDepartureFeeds(now=()=>performance.now(),tracks=[]){
  const stations=[],areas=new Map();
  const requestTrace=createTrackLoader(now,tracks);
  async function history(reports,area,target,ids){
    const automatic=ids.length===0;
    if(automatic){
      const {snapshot}=await once(reports,'bbox',()=>fetchAIS(area));
      ids=historyCandidates(snapshot,area);
      if(!ids.length)throw Error('No eligible historical candidates');
    }
    // Reuse overlapping queries, even while in flight. Count new lookups,
    // including failures, over a rolling minute plus one safety second.
    const key=id=>'track:'+target+':'+id;
    const stamp=now();
    while(tracks.length&&tracks[0]<=stamp-61000)tracks.shift();
    let available=trackBudget-tracks.length;
    const selected=ids.filter(id=>{
      if(reports.has(key(id)))return true;
      if(!available)return false;
      available--;
      return true;
    });
    if(!selected.length||(!automatic&&selected.length!==ids.length))throw new AISLimit();
    while(tracks.length<trackBudget-available)tracks.push(stamp);
    const data=await captureMorning(area,target,selected,(id,load)=>once(reports,key(id),load));
    return {...data,automatic};
  }
  return function departure(own,mode,request,sky,epoch){
    // Cache by the exact chart, including each international passage.
    // Weather is local to the start point and must not split the AIS cache.
    const west=!!own.chartKey||unproject(own).lon<136;
    const bounds=boundsAt(own);
    if(!areas.has(bounds))areas.set(bounds,new Map());
    const reports=areas.get(bounds);
    let area=stations.find(a=>a.chartKey===own.chartKey&&Math.hypot(own.x-a.x,own.z-a.z)<=5000);
    if(!area){
      area={x:own.x,z:own.z,chartKey:own.chartKey,weather:new Map(),water:new Map()};
      stations.push(area);
    }
    const live=mode==='capture',ids=live?[]:request.ids;
    const start=live?(area.liveStart??=epoch):request.at;
    const time=live?'live':start;
    let traffic;
    if(request.scene||!live&&request.simulated&&!request.history)traffic=Promise.resolve({simulated:true});
    else if(!live&&(request.history||ids.length)){
      // Freeze the actual departure point. A weather station can be 5 km
      // away and the player can sail while the vessel list is still loading.
      const origin={x:own.x,z:own.z,chartKey:own.chartKey};
      const key=ids.length?'named:'+start+':'+ids.join(','):'nearby:'+start+':'+origin.x+':'+origin.z;
      traffic=once(reports,key,()=>history(reports,origin,start,ids));
    }else traffic=once(reports,'bbox',()=>fetchAIS(area));
    const weather=sky==='auto'?once(area.weather,time+':'+own.x+':'+own.z,()=>autoWeather(own,live,start)):
      Promise.resolve(presetWeather(sky,area,start));
    const water=west?null:once(area.water,time,()=>withinDeadline(2500,s=>
      captureCurrent(live?undefined:start,s)).catch(()=>getCurrent));
    const record=Promise.all([traffic,water]).then(([ais,current])=>
      ({...ais,water:current,epoch:start,presetTime:!live,requestTrace}));
    return {start,record,weather,water};
  };
}

// The fallback starts after a brief background lookup. Recheck the clearance
// circle against the ship's current position, even for scheduled vessels.
export function sailConvoy(sim){
  const o=sim.ocean;
  if(sim.mode!=='redSea'||o.suez!=='open'||o.convoy)return;
  o.convoy=true;
  const path=sim.west.path;
  const items=[];
  for(const n of [2500,5100]){
    let left=n;
    for(let i=sim.west.route.chart.zones.suez[0];i<path.length-1;i++){
      const a=path[i],b=path[i+1],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
      if(left>d||!d){left-=d;continue;}
      const pos={x:a.x+dx*left/d,z:a.z+dz*left/d};
      if(sim.traffic.some(t=>t.active&&Math.hypot(t.x-pos.x,t.z-pos.z)<1000))break;
      items.push({id:'convoy-'+n,name:'SIM Suez '+(1+items.length),spec:sim.ships.container,
        pos,knots:8.6,course:(Math.atan2(dx,-dz)*180/Math.PI+360)%360});
      break;
    }
  }
  sim.traffic.push(...readTraffic({features:[],exerciseFleet:()=>items},{},trafficOrigin(sim)));
  prepareVoyages(sim);
}

export function fallbackTraffic(sim,reserve){
  if(soloSyowa(sim))return;
  if(sim.mode==='aden'&&!reserve.length)reserve=sim.traffic;
  const origin=trafficOrigin(sim),foreign=trafficFilter(origin.chartKey);
  const all=origin.chartKey==='djibouti'||cubaChart(origin.chartKey)?[]:reserve.filter(t=>
    !t.fishingRun&&!t.seasonalBoat&&(!foreign||civilianContact(t))&&Math.hypot(t.x-sim.own.x,t.z-sim.own.z)>START_CLEARANCE_YD*METRES_PER_YARD+1e-6);
  if(sim.west){
    const fleet=westernFleet(sim,all);
    all.push(...readTraffic({features:[],exerciseFleet:()=>fleet},{},origin));
  }
  sim.traffic=all;
  addFishing(sim);
  scheduleTraffic(sim);
  prepareVoyages(sim);
  // From Port Said the opposing ships would otherwise leave the parallel
  // section hours before the player arrives. Stage only synthetic traffic.
  if(sim.mode==='suez'){
    const entry=project(32.32,30.815).z;
    if(sim.own.z<entry){
      sim.west.convoyEntry=entry;
      for(const t of all)if(t.exercise&&t.voyage?.edges[0]?.id==='Suez N'){
        t.active=false;t.awaitConvoy=true;
      }
    }
  }
}


// Replay always materializes new ship states, never references from a previous run.
export function applyTraining(sim,record,reserve){
  sim.feed={real:false,simulated:true,presetTime:true,received:0,placed:0,snapshot:{features:[]}};
  setWater(sim,record.epoch,sim.west?.water??((_,x,z)=>record.water(record.epoch,x,z)));
  fallbackTraffic(sim,reserve);
}

export function applyCapture(sim,record){
  if(soloSyowa(sim))return;
  const {fetched,weather,water}=record;
  let {snapshot,netPositions,requestedIds}=splitNetReports(record.snapshot,record.requestedIds);
  const netBuoys=placeNetBuoys(sim,record.netPositions?.length?record.netPositions:netPositions);
  const origin=trafficOrigin(sim),florida=cubaChart(origin.chartKey);
  const allow=trafficFilter(origin.chartKey);
  if(allow){
    // Historical and cached feeds must follow the same rule as departures.
    const omitted=new Set();
    const features=snapshot.features.filter(f=>{
      if(f.properties?.kind!=='vessel')return false;
      if(allow(f.properties))return true;
      omitted.add(String(f.id));
      return false;
    });
    if(!features.length&&!netBuoys.length)throw Error('No merchant reports in this area');
    requestedIds=requestedIds?.filter(id=>!omitted.has(String(id)));
    snapshot={...snapshot,features};
  }
  // fetchAIS has already checked for an empty/invalid source. A valid snapshot
  // entirely inside the clearance circle must yield zero ships, not a fallback.
  const references=[];
  sim.traffic=readTraffic(snapshot,sim.ships,origin,true,references);
  fitMoorings(sim);
  const reports=initialReports(snapshot,sim.traffic,requestedIds);
  const epoch=record.epoch??record.target??fetched;
  const maxDelta=record.morning&&sim.traffic.length?
    Math.max(Math.abs(reports.first-epoch),Math.abs(reports.latest-epoch))/1000:null;
  sim.feed={netBuoys,real:!record.morning,morning:!!record.morning,presetTime:!!record.presetTime,
    // This exercise only uses a single departure fix. Do not request
    // individual histories when a contact is picked or comes into view.
    automatic:!!record.automatic,requestTrace:florida?undefined:record.requestTrace,references,
    truncated:record.truncated,fetched,...reports,
    target:record.target,failures:record.failures,maxDelta,
    weather:!sim.west&&record.morning&&epoch===fixedEpoch?morningWeather(sim.own):weather};
  setWater(sim,epoch,sim.west?.water??((_,x,z)=>water(epoch,x,z)));
  addFishing(sim);
  prepareVoyages(sim);
}

const deg=v=>String(Math.round(v)%360).padStart(3,'0')+'°';
export function renderFeeds(sim,t,tr,now,busy,defaultWind=8){
  const f=sim.feed, w=f.weather;
  const epoch=sim.epoch+sim.time*1000;
  const min=minutes(f.fetched??now,f.latest),max=minutes(f.fetched??now,f.first);
  const foreign=sim.west?.route?.chart;
  t('clockJST',foreign?shipClock(epoch,sim.mode):(f.presetTime||f.morning?dateFmt.format(epoch).slice(0,4)+'/':'')+stamp(epoch));
  t('clockZone',foreign?tr('現地','Local'):'JST');
  const count=tr('取得 '+f.received+'隻 · 配置 '+f.placed+'隻',f.received+' received · '+f.placed+' placed')+
    (f.netBuoys?.length?tr(' · 魚網ブイ '+f.netBuoys.length+'基（推定）',' · Net buoys '+f.netBuoys.length+' (est.)'):'');
  t('aisStatus',busy?(f.historyRequested||f.morning?tr('履歴AIS取得中 · 操船可（1倍速）','Loading AIS history · underway at 1×'):
      tr('AIS取得中 · 操船可（1倍速）','Loading AIS · underway at 1×')):
    f.real||f.morning?(f.morning?tr('履歴 ','Tracks '):'AIS ')+count:
    f.failed?tr('AIS取得失敗・架空交通','AIS unavailable · simulated traffic'):
    tr('保存AIS · ','Saved AIS · ')+timeFmt.format(sim.epoch).slice(0,5)+tr('と時刻差あり',' time mismatch'));
  document.getElementById('aisStatus').classList.toggle('stale',!busy&&(!f.real&&!f.morning||!!f.truncated));
  t('aisAge',busy||!f.fetched?'':f.morning?tr('指定 ','Target ')+stamp(f.target)+' JST · '+tr('一部のみ','partial'):
    tr('取得 ','Fetched ')+stamp(f.fetched)+' JST'+
    (f.truncated||f.failures?tr(' · 一部のみ',' · partial'):f.real&&f.presetTime?tr(' · 模擬時刻とは別',' · separate sim clock'):''));
  t('aisDelay',busy?'':!sim.traffic.length?tr('初期配置の対象船なし','No initial traffic'):f.morning?
    (f.automatic?tr('自動選択 ','Auto '):tr('指定 ','Selected '))+f.requestCount+tr('隻 · 時差 最大 ',' · offset ≤ ')+Math.ceil(f.maxDelta)+tr('秒',' s'):
    f.real?tr('取得時の遅れ ','Age at capture ')+min+'–'+max+tr(' 分 · 更新なし',' min · frozen'):'');
  const c=sim.current;
  const dir=c?.direction==null||c.speed<.005?'—':deg(c.direction);
  const nearRail=Math.hypot(sim.own?.x-3180,sim.own?.z+41740)<8500;
  const note=sim.traffic.some(t=>t.fishingRun)?tr('操業漁船は模擬・避航は推算','Simulated fishing and avoidance'):
    sim.mode==='encounter'&&!f.real&&!f.morning?tr('大型コンテナ船・巡視船は模擬船','Simulated container ship / JCG'):tr('航路追従・避航は推算','Simulated tracks');
  t('projectionNote',busy?'':note+(nearRail?tr(' · ゆりかもめは時刻表から推定',' · Yurikamome estimated from timetable'):''));
  t('currentStatus',busy?'':c?.manual?tr('指定潮流 ','Custom current ')+dir+'  '+(c.speed/KNOT).toFixed(2)+' kt':c?(foreign&&!c.pointForecast?tr('推定流 ','Model '):c.live?tr('表層流予報 ','Forecast '):tr('表層流・保存予報 ','Saved forecast '))+dir+'  '+(c.speed/KNOT).toFixed(2)+' kt':
    tr('表層流　予報範囲外・未適用','Current unavailable · not applied'));
  const coords=p=>Math.abs(p.lat).toFixed(4)+(p.lat<0?'°S ':'°N ')+Math.abs(p.lon).toFixed(4)+(p.lon<0?'°W':'°E');
  const source=c?.source||'';
  const currentSource=source==='海上保安庁推算値を補間・局地流は模擬'?
    tr(source,'Interpolated JCG predictions · local currents simulated'):
    tr(source,source.replace(/^[ぁ-龠・]+ \/ /,''));
  document.getElementById('currentStatus').title=!busy&&c&&!c.manual?currentSource+' · '+stamp(c.time)+' JST · '+coords(c.station):'';
  const kind=w?.manualWind?tr('指定風','Custom wind'):w?.airSaved?tr('保存気象','Saved weather'):w?.preset?(f.weatherMissing||w.airFallback?tr('気象欠測・代用','Fallback'):tr('設定','Preset')):w?tr('気象推算 ','Model ')+timeFmt.format(w.time).slice(0,5):'';
  t('weatherStatus',busy?'':w?kind+' · '+(w.preset==='rough'?tr('荒天','Rough'):skyText(w.code,tr))+
    (w.temperature==null?'':' '+w.temperature.toFixed(1)+'°C')+' · '+(w.from==null?'':deg(w.from)+' ')+w.wind.toFixed(1)+' m/s':
    (f.real||f.morning?tr('気象取得不可 · ','No weather · '):'')+tr('設定風速 ','Preset wind ')+defaultWind+' m/s');
  const wx=document.getElementById('weatherStatus');
  const forecast=document.getElementById('departureForecast');
  if(forecast){
    forecast.hidden=!!busy||!w?.weatherFetched;
    if(!forecast.hidden){
      const missing=w.airFallback||w.marineFallback;
      const label=missing?tr('欠測・代用','Fallback'):w.archive?tr('過去推算','Archive'):tr('出航時予報','Forecast');
      forecast.textContent=label+' · '+(w.airFallback&&w.marineFallback?tr('照会 ','Tried '):tr('取得 ','Fetched '))+timeFmt.format(w.weatherFetched).slice(0,5)+' JST ›';
      forecast.classList.toggle('partial',missing);
    }
  }
  const extra=document.getElementById('seaState');
  if(extra){
    const {wave,visibility,mmh,rain}=seaConditions(w);
    const precip=mmh!=null?mmh.toFixed(1)+' mm/h':rain?tr('雨量推定','Rain est.'):tr('降水量不明','Rain n/a');
    extra.textContent=busy||!w?'':tr('視程 ','Vis ')+formatDistance(visibility)+' · '+precip+' · '+(w.manualWave?tr('指定波高 ','Custom waves '):w.wave==null?tr('推定波 ','Est. '):tr('波 ','Wave '))+wave.toFixed(1)+' m';
    extra.title=w?(mmh!=null?tr('降水量は時間換算。','Rate equivalent. ')+(w.preset?'':(w.hourlyRain?'Open-Meteo hourly · ':'')+w.precipitation+' mm / '+w.interval/60+' min. '):tr('降水量は未取得。','Precipitation unavailable. '))+
      tr('画面の視程下限は','Minimum display visibility ')+formatDistance(MIN_VISIBILITY)+tr('。','. ')+(w.manualWave?tr('波高は手動指定。','Custom wave height.'):w.waveTime?'Open-Meteo Marine · '+stamp(w.waveTime)+' JST':w.preset?tr('波高は設定値。','Preset wave height.'):tr('波高は風速から推定。','Wave height estimated from wind.')):'';
  }
  if(wx)wx.title=w?(w.preset?tr('設定値 · ','Preset · '):'Open-Meteo · ')+stamp(w.time)+' JST · '+coords(w)+
    tr(' · 風向は吹いてくる方位',' · wind from')+(w.cloud==null?'':tr(' · 雲量 ',' · Cloud ')+w.cloud+'%')+
    (w.visibility==null?'':tr(' · 視程 ',' · Visibility ')+formatDistance(w.visibility)):'';
}
