import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene} from '../vendor/three.module.min.js';
import {adjustedWeather} from '../src/conditions.js';
import {seaConditions} from '../src/weather.js';

const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(spec,context);
}});
const {environment}=await import('../src/environment.js');
hook.deregister();
const env=environment(new Scene(),null,{bounds:[0,0,1,1],polygons:[]});
const u=env.uniforms;
const forecast={wind:18,from:315,wave:7,waveTime:1,swell:3,swellPeriod:12,swellFrom:90};
function renderSea(wx){
  env.setWind(wx.wind,seaConditions(wx).wave,wx.from,wx);
}

test('manually selected sea heights reach the surface and hull, including zero and values above 4 m',()=>{
  const shortBands=[.092,.063,.039,.021];
  for(let tenth=0;tenth<=100;tenth++){
    const height=tenth/10;
    renderSea(adjustedWeather(forecast,{wave:height}));
    assert.equal(u.waveHeight.value,height);
    const amplitudes=[...shortBands.map(a=>a*u.swellGain.value),u.longWave.value.z];
    assert.ok(Math.abs(Math.sqrt(8)*Math.hypot(...amplitudes)-height)<1e-9);
    assert.ok(Math.abs(env.maxCrest-amplitudes.reduce((s,a)=>s+a,0))<1e-9);
  }
  let previous=-1;
  for(const wave of [0,.1,1,4,7,10]){
    renderSea(adjustedWeather(forecast,{wind:0,wave}));
    assert.equal(u.wind.value,0);
    let peak=0;
    for(let i=0;i<800;i++){
      const {y,pitch,roll}=env.motion(24,-3,i/10,12,.7);
      assert.ok([y,pitch,roll].every(Number.isFinite));
      if(!wave)assert.ok(y===0&&pitch===0&&roll===0);
      peak=Math.max(peak,Math.abs(y));
    }
    assert.ok(peak>previous);
    previous=peak;
  }
});

test('the automatic cap, variable forecast swell and minimum ripple return after manual waves',()=>{
  renderSea(forecast);
  assert.equal(u.waveHeight.value,4);
  assert.ok(Math.abs(u.longWave.value.w-2*Math.PI/12)<1e-9);
  const baseline=u.longWave.value.clone();
  renderSea({...forecast,manualWave:true,wave:10});
  assert.equal(u.waveHeight.value,10);
  assert.notEqual(u.longWave.value.w,baseline.w);
  renderSea(forecast);
  assert.ok(u.longWave.value.equals(baseline));
  renderSea({wind:8,wave:0});
  assert.equal(u.swellGain.value,.12);
});
