// Units at the UI and persistence boundary: m/s, metres, knots and true degrees.
// Absence follows the weather/current provider. A numeric zero is intentional.
export const conditionLimits=Object.freeze({wind:30,from:360,wave:10,current:12,set:360});
export function cleanConditions(input){
  const result={};
  if(!input||typeof input!=='object'||Array.isArray(input))return result;
  for(const [key,max] of Object.entries(conditionLimits)){
    const v=input[key];
    if(!Object.hasOwn(input,key)||!Number.isFinite(v)||v<0||v>max)continue;
    result[key]=max===360?Math.round(v)%360:Math.round(v*10)/10;
  }
  return result;
}

export function adjustedWeather(base,values){
  if(!base)return base;
  const {wind,from,wave}=values??{};
  if(wind==null&&from==null&&wave==null)return base;
  const w={...base};
  if(wind!=null||from!=null){
    w.wind=wind??base.wind;
    w.from=from??base.from??0;
    w.manualWind=true;
  }
  if(wave!=null){
    w.wave=wave;
    w.manualWave=true;
    // Avoid reintroducing forecast swell into a manually chosen sea state.
    for(const k of ['swell','swellPeriod','swellFrom','waveTime'])delete w[k];
  }
  return w;
}

export function savedConditions(values){
  const conditions=cleanConditions(values);
  return Object.keys(conditions).length?{conditions}:{};
}
