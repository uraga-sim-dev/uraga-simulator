import test from 'node:test';
import assert from 'node:assert/strict';
import {routes} from '../src/north-routes.js';
import {forecast} from '../src/north-weather.js';
import {northEnglish} from '../src/north-en.js';
import {chart,initial,embark,sampleState,advance,offset,kt} from '../src/north-voyage.js';
import {seaEntry,decodeEntry} from '../src/atlas-store.js';

const epoch=Date.UTC(2026,8,7,12);
const t=chart(routes.find(r=>r.id==='me-yanbu'));
const opts=initial(t);
const block=fields=>({utc_offset_seconds:0,hourly:{time:[epoch/1000],...fields}});
const live={lat:23,lon:38,epoch,region:'me',weather:'live'};
const feed={...live,at:epoch,
  air:block({temperature_2m:[31],wind_speed_10m:[7],wind_direction_10m:[91]}),
  sea:{...block({wave_height:[1.3],ocean_current_velocity:[1.7],ocean_current_direction:[184]}),
    hourly_units:{ocean_current_velocity:'kt'}}};

test('Ocean adjustments are independent and reversible across weather sources',()=>{
  for(const source of [live,{...live,weather:'estimate'},{...live,weather:'manual',phenomenon:'雨'}]){
    const base=forecast(source,feed);
    const w=forecast({...source,conditions:{wind:2.3,wave:.4,set:360}},feed);
    assert.equal(w.windMS,2.3);
    assert.equal(w.windDir,base.windDir);
    assert.equal(w.wave,.4);
    assert.equal(w.manualWave,true);
    assert.ok(Math.abs(Math.hypot(w.windWave,w.swell)-w.wave)<1e-8);
    assert.equal(w.currentKt,base.currentKt);
    assert.equal(w.currentDir,0);
    assert.equal(w.visibility,base.visibility);
    assert.match(w.source,/手動指定 風速・波高・流向/);
    assert.doesNotMatch(northEnglish(w.source),/[ぁ-ゖァ-ヶ一-龠]/);
    assert.deepEqual(forecast({...source,conditions:{}},feed),base);
    assert.deepEqual(forecast({...source,conditions:{wind:'5',wave:-1,set:null}},feed),base);
  }
  const w=forecast(live,feed);
  assert.deepEqual([w.windMS,w.windDir,w.wave,w.currentKt,w.currentDir],[7,91,1.3,1.7,184]);
});

test('Ocean helm accepts zero and applies wind from and current toward the selected bearing',()=>{
  const conditions={wind:0,from:0,wave:0,current:0,set:0};
  const s=embark({...opts,conditions},t,epoch);
  Object.assign(s,{pilot:false,order:0});
  const {w}=advance(s,t,{},60);
  assert.deepEqual([w.wave,w.swell,w.windWave,w.windMS,w.gust,w.currentKt,s.driftX,s.driftZ],Array(8).fill(0));
  const origin={...s};
  s.conditions={...conditions,current:2,set:90};
  advance(s,t,{},60);
  const east=offset(origin,s);
  assert.ok(Math.abs(east.x-2*kt*60)<.01&&Math.abs(east.z)<.01);
  const beforeWind={...s};
  s.conditions={...conditions,wind:10,from:90};
  advance(s,t,{},60);
  const west=offset(beforeWind,s);
  assert.ok(west.x<0&&Math.abs(west.z)<.01);
});

test('Ocean wave height affects the existing resistance and updates preview while paused',()=>{
  const calm=embark({...opts,conditions:{wave:0}},t,epoch);
  const rough=embark({...opts,conditions:{wave:5}},t,epoch);
  advance(calm,t,{},60);
  advance(rough,t,{},60);
  assert.ok(calm.speed>rough.speed);
  rough.paused=true;
  rough.conditions={wave:1.7};
  const at=rough.at;
  assert.equal(advance(rough,t,{},10).w.wave,1.7);
  assert.equal(rough.at,at);
});

test('Ocean voyage records preserve overrides including zero without changing legacy options',()=>{
  const conditions={wind:0,from:275,wave:.1,current:1.8,set:55};
  const s=embark({...opts,conditions},t,epoch);
  const data=seaEntry(s,{...opts,conditions});
  const saved=decodeEntry(JSON.stringify({name:'Ocean',at:epoch,version:1,data})).data;
  assert.deepEqual(saved.options.conditions,conditions);
  const {w}=sampleState(embark({...opts,...saved.options},t,epoch));
  assert.deepEqual([w.windMS,w.windDir,w.wave,w.currentKt,w.currentDir],[0,275,.1,1.8,55]);
  assert.equal('conditions' in seaEntry(embark(opts,t,epoch),opts).options,false);
});
