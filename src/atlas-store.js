import {cleanConditions,savedConditions,adjustedWeather} from './conditions.js';
import {currentVesselKey} from './vessel-compat.js';
import {applyCalls} from './amami-calls.js';
import {restoreShodo} from './shodo-water.js';
import {rigDefaults} from './wind-rig.js';
import {rigInPort} from './rig-port.js';
// Named portable checkpoints. Never serialise AIS records, URLs, device paths,
// shared charts, executable state, the live ship registry or camera references.
import {requestPersistence,persistenceStatus,settingsFile,applySettings,uniqueSaveId,shipKey,shipSlot} from './device-store.js';
import {zone,entranceInfo} from './zones.js';
const text=(ja,en)=>globalThis.document?.documentElement?.lang==='en'?en:ja;
const prefix='uraga.book.v1.';
const numeric=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const scalar=x=>typeof x==='boolean'||typeof x==='number'&&Number.isFinite(x)||typeof x==='string'&&x.length<=280;
const subset=(obj,keys)=>Object.fromEntries(keys.filter(k=>scalar(obj?.[k])).map(k=>[k,obj[k]]));
const stateKeys='x z heading speed yawRate harbourSway throttle helm rudder actualRudder rudderVelocity thrust shaft neutralTime portThrust starboardThrust starboardShaft starboardNeutralTime accepted steamRequest steamWait'.split(' ');
const wxKeys=('time lat lon preset waveTime waveFrom swellFrom swellPeriod marineTime marineLat marineLon currentSpeed currentTo seaLevel seaTemperature startX startZ departureTime weatherFetched airFallback airSaved marineFallback archive '+
  'temp wind from precipitation interval windMS windDir windDirection windSpeed wave swell waveHeight humidity visibility rain snow cloud pressure pressureMSL kind mode windGust gust code direction period waveDir weatherCode temperature').split(' ');
const ownKeys='entered exited crossedE offSide outside earlyExit normal wrong arrived started quarter lap travel turn stage segment at progress nextIndex waypoint'.split(' ');
const tripKeys=[...ownKeys,'yokoLeaving','yokoExit'];
const westKeys=[...ownKeys,'islandRev'];
const oceanKeys='lat lon at until epoch heading order speed helm rudder yaw driftX driftZ snow icing elapsed index pilot start end rate goal segment weather phenomenon season rejoining pilot pivoting tender heel windage addedMass done dock'.split(' ');
// Optional v1 extension for the dedicated pinnace exercise. Keep only controls
// and the current trim. Commands in progress, assistance and port state are local.
const pinnaceEntry=a=>a.kind==='bridge'&&a.id==='pinnace'&&a.key==='pinnace';
const pinnaceBoat=b=>b.spec?.model==='pinnace'&&b.spec.cutter&&b.spec.squareRig;
function pinnaceTrim(r){
  if(!r||Array.isArray(r)||!['sail','steam'].includes(r.mode))return;
  const sailing=r.mode==='sail',wind=numeric(r.from,0,360)&&r.from<360&&numeric(r.ms,0,25);
  const trim={mode:r.mode,reef:['auto','full','half','low','off'].includes(r.reef)?r.reef:'auto',
    upwind:r.upwind==='engine'?'engine':'tack',brace:numeric(r.brace,-65,65)?r.brace:'auto',
    canvas:sailing&&numeric(r.canvas,0,1)?r.canvas:0,yard:sailing&&numeric(r.yard,-65,65)?r.yard:0,
    userWind:wind&&r.userWind===true};
  if(wind){trim.from=r.from;trim.ms=r.ms;}
  return trim;
}
function portableTrim(entry){
  if(entry.kind==='bridge'&&entry.conditions!==undefined){
    const {conditions,...rest}=entry;
    entry={...rest,...savedConditions(conditions)};
  }else if(entry.kind==='ocean'&&entry.options?.conditions!==undefined){
    const {conditions,...rest}=entry.options;
    entry={...entry,options:{...rest,...savedConditions(conditions)}};
  }
  if(!pinnaceEntry(entry)||!Object.hasOwn(entry,'rig'))return entry;
  const {rig,...data}=entry;
  const trim=pinnaceTrim(rig);
  if(trim)data.rig=trim;
  return data;
}
export function boatFrame(boat){return subset(boat,stateKeys);}
export function gameEntry(s,{id,key,part,weather,drift}){
  const entry={kind:'bridge',id,key,part:+part,weather,drift,epoch:s.epoch,time:s.time,
    drive:s.own.spec.propulsion199,own:boatFrame(s.own),trip:subset(s.trip,tripKeys),
    west:subset(s.west,s.west?.callBase?[...ownKeys,'callMask','ryukyuLeg']:westKeys),wx:subset(s.feed?.baseWeather??s.feed?.weather,wxKeys),...savedConditions(s.conditions),free:!!s.freeSailing};
  if(pinnaceEntry(entry)&&pinnaceBoat(s.own)){
    const trim=pinnaceTrim(s.own.rig);
    if(trim)entry.rig=trim;
  }
  return entry;
}
export function restoreGame(s,entry){
  const a=entry.own;
  if(!validEntry(entry)||entry.kind!=='bridge')throw Error(text('保存内容が不正です','Invalid saved voyage'));
  Object.assign(s.own,boatFrame(a));
  s.epoch=entry.epoch;s.time=entry.time;s.frameRemainder=0;
  Object.assign(s.trip,subset(entry.trip,tripKeys));
  if(s.west?.callBase&&applyCalls(s.west,entry.west?.callMask,entry.west?.ryukyuLeg)){
    s.west.water(s.epoch+s.time*1000,a.x,a.z);
  }
  if(s.west){
    Object.assign(s.west,subset(entry.west,ownKeys));
    restoreShodo(s.west,entry.west);
  }
  else if(s.zone){
    // Restart created a new ship at the original departure. Rebuild its
    // gate checks at the saved position, including for older v1 files.
    s.zone=zone(s.own);
    s.trip.position=entranceInfo(s.own);
    if(s.trip.pilotLeg)s.trip.pilotApproach=!s.zone.id&&s.trip.position.southOfGate&&!s.trip.yokoExit&&!entry.free;
  }
  if(s.feed?.weather){
    const wx=subset(entry.wx,wxKeys);
    const base=Object.freeze(Number.isFinite(wx.weatherFetched)?wx:{...(s.feed.baseWeather??s.feed.weather),...wx});
    s.conditions=cleanConditions(entry.conditions);
    s.feed.baseWeather=base;
    s.feed.weather=adjustedWeather(base,s.conditions);
  }
  s.trail=[{x:a.x,z:a.z}];s.freeSailing=!!entry.free;
  if(pinnaceEntry(entry)&&pinnaceBoat(s.own)){
    const trim=pinnaceTrim(entry.rig);
    if(trim){
      const r=s.own.rig={...rigDefaults(trim.mode),...trim,inPort:rigInPort(s)};
      if(r.inPort){r.mode='steam';r.canvas=r.yard=0;}
      if(r.mode==='sail'){s.own.throttle=0;s.own.routeSpeed=false;}
    }
  }
}
export function seaEntry(s,opts){
  // The approach can be resumed on open water. Mooring is re-established on arrival.
  return {kind:'ocean',id:s.id,key:s.ship.id,epoch:s.epoch,options:{...savedConditions(opts.conditions),...subset(opts,
      'start end season formation role mode manual weather phenomenon easy rate permit lightSnow water'.split(' '))},
    state:subset(s,oceanKeys),...(s.transfer?{transfer:subset(s.transfer,['seconds','leaving','sailed'])}:{}),iceState:subset(s.iceState,['timer','release','channel'])};
}
export function validEntry(a){
  if(!a||typeof a!=='object'||!/^[a-zA-Z0-9_-]{1,100}$/.test(a.id)||!/^[a-zA-Z0-9_-]{1,60}$/.test(a.key)||!numeric(a.epoch,-2209080000000,4102444800000))return false;
  if(a.kind==='bridge'||a.kind==='world'){
    const b=a.own;
    if(!(numeric(b?.x,-1e8,1e8)&&numeric(b.z,-1e8,1e8)&&numeric(b.heading,-1e5,1e5)&&numeric(b.speed,-80,80)&&numeric(b.rudder,-65,65)&&numeric(b.throttle,-1.1,1.1)&&numeric(a.time,0,1e9)))return false;
    if(a.kind==='world')return a.id==='world'&&a.key==='container'&&numeric(a.x,0,1)&&numeric(a.y,0,1);
    return Number.isInteger(a.part)&&numeric(a.part,0,9999)&&['fair','rain','rough','auto','fog'].includes(a.weather);
  }
  const s=a.state,o=a.options;
  return a.kind==='ocean'&&s&&o&&numeric(s.lat,-90,90)&&numeric(s.lon,-180,180)&&numeric(s.at,0,1e8)&&
    numeric(s.speed,-20,65)&&numeric(s.heading,-360,720)&&numeric(s.order,-5,65)&&numeric(s.rudder,-36,36)&&s.epoch===a.epoch&&
    Number.isInteger(s.index)&&s.start===o.start&&s.end===o.end&&Number.isInteger(o.start)&&o.start>=0&&Number.isInteger(o.end)&&o.end>o.start;
}
export function decodeEntry(source){
  if(typeof source!=='string'||source.length>200000)throw Error(text('容量を確認してください','Check the file size'));
  const v=JSON.parse(source,(k,value)=>{
    if(['__proto__','constructor','prototype'].includes(k)||typeof value==='number'&&!numeric(value,-1e13,1e13))throw Error(text('保存形式が違います','Unsupported save format'));
    return value;
  });
  if(v?.version!==1||typeof v.name!=='string'||v.name.length>48||!numeric(v.at,0,1e13)||!validEntry(v.data))throw Error(text('この航海記録は読み込めません','This voyage cannot be opened'));
  if(v.data.kind==='bridge'){
    const oldId=v.data.id;
    v.data.key=currentVesselKey(v.data.key);
    v.data.id=currentVesselKey(oldId);
    v.data=portableTrim(v.data);
    if(v.name==='自動保存　'+oldId)v.name='自動保存　'+v.data.id;
  }
  return v;
}
export function saveEntry(data,name,auto=false,profile=shipSlot()){
  if(!validEntry(data))throw Error(text('航行中に保存してください','Save while underway'));
  const at=Date.now(),record=JSON.stringify({version:1,at,data:portableTrim(data),name:String(name||data.id).trim().slice(0,48)});
  const slot=shipKey(prefix+(auto?'auto.'+data.kind:'user.'+at+'.'+uniqueSaveId()),profile);
  try{localStorage.setItem(slot,record);}catch{throw Error(text('保存できません。空き容量とサイトの保存設定を確認してください。','Could not save. Check available space and site storage permissions.'));}
  return slot;
}
export function automatic(getData,signal){
  const save=()=>{try{const v=getData();if(v)saveEntry(v,'自動保存　'+v.id,true);}catch{}};
  const timer=setInterval(save,45000);
  window.addEventListener('pagehide',save,{signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();},{signal});
  signal?.addEventListener('abort',()=>clearInterval(timer),{once:true});
  return save;
}
function download(data,name){
  const link=document.createElement('a');link.download=name;
  link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000);
}
export function openRecords(getData,restore){
  const box=document.createElement('dialog');box.id='atlasSaveBox';
  box.innerHTML=text('<div><strong>航海の保存・再開</strong><button>閉じる</button></div><small>このブラウザで45秒ごとに自動保存。再開時、周囲の交通と海況は再構成されます。接続中の係留・荷役は引き継ぎません。</small><section></section><p role="status"></p><article></article>','<div><strong>Save and resume voyages</strong><button>Close</button></div><small>Autosaves in this browser every 45 seconds. Traffic and sea conditions are recreated on resume. Mooring lines and cargo connections are not restored.</small><section></section><p role="status"></p><article></article>');
  const output=box.querySelector('p'),rows=box.querySelector('article'),bar=box.querySelector('section');
  const say=t=>output.textContent=t;
  const status=document.createElement('small'),note=document.createElement('small');
  const profile=shipSlot();
  box.querySelector('strong').textContent+=profile.startsWith('r')?'':text('　保存枠 ',' · Slot ')+profile;
  status.id='devicePersistence';status.setAttribute('aria-live','polite');
  status.style.display=note.style.display='block';
  status.style.color='#8be7d6';
  note.textContent=text('プライベート閲覧終了時やサイトデータ削除時には消えます。別端末・別ブラウザには、航海と設定をそれぞれ書き出して移してください。','Closing private tabs or clearing site data can erase saves. Export voyages and settings separately to move them to another browser or device.');
  bar.before(status,note);
  let revision=0;
  async function refresh(request=false){
    const token=++revision;
    status.textContent=text('ストレージを確認中…','Checking storage…');
    const result=await (request?requestPersistence():persistenceStatus());
    if(token!==revision)return;
    status.dataset.persistence=result;
    status.textContent={
      persistent:text('永続ストレージ許可済み','Persistent storage granted'),
      normal:text('通常保存（永続化の許可なし）','Standard storage · persistence not granted'),
      denied:text('通常保存（永続化は不許可）','Standard storage · persistence denied'),
      unsupported:text('通常保存（永続化非対応）','Standard storage · persistence unsupported'),
      unknown:text('永続化の状態は不明です','Persistence status unknown'),
      error:text('永続化を確認できません','Could not check persistence')
    }[result];
  }
  refresh();
  box.querySelector('button').onclick=()=>box.close();
  const btn=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=async()=>{
    try{await fn(b);}catch(e){say(e?.message||text('読み書きに失敗しました','Could not read or save the file'));}
  };return b;};
  if(getData){
    const name=document.createElement('input');name.maxLength=42;name.placeholder=text('記録名を入力','Name this voyage');name.setAttribute('aria-label',text('記録名','Voyage name'));
    const row=document.createElement('div');row.append(name,btn(text('新規保存','Save new'),()=>{
      saveEntry(getData(),name.value);refresh(true);say(text('この端末に保存しました','Saved on this device'));name.value='';draw();
    }));bar.append(row);
  }
  const file=document.createElement('input');file.type='file';file.accept='application/json,.json';
  file.onchange=async()=>{
    try{
      const f=file.files[0];if(!f||f.size>200000)throw Error(text('200 KB以内の航海記録を選んでください','Select a voyage file up to 200 KB'));
      const item=decodeEntry(await f.text());saveEntry(item.data,item.name);refresh(true);say(text('航海記録を追加しました','Voyage imported'));draw();
    }catch(e){say(text('読込失敗　','Import failed · ')+(e instanceof SyntaxError?text('保存形式が違います','Unsupported save format'):e.message));}finally{file.value='';}
  };
  bar.append(file,btn(text('航海を読み込む','Import voyage'),()=>file.click()));
  const preferences=document.createElement('div'),upload=document.createElement('input');
  upload.type='file';upload.accept=file.accept;upload.id='deviceFile';
  upload.onchange=async()=>{
    try{
      const f=upload.files[0];if(!f)return;
      if(f.size>200000)throw Error();
      applySettings(await f.text());refresh(true);
      say(text('設定を保存しました。このページを再読み込みして反映してください。','Settings imported. Reload this page to apply them.'));
    }catch{say(text('設定を読み込めません。設定ファイルと空き容量を確認してください。','Import failed. Check your settings file and available space.'));}
    finally{upload.value='';}
  };
  const exportButton=btn(text('名前・設定を書き出す','Export name & settings'),()=>{
    try{download(settingsFile(),'uraga-settings.json');say(text('表示名、言語、お気に入り、履歴、設定を含みます。','Includes display name, language, favourites, recent places and preferences.'));}
    catch{say(text('設定を書き出せませんでした','Could not export settings'));}
  });
  const importButton=btn(text('名前・設定を読み込む','Import name & settings'),()=>upload.click());
  exportButton.id='deviceExport';importButton.id='deviceImport';
  preferences.style.flexWrap='wrap';preferences.append(upload,exportButton,importButton);bar.after(preferences);
  function draw(){
    const entries=[];rows.replaceChildren();
    try{
      for(let i=0;i<localStorage.length;i++){
        const k=localStorage.key(i);if(!k?.startsWith(prefix))continue;
        try{entries.push([k,decodeEntry(localStorage.getItem(k))]);}catch{}
      }
    }catch{say(text('この端末では保存機能を利用できません','Storage is unavailable on this device'));}
    if(!entries.length)rows.textContent=text('まだ保存した航海はありません','No saved voyages yet');
    for(const [key,v] of entries.sort((a,b)=>b[1].at-a[1].at)){
      const group=document.createElement('section'),row=document.createElement('div'),label=document.createElement('span');
      label.textContent=v.name.replace(/^自動保存　/,text('自動保存　','Autosave · '));
      const id=key.match(/\.slot-([a-z0-9]+)$/)?.[1]??'1';
      const scope=id===profile?text('このタブ','This tab'):id.startsWith('r')?text('別のタブ','Other tab'):text('保存枠 ','Slot ')+id;
      const meta=document.createElement('small');meta.textContent=scope+' · '+v.data.id+' · '+v.data.key+'　'+new Date(v.at).toLocaleString(text('ja-JP','en-GB'));
      row.append(label);
      if(restore)row.append(btn(text('再開','Resume'),async b=>{b.disabled=true;try{await restore(v.data);box.close();}finally{b.disabled=false;}}));
      row.append(btn(text('書出','Export'),()=>download(JSON.stringify(v),'uraga-'+v.at+'.json')),btn(text('削除','Delete'),b=>{if(b.textContent===text('削除','Delete')){b.textContent=text('確定','Confirm');return;}localStorage.removeItem(key);draw();}));
      group.append(row,meta);rows.append(group);
    }
  }
  draw();document.body.append(box);box.onclose=()=>box.remove();box.showModal();
}
