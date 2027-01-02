import {cleanConditions} from './conditions.js';

// UTC throughout. Do not attach today's observations to a seasonal voyage.
const sky={temperature_2m:'temp',apparent_temperature:'feels',relative_humidity_2m:'humidity',
  pressure_msl:'pressure',wind_speed_10m:'windMS',wind_direction_10m:'windDir',
  wind_gusts_10m:'gust',cloud_cover:'cloud',precipitation:'precip',snowfall:'snow',
  visibility:'visibility',weather_code:'code'};
const ocean={wave_height:'wave',wave_direction:'waveDir',wave_period:'period',wind_wave_height:'windWave',
  swell_wave_height:'swell',sea_surface_temperature:'sst',ocean_current_velocity:'currentKt',
  ocean_current_direction:'currentDir',sea_level_height_msl:'level'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const rad=Math.PI/180;
export const wrap=x=>((x+180)%360+360)%360-180;
export function seasonDate(season,lon,now=Date.now()){
  const d=new Date(now);
  if(season==='today')return now;
  if(season==='drift')return Date.UTC(d.getUTCFullYear(),1,19,3);
  if(season==='aurora')return Date.UTC(2026,9,12,22)-Math.round(lon*240000);
  return Date.UTC(d.getUTCFullYear(),({summer:8,freeze:9,winter:0,july:6})[season]??8,7,13)-lon*240000;
}
export function climatology(region,lon,lat,epoch){
  const t=epoch/3600000,d=new Date(epoch);
  const summer=Math.cos((d.getUTCMonth()+d.getUTCDate()/31-6.55)*Math.PI/6)*Math.sign(lat);
  const cold=region==='ne'||region==='nw',is=region==='is',fk=region==='fk',cu=region==='cu';
  const nord=region==='no',baltic=nord&&lon>14&&lat<66.8;
  const exposed=is&&(lat>65.6||lon>-15||lon< -22&&lat>65);
  const gust=Math.sin(t*.27+lon*.2)+.48*Math.cos(t*.6-lat);
  const squall=.5+.5*Math.sin(t*.12+lon*.55+lat*.38);
  const south=region==='af'&&lat< -28,agulhas=south&&lon>24&&lon<34&&lat> -36;
  const coastal=region==='uk'?11+6*summer:region==='ak'?5+9*summer:region==='me'?28+7*summer:
    ['cn','jp','sa','af'].includes(region)?28-.68*Math.max(0,Math.abs(lat)-15)+summer*Math.min(10,Math.abs(lat)/3):null;
  const temp=coastal??(nord?6-(lat-60)*.61+summer*(baltic?12:7):cold?-8-(lat-69)*.67+14*summer:is?6+5.8*summer-(exposed?2:0):
    fk?6+4.7*summer:26+2.5*summer)+gust*2.5;
  const windMS=clamp((south?10-3*summer:nord?(baltic?5:9-3*summer):fk?11:is?9:cu?6:7)+(exposed?3:0)+gust*3+3*squall,1,26);
  const windDir=(360+(cu?78:fk?268:244)+52*gust+44*Math.sin(lon/5+t/14))%360;
  const precip=Math.max(0,squall-.69)*6;
  const wave=(cold?.55:1)*(.13+.017*windMS**2);
  return {temp,feels:temp-.38*windMS,humidity:68+30*squall,pressure:1017-20*squall+gust*4,
    windMS,windDir,gust:windMS*1.35,cloud:22+77*squall,precip,snow:temp<1?precip*.7:0,code:0,
    visibility:23000-13000*squall,wave,waveDir:windDir,period:5+.27*windMS,swell:wave*(south?1.12:.68),
    windWave:wave*.6,sst:nord?Math.max(-.5,temp*.58+3):cold?Math.max(-1.7,temp*.26):temp*.68+(cu?8:3),currentKt:agulhas?2.4+.7*gust:.38+.21*gust,
    currentDir:agulhas?225:(windDir+158)%360,level:(region==='ak'&&lat>60.8&&lon< -149?3.7:.74)*Math.sin(t*Math.PI/6.21+lon*rad)};
}
function sample(data,keys,epoch){
  const h=data?.hourly;
  if(!Array.isArray(h?.time)||data.utc_offset_seconds!==0)return {};
  const index=h.time.findIndex(t=>t*1000>=epoch);
  if(index<0||h.time[0]*1000>epoch)return {};
  const lo=Math.max(0,index-1),f=index===lo?0:(epoch/1000-h.time[lo])/(h.time[index]-h.time[lo]);
  const vals={};
  for(const [key,k] of Object.entries(keys)){
    const a=h[key]?.[lo],b=h[key]?.[index];
    if(!Number.isFinite(a)||!Number.isFinite(b))continue;
    let v=k==='code'?(f<.5?a:b):k.endsWith('Dir')?(a+wrap(b-a)*f+360)%360:a+(b-a)*f;
    if(k==='currentKt')v*=({'km/h':1/1.852,'m/s':1/.514444,kn:1,kt:1})[data.hourly_units?.[key]]??NaN;
    if(Number.isFinite(v))vals[k]=v;
  }
  if(data.daily?.time){
    const j=data.daily.time.findIndex(t=>epoch>=t*1000&&epoch<(t+86400)*1000);
    vals.sunrise=data.daily.sunrise?.[j];vals.sunset=data.daily.sunset?.[j];
  }
  return vals;
}
export async function loadWeather({lon,lat,epoch},signal){
  // Only use model hours within the API window. Do not re-use stale data or request keys.
  const delta=(epoch-Date.now())/86400000;
  if(delta< -90||delta>6)return null;
  const params={latitude:lat.toFixed(3),longitude:lon.toFixed(3),timeformat:'unixtime',timezone:'UTC',
    forecast_days:7,past_days:Math.max(0,Math.ceil(-delta))};
  const get=async(host,extra)=>{
    const r=await fetch('https://'+host+'.open-meteo.com/v1/'+(host==='api'?'forecast':'marine')+'?'+
      new URLSearchParams({...params,...extra}),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error('No forecast');
    return r.json();
  };
  const [air,sea]=await Promise.allSettled([
    get('api',{hourly:Object.keys(sky).join(','),daily:'sunrise,sunset',wind_speed_unit:'ms'}),
    get('marine-api',{hourly:Object.keys(ocean).join(',')})]);
  return {air:air.value,sea:sea.value,lon,lat,epoch,at:Date.now()};
}
export function forecast(s,record){
  const {region,lon,lat,epoch,weather,phenomenon}=s;
  const w=climatology(region,lon,lat,epoch);
  let source='推定天候',kind;
  if(weather==='live'){
    const nearby=record&&Math.hypot(wrap(record.lon-lon)*Math.cos(rad*lat),record.lat-lat)<1.2;
    const a=sample(nearby&&record.air,sky,epoch),b=sample(nearby&&record.sea,ocean,epoch);
    const valid=Number.isFinite(a.temp)&&Number.isFinite(a.windMS);
    Object.assign(w,valid?a:{},b);
    w.visibilityModel=valid&&Number.isFinite(a.visibility);
    source=valid?'気象予報':'気象推定';
    source+=Number.isFinite(b.wave)?'・海象予報':'・海象推定';
    if(valid||Number.isFinite(b.wave)){
      w.at=record.at;
      if(![...Object.values(sky),...Object.values(ocean)].every(k=>Number.isFinite(a[k]??b[k])))source+='（欠測項目は推定）';
    }else source+='（予報未取得）';
  }
  if(weather==='manual'){
    source='手動天候・海象推定';kind=phenomenon;
    const [temp,wind,vis,rain,snow]=({
      '晴れ':[w.temp,5,32000,0,0],'霧':[Math.max(2,w.temp),3,380,0,0],'雨':[Math.max(3,w.temp),12,4800,2,0],
      '降雪':[-5,6,2300,.8,.7],'地吹雪':[-10,16,860,0,0],'吹雪':[-13,22,210,3,2.6],
      'みぞれ':[1,9,2300,1,.25],'凍雨':[-2,13,1800,2,0]})[kind]??[w.temp,8,12000,0,0];
    Object.assign(w,{temp,feels:temp-wind*.4,windMS:wind,gust:wind*1.38,visibility:vis,
      precip:rain,snow,cloud:kind==='晴れ'?15:92,wave:wind*.18,windWave:wind*.12,swell:wind*.10});
  }
  if(s.season==='aurora'&&weather==='manual'&&kind==='降雪'){
    Object.assign(w,{cloud:24,precip:.22,snow:.24,visibility:3200,source:'晴れ間の降雪・演出／海象推定'});
  }
  w.kind=kind??([56,57,66,67].includes(w.code)?'凍雨':
    w.snow>.01||w.precip>.02&&w.temp<1.5?w.temp>.1?'みぞれ':w.windMS>13?'吹雪':'降雪':
    w.precip>.02?'雨':w.temp< -4&&w.windMS>14?'地吹雪':
    w.visibility<1000?'霧':w.cloud>55?'曇り':'晴れ');
  w.visibility=clamp(Math.min(w.visibility,({'吹雪':350,'地吹雪':1000,'降雪':3200,'みぞれ':3700,'凍雨':3500,'雨':7000})[w.kind]??50000),60,50000);
  if(!(w.period>0))w.period=5;
  w.source=source;
  // Apply only selected fields to this sample. Keep the live series and
  // seasonal model intact so a reset immediately follows the ship again.
  if(s.conditions){
    const {wind,from,wave,current,set}=cleanConditions(s.conditions);
    const fields=[];
    if(wind!=null){
      w.windMS=wind;
      w.gust=wind*1.38;
      fields.push('風速');
    }
    if(from!=null){w.windDir=from;fields.push('風向');}
    if(wave!=null){
      const ratio=Math.hypot(w.windWave,w.swell);
      w.windWave=ratio?wave*w.windWave/ratio:wave;
      w.swell=ratio?wave*w.swell/ratio:0;
      w.wave=wave;
      w.manualWave=true;
      fields.push('波高');
    }
    if(current!=null){w.currentKt=current;fields.push('流速');}
    if(set!=null){w.currentDir=set;fields.push('流向');}
    if(current!=null||set!=null)w.manualCurrent=true;
    if(fields.length)w.source+='　手動指定 '+fields.join('・');
  }
  return w;
}
export function accretion(s,w,dt){
  const windward=Math.cos((w.windDir-s.heading)*rad);
  const apparent=w.windMS+s.speed*.514*windward;
  const spray=Math.max(0,-1.7-w.temp)*Math.max(0,apparent-6)*Math.min(1,w.wave/2)*clamp((8-w.sst)/8,0,1);
  const thaw=Math.max(0,w.temp+.6)*.06;
  s.icing=clamp(s.icing+dt/3600*(spray*.004+(w.kind==='凍雨'?.11:0)-thaw),0,1);
  s.snow=clamp(s.snow+dt/3600*(w.snow*.32+(w.kind==='地吹雪'?.06:0)-thaw),0,1);
  s.heel=s.icing*4.5*Math.sin((w.windDir-s.heading)*rad);
  s.windage=1+s.icing*.18;
  s.addedMass=s.icing*s.ship.length*s.ship.beam*.018;
}
