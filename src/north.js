import {voyageClock,watchVoyage} from './voyage-clock.js';
import {oceanLabels} from './north-en.js';
import {cleanConditions} from './conditions.js';
import {conditionControls} from './condition-controls.js';
import {requestPersistence,shipKey,saveShipValue} from './device-store.js';
import {ghostSession} from './ghost-session.js';
import {automatic,openRecords,seaEntry} from './atlas-store.js';
import {northern,fetchAurora,describeAurora} from './north-aurora.js';
import {berthPlan,startBerth,stepBerth,berthStatus,assistBerth,releaseBerth,availableBerths} from './gulf-berth.js';
import {berthText} from './gulf-info.js';
import {apronIssue} from './atlantic-plans.js';
import css from './north.css';
import {routes,notes,ports} from './north-routes.js';
import {loadLand} from './north-land.js';
import {rates,savedRate,voyageFrame} from './north-rate.js';
import {nordicRule} from './nordic-ice.js';
import {iceLaw,fetchIce} from './north-ice.js';
import {shape,chart,initial,polar,fleet,embark,limits,sampleState,status,offset,rejoin,groupFor,panamaHandoff} from './north-voyage.js';
import {forecast,loadWeather} from './north-weather.js';
import {chartView} from './north-map.js';
import {gulfTarget} from './gulf-targets.js';
import {secured,hasOilBerth,beginTransfer,isCargoRecord,advanceCargo,oilStatus,letGo,transferLabels} from './crude-transfer.js';
import {straitNotice} from './hormuz-watch.js';
import {gulfCount,gulfTrip,placeGulf} from './gulf-traffic.js';
import {gulfCredit,readDeparture} from './gulf-snapshot.js';
import {newScene} from './north-scene.js';
import {wingReadout,wingStep} from './wind-lng.js';
import {hokkaido,loadJMA,packText,fogDisplay} from './hokkaido-weather.js';

import {seas} from './coastal-regions.js';
import {localWater} from './coastal-water.js';
const regions={...seas,ne:'北東航路',nw:'北西航路',is:'アイスランド',fk:'フォークランド',cu:'キューバ',gulf:'米国湾岸'};
const names={...seas,ne:'ロシア北岸',nw:'カナダ北極諸島',is:'アイスランド一周',fk:'Falkland Islands / Islas Malvinas',cu:'カリブ海・メキシコ湾',gulf:'米国湾岸・エネルギー航路'};
const gulfNote='民間船と巡視船。超大型原油船は海上原油港・沖合から。旧閘門へ接続できるのは180m級のみ。新閘門と欧州の到着港は未収録。';

const storage='uraga.ocean.v1';
const utc=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC';
const nm=d=>(d/1852).toFixed(d<18520?1:0)+' NM';
const select=(id,name,choices={})=>'<label>'+name+'<select id="'+id+'">'+options(choices)+'</select></label>';
const options=obj=>Object.entries(obj).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('');
const timeOptions=Object.fromEntries(rates.map(r=>[r,r.toLocaleString()+' 倍']));
const qualityOptions={auto:'自動調整',high:'高画質',medium:'中画質',light:'低画質'};
const attribution='<a target="_blank" rel="noopener" href="https://open-meteo.com/">Open-Meteo</a> · Copernicus Marine / ECMWF / NOAA / DWD · ECCC GeoMet · GSHHG / GEBCO　<a href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/OCEAN.md" target="_blank" rel="noopener">出典・推定範囲 ↗</a>';
const setup=`
<dialog id="coastFailure" aria-labelledby="coastTitle">
 <strong id="coastTitle">海岸線のデータを取得できませんでした</strong>
 <p>この海域の出航に必要です。通信の回復を待ってから、同じ設定で再試行できます。</p>
 <div class="expRow"><button type="button" id="coastHome">スタートに戻る</button><button type="button" id="coastRetry">再試行</button></div>
</dialog>
<div id="expSetup">
  <div class="expHead"><span>URAGA　/　OCEAN PASSAGES</span><b>遠洋航海</b><button id="loadTrip" hidden>保存した航海を再開</button></div>
  <div class="expTabs">${Object.entries(regions).map(([k,v])=>'<button data-region="'+k+'">'+v+'</button>').join('')}</div>
  <div class="expBody">
   <div class="expOverview">
    <div class="expLabel"><strong id="areaTitle"></strong><span id="totalMiles"></span></div>
    <canvas id="expChart"></canvas>
    <div id="gulfChartTools" hidden><button id="gulfZoom" type="button">出航点・接岸目標を拡大</button><small id="gulfKey"></small></div>
    <div class="expLabel"><small id="coastStatus">海岸線を読み込み中…</small><small>海図ではありません</small></div>
    <small class="polar"><span style="color:#7af5d5">━ 単独可</span>　<span style="color:#ffce7f">━ 条件付き</span>　<span style="color:#86b6ff">━ 要護衛</span>　<span style="color:#ff877e">━ 不可</span>　━ 情報不足（模擬判定）</small>
    <div id="expGuide"></div><div id="expRule"></div>
    <a id="nordicSource" hidden href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/NORDIC.md" target="_blank" rel="noopener">北欧の規則・海氷の推定 ↗</a>
    <a id="gulfSource" hidden href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/GULF.md" target="_blank" rel="noopener">米国湾岸の出典・推定範囲 ↗</a>
    <small>航路・交通・景観・性能・航行判定は模擬用です。実航海には使用できません。</small>
    <small>${attribution}</small>
   </div>
   <div class="expInputs">
    ${select('trip','航路')}
    <div class="pair">${select('fromLeg','開始区間')}${select('toLeg','目的地')}</div>
    <div class="pair">${select('season','時期')}${select('hull','自船')}</div>
    <div id="shipSummary"></div>
    ${select('tripQuality','操船時の画質',qualityOptions)}
    <div id="auroraSetup" hidden>
     <button type="button" id="expAuroraPreset">オーロラの夜に出航準備</button>
     <small id="auroraHint"></small>
    </div>
    <details id="more"><summary>詳しい設定　船団・気象・時間倍率</summary>
     <div class="pair polar">${select('formation','編成',{normal:'通常船団',solo:'単独',assist:'補助砕氷船付き',tow:'近接曳航'})}
      ${select('role','船団内の位置',{merchant:'護衛される商船',lead:'先導砕氷船',tail:'最後尾'})}
      ${select('mode','海氷',{live:'一次情報優先',estimate:'季節推定',manual:'手動'})}
      ${select('manual','手動密接度',Object.fromEntries(Array.from({length:11},(_,i)=>[i,i+' / 10'])))}
      ${select('easy','航行条件',{yes:'遊びやすさ優先',no:'現実寄り'})}
      ${select('permit','通航許可（模擬）',{yes:'取得済み',no:'期間外'})}
     </div>
     <div class="pair">
       ${select('weather','気象・海象',{live:'実天候優先',estimate:'推定天候',manual:'手動天候'})}
       ${select('phenomenon','手動天候',Object.fromEntries(['晴れ','曇り','霧','雨','みぞれ','降雪','地吹雪','吹雪','凍雨'].map(s=>[s,s])))}
       ${select('rate','時間倍率（接近時に自動減速）',timeOptions)}
       <label class="tick"><input id="lightSnow" type="checkbox">降雪描画を軽くする</label>
       <label class="polar tick"><input id="water" type="checkbox" checked>船首の融雪散水</label>
     </div>
     <div id="seaSetupConditions"></div>
     <div id="formationList"></div>
    </details>
    <div id="brief"></div>
    <div id="tripError" role="status"></div>
    <small id="gulfReception" hidden>出航時の公開AISで初期配置。受信範囲外は模擬交通です。</small>
    <section id="oilSetup" hidden>
      <button type="button" id="oilStart">原油を積んで出航</button>
      <small id="oilSite"></small>
    </section>
    <button id="departNorth">おすすめ設定で出航</button>
    <section id="dockSetup" hidden>
      <button id="dockStart">接岸・係留・接続を試す</button>
      <small id="dockHint"></small>
      <details><summary>岸壁と船の寸法を照合</summary><div id="dockSpecs"></div>
      <a id="dockSource" target="_blank" rel="noopener">資料値と模擬配置の違い ↗</a></details>
    </section>
    <details id="legTableBox" class="polar"><summary>区間ごとの氷況と航行判定</summary><div id="legTable"></div></details>
    <details><summary>港と入港条件</summary><div id="expPorts"></div></details>
   </div>
  </div>
</div>`;
const helm=`
<div id="expSail" hidden>
 <dialog id="ghostEnd" class="panel"><h2>シミュレーション終了</h2><p>実体化した船と接触しました。</p><button id="ghostBack">出航設定に戻る</button><button id="ghostAgain">接触した船を消して再開</button></dialog>
 <canvas id="expSea"></canvas><canvas id="expPrecip"></canvas>
 <div id="expTop" class="frost"><b id="expLocation"></b><span id="expTime"></span><small id="expPos"></small></div>
 <div id="expData" class="frost"><b id="expWx"></b><span id="expIce"></span><small id="expAge"></small><small id="expAurora" hidden></small>
 <div id="wingHUD" hidden><span id="wingData"></span><button type="button" id="wingSwitch">帆を格納</button></div>
 <div id="mistPanel" hidden><canvas id="mistRadar" width="256" height="256" aria-label="模擬レーダー 北が上 3海里"></canvas>
 <div><b>視界不良　減速・見張り強化</b><span id="mistSignal"></span><small>模擬レーダー　北上・3 NM<br>緑は周辺船　橙は船首方向</small></div></div>
 <details><summary>気象・船団・画質・ゴースト・入港情報</summary>
 ${select('expQuality','操船時の画質',qualityOptions)}
 <div id="seaHelmConditions"></div>
 <div id="oceanGhost"></div>
 ${select('underway','天候変更', {live:'実天候優先',estimate:'推定天候',...Object.fromEntries(['晴れ','曇り','霧','雨','みぞれ','降雪','地吹雪','吹雪','凍雨'].map(k=>[k,'手動 · '+k]))})}
 <div id="expMore"></div><small id="gulfRights" hidden>${gulfCredit}</small><small id="solarSource" hidden><a href="https://www.swpc.noaa.gov/products/aurora-30-minute-forecast" target="_blank" rel="noopener">NOAA SWPC</a> · <a href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/AURORA.md" target="_blank" rel="noopener">オーロラの出典と推定 ↗</a></small><small id="hokkaidoSource" hidden><a href="https://www.jma.go.jp/bosai/amedas/" target="_blank" rel="noopener">気象庁アメダス</a> · <a href="https://www.jma.go.jp/bosai/seawarning/" target="_blank" rel="noopener">海上警報・予報</a> · 海上は推定</small><small>${attribution}</small></details></div>
 <div id="expRadio" role="status"></div>
 <div id="mapPocket" class="frost"><canvas id="expMini"></canvas><div><button id="mapLess">縮小</button><button id="mapAll">全航路</button><button id="mapMore">拡大</button></div></div>
 <div id="expConsole" class="frost">
 <section id="oilHUD" hidden>
   <div><b id="oilStage" role="status"></b><span id="oilTime"></span></div>
   <progress max="1" value="0" id="oilLevel" aria-labelledby="oilStage"></progress>
   <div><strong id="oilTons"></strong><span id="oilFlow"></span><button type="button" id="castOff" hidden>離桟・前進 4 kt</button></div>
 </section>
 <small id="straitAlert" hidden></small>
 <small id="gulfTraffic" hidden></small>
 <div id="dockHUD" hidden><small>自動接岸・離岸（模擬）</small><strong id="dockStatus"></strong><span id="dockGap"></span><button id="dockCam">接続を見る</button><button type="button" id="dockLeave" hidden>離岸</button></div>
 <div class="expRow" id="expMotion"><strong id="expKnots"></strong><b id="expCourse"></b><span id="expRemain"></span><button id="gulfPanama" hidden>運河から太平洋へ</button></div>
 <small id="expRateGuard" hidden></small>
 <div class="expRow" id="expCommands"><button id="pilotToggle">自動航行</button><button type="button" id="dockAssist" hidden>接岸アシスト</button><button id="expPause">一時停止</button><select id="expRate" aria-label="設定倍率（接近時に自動減速）">${options(timeOptions)}</select>
 <button id="viewTrip">船橋</button><button id="tripWiper" hidden>ワイパー</button>
 <button id="saveTrip">保存</button><button id="changeTrip">出航設定</button></div>
 <div class="expRow" id="manualHelm"><label>機関 <input type="range" min="-5" max="20" step=".5" id="power"><output id="powerOut"></output></label>
 <button id="stopTrip">停止</button>
 <button id="seaHold" hidden>DPS</button><label><span id="turnType">舵</span> <input id="turn" type="range" min="-35" max="35" step="1" value="0"><output id="turnOut"></output></label><button id="midTrip">中央</button></div>
 <small id="expCaution">地形・航路・交通は模擬　実航海不可　GSHHG · GEBCO</small>
 </div>
</div>`;
const posText=p=>Math.abs(p.lat).toFixed(4)+(p.lat>=0?'°N':'°S')+'　'+Math.abs(p.lon).toFixed(4)+(p.lon>=0?'°E':'°W');
const fmtIce=i=>i.kind+'　'+i.conc.toFixed(1)+'/10　推定 '+i.thickness.toFixed(2)+' m'+(i.nordic?'':'　RIO '+(i.rio??'—'));
const fmtWx=w=>w.kind+'　'+w.temp.toFixed(1)+'°C　風 '+Math.round(w.windDir)+'° '+w.windMS.toFixed(1)+' m/s';
const customCurrent=w=>w.manualCurrent?'　海流 '+Math.round(w.currentDir)+'° '+w.currentKt.toFixed(1)+' kt':'';
function detail(w){
  const r=x=>x.toFixed(1),at=w.at?'　取得 '+utc(w.at):'';
  return [w.source+at,'突風 '+r(w.gust)+' m/s　気圧 '+Math.round(w.pressure)+' hPa　湿度 '+Math.round(w.humidity)+'%',
    '雨雪 '+r(w.precip)+' mm/h　降雪 '+r(w.snow)+' cm/h　雲量 '+Math.round(w.cloud)+'%',
    '体感 '+r(w.feels)+'°C　海面 '+r(w.sst)+'°C　海面高 '+r(w.level)+' m (MSL)',
    '波向 '+Math.round(w.waveDir)+'°　周期 '+r(w.period)+' s　風浪 '+r(w.windWave)+' m　うねり '+r(w.swell)+' m',
    '海流 '+Math.round(w.currentDir)+'° '+r(w.currentKt)+' kt',
    w.sunrise&&w.sunset&&w.sunrise!==w.sunset?'日出 '+utc(w.sunrise*1000)+'　日没 '+utc(w.sunset*1000):'太陽高度は船位と日時から計算'].join('\n');
}
function summary(i){
  return i.ships.map(v=>(v.own?'自船　':'')+v.name+'　'+(v.iceClass||'氷級未確認')+'　幅 '+v.beam+' m　喫水 '+v.draft+' m'+(i.nordic?'':'　RIO '+(v.rio??'—'))+'　'+(v.speed??i.speed).toFixed(1)+' kt').join('\n');
}
export function openNorth(T,tools){
  const {signal,readPack}=tools,root=document.createElement('div');
  root.id='observer';root.className='expedition';
  root.innerHTML='<style>'+css+'</style>'+setup+helm;document.body.append(root);
  const labels=oceanLabels(root);
  const $=id=>root.querySelector('#'+id),put=(id,value)=>labels.write($(id),value);
  let track,opts,s,scene,landReady=false,loading=Promise.resolve(),serial=0,feedID=0,currentFetch,lastFetch=0,feeds={},hits=[];
  let gulfZoom=false,solar,lights,fetchingAurora,lastSolar=-Infinity;
  const sailing=voyageClock(.25);
  let stored=null,frame,lastUI=0,lastMap=0,zoom=2,full=false,changed=false,locked=false,radio='',until=0;
  const english=()=>document.documentElement.lang==='en';
  let preview;
  const sample=()=>{
    const p=s??preview;
    if(!p)return {};
    const w=forecast({...p,conditions:undefined},feeds.weather);
    return {wind:w.windMS,from:w.windDir,wave:w.wave,current:w.currentKt,set:w.currentDir};
  };
  const setupTune=conditionControls($('seaSetupConditions'),{english,sample,onChange:conditions=>{
    if(locked||!opts||s)return;
    opts.conditions=cleanConditions(conditions);
    changed=true;
    check();
  }});
  const helmTune=conditionControls($('seaHelmConditions'),{english,sample,onChange:conditions=>{
    if(!s)return;
    s.conditions=opts.conditions=cleanConditions(conditions);
    setupTune.set(s.conditions);
    lastUI=0;
  }});
  const message=text=>{radio=text;until=performance.now()+3600;};
  const record=()=>s&&!s.done?seaEntry(s,opts):null;
  const autoRecord=automatic(record,signal);
  const ghosts=ghostSession($('oceanGhost'),signal);
  let ghostShip;
  const mainQuality=document.getElementById('graphicsQuality');
  function syncQuality(mode){
    $('expQuality').value=$('tripQuality').value=mode;
    scene?.setQuality(mode);
  }
  syncQuality(mainQuality?.value||'auto');
  for(const id of ['expQuality','tripQuality'])$(id).onchange=e=>{
    e.stopPropagation();
    syncQuality(e.target.value);
    if(mainQuality){
      mainQuality.value=e.target.value;
      mainQuality.dispatchEvent(new Event('change'));
    }
  };
  $('ghostBack').onclick=()=>{$('ghostEnd').close();$('changeTrip').click();};
  $('ghostEnd').oncancel=e=>e.preventDefault();
  $('ghostAgain').onclick=()=>{$('ghostEnd').close();s.rate=1;sailing.reset();s.paused=false;setHelm();};
  const closeScene=()=>{ghosts.terminate();autoRecord();fetchingAurora?.abort();fetchingAurora=null;lights=null;cancelAnimationFrame(frame);scene?.dispose();scene=null;s=null;};
  signal.addEventListener('abort',()=>{++serial;currentFetch?.abort();closeScene();root.remove();},{once:true});
  function restoreButton(){
    try{
      const v=JSON.parse(localStorage.getItem(shipKey(storage))),a=v?.state;
      const route=routes.find(r=>r.id===a?.id&&r.region===a?.region);
      if(v?.version===1&&route&&a.ship?.id===v.options?.ship?.id&&a.id===v.options.id&&a.region===v.options.region&&
         (!a.transfer||(hasOilBerth(a)&&isCargoRecord(a.transfer)))&&
         [a.start,a.end,a.index].every(Number.isInteger)&&a.start>=0&&a.start<a.end&&
         a.end<chart(route).stages.length&&a.index>=0&&a.index<route.points.length-1&&
         fleet(groupFor(route)).some(h=>h.id===a.ship.id)&&[a.at,a.lat,a.lon,a.epoch,a.heading,a.speed].every(Number.isFinite)){
        stored=v;put('loadTrip','再開　'+regions[groupFor(route)]+' · '+nm(a.at));$('loadTrip').hidden=false;
      }
    }catch{}
  }
  restoreButton();
  let retryLaunch=null;
  const coastFailure=$('coastFailure');
  coastFailure.oncancel=e=>e.preventDefault();
  $('coastHome').onclick=()=>{coastFailure.close();tools.home();};
  $('coastRetry').onclick=()=>{
    const resume=retryLaunch;retryLaunch=null;
    requestLand(track.route.region);
    if(resume)launch(...resume);
  };
  function requestLand(region){
    const key=++serial;landReady=false;
    coastFailure.close();
    put('coastStatus','海岸線を読み込み中…');
    loading=loadLand(region,readPack).then(()=>{
      if(key!==serial||signal.aborted)return;
      landReady=true;put('coastStatus','地点をタップして途中から出航');
      overview();check();
    },e=>{
      if(key!==serial||signal.aborted)return;
      console.warn('Coast',e);
      put('coastStatus','海岸線を取得できませんでした');
      coastFailure.showModal();
    });
  }
  function configure(id,restore){
    if(id==='gulf')id='gulf-houston-east';
    const route=routes.find(r=>r.id===id);
    const old=track?.route.region;track=chart(route);opts=initial(track);changed=false;
    const {region}=route;
    const group=groupFor(route);
    gulfZoom=false;$('gulfChartTools').hidden=!route.gulf;
    if(restore)opts={...opts,...restore,ship:fleet(group).find(h=>h.id===restore.ship.id)};
    if(opts.conditions)opts.conditions=cleanConditions(opts.conditions);
    opts.rate=savedRate(opts.rate)??20;
    for(const b of root.querySelectorAll('[data-region]'))b.setAttribute('aria-pressed',String(group===b.dataset.region));
    root.classList.toggle('temperate',!polar(region));
    const fill=(key,pairs,v)=>{$(key).innerHTML=options(Object.fromEntries(pairs));$(key).value=v;};
    fill('trip',routes.filter(r=>groupFor(r)===group).map(r=>[r.id,r.name]),id);
    fill('hull',fleet(group).map(v=>[v.id,v.name]),opts.ship.id);
    fill('season',polar(region)?[['summer','夏の開通期 · 9月'],['freeze','秋の凍結開始 · 10月'],['winter','冬の閉塞期 · 1月'],['today','現在の日時']]:
      [['winter',region==='fk'?'夏 · 1月':'1月'],['july',region==='fk'?'冬 · 7月':'7月'],['summer','9月'],['today','現在の日時']],opts.season);
    if(region==='jp'&&track.stages.some(p=>p.lat>=41.5)){
      $('season').add(new Option('流氷期 · 2月／推定','drift'),1);
      $('season').value=opts.season;
    }
    $('auroraSetup').hidden=!northern(region);
    $('expAuroraPreset').hidden=!['ne','nw'].includes(region);
    if(northern(region)){
      $('season').add(new Option('オーロラの夜 · 10月／演出','aurora'));
      $('season').value=opts.season;
    }
    const stages=track.stages.map((p,i)=>[i,p.name]);
    fill('fromLeg',stages.slice(0,-1),opts.start);
    fill('toLeg',stages.slice(1),opts.end);
    for(const id of ['trip','hull','fromLeg','toLeg','season'])labels.refresh($(id));
    for(const k of ['formation','role','mode','manual','weather','phenomenon','rate'])$(k).value=opts[k];
    for(const k of ['easy','permit'])$(k).value=opts[k]?'yes':'no';
    for(const k of ['lightSnow','water'])$(k).checked=opts[k];
    put('areaTitle',names[group]);put('expGuide',route.note+(['cu','me'].includes(region)?'　© OpenStreetMap contributors · ODbL':''));
    $('nordicSource').hidden=region!=='no';
    $('gulfSource').hidden=!route.gulf;
    put('expCaution',(route.gulf?'岸壁・係留・接続は模擬　水深は資料参照':'地形・航路・交通は模擬')+'　実航海不可　GSHHG · GEBCO'+(['cu','me'].includes(region)?' · © OpenStreetMap contributors · ODbL':''));
    put('expRule',region==='no'?nordicRule(route):route.gulf?gulfNote:polar(region)?notes[region]+' '+iceLaw(region)+'　初めての航海には9月がおすすめです。冬は海峡が閉じることがあります。':notes[region]);
    put('expPorts',ports.filter(p=>p.region?groupFor(p)===group:track.points.some(q=>offset(p,q).d<150000))
      .map(p=>[p.name,posText(p),p.note].filter(Boolean).join('　')).join('\n')||'岸壁と水深は未確認。入港位置は模擬用です。');
    if(old!==region||!landReady)requestLand(region);
    feeds={};check();overview();refresh(embark(opts,track),true);
    setupTune.set(opts.conditions??{});
  }
  function overview(){
    if(s)return;
    const origin=track.points[0],port=track.route.gulf&&ports.find(p=>p.gulf&&p.key===track.route.key);
    const target=landReady&&port&&gulfTarget(port);
    if(port){
      $('gulfZoom').disabled=!target;
      put('gulfZoom',gulfZoom?'全航路に戻る':port.kind==='loop'?'出航点・沖合ブイを拡大':'出航点・接岸目標を拡大');
      put('gulfKey',target?'● 出航点から ◆ '+(target.buoy?'沖合ブイ':'接岸目標（岸壁中央）')+'まで約'+Math.round(target.range)+' m。岸壁・ブイは模擬位置。接続まで試せます。':'');
      if(landReady)put('coastStatus',gulfZoom?'出航地の拡大図':'地点をタップして途中から出航');
    }
    const local=gulfZoom&&target;
    const centre=local?{lon:(origin.lon+target.point.lon)/2,lat:(origin.lat+target.point.lat)/2}:origin;
    hits=chartView($('expChart'),track,centre,local ? .62 : 0,landReady,false);
  }
  $('gulfZoom').onclick=()=>{gulfZoom=!gulfZoom;overview();};
  function portFor(o){
    const r=track.route;
    return r.gulf?ports.find(p=>p.gulf&&p.key===r.key):ports.find(p=>p.coastal&&p.region===r.region&&p.kind!=='barge'&&p.name===track.stages[o.start]?.name);
  }
  function check(){
    const st=embark(opts,track),lim=limits(opts,track);
    preview=st;
    setupTune.readings();
    const {w,ice}=sampleState(st,feeds),v=opts.ship;
    put('totalMiles',nm(st.until-st.at)+'　約 '+Math.round((st.until-st.at)/1000).toLocaleString()+' km');
    put('shipSummary',[v.iceClass,v.length+' × '+v.beam+' m','喫水 '+v.draft+' m',utc(st.epoch)].filter(Boolean).join('　'));
    if(northern(st.region))put('auroraHint',st.season==='aurora'?
      '演出・推定　現地太陽時22時ごろ・Kp 5'+(st.weather==='manual'&&st.phenomenon==='降雪'?'・雲量24%':''):
      '現在の日時＋1倍でNOAAの短時間予報を優先。別日時・倍速は推定。明るい空では見えません。');
    $('phenomenon').disabled=opts.weather!=='manual';$('manual').disabled=opts.mode!=='manual';
    $('role').disabled=opts.formation==='solo';$('permit').disabled=opts.region!=='ne';
    for(const item of $('toLeg').options)item.disabled=Number(item.value)<=opts.start;
    let info=fmtWx(w)+'　波 '+w.wave.toFixed(1)+' m'+customCurrent(w)+'　'+w.source;
    if(hokkaido(st))info+='\n'+[w.visibilityText,packText(w.pack)].filter(Boolean).join('　');
    $('legTableBox').classList.toggle('polar',!ice?.nordic);
    if(ice){
      info+='\n'+ice.status+'　'+fmtIce(ice)+'\n'+ice.source;
      put('formationList',summary(ice));
      $('legTable').replaceChildren();
      track.zones=[];
      for(const [j,p] of track.stages.entries()){
        if(j<opts.start||j>opts.end)continue;
        const at={...st,...p,epoch:st.epoch+(p.at-st.at)/1852/Math.max(1,st.order)*3600000};
        const i=j===opts.start?ice:status(at,at,forecast(at));
        if(!i)continue;
        if(j<opts.end){
          const color=i.status==='情報不足'?'#adc4d5':i.blocked?'#ff877e':i.escort?'#86b6ff':i.status==='条件付き可'?'#ffce7f':'#7af5d5';
          track.zones.push({start:p,end:track.stages[j+1],color});
        }
        const el=document.createElement('button');
        el.dataset.severity=i.blocked?'stop':i.escort?'warn':'go';
        labels.write(el,p.name+'　'+i.status+'\n'+fmtIce(i)+'\n'+i.reason+'　'+(j===opts.start?i.permit:'到達時の推定'));
        el.disabled=j===track.stages.length-1;
        el.onclick=()=>{chooseLeg(j);};$('legTable').append(el);
      }
      if(!s&&landReady)overview();
    }else {put('formationList','');if(track.zones?.length){track.zones=[];if(!s&&landReady)overview();}}
    const error=lim.error||(ice?.blocked?ice.reason:'');
    put('brief',[info,localWater(st)].filter(Boolean).join('　'));put('tripError',error||lim.note||'');
    $('departNorth').disabled=locked||!!error||!landReady;
    put('departNorth',locked?'準備中…':!changed&&ice?'おすすめ設定で出航':'この設定で出航');
    $('loadTrip').disabled=locked;
    const port=portFor(opts);
    const canLoad=hasOilBerth(st);
    if(canLoad)put('oilSite',st.id==='me-yanbu'?'ヤンブー沖の模擬桟橋　原油27万t・荷役は約21時間（初期2,000倍）':'ラス・タヌラ沖の模擬桟橋　原油27万t・荷役は約21時間（初期2,000倍）');
    $('gulfReception').hidden=!gulfTrip(st);
    $('oilSetup').hidden=!canLoad;
    $('oilStart').disabled=!canLoad||$('departNorth').disabled;
    $('dockSetup').hidden=!port||canLoad;
    if(port){
      const buoy=port.kind==='loop';
      const unavailable=port.gulf&&opts.start?'最初の出航地を選んでください。':apronIssue(port,v);
      $('dockStart').disabled=locked||!landReady||!!unavailable||!!error;
      put('dockStart',port.coastal&&!['lng','crude','loop'].includes(port.kind)?'接岸・係留を試す':buoy?'沖合ブイ係留・ホース接続':'接岸・係留・アーム接続');
      put('dockHint',unavailable||(buoy?'沖合ブイに船首から接近':'岸壁の手前32 mから右舷付け')+'　自動・模擬　貨物移送なし');
      put('dockSpecs',berthText(port,v));
      const area=port.berth?.area;
      const source=area==='jp-muroran'?'MURORAN':area?.startsWith('jp-tomakomai')?'HOKKAIDO-PORTS':'GULF-BERTHS';
      $('dockSource').href='https://github.com/uraga-sim-dev/uraga-simulator/blob/main/'+source+'.md';
    }
  }
  function refresh(p,force=false){
    const now=performance.now();
    const local=hokkaido(p)&&p.weather==='live'&&p.season==='today';
    if(!force&&(now-lastFetch<45000||feeds.origin&&offset(p,feeds.origin).d<(local?4000:24000)&&
      Math.abs(p.epoch-feeds.origin.epoch)<(local?6e5:3.6e6*3)))return;
    lastFetch=now;currentFetch?.abort();
    const key=++feedID,c=currentFetch=new AbortController(),origin={...p};
    const timer=setTimeout(()=>c.abort(),8000);
    feeds={origin};
    const sync=()=>{if(!signal.aborted&&!s&&key===feedID)check();};
    const query=(name,promise)=>promise.then(value=>{if(!signal.aborted&&key===feedID){feeds[name]=value;sync();}}).catch(()=>{});
    const tasks=[];
    if(p.weather==='live')tasks.push(query('weather',loadWeather(origin,c.signal)));
    if(local)tasks.push(query('jma',loadJMA(origin,c.signal)));
    if(polar(p.region)&&p.mode==='live')tasks.push(query('ice',fetchIce({...origin,signal:c.signal})));
    Promise.allSettled(tasks).then(()=>clearTimeout(timer));
  }
  function chooseLeg(i){
    $('fromLeg').value=Math.min(track.stages.length-2,i);update('fromLeg');
  }
  function update(id){
    if(id==='trip'){manualStart=false;return configure($('trip').value);}
    const val=k=>$(k).value;changed=true;
    for(const k of ['season','mode','formation','role','weather','phenomenon'])opts[k]=val(k);
    for(const k of ['manual','rate'])opts[k]=+val(k);
    for(const k of ['lightSnow','water'])opts[k]=$(k).checked;
    for(const k of ['easy','permit'])opts[k]=val(k)==='yes';
    opts.start=+val('fromLeg');opts.end=+val('toLeg');
    if(opts.start>=opts.end)$('toLeg').value=opts.end=track.stages.length-1;
    if(opts.formation==='solo')$('role').value=opts.role='merchant';
    if(id==='role'&&opts.role==='lead')$('hull').value='breaker';
    else if(id==='role'&&val('hull')==='breaker')$('hull').value='container';
    if(val('hull')==='breaker'&&opts.formation!=='solo')$('role').value=opts.role='lead';
    else if(opts.role==='lead')$('role').value=opts.role='merchant';
    opts.ship=fleet(groupFor(track.route)).find(h=>h.id===val('hull'));
    if(['season','fromLeg','mode','weather'].includes(id))refresh(embark(opts,track),true);
    check();
  }
  for(const b of root.querySelectorAll('[data-region]'))b.onclick=()=>{if(!locked)configure(b.dataset.region);};
  $('expAuroraPreset').onclick=()=>{
    if(locked||!['ne','nw'].includes(track.route.region))return;
    const id=track.route.region;
    configure(id,{...initial(chart(routes.find(r=>r.id===id))),start:id==='ne'?4:1,season:'aurora',
      formation:'normal',role:'tail',mode:'manual',manual:4,weather:'manual',phenomenon:'降雪',rate:1,
      ship:fleet(id).find(v=>v.id==='research')});
    changed=true;check();
  };
  $('expSetup').onchange=e=>{if(!locked&&!e.target.closest('#seaSetupConditions'))update(e.target.id);};
  $('expChart').onclick=e=>{
    const hit=hits.find(({xy:[x,y]})=>Math.hypot(e.offsetX-x,e.offsetY-y)<15);
    if(hit&&!locked)chooseLeg(hit.i);
  };
  window.addEventListener('resize',overview,{signal});
  window.addEventListener('uraga-language',()=>{
    labels.refresh();
    setupTune.language();helmTune.language();
    lastUI=lastMap=0;
    overview();
  },{signal});
  const requested=typeof tools.gulfRoute==='object'?tools.gulfRoute:null;
  const planned=routes.find(r=>r.id===(requested?.id??tools.gulfRoute))??routes[0];
  const saved=requested?.saved;
  let resumeEntry=null,manualStart=requested?.mode==='free';
  if(saved){
    const a=saved.state,t=chart(planned),v=fleet(groupFor(planned)).find(v=>v.id===saved.key);
    if(saved.id===planned.id&&v&&a.end<t.stages.length&&a.index>=0&&a.index<t.points.length-1&&
       a.at>=t.stages[a.start].at&&a.at<=t.stages[a.end].at&&savedRate(a.rate)){
      const o=initial(t);
      for(const k of ['start','end','season','formation','role','mode','manual','weather','phenomenon','easy','rate','permit','water','lightSnow']){
        if(typeof saved.options?.[k]===typeof o[k])o[k]=saved.options[k];
      }
      if(saved.options?.conditions)o.conditions=cleanConditions(saved.options.conditions);
      o.ship=v;
      const base=embark(o,t);
      for(const k of ['lat','lon','at','epoch','heading','order','speed','helm','rudder','yaw','driftX','driftZ','snow','icing','elapsed','index','pilot','rate','segment','weather','phenomenon','season','rejoining','pivoting','heel','windage','addedMass']){
        if(typeof a[k]===typeof base[k])base[k]=a[k];
      }
      if(hasOilBerth(base)&&saved.transfer&&isCargoRecord(saved.transfer)){
        base.transfer={...saved.transfer};
        if(secured(base)){base.pilot=false;base.order=base.speed=base.helm=base.rudder=0;}
      }
      if(v.id==='windlng'&&typeof a.wing?.armed==='boolean'){
        base.wing.armed=a.wing.armed;
        for(const [key,lo,hi]of [['extent',0,1],['angle',-90,90],['leeway',-.35,.35]]){
          const value=a.wing[key];
          if(Number.isFinite(value))base.wing[key]=Math.max(lo,Math.min(value,hi));
        }
      }
      resumeEntry={o,base};
    }
  }
  configure(planned.id,resumeEntry?.o??requested?.defaults);
  if(saved&&!resumeEntry)put('tripError','現在の海域では記録を復元できません。');
  if(requested?.mode==='dock')$('dockStart').focus();
  if(resumeEntry)queueMicrotask(()=>launch(resumeEntry.base));
  else if(requested?.mode==='oil'&&['me-japan','me-yanbu'].includes(planned.id))queueMicrotask(()=>launch(null,false,true));
  $('gulfPanama').onclick=()=>{
    const id=s&&panamaHandoff(s,track);
    if(id)tools.openPanama(id);
  };
  function setHelm(){
    const pod=s.ship.id==='cruise230';
    $('turn').min=pod?-180:-35;$('turn').max=pod?180:35;put('turnType',pod?'POD':'舵');
    $('seaHold').hidden=!pod;
    put('seaHold',s.hold?'DPS解除':'DPS保持');
    $('turn').value=s.helm;$('power').max=s.ship.speed;$('power').value=s.order;
    put('powerOut',s.order.toFixed(1)+' kt');put('turnOut',s.helm+'°');
    put('pilotToggle',s.pilot?'自動航行中':'手動操船中');
    $('pilotToggle').setAttribute('aria-pressed',String(s.pilot));
    $('turn').disabled=s.pilot;$('midTrip').disabled=s.pilot;
    put('expPause',s.paused?'再開':'一時停止');$('expRate').value=s.rate;
  }
  function cargoPanel(){
    const show=secured(s);
    $('oilHUD').hidden=!show;
    if(!show)return;
    const p=oilStatus(s);
    const fmt=n=>Math.round(n).toLocaleString('en-US');
    put('oilStage',transferLabels[p.phase]);
    put('oilTons',fmt(p.tonnes)+' / 270,000 t');
    $('oilLevel').value=p.fraction;
    $('castOff').hidden=p.phase!=='ready';
    $('castOff').disabled=s.paused;
    const left=Math.ceil(p.timeLeft/60);
    put('oilTime',p.timeLeft?'残り約 '+Math.floor(left/60)+' h '+(left%60)+' min':'');
    put('oilFlow',p.phase==='ready'?'':fmt(p.tonnesHour)+' t/h');
  }
  function info(w,i){
    cargoPanel();
    const notice=straitNotice(s);
    $('straitAlert').hidden=!notice;
    if(notice)put('straitAlert',notice);
    $('gulfTraffic').hidden=!gulfTrip(s);
    $('gulfRights').hidden=!gulfCount(s);
    if(gulfTrip(s))put('gulfTraffic',gulfCount(s)?'初期配置 Open Waters AIS（ODbL）＋模擬交通':'模擬交通（AIS初期配置なし）');
    $('expRateGuard').hidden=!s.rateReason;
    if(s.rateReason)put('expRateGuard','適用 '+s.appliedRate+'倍　'+s.rateReason+'で自動減速中');
    $('wingHUD').hidden=s.ship.id!=='windlng';
    if(s.ship.id==='windlng'&&s.wing){
      put('wingData',wingReadout(s)+(s.wingModel==='failed'?'\n帆船体の読込失敗・簡易船体で表示':''));
      put('wingSwitch',s.wing.armed?'帆を格納':s.wing.reason?'外洋で自動展開':'帆を展開');
      $('wingSwitch').setAttribute('aria-pressed',String(s.wing.armed));
    }
    put('expLocation',(s.id==='me-japan'||s.id==='me-yanbu')?(s.done?s.goal:s.segment+' → '+s.goal):regions[groupFor(track.route)]+'　'+s.segment);
    put('expTime',utc(s.epoch));put('expPos',posText(s)+'　水深未確認');
    put('expWx',fmtWx(w)+'　波 '+w.wave.toFixed(1)+' m　視程 '+(w.visibility/1000).toFixed(1)+' km'+customCurrent(w));
    put('expIce',i?fmtIce(i)+'　'+i.status:packText(w.pack));
    put('expAge',[w.source,w.at?'取得 '+utc(w.at):'',i?.source,w.visibilityText].filter(Boolean).join('　'));
    $('hokkaidoSource').hidden=!hokkaido(s);
    $('mistPanel').hidden=!w.fogAlert;
    if(w.fogAlert){
      put('mistSignal',s.dock?'音響信号は係留状態に注意':
        '霧中信号（模擬・表示）'+(Math.abs(s.speed)>.05?'長音1回':'長音2回'));
      fogDisplay($('mistRadar'),s,scene.traffic());
    }
    const aurora=lights&&describeAurora(lights,lights.sunY);
    $('expAurora').hidden=$('solarSource').hidden=!aurora;
    put('expAurora',aurora?.label??'');
    const near=ports.filter(p=>p.region===s.region&&offset(s,p).d<34000).map(p=>p.name+'　'+(p.note||'港内の詳細未確認'));
    put('expMore',[s.ship.name,s.ship.id==='cruise230'&&('POD連動 ±180° ／ DPS '+(s.hold?'保持 '+offset(s,s.hold).d.toFixed(1)+' m':'解除')+'（推定）'),localWater(s),track.route.coastal&&track.route.note,aurora?.detail,detail(w),i&&'漂流 '+Math.round(i.driftDir)+'° '+i.driftKt.toFixed(1)+' kt　積雪 '+Math.round(i.snow*100)+' cm',
      i?.permit,i?.reason,i&&summary(i),'着氷 '+Math.round(s.icing*100)+'%　付加質量 '+(s.addedMass??0).toFixed(1)+' t　横傾斜 '+s.heel.toFixed(1)+'°（推定）',...near,s.region==='no'?nordicRule(track.route):track.route.gulf?gulfNote:notes[s.region]].filter(Boolean).join('\n'));
    const special=s.region==='fk'&&(/ナローズ|スタンリー港|FIPASS/.test(s.segment)?'水先人乗船（模擬）　狭水道・浅水域':/報告線/.test(s.segment)?(/fox|berkeley/.test(s.id)?'出港通報（模擬）':'入港通報（模擬）　ポート・ウィリアムへ'):'');
    put('expRadio',performance.now()<until?radio:s.alert||special||i?.radio||'');
    if(s.dock){
      const d=s.dock;
      const transit=d.phase==='transit';
      put('dockStatus',berthStatus(d));
      $('dockCam').hidden=transit;$('dockLeave').hidden=!transit&&d.phase!=='connected';
      put('dockLeave',transit?'接岸を中止':'離岸');
      put('dockGap',transit?'接岸開始点まで '+Math.round(d.distance)+' m':
        (d.buoy?'船首からブイ中心 ':'防舷材まで ')+d.gap.toFixed(2)+' m');
      put('expKnots',(transit?'進入 ':d.buoy?d.phase==='outbound'?'後進 ':'前進 ':'横移動 ')+d.velocity.toFixed(2)+' m/s');
      put('expCourse','HDG '+Math.round(s.heading)%360+'°');
      put('expRemain',d.buoy?'一点係留':'右舷付け');
      $('gulfPanama').hidden=true;
      put('expMore',berthText(ports.find(p=>p.key===d.key),s.ship)+(d.buoy?'':'\n模擬岸壁余長　船首 '+d.bow.toFixed(1)+' m　船尾 '+d.stern.toFixed(1)+' m\n陸地までの幅 − 船幅　'+d.spare.toFixed(1)+' m'+(d.water===450?' 以上':'')+'（地形上の計算）'));
      return;
    }
    put('expKnots',s.speed.toFixed(1)+' kt');put('expCourse','HDG '+String(Math.round(s.heading)%360).padStart(3,'0')+'°');
    put('expRemain',s.goal+'まで '+nm(s.until-s.at));
    $('gulfPanama').hidden=!panamaHandoff(s,track);
    if(s.done){put('expRemain',s.goal+'　到着');$('expPause').disabled=true;}
  }
  watchVoyage(sailing,now=>{
    if(s&&!signal.aborted)safeAdvance(now);
  },()=>{
    if(!s||signal.aborted)return;
    cancelAnimationFrame(frame);
    lastUI=lastMap=0;
    frame=requestAnimationFrame(run);
  },signal);
  function advanceVoyage(wall){
    const dt=wall*s.rate;
    const before={lon:s.lon,lat:s.lat,epoch:s.epoch};
    const loadingOil=secured(s),assisted=!!s.dock;
    if(loadingOil){
      const cap=s.transfer.leaving?20:rates.at(-1);
      s.appliedRate=Math.min(s.rate,cap);s.rateReason=s.rate>cap?'離桟中':'';
      advanceCargo(s,wall*s.appliedRate);
      if(!secured(s)){
        assistControls();setHelm();lastUI=lastMap=0;
        message('離桟・前進 4 kt　手動操船中');
      }
    }
    if(assisted){
      s.appliedRate=s.rate;s.rateReason='';
      stepBerth(s,dt);
      if(!s.dock)finishAssist();
    }
    const {w,ice}=assisted||loadingOil?sampleState(s,feeds):voyageFrame(s,track,feeds,wall);
    if(assisted&&s.ship.id==='windlng')wingStep(s,w,dt,ports);
    if(s.ghostSelf&&s.epoch>before.epoch){
      const delta=offset(before,s),seconds=(s.epoch-before.epoch)/1000;
      s.ghostSelf.overGround={vx:delta.x/seconds,vz:delta.z/seconds};
      s.ghostSelf.level=Number.isFinite(w.level)?w.level:null;
      s.ghostSelf.crossWind=w.windMS*.018*s.windage*Math.sin((s.heading-w.windDir)*Math.PI/180);
    }
    if(!s.ship.patrol&&ghosts.frame(s.done?null:s,ghostShip,()=>s,s.heading*Math.PI/180,s.appliedRate??s.rate,!s.paused&&!s.done,true)){
      s.paused=true;setHelm();$('ghostEnd').showModal();
    }
    return {w,ice};
  }
  function updateVoyage(now){
    const elapsed=sailing.read(now);
    if(s.paused||s.done){
      sailing.reset(now);
      return advanceVoyage(0);
    }
    refresh(s);
    let state;
    sailing.spend(elapsed,wall=>{
      state=advanceVoyage(wall);
      return !s.paused&&!s.done;
    });
    return state??advanceVoyage(0);
  }
  function safeAdvance(now){
    try{return updateVoyage(now);}
    catch(error){
      if(!s.paused)console.error('Ocean voyage paused',error);
      s.paused=true;sailing.reset();setHelm();
      message(document.documentElement.lang==='en'?'Simulation error. Voyage paused.':'操船計算エラーのため一時停止中。');
      put('expRadio',radio);
      return null;
    }
  }
  let displayFailed=false;
  function run(now){
    if(!s||signal.aborted)return;
    try{
      if(document.hidden)return;
      const state=safeAdvance(now);
      if(!state)return;
      paintVoyage(now,state);
      displayFailed=false;
    }catch(error){
      if(locked)throw error; // launch handles initial WebGL failure and closes this scene
      if(!displayFailed)console.warn('Ocean display retry',error);
      displayFailed=true;
      put('expRadio',document.documentElement.lang==='en'?'Display error. Retrying.':'画面更新に失敗しました。再試行します。');
    }finally{
      if(s&&!signal.aborted)frame=requestAnimationFrame(run);
    }
  }
  function paintVoyage(now,{w,ice}){
    if(northern(s.region)&&s.season==='today'&&!fetchingAurora&&now-lastSolar>=5*60000){
      const c=fetchingAurora=new AbortController(),timer=setTimeout(()=>c.abort(),11000);
      fetchAurora(c.signal).then(value=>{
        if(c===fetchingAurora){
          if(value.oval||!solar||Date.now()-solar.at>=20*60000)solar=value;
          lastSolar=now;
        }
      }).finally(()=>{clearTimeout(timer);if(c===fetchingAurora)fetchingAurora=null;});
    }
    lights=scene.draw(s,track,w,ice,now/1000,solar);
    if(now-lastUI>180||!lastUI){info(w,ice);helmTune.readings();lastUI=now;}
    if(now-lastMap>(full?1300:450)||!lastMap){
      chartView($('expMini'),track,s,full?0:[.5,1.5,5,20,80,300][zoom],true,true,ice);lastMap=now;
    }
  }
  async function launch(resume,docking=false,loadOil=false){
    if(locked||signal.aborted)return;
    locked=true;$('expSetup').inert=true;check();
    try{
      await loading;
      if(signal.aborted)return;
      if(!landReady){retryLaunch=[resume,docking,loadOil];return;}
      const st=resume??embark(opts,track);
      if(st.conditions||opts.conditions)st.conditions=opts.conditions=cleanConditions(st.conditions??opts.conditions);
      st.rate=savedRate(st.rate)??1;
      if(st.dock)st.rate=Math.min(20,st.rate);
      if(!resume&&!docking&&manualStart)st.pilot=false;
      if(loadOil){
        if(resume||docking||!beginTransfer(st))return;
        st.rate=2000;
      }
      if(resume)st.ship=opts.ship; // Restore the current catalogue entry, not stale dimensions.
      if(!resume&&(limits(opts,track).error||sampleState(st,feeds).ice?.blocked))return;
      if(docking){
        const port=portFor(st),plan=berthPlan(port?.key,st.ship,port);
        if(!plan||plan.error){message(plan?.error||'岸壁データを取得できません。');return;}
        startBerth(st,plan);
      }
      const departure=!resume&&gulfTrip(st)?readDeparture(st.id):null;
      scene=await newScene(T,tools,$('expSea'),$('expPrecip'),st,$('tripQuality').value);
      const cells=departure?await departure:[];
      if(signal.aborted){closeScene();return;}
      if(cells.length)placeGulf(st,cells);
      s=st;$('expSail').classList.toggle('oilVoyage',s.id==='me-japan'||s.id==='me-yanbu'||hasOilBerth(s));ghostShip={...s.ship,model:shape(s.ship)};
      helmTune.set(s.conditions??{});
      helmTune.close();
      $('oceanGhost').hidden=!!s.ship.patrol;
      if(s.ship.patrol)ghosts.terminate();
      assistControls();
      if(!resume){
        const {w}=sampleState(s,feeds);
        if(w.temp<1)s.snow=Math.min(.53,w.snow*.19+Math.max(0,-w.temp)*.014);
      }
      $('underway').value=s.weather==='manual'?s.phenomenon:s.weather;
      $('expData').querySelector('details').open=false;
      $('expSetup').hidden=true;$('expSail').hidden=false;
      $('expPause').disabled=false;
      $('tripWiper').hidden=true;put('viewTrip','船橋');
      if(resume){s.ship=opts.ship;s.paused=true;refresh(s,true);}
      setHelm();zoom=s.dock?0:track.route.gulf&&!s.start?1:2;full=false;lastMap=lastUI=until=0;
      sailing.reset();run(sailing.last);
    }catch(e){
      console.error('Ocean sailing',e);closeScene();$('expSetup').hidden=false;$('expSail').hidden=true;
      message('3Dの初期化に失敗しました。ブラウザーのWebGL設定を確認してください。');
    }finally{
      locked=false;$('expSetup').inert=false;check();if(!s&&performance.now()<until)put('tripError',radio);
    }
  }
  $('oilStart').onclick=()=>launch(null,false,true);
  $('castOff').onclick=()=>{
    if(!letGo(s))return;
    sailing.reset();assistControls();setHelm();lastUI=0;
  };
  $('departNorth').onclick=()=>launch();
  $('dockStart').onclick=()=>launch(null,true);
  function assistControls(){
    const active=!!s.dock;
    $('expSail').classList.toggle('docking',active);
    $('dockHUD').hidden=!active;
    const oil=secured(s);
    $('manualHelm').hidden=$('pilotToggle').hidden=active||oil;
    $('dockAssist').hidden=active||oil||!availableBerths(s,ports).length;
    cargoPanel();
    $('expPause').disabled=false;
    for(const o of $('expRate').options)o.disabled=(active||oil&&s.transfer.leaving)&&+o.value>20;
    put('dockCam','接続を見る');
  }
  function finishAssist(){
    scene.resetFocus();assistControls();setHelm();
    zoom=1;full=false;lastMap=lastUI=0;
    message(s.alert||'手動操船に戻りました。機関と舵で自由に航行できます。');
  }
  $('dockAssist').onclick=()=>{
    if(!s||s.dock||secured(s))return;
    const d=assistBerth(s,ports,track);
    if(d.error){message(d.error);lastUI=0;return;}
    sailing.reset();s.paused=false;
    assistControls();setHelm();zoom=d.distance>1800?3:1;full=false;lastUI=lastMap=0;
    message(d.target+'への自動接岸（模擬）　水深・他船は未確認');
  };
  $('dockLeave').onclick=()=>{
    if(!s||!releaseBerth(s))return;
    sailing.reset();s.paused=false;
    if(!s.dock)finishAssist();
    else{setHelm();lastUI=until=0;}
  };
  $('dockCam').onclick=()=>{
    put('dockCam',scene.focus()?'全景に戻る':'接続を見る');
    put('viewTrip','船橋');$('tripWiper').hidden=true;
  };
  $('loadTrip').onclick=()=>{
    if(locked||!stored)return;
    configure(stored.state.id,stored.options);launch(structuredClone(stored.state));
  };
  $('underway').onchange=()=>{
    const a=$('underway').value;
    s.weather=['live','estimate'].includes(a)?a:'manual';
    if(s.weather==='manual')s.phenomenon=a;
    refresh(s,true);lastUI=0;
  };
  $('expRate').onchange=()=>{s.rate=savedRate(+$('expRate').value)??1;lastUI=0;};
  $('expPause').onclick=()=>{sailing.reset();s.paused=!s.paused;setHelm();cargoPanel();};
  $('saveTrip').onclick=()=>{
    try{
      saveShipValue(storage,JSON.stringify({version:1,state:s,options:opts}));
      requestPersistence();restoreButton();
      message('この端末に保存しました　'+nm(s.at));
      sailing.reset();s.paused=true;setHelm();openRecords(record);
    }catch{message('端末に保存できません。ブラウザーの保存設定を確認してください。');}
  };
  $('changeTrip').onclick=()=>{
    closeScene();$('expSail').hidden=true;$('expSetup').hidden=false;overview();refresh(embark(opts,track),true);check();
  };
  $('seaHold').onclick=()=>{
    if(s.ship.id!=='cruise230')return;
    if(s.hold)delete s.hold;
    else{
      if(Math.abs(s.speed)>1){message('船位保持は1 kt以下で開始（推定）');return;}
      s.pilot=false;s.order=0;s.helm=0;s.hold={lon:s.lon,lat:s.lat,heading:s.heading,x:0,z:0};
    }
    setHelm();
  };
  $('wingSwitch').onclick=()=>{
    if(s?.ship.id!=='windlng'||!s.wing)return;
    s.wing.armed=!s.wing.armed;
    lastUI=0;
  };
  $('pilotToggle').onclick=()=>{
    if(secured(s))return;
    delete s.hold;
    if(s.done)return;
    if(s.pilot){s.pilot=false;s.rejoining=false;s.helm=0;
      if(s.rate>100)s.rate=20;
      message('手動　左右キーで舵・上下キーで機関　自動航行で航路に復帰');
    }else{rejoin(s,track);message('自動航行　基準線に復帰中');}
    setHelm();
  };
  $('power').oninput=()=>{delete s.hold;s.order=+$('power').value;setHelm();};
  $('turn').oninput=()=>{delete s.hold;s.helm=+$('turn').value;setHelm();};
  $('stopTrip').onclick=()=>{delete s.hold;s.order=0;setHelm();};
  $('midTrip').onclick=()=>{s.helm=0;setHelm();};
  $('mapLess').onclick=()=>{if(zoom===5)full=true;else zoom++;lastMap=0;};
  $('mapMore').onclick=()=>{if(!full)zoom=Math.max(0,zoom-1);full=false;lastMap=0;};
  $('mapAll').onclick=()=>{full=!full;lastMap=0;};
  $('viewTrip').onclick=()=>{const bridge=scene.view();put('dockCam','接続を見る');put('viewTrip',bridge?'船外':'船橋');$('tripWiper').hidden=!bridge;};
  $('tripWiper').onclick=()=>{put('tripWiper',scene.wiper()?'ワイパー 入':'ワイパー 切');};
  window.addEventListener('keydown',e=>{
    if(!s||$('ghostEnd').open||e.target?.matches('input,select')||e.target?.closest?.('.seaTune')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code))return;
    if((s.dock||secured(s))&&e.code!=='Space')return;
    if(e.code==='Space')$('expPause').click();
    else{
      const power=['ArrowUp','ArrowDown'].includes(e.code);
      if(!power&&s.pilot)$('pilotToggle').click();
      const control=$(power?'power':'turn');
      control.value=+control.value+(['ArrowRight','ArrowUp'].includes(e.code)?1:-1)*(power?.5:5);control.oninput();
    }
    e.preventDefault();e.stopPropagation();
  },{signal,capture:true});
}
