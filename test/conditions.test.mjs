import test from 'node:test';
import assert from 'node:assert/strict';
import {conditionLimits,cleanConditions,savedConditions,adjustedWeather} from '../src/conditions.js';
import {departureCurrent,seaConditions} from '../src/weather.js';
import {setWater} from '../src/simulation.js';
import {gameEntry,restoreGame} from '../src/atlas-store.js';
import {KNOT} from '../src/dynamics.js';

const base=Object.freeze({preset:'fair',wind:2,from:45,wave:.3,swell:.2,waveTime:100,swellPeriod:7});
function vessel(){
  return {feed:{weather:base},time:0,epoch:Date.UTC(2026,11,25),trip:{},
    own:{x:0,z:0,spec:{length:200},heading:0,speed:0,rudder:0,throttle:0}};
}

test('empty, zero and invalid fields stay distinct, including portable data',()=>{
  assert.deepEqual(savedConditions(),{});
  assert.deepEqual(cleanConditions({wind:null,from:360,wave:0,current:0,set:22.6}),{from:0,wave:0,current:0,set:23});
  assert.deepEqual(cleanConditions({wind:-1,wave:Infinity,from:'0',set:361,current:13,extra:1}),{});
  assert.deepEqual(cleanConditions(conditionLimits),{wind:30,wave:10,current:12,from:0,set:0});
  assert.deepEqual(cleanConditions({wind:7.91,wave:2.59,current:.56}),{wind:7.9,wave:2.6,current:.6});
});

test('separate wind and wave settings leave forecasts intact across edits and resets',()=>{
  const zero=adjustedWeather(base,{wind:0,wave:0});
  assert.equal(zero.from,45);assert.equal(zero.wind,0);assert.equal(seaConditions(zero).wave,0);
  assert.equal(zero.swell,undefined);assert.equal(zero.waveTime,undefined);
  const partial=adjustedWeather(base,{from:235});
  assert.equal(partial.wind,2);assert.equal(partial.from,235);
  assert.equal(partial.wave,.3);assert.equal(partial.swell,.2);
  assert.equal(adjustedWeather(base,{}),base);
  assert.equal(adjustedWeather(base,{current:0}),base);
});

test('set is toward, speed is in knots, the local current is replaced only once',()=>{
  const sim=vessel(),local={live:true,direction:270,speed:KNOT,vx:-KNOT,vz:0};
  sim.conditions={current:2.1,set:90};
  setWater(sim,sim.epoch,()=>local);
  assert.equal(sim.current.manual,true);
  assert.ok(Math.abs(sim.current.vx-2.1*KNOT)<1e-8);
  assert.ok(Math.abs(sim.current.vz)<1e-8);
  sim.conditions={current:0};assert.equal(departureCurrent(sim,local).speed,0);
  sim.conditions={set:0};assert.equal(departureCurrent(sim,local).vz,-KNOT);
  sim.conditions={current:1.1};assert.equal(departureCurrent(sim,local).direction,270);
  sim.conditions={};assert.equal(departureCurrent(sim,local),local);
  sim.driftOff=true;assert.equal(departureCurrent(sim,local),null);
});

test('saved bridge settings retain their original weather when reset after resume',()=>{
  const sim=vessel();
  sim.conditions={wind:0,from:0,wave:1.6,current:0,set:90};
  sim.feed={baseWeather:base,weather:adjustedWeather(base,sim.conditions)};
  const record=()=>JSON.parse(JSON.stringify(gameEntry(sim,{id:'cargo',key:'container',part:0,weather:'fair',drift:true})));
  const save=record(),restored=vessel();
  assert.equal(save.wx.wind,2);assert.equal(save.wx.wave,.3);
  restoreGame(restored,save);
  assert.deepEqual(restored.conditions,sim.conditions);
  assert.equal(restored.feed.weather.wind,0);assert.equal(restored.feed.weather.wave,1.6);
  assert.equal(departureCurrent(restored,null).speed,0);
  assert.equal(adjustedWeather(restored.feed.baseWeather,{}).wave,.3);
  sim.conditions={};delete sim.feed.baseWeather;sim.feed.weather=base;
  const old=record();assert.ok(!('conditions' in old));
  restoreGame(restored,old);
  assert.equal(restored.feed.weather.wind,2);assert.equal(departureCurrent(restored,null),null);
});
