import {conditionControls} from './condition-controls.js';
import {approachPatrol} from './patrol-register.js';
import {sadoSite,sadoFits} from './sado-ports.js';
import {beachPart} from './transport-landing.js';
import {izuPort,izuFits,izuPreferred} from './izu-ports.js';
import {shodoStart,shodoStarts,shodoFits,shodoNote} from './shodo.js';
import {nagoyaAdvice} from './nagoya-bridge.js';
import {nagoyaStarts,nagoyaStart,nagoyaGuide,nagoyaFit} from './nagoya-berths.js';
import {callInfo,isCall} from './amami-calls.js';
import {mountAtlas,pickerRank} from './launch-atlas.js';
import {rulesButton} from './pilot-display.js';
import {thrusterControls} from './berth-panel.js';
import vesselSpecs from '../data/ships.json' with {type:'json'};
import {groupDeparture} from './passage-ocean.js';
import {ikiNight} from './offshore.js';
import {polarTimes,iceYear,syowaPart} from './syowa.js';
// Keep selection local until the user starts. A route change on the active
// bridge normally restarts the simulation, so no synthetic change events.
import {publicEdition} from './edition.js';
import {limitNote,restrictSelect,civilianOnly,cubaNotice,excluded,hiddenShip,syowaBlocked,foreign} from './passage-rules.js';
import {isIseFerry,iseStarts} from './ise-ferry.js';
import {isSakura,fitsSakura} from './sakura-route.js';
import {isTane,taneShip,fitsTane} from './tane-route.js';
import {isNahaEntry,isYamato,fitsYamato,yamatoNote} from './naha-approach.js';
import {regions,nagoyaDeparture} from './world.js';
import {portStart} from './ports.js';
import {nzHint} from './new-zealand.js';
import {viaAshibe} from './offshore.js';
import {allDockingStarts as dockingStarts} from './docking-starts.js';
import {dockingGear} from './docking-drive.js';
import {configure199,driveChoices199} from './ferry199-drive.js';
import {ulcvStart,ulcvGuide} from './ulcv.js';
import {fitsTatsumi,tatsumiPart,shibauraCue} from './tatsumi.js';
import {inletFits,inletPart} from './uraga-inlet.js';
import {ondoStarts} from './ondo.js';
import {kisarazuPart} from './kisarazu.js';
import {bisanStarts} from './bisan-ports.js';
import {bisanRoute} from './bisan-rules.js';
import {departureParts,departureInstant} from './departure-clock.js';
import {hasCalendarTraffic} from './traffic-calendar.js';
import {trafficOptions,offersTrafficScenes,validTrafficScene} from './departure-traffic.js';
export const launchParts=(items,route)=>[...items].filter(o=>!o.dataset.route||o.dataset.route===route);
// Port-specific ships are omitted entirely outside their own chart.
const extraShip=o=>o.dataset.extra!==undefined;
export const launchShips=(items,bonus,route)=>[...items].filter(o=>
  (bonus||!extraShip(o))&&(!o.dataset.route||(!route&&(o.value.startsWith('cutter')||vesselSpecs[o.value]?.cutter))||bonus&&o.dataset.route===route)&&
  !hiddenShip(route,o.value)).sort((a,b)=>pickerRank(a.value)-pickerRank(b.value));
export function createLaunch({start,continueSailing,english,preview,prepareDeparture,prepareArea,observe,resume,checkPassage}){
  const byId=id=>document.getElementById(id);
  // A local manoeuvring exercise, separate from the existing offshore route.
  const berthStart=new Option('日物岸壁側 → 全天候岸壁付近（概略・内航499型）',kisarazuPart);
  Object.assign(berthStart.dataset,{route:'bayKisarazu',ja:berthStart.textContent,en:'Kimitsu · covered berth (approx., 499 GT)'});
  berthStart.hidden=berthStart.disabled=true;
  const quayStart=new Option('千葉中央ふ頭・右舷接岸（内航499型）',127);
  Object.assign(quayStart.dataset,{route:'chiba',ja:quayStart.textContent,en:'Chiba Chuo · starboard berth (499 GT)'});
  quayStart.hidden=quayStart.disabled=true;
  const nagoya=new Option(nagoyaDeparture.ja,nagoyaDeparture.part);
  Object.assign(nagoya.dataset,{route:'irago',ja:nagoyaDeparture.ja,en:nagoyaDeparture.en});
  nagoya.hidden=nagoya.disabled=true;
  byId('westPart').append(berthStart,quayStart,nagoya);
  for(const [part,[ja,en]] of Object.entries(iseStarts)){
    const start=new Option(ja,part);
    Object.assign(start.dataset,{route:'irago',ja,en});
    start.hidden=start.disabled=true;
    byId('westPart').append(start);
  }
  for(const {mode,part,ja,en} of [...dockingStarts,...shodoStarts,...nagoyaStarts.map(n=>({...n,mode:'irago'}))]){
    const start=new Option(ja,part);
    Object.assign(start.dataset,{route:mode,ja,en});
    start.hidden=start.disabled=true;
    byId('westPart').append(start);
  }
  const coasterPart=()=>['126','127'].includes($('Part').value);
  const tr=(ja,en)=>english()?en:ja;
  const dialog=document.createElement('dialog');
  dialog.id='launchDialog';
  dialog.innerHTML=`
    <div class="launchHomeView">
      <a id="releaseLink" href="changelog.html" target="_blank" rel="noopener">
        <span id="launchVersion"></span><span id="launchUpdates"></span>
      </a>
      <div class="launchMast">
        <div class="launchKicker" id="launchKicker"></div>
        <h1 id="launchTitle"></h1>
        <div class="launchSub" id="launchSub"></div>
      </div>
      <form id="launchForm">
        <div class="launchSection">
          <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12"/><path d="M16 1v5m0 20v5M1 16h5m20 0h5M21 6 14 14 11 26 18 18Z"/><path fill="currentColor" d="M21 6 14 14 18 18Z"/></svg>
          <h2 id="launchSettings"></h2>
          <span></span>
          <button type="button" id="launchLanguage"></button>
        </div>
        <div class="launchVessel">
          <div class="launchGroup" id="launchDirect">
            <button type="button" id="launchInbound"></button>
            <button type="button" id="launchOutbound"></button>
          </div>
          <div id="launchAreaPicker" hidden>
            <button type="button" id="launchPrimaryBay"></button>
            <div class="launchGroup" id="launchAreas"></div>
          </div>
          <div id="launchWest">
            <label><span id="launchShipLabel"></span><select id="launchShip"></select></label>
            <label><span id="launchPartLabel"></span><select id="launchPart"></select></label>
          </div>
          <label id="launchDrive199Box" hidden><span id="launchDrive199Label"></span><select id="launchDrive199"></select></label>
          <label id="launchConvoy" hidden><span id="launchGroupLabel"></span><select id="launchGroupSpeed"></select></label>
          <div id="launchRestrictions" role="note" hidden></div>
          <div class="auditRoute"><div><label for="launchRoute" id="launchRouteLabel"></label><button type="button" id="launchAudit"></button></div><select id="launchRoute"></select></div>
        </div>
        <div class="launchSubmit">
          <button type="submit" class="launchPrimary" id="launchStart"><span></span>
            <svg viewBox="0 0 26 16" aria-hidden="true"><path d="M1 8h23L17 1m7 7-7 7"/></svg></button>
          <div id="launchCaution"></div>
        </div>
        <details id="launchTuning">
          <summary id="launchFine"></summary>
        <fieldset>
          <legend id="launchConditionsLegend"></legend>
          <div class="launchGroup" id="launchTimes">
            <button type="button" id="launchFixed"></button>
            <button type="button" id="launchNoon"></button>
            <button type="button" id="launchDusk"></button>
            <button type="button" id="launchNight"></button>
            <button type="button" id="launchCapture"></button>
          </div>
          <div id="launchClockBar">
            <input type="date" id="launchDate" value="2026-12-25" min="1900-01-01" max="2099-12-31" required>
            <output id="launchDay" for="launchDate"></output>
            <select id="launchHour"></select><span>:</span><select id="launchMinute"></select>
            <output id="launchTime" for="launchDate launchHour launchMinute"></output>
          </div>
          <label id="launchSky"><span id="launchSkyLabel"></span><select id="launchWeather">
            <option value="fair"></option><option value="auto" selected></option><option value="rain"></option><option value="fog"></option><option value="rough"></option>
          </select></label>
          <div id="launchConditions"></div>
          <label><span id="launchQualityLabel"></span><select id="launchQuality"></select></label>
          <label id="launchSceneBox" hidden><span id="launchSceneLabel"></span>
            <select id="launchScene" aria-describedby="launchHint"></select></label>
          <div id="launchToggles">
            <label><input id="launchCurrent" type="checkbox" checked><b id="launchCurrentLabel"></b></label>
            <label><input id="launchSound" type="checkbox" checked><b id="launchSoundLabel"></b></label>
            <label id="launchTrafficOption" hidden><input id="launchSimulated" type="checkbox"><b id="launchSimulatedLabel"></b></label>
            <button id="launchReading" type="button" aria-haspopup="dialog" aria-controls="readingDialog"></button>
          </div>
          <div id="launchHint" aria-live="polite"></div>
          <div id="launchTrafficGuide" hidden>
            <div><b id="launchGuideTitle"></b><a id="launchSources" href="https://github.com/uraga-sim-dev/uraga-simulator/blob/main/BISAN-FISHING.md" target="_blank" rel="noopener noreferrer"></a></div>
            <div id="launchFishHours"></div><div id="launchRush"></div>
          </div>
        </fieldset>
        </details>
        <div id="launchEdge">
          <button type="button" id="launchVessels"></button>
          <button type="button" id="launchOptions"></button>
          <button type="button" id="launchSaved"></button>
          <button type="button" id="launchEnglish"></button>
        </div>
        <div class="launchMore">
          <button id="launchEvent" type="button"><small></small><b></b></button>
          <button type="button" id="launchExtraTitle" aria-haspopup="dialog"></button>
          <button id="launchOil" type="button"><small></small><b></b></button>
          <button id="launchYanbu" type="button"><small></small><b></b></button>
        </div>
      </form>
    </div>
    <dialog id="launchExtras" aria-labelledby="launchExtraHead">
      <div class="launchExtraTop"><h2 id="launchExtraHead"></h2><button type="button" id="launchDismiss">×</button></div>
      <div class="launchChoices">
        <button type="button" id="launchMap"></button>
        <button type="button" id="launchBonus"></button>
        <button type="button" id="launchNorth"></button>
        <button type="button" id="launchWorld"></button>
      </div>
      <h3 id="launchExercises"></h3>
      <div class="launchChoices">
        <button type="button" id="launchRescue"></button>
        <button type="button" id="launchCutter"></button>
        <button type="button" id="launchPinnace"></button>
        <button type="button" id="launchTug"></button>
        <button type="button" id="launchFishing"></button>
        <button type="button" id="launchGhost"></button>
        <button type="button" id="launchBoat"></button>
        <button type="button" id="launchFlight"></button>
        <button type="button" id="launchPeriod"></button>
        <button type="button" id="launchY4"></button>
      </div>
      <h3 id="launchViewTitle"></h3>
      <div class="launchChoices">
        <button type="button" id="launchObserve"></button>
        <button type="button" id="launchCamera"></button>
      </div>
    </dialog>
    <div class="launchGoalView">
      <div class="launchKicker" id="launchArrived"></div>
      <h2 id="launchGoalTitle"></h2>
      <div class="launchDecision">
        <button type="button" class="launchPrimary" id="launchContinue"></button>
        <button type="button" id="launchHome"></button>
      </div>
    </div>`;
  document.body.append(dialog);
  const $=id=>byId('launch'+id);
  const tune=conditionControls($('Conditions'),{english,onChange:values=>{
    if(values.current!=null||values.set!=null)$('Current').checked=true;
    conditions(mode);
    check();
  }});
  function clearDrift(){
    const {current,set,...rest}=tune.get();
    tune.set(rest);
  }
  $('Current').addEventListener('change',()=>{if(!$('Current').checked)clearDrift();});
  const overrides=()=>$('Conditions').hidden?{}:tune.get();
  $('Quality').onchange=()=>{const field=byId('graphicsQuality');field.value=$('Quality').value;field.dispatchEvent(new Event('change'));};
  const set=(id,ja,en)=>{$(id).textContent=tr(ja,en);};
  const source=byId('situation');
  for(const [id,count,initial] of [['Hour',24,12],['Minute',60,0]]){
    for(let i=0;i<count;i++)$(id).add(new Option(String(i).padStart(2,'0'),i));
    $(id).value=initial;
  }
  const selected=(button,value)=>button.setAttribute('aria-pressed',String(value));
  const names={
    tokyo:['東京湾・追加船','Tokyo Bay · Extra ships'],kanmon:['関門海峡','Kanmon Strait'],
    kii:['紀伊水道・大阪湾・淡路島','Kii · Osaka · Awaji'],seto:['瀬戸内海','Seto Inland Sea'],
    ...Object.fromEntries(Object.entries(regions).filter(([,r])=>!r.pack&&!r.homePort&&(!r.port||r.domestic)).map(([id,r])=>[id,r.label])),
    homePorts:['日本の港・自由航行','Japanese ports'],
    ports:['海外の港・自由航行','Overseas ports']
  };
  function area(o){
    if(regions[o.value]?.homePort)return 'homePorts';
    if(regions[o.value]?.port&&!regions[o.value].domestic)return 'ports';
    if(Object.hasOwn(regions,o.value))return regions[o.value].pack??o.value;
    if(/^kanmon/i.test(o.value))return 'kanmon';
    const g=o.parentElement;
    if(g===source.options[0].parentElement||g.dataset.bay)return 'tokyo';
    if([...g.children].some(a=>a.value==='kiiOsaka'))return 'kii';
    return 'seto';
  }
  let region,mode,bonus=false,areaState='',selection=0;
  // Suggest a night crossing only for an untouched clock. Preserve manual
  // edits as the user tries the three start points or changes language.
  let beforeNight=null,dateEdited=false,timeEdited=false;
  function nightClock(){
    const ferry=$('Route').value==='ikiTsushima';
    const polar=$('Route').value==='syowa';
    if(!ferry&&!polar&&!beforeNight)return;
    beforeNight??=[$('Date').value,+$('Hour').value,+$('Minute').value];
    const [day,h,m]=polar?polarTimes[syowaPart(+$('Part').value)]:ferry?ikiNight[+$('Part').value]??ikiNight[0]:beforeNight;
    if(!dateEdited)$('Date').value=day;
    if(!timeEdited){$('Hour').value=h;$('Minute').value=m;}
    if(!ferry&&!polar)beforeNight=null;
  }
  const secondary=o=>vesselSpecs[o.value]?.cutter||o.value.startsWith("cutter")||!!(vesselSpecs[o.value]?.carrierPeriod||vesselSpecs[o.value]?.periodExtra)||/^(liner1912|escort197|escort248|escort150|escort161|escort133|opv90|transport80|transport120|lha257|escort190|usCarrier|carrier337|usCruiser|historic132|kurofune|historic263|destroyer129|destroyer118a|destroyer118b|tugPractice|anchorPractice|taura|yoshikura|pivot|harumi)/.test(o.value)||o.value.endsWith('-harumiRun');
  function section(extra){
    bonus=extra;
    set('Settings',extra?'出航準備':'浦賀水道・東京湾',extra?'Prepare to sail':'Uraga Channel · Tokyo Bay');
    $('AreaPicker').hidden=$('Areas').hidden=!extra;
    $('Extras').close();
    selected($('PrimaryBay'),!extra);selected($('Bonus'),extra);
    $('Start').firstElementChild.textContent=extra?tr('操船開始','Start sailing'):tr('浦賀水道をはじめる','Start Uraga Channel');
  }
  $('PrimaryBay').onclick=()=>{section(false);remembered.set('tokyo','cargo');choose('tokyo');};
  $('Bonus').onclick=()=>{
    setupScreen();section(true);
    if(region==='tokyo')remembered.set('tokyo','anchorPractice');
    choose(region);dialog.scrollTop=0;
  };
  function setupScreen(){
    dialog.classList.remove('directStart');
    dialog.scrollTop=0;
  }
  function directions(){
    const id=$('Route').value;
    const routes=[...$('Route').options].map(o=>o.value);
    const south=routes.find(x=>x==='south'||x.endsWith('-south'));
    const north=south==='south'?'north':south?.slice(0,-6);
    const pair=!bonus&&region==='tokyo'&&south&&routes.includes(north);
    $('Direct').hidden=!pair;
    if(!pair)return;
    for(const [key,route] of [['Inbound',north],['Outbound',south]]){
      selected($(key),id===route);
      $(key).onclick=()=>{
        $('Route').value=route;
        $('Route').dispatchEvent(new Event('change'));
      };
    }
  }

  const remembered=new Map();
  function options(el,items,value){
    el.replaceChildren(...items.map(o=>new Option((english()?o.dataset.en:o.dataset.ja)||o.textContent,o.value)));
    if(items.some(o=>o.value===value))el.value=value;
  }
  function instant(){
    return mode==='capture'?null:departureInstant($('Route').value,$('Date').value,+$('Hour').value,+$('Minute').value);
  }
  // Keep each choice through date, ship and language changes within this tab.
  // Entering Bisan must not switch Uraga away from AIS on the way back.
  const choices={bisan:true,other:false};
  const trafficGroup=id=>bisanRoute(id)?'bisan':'other';
  const simulatedFor=id=>hasCalendarTraffic(id)&&choices[trafficGroup(id)];
  const simulated=()=>!$('TrafficOption').hidden&&$('Simulated').checked;
  const selectedScene=()=>validTrafficScene($('Route').value,$('Scene').value)?$('Scene').value:'';
  function trafficGuide(id,live){
    const bisan=bisanRoute(id),akashi=['akashi','awaji'].includes(id);
    const supported=hasCalendarTraffic(id);
    $('SceneBox').hidden=!offersTrafficScenes(id);
    const group=Object.keys(trafficOptions(id)).join(' ')+english(),pick=$('Scene');
    if(pick.dataset.group!==group){
      const previous=pick.value;
      pick.dataset.group=group;
      pick.replaceChildren(new Option(tr('通常（AIS・日時別）','Normal · AIS or schedule'),''),
        ...Object.entries(trafficOptions(id)).map(([key,label])=>new Option(tr(...label),key)));
      if(validTrafficScene(id,previous))pick.value=previous;
    }
    if(pick.value==='dezu'&&($('Ship').value!=='oil499'||$('Part').value!=='127'))pick.value='';
    if(pick.value==='works'&&($('Ship').value!=='coastal499'||$('Part').value!=='127'))pick.value='';
    if(id==='chiba'){
      const start=$('Part').querySelector('option[value="127"]');
      if(start)start.textContent=pick.value==='dezu'?tr('出洲ふ頭・仮バース（推定）','Dezu · simulated berth'):tr(quayStart.dataset.ja,quayStart.dataset.en);
    }
    const scene=selectedScene();
    $('TrafficOption').hidden=!supported||live||!!scene||isIseFerry(id,+$('Part').value);
    $('Simulated').checked=!live&&simulatedFor(id);
    $('TrafficGuide').hidden=!!scene||!bonus||!(bisan||akashi||region==='tokyo'&&supported);
    $('Sources').hidden=!bisan;
    set('Sources','根拠資料：GitHub','Sources · GitHub');
    set('GuideTitle','混雑の目安（模擬・推定）','Traffic patterns · simulated estimates');
    if(bisan){
      set('FishHours','春の朝はイカナゴ込網。4〜11月は北航路西口などで流刺し網（長い場合は18時〜日の出）。',
        'Spring mornings · set nets. Apr–Nov · drift nets near the western exit of the North Route, sometimes 18:00–sunrise.');
      set('Rush','平日5時台・17時台は商船、夏の土日12〜16時は小型船。',
        'Fishing at dawn · weekday rush · summer weekends 12–16 small craft');
    }else{
      if(akashi)set('FishHours','明石海峡　東航 4〜7時 ／ 西航 12〜19時','Akashi · east 04–07 · west 12–19');
      else set('FishHours','浦賀水道　北航 5〜6時 ／ 南航 17〜18時','Uraga · north 05–06 · south 17–18');
      set('Rush','夜明け〜正午は漁船、夏の土日12〜16時は小型船','Fishing dawn–noon · small craft on summer weekends 12–16');
    }
  }
  function conditions(next){
    mode=next;
    const id=$('Route').value,live=mode==='capture';
    if(id==='bisan'||id==='hiroshima'){
      const sd=shodoStart(id,$('Part').value),option=$('Route').selectedOptions[0];
      if(option){
        option.dataset.localTitle??=option.textContent;
        option.textContent=sd?tr(sd.ja,sd.en):option.dataset.localTitle;
      }
    }
    if(id==='bayTokyo'){
      const row=$('Route').selectedOptions[0];
      row.dataset.tokyoTitle??=row.textContent;
      row.textContent=+$('Part').value===150?tr('芝浦 S2・S3 → 辰巳（青海回り）','Shibaura S2/S3 → Tatsumi via Aomi'):row.dataset.tokyoTitle;
    }
    if(id==='irago'){
      const part=+$('Part').value;
      const berth=nagoyaStart(id,part);
      $('Route').selectedOptions[0].textContent=berth?tr(berth.ja,berth.en):tr(...(iseStarts[part]??regions.irago.route));
    }
    if(id==='ryukyu'){
      const row=$('Route').selectedOptions[0],part=+$('Part').value;
      row.textContent=isTane(id,part)||isSakura(id,part)||isNahaEntry(id,part)||isCall(id,part)?tr(...regions.ryukyu.starts[part]):tr(...regions.ryukyu.route);
    }
    if(live){
      const now=departureParts(id,Date.now());
      $('Date').value=now.date;$('Hour').value=now.hour;$('Minute').value=now.minute;
    }
    const hour=+$('Hour').value,minute=+$('Minute').value,at=instant();
    for(const [key,h] of [['Fixed',8],['Noon',12],['Dusk',16],['Night',20]])selected($(key),!live&&!minute&&hour===h);
    const day=new Date($('Date').value+'T00:00Z').getUTCDay();
    $('Day').textContent=tr('日月火水木金土'.split(''),['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])[day]??'';
    $('Day').classList.toggle('weekend',day===0||day===6);
    const zone=regions[id]?.tz??'Asia/Tokyo';
    $('Time').textContent=zone==='UTC'?'UTC':zone==='Asia/Tokyo'?'JST':tr('現地','Local');
    $('Time').title=zone;
    const convoy=id==='aden'&&+$('Part').value<2;
    $('Hour').disabled=$('Minute').disabled=convoy;
    trafficGuide(id,live);
    if(!live&&(!Number.isFinite(at)||!$('Date').validity.valid)){
      set('Hint','有効な現地の日付・時刻を指定してください。','Choose a valid date and local time.');
      return;
    }
    const selectedShip=$('Ship').value;
    set('Sub',...(!selectedShip||selectedShip==='container'
      ?['操船シミュレーター','Ship Simulator']
      :['背景はコンテナ船200m級','Cover · 200 m container']));
    preview?.(at,$('Weather').value,overrides());
    selected($('Capture'),mode==='capture');
    if(regions[$('Route').value]?.long){
      $('Hint').textContent=tr('架空交通・参考線は推定です。','Synthetic traffic · estimated routes.');
      if(id==='syowa'){
        const {year,recorded,ramTotal}=iceYear(new Date(at??Date.now()).getUTCFullYear());
        set('Hint',year+'年の再現 · 自船のみ。ラミング '+ramTotal+'回（'+(recorded?'往路実績':'推定')+'）。年で氷況を変更。厚い氷では200〜300m後退して助走。',
          year+' reconstruction · own ship only. '+ramTotal+' rams ('+(recorded?'recorded':'estimated')+'). Ice varies by year. Back off 200–300 m in heavy ice.');
      }
      if(id==='ikiTsushima'){
        if(viaAshibe(+$('Part').value))set('Hint','博多（那の津）→ 芦辺 → 厳原。旧航路の模擬便。船型・経路・時刻は推定。121 m級は芦辺着岸不可。','Hakata → Ashibe → Izuhara · former service. Estimated ship, course and times. 121 m class cannot berth at Ashibe.');
        else set('Hint','博多 → 郷ノ浦新港 → 厳原。2027年1月2日からの変更案内に基づく模擬便。入港時刻・経路は推定。','Hakata → Gonoura → Izuhara · change announced for 2 Jan 2027. Estimated route and times.');
      }
      if(isTane(id,+$('Part').value))set('Hint','鹿児島と種子島・屋久島を結ぶ模擬便。経路、岸壁位置、操船性能は推定。水深未確認。','Simulated island services. Estimated track, berth and handling. Depths unverified.');
      else if(isSakura(id,+$('Part').value))set('Hint','桜島フェリーの短い推定経路。両港とも可動橋の約160 m沖が目標。鹿児島本港発の79 m級は仮想岸壁まで自動接岸の試作あり。','Estimated track to 160 m off each ramp. Auto berth trial at a simulated quay for the 79 m ferry from Kagoshima.');
      else if(shodoStart(id,$('Part').value))$('Hint').textContent=shodoNote(shodoStart(id,$('Part').value),english());
      else if(isCall(id,+$('Part').value))set('Hint',...callInfo[+$('Part').value-227]);
      else if(isYamato(id,+$('Part').value))set('Hint',...yamatoNote);
      else if(isNahaEntry(id,+$('Part').value))set('Hint','那覇水路は屈曲・狭水路。信号は模擬。実航海には使えません。','Narrow, curved channel. Simulated signals. Not for navigation.');
      else if(id==='ryukyu')set('Hint','7港を結ぶ推定経路。港内は手動操船。岸壁近くの目標点で次の区間を表示します。','Estimated track between seven ports. Steer manually in port. The next leg appears near each berth.');
      if($('Route').value==='aden'){
        const speed=$('GroupSpeed').value||'12',part=+$('Part').value;
        set('GroupLabel','船団速力・集合時刻','Convoy speed · meeting time');
        $('GroupSpeed').replaceChildren(...[10,12,14,16,18].map(k=>{
          const t=groupDeparture(part,k),stamp=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')+' UTC';
          if(part<2&&k===+speed){
            $('Hour').value=Math.floor(t/60);$('Minute').value=t%60;
          }
          return new Option(k+' kt'+(part>=2?'':' · '+stamp),k);
        }));
        $('GroupSpeed').value=speed;
      }
      return;
    }
    $('Hint').textContent=isIseFerry(id,+$('Part').value)?tr('鳥羽〜伊良湖・公称23.2 km、55分。沖から沖への推定経路。大型船は架空交通です。','Toba–Irago service · 23.2 km, 55 min. Estimated offshore track with simulated traffic.'):
      selectedScene()==='works'?tr('千葉中央ふ頭の模擬工事。黄標内へ進入せず移動中の浚渫船に注意。実際の工事情報ではありません。','Simulated works off Chiba Chuo. Stay clear of yellow marks and the moving dredger. No live work notices.'):
      selectedScene()?tr('出航時の模擬配置です。実際のAISは使いません。採点はありません。','Simulated starting traffic · no AIS or scoring.'):
      simulated()?tr('指定日時に応じた架空交通です。実際のAISは使いません。','Simulated fleet for this date and time. No live AIS.'):
      bisanRoute(id)?tr('初回取得のAIS船位を使います。小型船の一部は模擬です。','Initial AIS positions. Some small boats may be simulated.'):
      tr('AISは初回取得の船位です。履歴は出航後「過去を指定」。','Initial AIS snapshot. For history, select Past time after departure.');
  }
  function check(){
    const id=$('Route').value;
    $('Weather').options[1].textContent=id==='syowa'?tr('基地付近に昭和基地の予報を反映','Station forecast near Syowa'):tr('出航時の気象・海況','Weather & sea at departure');
    const at=instant(),invalid=at!==null&&(!Number.isFinite(at)||!$('Date').validity.valid);
    const needsIcebreaker=id==='syowa'&&!!excluded(id,$('Ship').value);
    const result=invalid||needsIcebreaker?null:checkPassage?.(id,$('Ship').value,at,$('Weather').value,+$('Part').value);
    rulesButton($('Audit'),id,english(),()=>result);
    const atTatsumi=id==='bayTokyo'&&tatsumiPart($('Part').value);
    const inlet=id==='bayTokyo'&&inletPart($('Part').value);
    const heavy=id==='bayTokyo'&&ulcvStart($('Part').value);
    const sakura=isSakura(id,+$('Part').value);
    const ise=isIseFerry(id,+$('Part').value);
    const tane=isTane(id,+$('Part').value);
    const berthStart=nagoyaStart(id,+$('Part').value);
    const noFit=berthStart&&!nagoyaFit(berthStart,vesselSpecs[$('Ship').value]);
    const sd=shodoStart(id,$('Part').value);
    const yamato=isYamato(id,+$('Part').value);
    const izu=izuPort(id,$('Part').value);
    const oversize=id==='izuRun'&&+$('Part').value===beachPart&&$('Ship').value!=='transport80'||!sadoFits(sadoSite(id,$('Part').value),vesselSpecs[$('Ship').value])||!izuFits(izu,vesselSpecs[$('Ship').value])||yamato&&!fitsYamato(vesselSpecs[$('Ship').value])||!shodoFits(sd,$('Ship').value)||noFit||tane&&!fitsTane(vesselSpecs[$('Ship').value],+$('Part').value)||ise&&$('Ship').value!=='ferry73'&&!vesselSpecs[$('Ship').value]?.patrol||sakura&&!fitsSakura(vesselSpecs[$('Ship').value])||inlet&&!inletFits(vesselSpecs[$('Ship').value])||!!heavy&&$('Ship').value!=='container400'||atTatsumi&&!fitsTatsumi(vesselSpecs[$('Ship').value]);
    const box=$('Restrictions'),button=$('Start'),blocked=invalid||oversize||!!result?.blocked||
      (region!=='tokyo'&&(!$('Ship').value||!!excluded(id,$('Ship').value)));
    const gear=thrusterControls(vesselSpecs[$('Ship').value],tr);
    const docking=gear&&gear+tr('（岸壁付近・4 kt未満）',' (near a quay, below 4 kt)');
    const berthNote=berthStart?.face?(['2','3'].includes(berthStart.key)?nagoyaAdvice(vesselSpecs[$('Ship').value],'central',tr):tr('参考寸法。水深と運用は未確認。','Reference dimensions. Depth and service unconfirmed.')):ise?tr('航路を横断するときは航路船を避け、直角に近い角度で速やかに。対水12 kt制限は横断時を除く。港内水深未確認。','Give way to through traffic. Cross promptly, near right angles. 12 kt STW except when crossing. Port depths unverified.'):id==='irago'?
      tr('伊良湖水道航路は横断時を除き対水12 kt以下。伊勢湾第4〜6号は左舷側（500総トン以上への航行指導）。名古屋港の経路は推定。','Irago 12 kt STW except crossing. JCG guidance for 500+ GT · leave Ise Nos. 4–6 to port. Simulated Nagoya approach.')+
      (vesselSpecs[$('Ship').value]?.draft>=10?tr(' 喫水に注意。北航路の公表水深は10〜12 m。船底余裕は未確認。',' Check draft. North Channel published depth 10–12 m. Clearance unknown.'):''):id==='bayKisarazu'&&+$('Part').value===kisarazuPart?
      tr('県資料の西岸壁7〜12号は水深11 m。奥の現況水深は未確認。','West 7–12 published depth 11 m. Inner depth unknown.'):id==='chiba'&&+$('Part').value===127?
      selectedScene()==='dezu'?tr('出洲西岸へ右舷付け。A〜C岸壁の公称水深7.5 m。仮バース位置は推定、実際の使用可否は未確認。','Berth starboard side to at Dezu. A–C design depth 7.5 m. Simulated berth, use unverified.'):
      tr('県公表の所定水深はA〜Eが10 m、F〜Hが12 m。接岸位置は推定。','Published design depths A–E 10 m, F–H 12 m. Berth location estimated.'):'';
    const exercise=dockingStarts.some(x=>x.mode===id&&x.part===+$('Part').value);
    $('Drive199Box').hidden=$('Ship').value!=='ferry199';
    const rig=dockingGear(configure199(vesselSpecs[$('Ship').value],$('Drive199').value)),type=rig?.kind;
    const jets=rig?.bow?(rig.stern?tr('船首船尾スラスター','bow and stern thrusters'):tr('船首スラスター','bow thruster')):
      rig?.stern?tr('船尾スラスター','stern thruster'):tr('スラスターなし','no thrusters');
    const patrol=vesselSpecs[$('Ship').value]?.patrol;
    const fit=vesselSpecs[$('Ship').value];
    const drive=fit?.guardType?tr(...fit.driveLabel)+(fit.bowJet?tr('・船首スラスター（推定含む）',' · bow thruster (est.)'):''):type&&({twin:tr(patrol?'2軸 ':'2軸2舵 ','Twin screw ')+rig.pitch+' · '+jets,
      jet:tr('双ウォータージェット・船首スラスター','Twin waterjets · bow thruster'),
      electric:tr('電気推進・双ポッド・船首スラスター','Twin electric pods · bow thruster'),
      singleDual:tr('単軸・船首船尾スラスター','Single screw · bow and stern thrusters'),
      pod:tr('主軸・CRPポッド・船首スラスター','Main · CRP pod · bow thruster'),single:tr('単軸・船首スラスター','Single screw · bow thruster')})[type];
    const guidance=izu?(izu.key==='aoga'?tr('三宝港・小型船専用。模擬係留、港内水深未確認。','Sanpo · small boats only. Estimated berth, depth unverified.'):tr('手動で入港・横付け。進入線と係留位置は推定、水深未確認。','Manual approach. Simulated track and berth. Depth unverified.')):yamato?tr('倭口は内航499総トン型・73m級カーフェリー・全長73m以下かつ喫水5m未満の巡視船艇用。浅礁注意。実管制なし。','Yamatokuchi · 499 GT coasters, 73 m car ferry, patrol craft up to 73 m with draft under 5 m. Reefs. No live control.'):sd?shodoNote(sd,english()):berthStart?(noFit?tr('模擬岸壁に対し全長または喫水が過大。別の船を選択。','Too long or too deep for the exercise. Choose another ship.'):nagoyaGuide(berthStart,english())):isCall(id,+$('Part').value)?tr(...callInfo[+$('Part').value-227]):isNahaEntry(id,+$('Part').value)?tr('防波堤外側から干ノ瀬と浅ノ瀬の間を通り、那覇ふ頭へ。管制は模擬、水深未確認。','Outside the breakwaters, through Tokuchi to Naha Wharf. Simulated control, depth unverified.'):tane&&patrol?tr('巡視船艇の操船。模擬航路・水深未確認。','Patrol vessel · simulated track, depths unknown.'):tane?(taneShip(+$('Part').value)==='jetfoil30'?
      tr('ジェットフォイル30m級。対水15 ktから浮上、25 ktで離水、35 ktで翼走。港内は艇走。','30 m hydrofoil. Lift at 15 kt STW, hull clear at 25 kt, foilborne at 35 kt. Hullborne in port.'):
      tr('貨物フェリー121m級。低速で船首スラスターを使えます。','121 m cargo ferry. Bow thruster available at low speed.')):
      ise&&oversize?tr('73m級カーフェリーまたは巡視船艇を選択してください。','Choose the 73 m car ferry or a patrol vessel.'):sakura?tr('桜島の模擬経路は全長175 m以下。防波堤の開口部に注意。水深未確認。','Simulated crossing · LOA ≤175 m. Watch the breakwater openings. Depth unverified.'):inlet?tr('浦賀港は小型船専用（模擬、全長30 m・喫水2.5 m以下）。渡船に注意。水深未確認。','Uraga Harbour · simulated approach, LOA ≤30 m, draft ≤2.5 m. Watch for the ferry. Depth unverified.'):
      heavy?(oversize?tr('400m級コンテナ船を選んでください。','Select the 24,000 TEU ship.'):ulcvGuide(heavy,english())):atTatsumi?(oversize?tr('辰巳の接岸体験は全長80 m以下・喫水5 m未満の船を選択してください。','For this exercise select a ship up to 80 m with draft under 5 m.'):
      +$('Part').value===150?shibauraCue(vesselSpecs[$('Ship').value],tr):
      tr('青い上屋が目印。岸壁の公表水深は5 m。接岸位置・水深の適用範囲は推定。','Look for the blue shed. Published quay depth 5 m. Berth position and depth coverage estimated.')):
      exercise?tr('開始位置は模擬。水深・受入可否は未確認。','Simulated start. Depth and berth suitability unverified.'):'';
    box.textContent=[fit?.speedNote&&tr(...fit.speedNote),patrol&&tr('操船のみ・接触前に一時停止。ゴースト共有は対象外です。','Helm only · pauses before contact. Ghost sharing is unavailable.'),
      box.dataset.note,result?.message,berthNote,guidance,docking,
      $('Ship').value==='escort150'&&tr('操船性能・外観は推定。装備は外観のみ。','Handling and appearance estimated. Equipment is visual only.'),
      $('Ship').value==='carrier337'&&tr('全長337.1088 m。操船性能は推定。国内のみ。','LOA 337.1088 m. Estimated handling. Japan only.'),
      $('Ship').value==='lha257'&&tr('全長257.2512 m。操船性能は推定。国内のみ。','LOA 257.2512 m. Estimated handling. Japan only.'),
      vesselSpecs[$('Ship').value]?.transport&&tr('全長は公表概数。操船性能は推定。国内のみ。','Approximate LOA. Estimated handling. Japan only.'),
      $('Ship').value==='opv90'&&tr('全長90.5 m。操船性能は推定。国内のみ。','LOA 90.5 m. Estimated handling. Japan only.'),
      (vesselSpecs[$('Ship').value]?.carrierPeriod||vesselSpecs[$('Ship').value]?.periodExtra)&&tr('歴史模型。諸元は参考値、操船性能は推定。国内のみ。','Period model. Reference dimensions, estimated handling. Japan only.'),
      drive&&tr('離着岸（6 kt以下・推定）','Dock (≤6 kt, estimated) ')+drive].filter(Boolean).join('　');
    box.hidden=!box.textContent;
    $('Form').classList.toggle('hasPassageNote',!!result?.message||bonus||!!patrol);
    box.setAttribute('aria-live','polite');
    button.disabled=areaState==='loading'||areaState!=='error'&&blocked;
    directions();
    button.toggleAttribute('data-blocked',blocked);
    if(!areaState)button.firstElementChild.textContent=needsIcebreaker?syowaBlocked(english()):blocked?tr('出航不可・船や条件を変更','Change vessel or conditions'):
      bonus?tr('操船開始','Start sailing'):tr('浦賀水道をはじめる','Start Uraga Channel');
    return blocked;
  }
  function parts(){
    const id=$('Route').value;
    $('Current').parentNode.hidden=id==='ondoKure'||id==='syowa';
    $('Conditions').hidden=id==='syowa';
    const choices=launchParts(byId('westPart').options,id);
    if(id==='ikiTsushima')choices.sort((a,b)=>Number(viaAshibe(+b.value))-Number(viaAshibe(+a.value)));
    options($('Part'),choices,id==='ikiTsushima'?'144':'0');
    nightClock();
    const starts=id==='ondoKure'?ondoStarts:regions[id]?.starts??bisanStarts[id];
    if(starts)for(const o of $('Part').options)if(starts[+o.value])o.textContent=tr(...starts[+o.value]);
    if(regions[id]?.port){
      for(const o of $('Part').options)if(+o.value<3)o.textContent=portStart(id,+o.value,english());
    }
    if(region!=='tokyo'){
      const previous=$('Ship').value;
      populateShips(previous,id);
      restrictSelect($('Ship'),id,english());
      if(id==='ikiTsushima')$('Ship').value=viaAshibe(+$('Part').value)?'ropax':'cargoFerry121';
      if(id==='ryukyu')$('Ship').value='ferry145';
      // Do not silently exchange the selected vessel on entering the polar course.
      if(id==='syowa'&&excluded(id,previous)){
        const prompt=new Option(tr('砕氷船を選んでください','Select an icebreaker'),'');
        prompt.disabled=true;
        $('Ship').prepend(prompt);
        $('Ship').value='';
      }
      if($('Ship').value==='container'){
        if(id==='irago'&&vesselSpecs.pctc)$('Ship').value='pctc';
        if(id==='aomori'||id==='hakodate')$('Ship').value='ferry144';
        if(id==='maizuruEast')$('Ship').value='ferry224';
        if(['okayama','uno','takamatsu'].includes(id))$('Ship').value='ropax';
      }
      // The standard 13 m laden container ship is too deep for this approach.
      if(['cairns','honiara','auckland','wellington'].includes(id)&&$('Ship').value==='container')$('Ship').value='ropax';
    }
    const notice=cubaNotice(id,english());
    const note=[limitNote(id,english()),notice?.ships,regions[id]?.nz&&tr(...nzHint)].filter(Boolean).join('　');
    $('Convoy').hidden=id!=='aden';
    const warning=['iwoto','minamitori'].includes(id)?tr('一般の立ち入りは制限されています。沖合までのコースです。','Restricted access · offshore only.'):['hormuz','blacksea','blackFree','redSea','aden'].includes(id)?tr('シミュレーターであり、実航海には使用不可。現実の情勢を反映していません。','Simulation only. Not for navigation. Current events are not modelled.'):'';
    const cuba=notice?notice.cargo+tr('（31 CFR §515.207、例外 §515.550）',' (31 CFR §515.207, exceptions §515.550)')+
      (id==='cubaLoop'?'':tr('経路・海流は推定です。',' Route and current estimated.')):'';
    const island=id==='cubaLoop'?tr('高速航行は開始地点で「沖合一周」を選択。外洋では航路追従で1000倍・2000倍、陸岸や他船に近づくと自動で倍率が下がります。礁は概略、浅瀬・コースは推定です。','Select an offshore loop for 1000× or 2000× track pilot. Time scale drops near land or traffic. Reefs approximate, shoals and tracks estimated.'):'';
    const polar=id==='syowa'?tr('推定航路を自動航行。舵・機関の操作で手動に切替。豪州から約21日間を最大2,000倍で再生。氷厚・水深・操船性能は推定。法規未確認。','Estimated auto track. Use the helm or engine for manual control. About 21 days from Australia at up to 2,000×. Ice, depths and handling estimated. Rules unverified.'):'';
    $('Restrictions').dataset.note=[note,polar,warning,cuba,island].filter(Boolean).join('　');
    check();
  }
  function readingSelection(){
    const route=$('Route').value,ship=$('Ship').value,part=+$('Part').value,hour=+$('Hour').value;
    return {route,region,ship,length:vesselSpecs[ship]?.length??0,en:english(),
      ise:isIseFerry(route,part),naha:isNahaEntry(route,part),
      night:hour<6||hour>=18,weather:$('Weather').value,foreign:foreign(route)};
  }
  $('Reading').onclick=()=>window.uragaReading?.open(readingSelection());
  function loadSelection(){
    const revision=++selection;
    const task=prepareArea($('Route').value);
    window.uragaReading?.chart(task,readingSelection);
    const button=$('Start'),label=button.firstElementChild;
    function status(state){
      if(revision!==selection)return;
      areaState=state;
      button.disabled=state==='loading';
      button.setAttribute('aria-busy',String(button.disabled));
      label.textContent=button.disabled?tr('海域を読み込み中…','Loading chart…'):
        state==='error'?tr('海域を再読み込み','Retry chart download'):
        bonus?tr('操船開始','Start sailing'):tr('浦賀水道をはじめる','Start Uraga Channel');
      if(state==='error')$('Tuning').open=true;
      if(state==='error')set('Hint',navigator.onLine?'海域を読み込めません。再試行するか別の海域を選んでください。':'オフラインのため地図を読み込めません。ここで接続を待って再読み込みするか、スタート画面に戻ってください。','Chart unavailable. Wait here and retry, or return to start.');
    }
    status(task?'loading':'');
    check();
    if(task)task.then(()=>status(''),()=>status('error')).then(()=>{if(revision===selection)check();});
  }
  function routes(key){
    const list=[...source.options].filter(o=>area(o)===region&&(region!=='tokyo'||o.dataset.ship===key&&(bonus||!secondary(o))));
    const items=list.map(o=>{
      const d=o.dataset;
      if(region!=='tokyo')return o;
      const name=english()?d.labelEn??(d.en||o.textContent).split(' · ').slice(1).join(' · '):d.label??(d.ja||o.textContent).split('　').at(-1);
      return new Option(name||o.textContent,o.value);
    });
    options($('Route'),items,remembered.get(region));
    parts();
    if(bonus&&region==='tokyo'){
      const added=items.filter(o=>secondary(o));
      if(added.length){
        const group=document.createElement('optgroup');group.label=tr('おまけ','Extras');
        for(const o of added)group.append([...$('Route').options].find(row=>row.value===o.value));
        $('Route').prepend(group);
        $('Route').value=added.find(o=>o.value===remembered.get(region))?.value??added[0].value;
        check();
      }
    }
  }
  function populateShips(id,route){
    const ship=launchShips(byId('westShip').options,bonus,route);
    options($('Ship'),ship,id);
    if(bonus&&!civilianOnly(route)){
      const group=document.createElement('optgroup');group.label=tr('おまけ・歴史船／大型艦','Extras · Historic and large ships');
      for(const [i,o] of [...$('Ship').options].entries())if(extraShip(ship[i]))group.append(o);
      $('Ship').append(group);if(ship.some(o=>o.value===id))$('Ship').value=id;
    }
  }
  function choose(next){
    region=next;
    for(const b of $('Areas').children)selected(b,b.dataset.area===next);
    const west=region!=='tokyo';
    $('Part').parentNode.hidden=!west;
    $('West').style.gridTemplateColumns=west?'':'1fr';
    set('RouteLabel',(region==='ports'||region==='homePorts')?'港を選ぶ':'航行コース',(region==='ports'||region==='homePorts')?'Port':'Route');
    if(!west){
      const last=[...source.options].find(o=>o.value===remembered.get(region));
      populateShips(last?.dataset.ship??'container');
    }
    routes($('Ship').value);
    conditions(mode);
    loadSelection();
  }
  function show(goal){
    dialog.classList.toggle('launchAtGoal',goal);
    dialog.setAttribute('aria-labelledby',goal?'launchGoalTitle':'launchTitle');
    document.body.classList.add('launching');
    document.body.classList.toggle('launchSetup',!goal);
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    (goal?$('Continue'):$('Start')).focus({preventScroll:true});
  }
  function close(){
    window.uragaReading?.finish();
    dialog.close();
    document.body.classList.remove('launching','launchSetup');
  }
  function home(resetAtlas=true){
    dialog.classList.add('directStart');
    $('Version').textContent=byId('homePort').dataset.version;
    set('Updates','更新履歴','Updates');
    set('Kicker','URAGA CHANNEL','SHIP SIMULATOR');
    set('Title','浦賀水道','Uraga Channel');
    set('Sub','操船シミュレーター','Ship Simulator');
    set('Settings','浦賀水道・東京湾','Uraga Channel · Tokyo Bay');
    set('Language','EN','JA');
    set('Observe','世界マップ・AIS鑑賞','World map and AIS');
    set('World','世界航行','World sailing');
    set('North','遠洋・北極海','Ocean routes');
    $('Language').hidden=!byId('language');
    $('Tuning').open=false;
    set('Inbound','南口から北上','South entrance · Northbound');
    set('English','EN','JA');
    $('English').title=tr('English','Japanese');
    set('Vessels','船の変更','Change vessel');
    set('Options','時刻・気象・画質','Time, weather & graphics');
    set('Map','地図から探す','Browse map');
    set('ExtraHead','おまけ','Extras');
    set('Exercises','体験・訓練','Activities');
    $('Dismiss').ariaLabel=tr('閉じる','Close');
    set('Outbound','北口から南下','North entrance · Southbound');
    set('Fine','時刻・天候・画質・音を調整','Time, weather, graphics and sound');
    $('Event').firstElementChild.textContent=tr('特別編：','Special · ');
    $('Event').lastElementChild.textContent=tr('幕末航路 1860','1860 Voyage');
    $('Oil').firstElementChild.textContent=tr('タンカー・サウジ東岸発','Tanker · East coast');
    $('Oil').lastElementChild.textContent=tr('ホルムズから日本へ','Hormuz to Japan');
    $('Yanbu').firstElementChild.textContent=tr('タンカー・サウジ西岸発','Tanker · West coast');
    $('Yanbu').lastElementChild.textContent=tr('紅海から日本へ','Red Sea to Japan');
    $('Yanbu').title=tr('ヤンブーで積み込み、紅海・アデン湾を通って日本へ','Load in Yanbu and sail to Japan via the Red Sea and Gulf of Aden');
    $('Oil').title=tr('ラス・タヌラの積み込み桟橋から出航','Start at the loading jetty in Ras Tanura');
    set('ExtraTitle','おまけ','Extras');
    set('ViewTitle','見るだけモード','Watch');
    set('Saved','セーブ・再開','Saves');
    set('Rescue','溺者救助','Man overboard');
    set('Cutter','カッター','Rowing cutter');
    set('Pinnace','ピンネス・4枚帆','Pinnace · Four sails');
    set('Tug','曳船を操船','Drive a tug');
    set('Y4','横須賀 Y-4','Yokosuka Y-4');
    set('Period','歴史船','Historic ships');
    set('Boat','搭載艇','Ship’s boat');
    set('Flight','艦載ヘリ','Shipborne helicopter');
    set('Fishing','漁業','Fishing');
    set('Ghost','ゴースト・共有','Ghosts and sharing');
    set('Camera','海のライブカメラ','Harbour webcams');
    set('PrimaryBay','← 浦賀水道・東京湾に戻る','← Back to Uraga');
    for(const group of source.querySelectorAll('optgroup')){
      const areaName=area(group.firstElementChild);
      if(regions[areaName]){group.label=regions[areaName].domestic?tr('おまけ・日本の水道と港','Extras · Japanese waters'):tr('おまけ・世界の水路','Extras · World waterways');continue;}
      group.label=group.dataset.bay?tr('おまけ・東京湾／追加船','Extras · Tokyo Bay / Ships'):areaName==='tokyo'?tr('浦賀水道','Uraga Channel'):tr('おまけ・','Extras · ')+(areaName==='kii'?tr('紀伊水道・大阪湾・淡路島','Kii / Osaka / Awaji'):tr('瀬戸内海・関門海峡','Seto Inland Sea / Kanmon'));
    }
    set('Bonus','国内外の海域・船','More areas and ships');
    set('ShipLabel','自船','Your vessel');
    set('Drive199Label','推進方式（模擬）','Drive (simulated)');
    const prevDrive=$('Drive199').value;
    $('Drive199').replaceChildren(...Object.entries(driveChoices199).map(([key,labels])=>new Option(tr(...labels),key)));
    $('Drive199').value=prevDrive||'twin';
    set('PartLabel','開始地点','Starting point');
    set('ConditionsLegend','開始条件','Conditions');
    set('Fixed','朝 8 時','08:00');
    set('Noon','昼 12 時','12:00');
    set('Dusk','夕 4 時','16:00');
    set('Night','夜 8 時','20:00');
    set('SkyLabel','天候','Weather');tune.language();
    const skies=[['晴れ・微風','Clear · light breeze'],['出航時の気象・海況','Weather & sea at departure'],['雨','Rain'],['霧','Fog'],['荒天','Rough seas']];
    [...$('Weather').options].forEach((o,i)=>o.textContent=tr(...skies[i]));
    set('CurrentLabel','潮流を適用','Current drift');
    set('SimulatedLabel','日時別の模擬交通','Simulated traffic');
    set('QualityLabel','画質','Graphics');
    set('Reading','航法カード','Navigation cards');
    $('Quality').replaceChildren(...[['auto','自動','Auto'],['high','高','High'],['medium','中','Medium'],['light','低','Low']].map(([key,ja,en])=>new Option(tr(ja,en),key)));
    $('Quality').value=byId('graphicsQuality').value;
    set('SceneLabel','交通の場面','Traffic scene');
    $('Scene').dataset.group='';
    $('Date').ariaLabel=tr('出航日','Departure date');
    $('Hour').ariaLabel=tr('出航時刻・時','Hour');
    $('Minute').ariaLabel=tr('出航時刻・分','Minute');
    set('Capture','実時間取得','Capture now');
    set('SoundLabel','環境音','Ambient sound');
    set('Caution','α版　推定値を含みます　実航海には使用不可','Alpha · Includes estimates · Not for navigation');
    $('Start').firstElementChild.textContent=tr('操船開始','Start sailing');
    const current=source.selectedOptions[0]||source.options[0];
    remembered.set(area(current),current.value);
    $('Areas').replaceChildren();
    for(const [id,label] of Object.entries(names)){
      if(![...source.options].some(o=>area(o)===id))continue;
      const b=document.createElement('button');
      b.type='button';b.dataset.area=id;b.textContent=id==='ryukyu'?tr('鹿児島・種子島・屋久島・奄美・沖縄','Kagoshima / Tanegashima / Yakushima / Amami / Okinawa'):tr(...label);
      b.onclick=()=>{if(id!==region)choose(id);};
      $('Areas').append(b);
    }
    section(false);remembered.set('tokyo','cargo');mode='fixed';choose('tokyo');show(false);
    if(resetAtlas===false)atlas.open(false);
    else atlas.hide();
    front.textContent=tr('← 最初に戻る','← Start screen');
    byId('atlasBack').textContent=tr('地図から選ぶ','Choose on map');
  }
  function goal(title){
    atlas.hide();
    set('Arrived','目的地に到達しました','Destination reached');
    $('GoalTitle').textContent=title;
    set('Continue','このまま操船する','Continue sailing');
    set('Home','スタート画面に戻る','Return to start');
    show(true);
  }
  $('Language').onclick=()=>{
    const state={bonus,region,mode,ship:$('Ship').value,part:$('Part').value,route:$('Route').value,scene:selectedScene()};
    byId('language').click();
    home();atlas.hide();setupScreen();
    section(state.bonus);remembered.set(state.region,state.route);
    choose(state.region);
    $('Ship').value=state.ship;routes(state.ship);$('Part').value=state.part;
    $('Ship').value=state.ship;nightClock();
    conditions(state.mode);
    if(state.scene&&validTrafficScene(state.route,state.scene)){
      $('Scene').value=state.scene;
      conditions(state.mode);check();
    }
    loadSelection();
    $('Language').focus({preventScroll:true});
  };
  $('Drive199').onchange=check;
  $('Ship').onchange=()=>{
    const southbound=$('Outbound').getAttribute('aria-pressed')==='true'&&!$('Direct').hidden;
    if(coasterPart()&&!vesselSpecs[$('Ship').value]?.coastal499&&!approachPatrol(vesselSpecs[$('Ship').value]))$('Part').value='0';
    if(region==='tokyo')routes($('Ship').value);
    conditions(mode);check();
    if(southbound&&!$('Direct').hidden)$('Outbound').click();
  };
  $('Route').onchange=()=>{remembered.set(region,$('Route').value);parts();conditions(mode);loadSelection();};
  $('Part').onchange=()=>{
    const start=nagoyaStart($('Route').value,$('Part').value);
    const chosen=vesselSpecs[$('Ship').value];
    if(start&&(!chosen?.patrol||!nagoyaFit(start,chosen)))$('Ship').value=start.ship;
    const sd=shodoStart($('Route').value,$('Part').value);
    if(sd&&!shodoFits(sd,$('Ship').value))$('Ship').value=sd.ship;
    if(sd?.stop){
      $('Date').value='2026-12-31';$('Hour').value=sd.h;$('Minute').value=sd.m;
      dateEdited=true;timeEdited=true;mode='fixed';$('Weather').value='fair';
    }
    if(!chosen?.patrol&&isIseFerry($('Route').value,+$('Part').value))$('Ship').value='ferry73';
    if(isYamato($('Route').value,+$('Part').value)&&!fitsYamato(vesselSpecs[$('Ship').value]))$('Ship').value='coastal499';
    const izu=izuPort($('Route').value,$('Part').value);
    if($('Route').value==='izuRun'&&+$('Part').value===beachPart)$('Ship').value='transport80';
    const sa=sadoSite($('Route').value,$('Part').value);
    if(sa&&!sadoFits(sa,vesselSpecs[$('Ship').value]))$('Ship').value=sa.preferred;
    if(izu&&!izuFits(izu,vesselSpecs[$('Ship').value]))$('Ship').value=izuPreferred(izu);
    if(!chosen?.patrol&&isTane($('Route').value,+$('Part').value))$('Ship').value=taneShip(+$('Part').value);
    else if($('Route').value==='ryukyu'&&['ropax','ferry145'].includes($('Ship').value))
      $('Ship').value=isSakura('ryukyu',+$('Part').value)?'ropax':'ferry145';
    if($('Route').value==='ikiTsushima'&&['ropax','cargoFerry121'].includes($('Ship').value))
      $('Ship').value=viaAshibe(+$('Part').value)?'ropax':'cargoFerry121';
    if($('Route').value==='bayTokyo'&&$('Part').value==='132')$('Ship').value='ferry145';
    if($('Route').value==='bayTokyo'&&ulcvStart($('Part').value))$('Ship').value='container400';
    if($('Route').value==='bayTokyo'&&tatsumiPart($('Part').value)&&!fitsTatsumi(vesselSpecs[$('Ship').value]))$('Ship').value='coastal499';
    if($('Route').value==='bayTokyo'&&inletPart($('Part').value)&&!(chosen?.patrol&&inletFits(chosen)))$('Ship').value='pleasure';
    nightClock();
    if(coasterPart()&&!vesselSpecs[$('Ship').value]?.coastal499&&!approachPatrol(vesselSpecs[$('Ship').value]))$('Ship').value='coastal499';
    conditions(mode);check();
  };
  $('GroupSpeed').onchange=()=>conditions(mode);
  const linkedTime=next=>{timeEdited=true;if(next==='capture')dateEdited=true;$('Weather').value='auto';conditions(next);check();};
  $('Weather').onchange=()=>{conditions(mode);check();};
  for(const [key,h] of [['Fixed',8],['Noon',12],['Dusk',16],['Night',20]])$(key).onclick=()=>{$('Hour').value=h;$('Minute').value=0;linkedTime('fixed');};
  for(const id of ['Date','Hour','Minute'])$(id).oninput=()=>{
    if(id==='Date')dateEdited=true;else timeEdited=true;
    conditions('fixed');check();
  };
  $('Scene').onchange=()=>{
    if(selectedScene()==='dezu'){$('Part').value='127';$('Ship').value='oil499';}
    if(selectedScene()==='works'){$('Part').value='127';$('Ship').value='coastal499';}
    conditions(mode);check();
  };
  $('Simulated').onchange=()=>{
    choices[trafficGroup($('Route').value)]=$('Simulated').checked;
    conditions(mode);
  };
  $('Capture').onclick=()=>linkedTime('capture');
  function depart(){
    if(check())return;
    source.value=$('Route').value;
    if(region!=='tokyo')byId('westShip').value=$('Ship').value;
    byId('westPart').value=$('Part').value;
    close();start(mode==='capture'?'capture':'morning',instant(),$('Current').checked,$('Weather').value,simulated(),$('Drive199').value,selectedScene(),overrides());
  }
  const choice=$('Chart');
  $('Form').onsubmit=e=>{
    e.preventDefault();
    if(!dialog.open||dialog.classList.contains('launchAtGoal')||choice.open)return;
    if(areaState==='error'){conditions(mode);loadSelection();return;}
    if(areaState==='loading'||check())return;
    // The main start is one tap. On devices without 3D, use the existing
    // chart fallback immediately. Keep the explicit choice in detailed setup.
    if(prepareDeparture()||dialog.classList.contains('directStart'))depart();
    else choice.showModal();
  };
  $('Back').onclick=()=>choice.close();
  $('OnChart').onclick=()=>{
    if(!choice.open)return;
    choice.close();
    depart();
  };
  $('Continue').onclick=()=>{close();continueSailing();};
  $('Home').onclick=home;
  $('ExtraTitle').onclick=()=>$('Extras').showModal();
  $('Extras').addEventListener('click',e=>{
    if(e.target.closest('button'))$('Extras').close();
  },true);
  $('Extras').addEventListener('cancel',e=>e.stopPropagation());
  $('Map').onclick=()=>atlas.open(true);
  $('Vessels').onclick=()=>{setupScreen();$('Ship').focus({preventScroll:true});};
  $('Options').onclick=()=>{setupScreen();$('Tuning').open=true;$('Tuning').scrollIntoView({block:'center'});};
  $('English').onclick=()=>{
    const south=$('Outbound').getAttribute('aria-pressed')==='true';
    byId('language').click();
    if(south)$('Outbound').click();
  };
  for(const [key,field] of Object.entries({Fishing:'fisheryMode',Ghost:'ghostSettings'})){
    $(key).onclick=()=>{
      byId('instrumentOpen').click();
      byId(field)?.scrollIntoView({block:'center'});
    };
  }
  $('Pinnace').onclick=()=>locate({id:'pinnace',part:0,key:'pinnace'});
  for(const [key,target] of Object.entries({Event:'atlasEmbassy',Camera:'atlasCameras',Saved:'atlasSaves',Rescue:'rescueOpen',Cutter:'atlasCutter'})){
    $(key).onclick=()=>byId(target).click();
  }
  for(const [key,id] of Object.entries({Period:'carrier257a',Boat:'escort150',Flight:'escort248'})){
    $(key).onclick=()=>{
      locate({id,key:id});
      const headings={Period:['歴史船','Historic ships'],Boat:['搭載艇の母艦','Ship’s boat · host vessel'],Flight:['艦載ヘリの母艦','Helicopter · flight deck']};
      set('Settings',...headings[key]);
      dialog.scrollTop=0;
    };
  }
  $('Observe').onclick=()=>{close();observe();};
  $('World').onclick=()=>{close();observe(true);};
  $('North').onclick=()=>{close();observe('north');};
  $('Yanbu').onclick=()=>{close();observe('north',{id:'me-yanbu',mode:'oil'});};
  $('Oil').onclick=()=>{close();observe('north',{id:'me-japan',mode:'oil'});};
  dialog.oncancel=e=>e.preventDefault();
  function locate({id,part,key,shibaura=false}){
    setupScreen();
    atlas.hide();
    const route=[...source.options].find(o=>o.value===id);
    if(!route)return;
    const a=area(route);
    section(a!=='tokyo'||secondary(route));remembered.set(a,id);
    choose(a);
    if($('Route').value!==id){
      $('Route').value=id;
      $('Route').dispatchEvent(new Event('change'));
    }
    if(part!=null&&[...$('Part').options].some(o=>o.value===String(part))){
      $('Part').value=String(part);$('Part').dispatchEvent(new Event('change'));
    }
    if(key&&[...$('Ship').options].some(o=>!o.disabled&&o.value===key)&&$('Ship').value!==key){
      $('Ship').value=key;$('Ship').dispatchEvent(new Event('change'));
    }
    if(shibaura){
      $('Hour').value=12;$('Minute').value=0;timeEdited=true;
      $('Current').checked=false;clearDrift();$('Weather').value='fair';
      conditions('fixed');check();
    }
    $('Start').focus({preventScroll:true});
  }
  const atlas=mountAtlas({dialog,english,normal:locate,
    observe:()=>{close();return observe();},go:passage=>{close();observe('north',passage);},
    resume:async record=>{
      if(record.kind==='ocean'){close();observe('north',{id:record.id,saved:record});return;}
      if(record.kind==='world'){close();observe(true,{saved:record});return;}
      await resume(record);close();
    }});
  const front=document.createElement('button');
  front.type='button';front.id='startScreen';
  front.onclick=()=>home();
  byId('atlasBack').before(front);
  byId('atlasList').addEventListener('click',setupScreen);
  const language=document.createElement('button');
  language.id='startLanguage';language.type='button';language.textContent='EN';language.title='English';
  byId('atlasTools').append(language);
  language.onclick=()=>byId('language').click();
  window.addEventListener('uraga-language',()=>{
    tune.language();
    language.textContent=tr('EN','JA');language.title=tr('English','Japanese');
    if(dialog.open&&dialog.classList.contains('atlasOpen'))home(false);
    else if(dialog.open&&dialog.classList.contains('directStart')&&!dialog.classList.contains('launchAtGoal'))home();
  });
  return {locate,home,close,goal,simulatedFor,isOpen:()=>dialog.open};
}
