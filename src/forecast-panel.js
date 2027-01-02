import {dateFmt,timeFmt} from './coordinates.js';
import {seaConditions} from './weather.js';

export function showDepartureForecast(sim,tr){
  const applied=sim.feed?.weather;
  const w=sim.feed?.baseWeather??applied;
  if(!w?.weatherFetched)return;
  const $=key=>document.getElementById(key);
  const stamp=t=>Number.isFinite(t)?dateFmt.format(t)+' '+timeFmt.format(t):'—';
  const num=(v,unit,n=2)=>Number.isFinite(v)?v.toFixed(n)+unit:'—';
  const flow=(angle,speed)=>num(speed>=.005?angle:null,'°',0)+' / '+num(speed,' m/s');
  const row=(ja,en,value)=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=tr(ja,en);dd.textContent=value;
    $('forecastRows').append(dt,dd);
  };
  $('forecastRows').replaceChildren();
  const missing=w.airFallback&&w.marineFallback;
  $('forecastTitle').textContent=tr('出航地点の気象・海況','Departure weather & sea');
  $('forecastKind').textContent=missing?tr('取得失敗・従来値を使用','Unavailable · fallback settings'):
    w.archive?tr('過去のモデル推算','Past model estimates'):tr('モデル予報・出航時の値で固定','Model forecast · fixed at departure');
  row('出航 JST','Departure JST',stamp(w.departureTime));
  if(missing)row('照会 JST','Attempt JST',stamp(w.weatherFetched));
  else row('取得 JST','Fetched JST',stamp(w.weatherFetched));
  const alt=tr('取得不可・設定値','Missing · preset');
  row('気象 JST','Weather JST',w.airFallback?(w.airSaved?tr('保存値','Saved'):alt):stamp(w.time));
  row('風向・風速','Wind from',num(w.from,'°',0)+' / '+num(w.wind,' m/s',1));
  if(applied?.manualWind)row('指定後の風','Custom wind from',num(applied.from,'°',0)+' / '+num(applied.wind,' m/s',1));
  row('視程','Visibility',num(w.visibility,' m',0));
  const sea=seaConditions(w);
  if(w.visibility!==sea.visibility)row('画面視程','Display range',num(sea.visibility,' m',0));
  row('海況 JST','Marine JST',w.marineFallback?tr('取得不可・従来値','Missing · fallback'):stamp(w.marineTime));
  row('有義波高','Wave height',num(sea.wave,' m')+(w.waveTime?'':w.preset?tr(' 設定値',' preset'):tr(' 推定',' est.')));
  if(applied?.manualWave)row('指定波高','Custom wave height',num(applied.wave,' m',1));
  row('うねり・周期','Swell / period',num(w.swell,' m')+' / '+num(w.swellPeriod,' s',1));
  row('うねりの来る方位','Swell from',num(w.swellFrom,'°',0));
  row('出航点の海流予報','Forecast current toward',flow(w.currentTo,w.currentSpeed));
  const current=sim.current;
  const kind=current?.manual?tr('指定潮流','Custom current'):sim.driftOff?tr('潮流の影響 OFF','Drift off'):
    current?.pointForecast?tr('出航地点の海流','Departure current'):
    current?.live?tr('表層流の格子予報','Surface current grid'):
    current?tr('海域の設定値・推算','Local model / setting'):tr('適用なし','None');
  row('操船に使う流れ','Applied flow',kind+(current&&!sim.driftOff?' · '+flow(current.direction,current.speed):''));
  row('海面水位 MSL','Sea level MSL',num(w.seaLevel,' m'));
  row('海面水温','Sea temperature',num(w.seaTemperature,' °C',1));
  $('forecastNote').textContent=tr(
    '「—」は欠測。潮流を指定していない場合は格子予報や海峡独自の流れを優先します。海面水位は世界平均海面基準。現地潮位がない場合だけ出航点付近の景観に使い、水深には足しません。沿岸は誤差が大きく、実航海には使えません。',
    '— means unavailable. Automatic current uses gridded or local strait data first. Global mean sea level affects only the nearby scene without a local tide, never depth. Large coastal errors possible. Not for navigation.');
  $('forecastDialog').showModal();
}
