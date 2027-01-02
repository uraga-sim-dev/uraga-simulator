import {KNOT} from './dynamics.js';
import {unproject} from './coordinates.js';

// Model estimate at the chosen simulator start, never the user's device location.
export async function fetchWeather(origin,signal){
  const {lat,lon}=unproject(origin);
  const params=new URLSearchParams({
    latitude:lat.toFixed(5),longitude:lon.toFixed(5),
    current:'wind_speed_10m,wind_direction_10m,temperature_2m,weather_code,cloud_cover,visibility,precipitation',
    timezone:'Asia/Tokyo',timeformat:'unixtime',wind_speed_unit:'ms',cell_selection:'sea'
  });
  const r=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{
    signal:signal??AbortSignal.timeout(12000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  });
  if(!r.ok)throw Error('Weather HTTP '+r.status);
  const {current:c,current_units:u}=await r.json();
  const age=Date.now()-c?.time*1000;
  if(!Number.isFinite(age)||age< -300000||age>90*60000||u?.wind_speed_10m!=='m/s'||
      !Number.isFinite(c.wind_speed_10m)||c.wind_speed_10m<0||c.wind_speed_10m>110)throw Error('Invalid forecast');
  const value=(key,unit,lo,hi)=>u[key]===unit&&Number.isFinite(c[key])&&c[key]>=lo&&c[key]<=hi?c[key]:null;
  const mm=value('precipitation','mm',0,500);
  const interval=c.interval;
  return Object.freeze({...(mm!=null&&Number.isFinite(interval)&&interval>0&&interval<=3600?{precipitation:mm,interval}:{}),time:c.time*1000,lat,lon,wind:c.wind_speed_10m,
    from:value('wind_direction_10m','°',0,360),temperature:value('temperature_2m','°C',-70,60),
    cloud:value('cloud_cover','%',0,100),visibility:value('visibility','m',0,200000),
    code:Number.isInteger(c.weather_code)?c.weather_code:null});
}

export function skyText(code,tr){
  if(code===0||code===1)return tr('晴','Clear');
  if(code===2||code===3)return tr('曇','Cloudy');
  if([45,48].includes(code))return tr('霧','Fog');
  if(code>=95&&code<=99)return tr('雷雨','Storm');
  if((code>=71&&code<=77)||code===85||code===86)return tr('雪','Snow');
  if((code>=51&&code<=67)||(code>=80&&code<=82))return tr('雨','Rain');
  return '';
}

// Presets are simulator settings. A forecast uses its own accumulation period.
const presets={
  fair:[0,2,45,8,24000,0,.2],
  rain:[63,9,90,98,4300,6,1.1],
  fog:[45,2,315,100,740,0,.12],
  rough:[65,16,105,100,2400,14,2.4]
};
export function presetWeather(name,origin,time){
  if(!Object.hasOwn(presets,name))return null;
  const [code,wind,from,cloud,visibility,precipitation,wave]=presets[name];
  return Object.freeze({preset:name,time,...unproject(origin),code,wind,from,cloud,visibility,precipitation,interval:3600,wave});
}

export const MIN_VISIBILITY=500;
export function seaConditions(w){
  const c=w?.code,wind=w?.wind??8;
  const fog=c===45||c===48;
  const snow=(c>=71&&c<=77)||c===85||c===86;
  const mmh=Number.isFinite(w?.precipitation)&&w.interval>0?w.precipitation*3600/w.interval:null;
  // Saved weather has WMO codes but no rain totals. Keep visual estimates distinct.
  const proxy=c>=95?12:c>=80&&c<=82?[2,6,14][c-80]:c>=61&&c<=67?(c===61?1:c===63?4:10):c>=51&&c<=57?.5:0;
  const rain=snow?0:Math.min(30,Math.max(0,mmh??proxy));
  const visibility=Math.max(MIN_VISIBILITY,Math.min(w?.visibility??15000,fog?950:Infinity,rain?15500/(1+.52*rain):Infinity,snow?3000:Infinity));
  const wave=w?.wave??Math.min(4,.05+.011*wind*wind);
  return {rain,mmh,visibility,wave};
}

const marineKeys='wave_height,wave_direction,swell_wave_height,swell_wave_direction,swell_wave_period,ocean_current_velocity,ocean_current_direction,sea_level_height_msl,sea_surface_temperature';
const utcDay=t=>new Date(t).toISOString().slice(0,10);
export async function fetchWaves(origin,epoch=Date.now(),signal,live=true){
  const {lat,lon}=unproject(origin);
  if(!Number.isFinite(epoch)||epoch>Date.now()+7*86400000||epoch<Date.UTC(1940,0,1))return null;
  const q=new URLSearchParams({latitude:lat.toFixed(5),longitude:lon.toFixed(5),
    timeformat:'unixtime',wind_speed_unit:'ms',cell_selection:'sea',
    ...(live?{current:marineKeys}:{hourly:marineKeys,start_date:utcDay(epoch),end_date:utcDay(epoch+3600000)})});
  const r=await fetch('https://marine-api.open-meteo.com/v1/marine?'+q,{
    signal:signal??AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
  });
  if(!r.ok)return null;
  const data=await r.json(),{latitude,longitude}=data;
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)return null;
  const dl=((longitude-lon+540)%360)-180;
  if(Math.hypot(latitude-lat,dl*Math.cos(lat*Math.PI/180))*111.2>15)return null;
  const v=live?data.current:data.hourly,u=live?data.current_units:data.hourly_units;
  if(!v||!u||(!live&&(!Array.isArray(v.time)||u.time!=='unixtime')))return null;
  const times=live?[v.time]:v.time;
  const i=nearestHour(times,epoch,live?20*60000:1800000);
  if(i<0)return null;
  function value(key,unit,lo,hi){
    const a=v[key],n=live?a:Array.isArray(a)&&a.length===times.length?a[i]:null;
    return u[key]===unit&&Number.isFinite(n)&&n>=lo&&n<=hi?n:null;
  }
  const wave=value('wave_height','m',0,30),swell=value('swell_wave_height','m',0,30),
    currentSpeed=value('ocean_current_velocity','m/s',0,10),
    currentTo=value('ocean_current_direction','°',0,360),
    seaLevel=value('sea_level_height_msl','m',-15,15),seaTemperature=value('sea_surface_temperature','°C',-5,50);
  if([wave,swell,currentSpeed,seaLevel,seaTemperature].every(n=>n==null))return null;
  const marineTime=times[i]*1000;
  return {wave,waveFrom:value('wave_direction','°',0,360),waveTime:wave==null?null:marineTime,
    swell,swellFrom:value('swell_wave_direction','°',0,360),swellPeriod:value('swell_wave_period','s',1,40),
    currentSpeed,currentTo,seaLevel,seaTemperature,marineTime,marineLat:latitude,marineLon:longitude};
}

// Open-Meteo Unix times are UTC seconds. Keep all measurements from one row.
export function nearestHour(times,epoch,maxGap=1800000){
  let index=-1,gap=Infinity;
  times.forEach((s,j)=>{
    const d=Math.abs(s*1000-epoch);
    if(Number.isInteger(s)&&d<=maxGap&&(d<gap||(d===gap&&s<times[index]))){index=j;gap=d;}
  });
  return index;
}

// Keep the dedicated tidal models and interpolated SMOC grid. Never add an
// ocean-current estimate on top of the same water mass or a manual override.
export function departureCurrent(sim,local){
  const c=sim.conditions;
  if(c?.current!=null||c?.set!=null){
    // Replace the drift vector, never add the sampled and specified flows.
    // An unspecified component still follows the original sampler.
    const base=c.current!=null&&c.set!=null?null:sampledCurrent(sim,local);
    const speed=c.current!=null?c.current*KNOT:(base?.speed??0);
    const direction=c.set??base?.direction??0;
    const theta=direction*Math.PI/180;
    return {manual:true,speed,direction,vx:speed*Math.sin(theta),vz:-speed*Math.cos(theta)};
  }
  if(sim.driftOff)return null;
  return sampledCurrent(sim,local);
}

function sampledCurrent(sim,local){
  const w=sim.feed?.weather;
  if(!Number.isFinite(w?.currentSpeed)||!Number.isFinite(w.currentTo)||!nearDeparture(w,sim.own)
    ||local?.live||sim.west&&(sim.west.flow&&sim.west.flow!=='archive'||sim.west.local||sim.west.inKuru||
       sim.mode==='ondoKure'||sim.syowa||sim.west.route?.chart?.key==='cuba'||sim.west.route?.shodo))return local;
  const theta=w.currentTo*Math.PI/180,speed=w.currentSpeed;
  return {vx:speed*Math.sin(theta),vz:-speed*Math.cos(theta),speed,direction:speed>0?w.currentTo:null,
    source:'Open-Meteo Marine · Copernicus SMOC',station:{lat:w.marineLat,lon:w.marineLon},
    time:w.marineTime,pointForecast:true,live:true};
}

export function nearDeparture(w,b){
  return Number.isFinite(w?.startX)&&Number.isFinite(w.startZ)&&Math.hypot(w.startX-b.x,w.startZ-b.z)<=15000;
}
