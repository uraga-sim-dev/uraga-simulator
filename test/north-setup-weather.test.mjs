import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';

const stubs=new Map([
  ['north.css','export default "";'],
  ['north-map.js','export const chartView=()=>[];'],
  ['north-scene.js','export const newScene=()=>{};'],
  ['ghost-session.js','export const ghostSession=()=>({terminate(){}});']
].map(([name,source])=>[new URL('../src/'+name,import.meta.url).href,source]));
const hooks=registerHooks({load(url,context,next){
  return stubs.has(url)?{format:'module',shortCircuit:true,source:stubs.get(url)}:next(url,context);
}});
const {openNorth}=await import('../src/north.js');
hooks.deregister();

test('An open ocean departure panel updates automatic readings on forecast arrival and preserves manual input',async t=>{
  const elements=new Map();
  class Element extends EventTarget{
    children=[];
    dataset={};
    classList={toggle(){}};
    options=[];
    value='';
    open=false;
    set id(id){this.key=id;elements.set(id,this);}
    get id(){return this.key;}
    append(child){this.children.push(child);}
    querySelector(selector){
      const id=selector.slice(1);
      if(!elements.has(id))new Element().id=id;
      return elements.get(id);
    }
    querySelectorAll(){return [];}
    closest(){return null;}
    setAttribute(){}
    close(){}
    remove(){}
  }
  const globals={
    window:new EventTarget(),NodeFilter:{SHOW_TEXT:4},NORTH_LAND:{},
    cancelAnimationFrame(){},
    document:Object.assign(new EventTarget(),{
      body:new Element(),documentElement:{lang:'ja'},
      createElement:()=>new Element(),getElementById:id=>elements.get(id),
      createTreeWalker:()=>({nextNode:()=>null}),hasFocus:()=>true
    })
  };
  const original=Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
  Object.assign(globalThis,globals);
  const controller=new AbortController();
  const release=Promise.withResolvers();
  t.after(()=>{
    controller.abort();
    release.resolve();
    for(const [key,descriptor] of original){
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  });

  const epoch=Date.UTC(2027,0,3,12);
  t.mock.method(Date,'now',()=>epoch);
  const forecast=values=>({utc_offset_seconds:0,hourly:{time:[epoch/1000],...values}});
  const air=forecast({temperature_2m:[28],wind_speed_10m:[7.5],wind_direction_10m:[115]});
  const sea={...forecast({wave_height:[1.3],ocean_current_velocity:[1.7],ocean_current_direction:[184]}),
    hourly_units:{ocean_current_velocity:'kt'}};
  const request=t.mock.method(globalThis,'fetch',async url=>{
    await release.promise;
    return {ok:true,json:async()=>new URL(url).hostname==='api.open-meteo.com'?air:sea};
  });
  // Keep coastline loading pending so the forecast is the only asynchronous refresh.
  openNorth(null,{signal:controller.signal,gulfRoute:'me',readPack:()=>new Promise(()=>{})});
  const get=id=>elements.get(id);
  const panel=get('seaSetupConditions').children[0];
  panel.open=true;
  panel.ontoggle();
  const season=get('season');
  season.value='today';
  get('expSetup').onchange({target:season});
  assert.equal(request.mock.callCount(),2);

  const keys=['wind','from','wave','current','set'];
  const fields=keys.map(key=>get('seaSetupConditions-'+key));
  const [wind,,wave]=fields;
  for(const [field,value] of [[wave,2.4],[wind,0]]){
    field.value=String(value);
    field.valueAsNumber=value;
    field.validity={valid:true};
    field.dispatchEvent(new Event('input'));
  }
  const inputValues=()=>fields.map(field=>field.value);
  const placeholders=()=>fields.map(field=>field.placeholder);
  const manual=inputValues();
  const expected=['7.5','115','1.3','1.7','184'];
  assert.deepEqual(manual,['0','','2.4','','']);
  assert.notDeepEqual(placeholders(),expected);

  release.resolve();
  await setImmediate();

  assert.equal(panel.open,true);
  assert.match(get('brief').textContent,/風 115° 0\.0 m\/s　波 2\.4 m/);
  assert.deepEqual(placeholders(),expected);
  assert.deepEqual(inputValues(),manual);
});
