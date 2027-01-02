import {conditionControls} from './condition-controls.js';
import {adjustedWeather,cleanConditions} from './conditions.js';
import {voyageClock,watchVoyage} from './voyage-clock.js';
import {nearestNetBuoy} from './net-buoys.js';
import {sadoSite,sadoFits,sadoStarts} from './sado-ports.js';
import {landingPanel,beachPart} from './transport-landing.js';
import {izuStarts,izuPort,izuFits} from './izu-ports.js';
import {shodoStart,shodoFits} from './shodo.js';
import {panel as callPanel,callStarts,isCall} from './amami-calls.js';
import {bayInfo} from './bay-rules.js';
import {releasePassage,waitText} from './passage-control.js';
import {sailConvoy} from './feeds.js';
import {startFlights,airStatus} from './air-traffic.js';
import {setPilot} from './passage-ocean.js';
import {chooseRate,rateCeiling,runAtRate} from './passage-rate.js';
import {ikiEpoch,viaAshibe} from './offshore.js';
import {syowaEpoch,setManualRam} from './syowa.js';
import {tenderPanel} from './tender-panel.js';
import {rescueUI} from './rescue-ui.js';
import {preparePolar,applyStationForecast,createPolarPanel} from './polar-panel.js';
import {readyBugle,soundBugle,silenceBugle} from './bugle.js';
import {formatDistance,distanceScale,useDistanceFor} from './distance.js';
import {selectContact} from './traffic-labels.js';
import {setupBridgeReadout,resetSailingPanels} from './bridge-readout.js';
import {showVesselSources} from './ship-sources.js';
import {departure,filmLength} from './departure.js';
import {anchorPanel} from './anchor-panel.js';
import {tugPanel} from './tug-panel.js';
import {itineraries,startWest,westInfo,resetWest,releaseWestCoast} from './western.js';
import {nagoyaHud} from './nagoya-navigation.js';
import {releaseWestIndex} from './waterways.js';
import {releaseKanmonSamples} from './kanmon-terrain.js';
import {releaseKureSamples} from './kure.js';
import {regions,sailingRegions} from './world.js';
import {nzHint} from './new-zealand.js';
import {westernMarks,prepareWesternMarks} from './west-marks.js';
import {createAreaLoader,readPack} from './area-loader.js';
import {makeBoat as watchBoat} from './boats.js';
import {watchKit} from './watch-kit.js';
import {roadstead} from './yokohama-roadstead.js';
import * as northThree from 'three';
import {environment as northSea,wake as northWake} from './environment.js';
import {navigationLights} from './navigation-lights.js';
import tokyoShore from '../data/coast.json' with {type:'json'};
import watchMarks from '../data/marks.json' with {type:'json'};
import {daylight as observerSun} from './marks.js';
import {setupPassage} from './passage-guide.js';
import {setupRouteSignals} from './route-signals.js';
import {drawVoyage} from './west-chart.js';
import {noticeHud} from './marine-notices.js';
import {navigationChart} from './navigation-chart.js';
import {chartLight,openLight,showAid} from './light-chart.js';
import {setupHistory,setupHorn} from './bridge.js';
import {setupAmbience} from './ambient-controls.js';
import {setupBridgeSounds} from './bridge-sound.js';
import {harborLights} from './port-marks.js';
import {setupResume} from './resume.js';
import {setupAIS} from './ais-panel.js';
import {morningIds} from './morning.js';
import coast from '../data/coast.json' with {type:'json'};
import terrain from '../data/terrain.json' with {type:'json'};
import shipRegister from '../data/ships.json' with {type:'json'};
import {configure199} from './ferry199-drive.js';
import {ulcvStart,ulcvHud,isUlcv} from './ulcv.js';
import {fitsTatsumi,tatsumiPart} from './tatsumi.js';
import {nagoyaStart,nagoyaFit} from './nagoya-berths.js';
import {approachPatrol} from './patrol-register.js';
import {isIseFerry} from './ise-ferry.js';
import {isSakura,fitsSakura} from './sakura-route.js';
import {isTane,taneStarts,fitsTane,taneShip} from './tane-route.js';
import {foilStage} from './jetfoil.js';
import {inletFits,inletPart} from './uraga-inlet.js';
import {missingHullDepth} from './depth.js';
import {coastalStopWarning} from './safety.js';
const ships={...shipRegister};
import ais from 'uraga-traffic';
import {createOptics} from './optics.js';
import {crossingText} from './bridge-passage.js';
import {limitText,limitNote,restrictSelect,estimatedAir,cubaNotice,civilianNotice,navalHull,excluded,syowaBlocked} from './passage-rules.js';
import {preflight,kanmonRoute} from './pilotage.js';
import {publicEdition} from './edition.js';
import {skipLock} from './locks.js';
import {availableSpace} from './limits.js';
import {showDepartureForecast} from './forecast-panel.js';
import {autoWeather,useSample,createDepartureFeeds,AISLimit,fallbackTraffic,applyCapture,applyTraining,renderFeeds} from './feeds.js';
import {markName} from './light-chart.js';
import {cadetPanel} from './cadet-ui.js';
import {referenceLabels} from './reference-language.js';
import {helmLanguage} from './helm-language.js';
import {tideAt as ghostTide} from './tide.js';
import {ghostSession} from './ghost-session.js';
import {positionText,project,unproject,fixedEpoch} from './coordinates.js';
import {projectedMarks,fromYokosukaLine,centre,offersWestExit} from './zones.js';
import {PLACES,situations,merchantRoutes,patrolRoutes,alongsideStarts,RAD,clamp,makeCoast,startSim,formatCOG} from './simulation.js';
import {portStart} from './ports.js';
import {orders,wheelOrder,engineResponse,commandSpeed,commandPivot,commandHelm,indicated,TRIMS,trimmedSpeed} from './orders.js';
import {KNOT,fastHelm,merchantGear,rudderRange} from './dynamics.js';
import {createDisplay} from './display.js';
import {compass, makeChart} from './instruments.js';
import {autoPanel} from './auto-panel.js';
import {startCall} from './winter-call.js';
import {winterControls} from './winter-controls.js';
import {manualControl} from './auto-steering.js';
import {changeHeading,plannedHeading} from './steady.js';
import {oysterStatus} from './oysters.js';
import {setupRadio} from './radio-panel.js';
import {presetWeather,seaConditions} from './weather.js';
import {bisanLaunch,bisanInfo,bisanRoute,inBisanArea} from './bisan-rules.js';
import {ondoStarts} from './ondo.js';
import {bisanStarts} from './bisan-ports.js';
import {presetTime,savedWeather} from './preset.js';
import {departureInstant,departureParts} from './departure-clock.js';
import {hasCalendarTraffic,exerciseCounts} from './traffic-calendar.js';
import {trafficOptions,validTrafficScene,installScene,sceneTrafficLabel} from './departure-traffic.js';
import {setWater} from './simulation.js';
import {waterPanel,sampleLevel} from './water-panel.js';
import {entryEstimate} from './harbour-space.js';
import {rulesFor} from './regulatory-audit.js';
import {applyPilotBoarding} from './pilot-boarding.js';
import {pilotPanel} from './pilot-display.js';
import {berthPanel} from './berth-panel.js';
import {nahaPart,yamatoPart,isYamato,fitsYamato} from './naha-approach.js';
import {nahaPanel} from './naha-panel.js';
import {dockingPanel} from './docking-panel.js';
import {dockingActive,setDocking} from './docking-drive.js';
import {openRecords,automatic,gameEntry,restoreGame} from './atlas-store.js';
import {tugExercise} from './asd-exercise.js';
import {createLaunch} from './launch.js';
import {transitFor,prepareKanmonTransits} from './kanmon-transits.js';
import {channelCourse,courseText,transitBearingText,offsetText,atGoal,continueAfterGoal} from './passage.js';

import {installHarbourGuide} from './harbour-guide.js';
const $=id=>document.getElementById(id);
function run(){
  const coastIndex=makeCoast(coast);
  let sim=startSim(ships,ais,coastIndex,'cargo');
  const closePortGuide=installHarbourGuide(()=>sim);
  // The title is a separate 200 m container voyage. Never bind its hull
  // to a menu selection, a restored voyage or the last ship on screen.
  const cover=startSim(ships,ais,coastIndex,'cargo');
  cover.cover=true;
  useSample(cover,ais);cover.traffic=[];cover.feed.references=[];
  const select=$('situation'),group=select.options[0].parentElement;
  if(ships.escort190.selectable===true){
    const option=new Option('護衛艦 190m級（計画）','escort190');
    Object.assign(option.dataset,{en:'190 m escort (planned)',extra:''});
    $('westShip').append(option);
    const trip=new Option('護衛艦 190m級（計画）　浦賀水道 北航','escort190');
    trip.dataset.en='190 m escort (planned) · Uraga northbound';
    group.append(trip);
  }
  const breaker=new Option('砕氷船 138m級','icebreaker');
  Object.assign(breaker.dataset,{route:'syowa',en:'138 m icebreaker'});
  $('westShip').append(breaker);
  const fleet=[...$('westShip').options];
  const shipName=key=>fleet.find(o=>o.value===key);
  const routeNames={
    north:['浦賀水道　北航','Uraga northbound'],south:['浦賀水道　南航 → E線','Uraga south to Line E'],
    free:['浦賀水道　自由操船（停止から）','Uraga free sailing · stationary start'],
    inbound:['E線 → 浦賀水道','Line E to Uraga'],outbound:['南口付近 → E線','South gate to Line E'],
    harumiRun:['浦賀 → 中ノ瀬 → 晴海ふ頭沖','Uraga to Harumi via Nakanose']
  };
  const scenarioOption=({scenario,key,route})=>{
    const name=shipName(key),[label,eng]=routeNames[route];
    const option=new Option(name.textContent+'　'+label,scenario);
    Object.assign(option.dataset,{en:name.dataset.en+' · '+eng,ship:key,label,labelEn:eng});
    return option;
  };
  const original=[...group.children].filter(o=>!['cargo','container364'].includes(o.value));
  for(const {area,key,scenario} of alongsideStarts){
    const base=original.find(o=>o.value===area),name=shipName(key);
    if(!base||!name)continue;
    const opt=new Option(name.textContent+'　'+base.textContent.split('　').at(-1),scenario);
    opt.dataset.en=name.dataset.en+' · '+base.dataset.en.split(' · ').at(-1);
    original.push(opt);
  }
  for(const opt of original)opt.dataset.ship=situations[opt.value][0];
  group.replaceChildren(...merchantRoutes.map(scenarioOption),...original.filter(o=>o.dataset.ship==='pleasure'),
    ...patrolRoutes.map(scenarioOption),...original.filter(o=>o.dataset.ship!=='pleasure'));
  group.label='浦賀水道';
  const extraGroup=document.createElement('optgroup');extraGroup.label='おまけ・東京湾／追加船';extraGroup.dataset.bay='true';
  for(const o of [...group.children]){
    if((shipRegister[o.value]?.carrierPeriod||shipRegister[o.value]?.periodExtra)||/^(liner1912|escort197|escort248|escort150|escort161|escort133|opv90|transport80|transport120|lha257|escort190|usCruiser|usCarrier|carrier337|historic132|kurofune|historic263|destroyer129|destroyer118a|destroyer118b|tugPractice|anchorPractice|taura|yoshikura|pivot|harumi)/.test(o.value)||o.value.endsWith('-harumiRun'))extraGroup.append(o);
  }
  select.append(extraGroup);
  let manualSea={};
  let flow='archive',chosenEpoch=presetTime(12),drift=true,previewEpoch=null,sky='fair';
  for(const [label,ids] of [
    ['日本の水道・港',sailingRegions.filter(id=>itineraries[id]&&regions[id].domestic)],
    ['世界の水路',sailingRegions.filter(id=>itineraries[id]&&!regions[id].domestic)],
    ['瀬戸内海・関門海峡',['akashiKure','kureKanmon','kurushima','kurushimaEast','kanmon','kanmonEast','hiroshima','ondoKure','bisan',
      'mizushima','tamashima','okayama','uno','takamatsu',
      'etajimaIn','etajimaOut','kirikushiUjina','ujinaKirikushi','koyoKure','kureKoyo']],
    ['紀伊水道・大阪湾・淡路島',['kiiOsaka','kiiNaruto','awaji','akashi','naruto','harima','himeji']]
  ]){
    const group=document.createElement('optgroup');group.label='おまけ・'+label;
    for(const id of ids){
      const item=itineraries[id];
      const option=new Option(item.name,id);option.dataset.en=item.en;group.append(option);
    }
    $('situation').append(group);
  }
  $('situation').value=sim.mode;
  for(const [id,[ja,en]] of Object.entries({...izuStarts,...sadoStarts,[beachPart]:regions.izuRun.starts[beachPart]})){
    const option=new Option(ja,id);
    Object.assign(option.dataset,{route:sadoStarts[id]?'sadoRun':'izuRun',ja,en});
    option.hidden=option.disabled=true;
    $('westPart').append(option);
  }
  for(const id of [144,145,146]){
    const [ja,en]=regions.ikiTsushima.starts[id],option=new Option(ja,id);
    Object.assign(option.dataset,{route:'ikiTsushima',ja,en});
    option.hidden=option.disabled=true;
    $('westPart').append(option);
  }
  for(const id of [140,141,142,143,nahaPart,yamatoPart,...Object.keys(callStarts),181,182,...Object.keys(taneStarts)]){
    const [ja,en]=regions.ryukyu.starts[id],option=new Option(ja,id);
    Object.assign(option.dataset,{route:'ryukyu',ja,en});
    option.hidden=option.disabled=true;
    $('westPart').append(option);
  }
  for(const id of [128,129]){
    const [ja,en]=regions.syowa.starts[id-125],option=new Option(ja,id);
    Object.assign(option.dataset,{route:'syowa',ja,en});
    option.hidden=option.disabled=true;
    $('westPart').append(option);
  }
  for(const [id,[ja,en]] of Object.entries(regions.cubaLoop.starts).sort(([a],[b])=>(b>=62)-(a>=62))){
    if(+id<3)continue;
    const o=new Option(ja,id);
    Object.assign(o.dataset,{route:'cubaLoop',ja,en});
    o.hidden=o.disabled=true;
    $('westPart').append(o);
  }
  useSample(sim,ais);
  if(publicEdition)sim.traffic=[];
  let waiting=false,captured=null,clean=false,feedClock=-1;
  const trackRequests=[];
  const departureFeeds=createDepartureFeeds(undefined,trackRequests);
  let pendingDeparture=null;
  let request={at:fixedEpoch,ids:morningIds,custom:false};
  let en=false;
  const named=[...projectedMarks,...PLACES.filter(p=>p.feature)];
  function listMark(m){
    const row=document.createElement('li');
    const pos=document.createElement('code');
    pos.textContent=positionText(m);
    pos.title=m.lat.toFixed(7)+', '+m.lon.toFixed(7);
    row.append(en?markName(m,true):m.name||m.feature,pos);
    if(m.light?.character)row.firstChild.textContent+='  '+chartLight(m,en);
    if(m.rhythm){pos.title+=' · '+m.rhythm+' · '+(en?'Simulated light based on published data':m.precision);
      row.firstChild.textContent+='  '+m.rhythm;$(harborLights.includes(m)?'marks':'westMarks').appendChild(row);
    }else if(westernMarks.includes(m)){
      row.firstChild.textContent+='  '+chartLight(m,en)+' · '+(en&&/[ぁ-龠]/.test(m.source)?'See light details':m.source??'');
      $('westMarks').appendChild(row);
    }else $('marks').appendChild(row);
  }
  for(const m of [...named,...harborLights])listMark(m);
  const loadArea=createAreaLoader();
  function keepCharts(...ids){
    const dropped=loadArea.retain(...ids.filter(id=>itineraries[id]));
    if(dropped.includes('west')){releaseWestCoast();releaseWestIndex();}
    if(dropped.includes('kanmon'))releaseKanmonSamples();
    if(dropped.includes('kure'))releaseKureSamples();
  }
  let bridgeChoice=0;
  function prepareWesternAids(){
    prepareWesternMarks();
    prepareKanmonTransits();
    if(!$('westMarks').childElementCount)westernMarks.forEach(listMark);
  }
  function prepareArea(id){
    keepCharts(id,sim.mode);
    if(!itineraries[id])return null;
    const task=loadArea(id);
    if(itineraries[id].chart)return task;
    if(task)return task.then(prepareWesternAids);
    // A shared chart may have arrived even if a port download failed.
    prepareWesternAids();
    return null;
  }
  let clearWarning;
  function warn(ja,english,error){
    const el=$('voyageWarning');
    const text=en?english+' If this persists, reload the page.':ja+' 続く場合は再読み込みしてください。';
    if(el.hidden||el.textContent!==text){
      if(error)console.warn('Voyage display',error);
      el.textContent=text;el.hidden=false;
    }
    clearTimeout(clearWarning);
    clearWarning=setTimeout(()=>{el.hidden=true;},10000);
  }
  const view=createDisplay(terrain,coast,()=>{
    if(!launch.isOpen()&&!sim.ended){
      toggleHold(true);setRate(0);setClean(false);
    }
  },()=>{
    sailing.reset();mapDirty=true;feedClock=-1;
  },()=>{
    if(!document.body.classList.contains('navChartOpen'))return false;
    warn('3D表示が中断しました。海図で操船を続けられます。','3D unavailable. Chart controls remain active.');
    return true;
  });
  const chart=makeChart($('map'),coast);
  const keys=new Set();
  const manual=$('manual');
  let paused=false,bow=false,orderBase=indicated(sim.own);
  let drag=null;
  const sailing=voyageClock();
  let rate=1,visualTime=0,lastMap=-1,mapDirty=true;
  const aisPanel=setupAIS({getSim:()=>sim,isEnglish:()=>en});
  aisPanel.addEventListener('close',()=>{sailing.reset();keys.clear();mapDirty=true;});
  const tr=(ja,eng)=>en?eng:ja;
  const autoHUD=autoPanel(()=>sim,tr,()=>{
    orderBase=indicated(sim.own);refreshTrim();mapDirty=true;
  });
  const driveHUD=dockingPanel(()=>sim,tr,switched=>{
    if(switched){
      keys.clear();orderBase=0;
      if(sim.ocean?.pilot)setPilot(sim,false);
    }
    mapDirty=true;
  },labelPanels);
  const optics=createOptics({view,getSim:()=>sim,getBow:()=>bow,switchBow:setBow,tr,invalidate:()=>{mapDirty=true;}});
  const navMap=navigationChart({
    onFault:error=>warn('海図を描画できず操船画面に戻りました。','Chart unavailable. Returned to helm controls.',error),
    getSim:()=>sim,coast,tr,isEnglish:()=>en,paused:()=>paused,rate:()=>rate,
    toggle:()=>toggleHold(!paused),step:stepCommand,mid:()=>helm(0),stop:()=>engine(0),
    refresh:()=>{mapDirty=true;sailing.reset();keys.clear();}
  });
  const panels=[
    ['training','航路・信号旗','Route / flags'],['oceanData','気象・AIS','Weather / AIS'],
    ['chart','海域図・海図','Chart'],['dash','操船','Controls'],
    ['views','視点','View'],['rate','時間倍率','Time scale']
  ];
  const shortcuts=new Map();
  let closeRateNote=null;
  function clockStatus(note){
    closeRateNote=note;
    const alert=note&&tr(...note);
    $('rateGuard').hidden=!note;
    if(note)t('rateGuard',alert+' · '+tr('自動制限 ','Limit ')+rate+'×');
    const shortcut=shortcuts.get('rate');
    if(!shortcut)return;
    if(note||rate>1)shortcut.dataset.clock=(note?'⚠ ':'')+rate+'×';
    else delete shortcut.dataset.clock;
    const fold=$('rate').querySelector('.fold');
    if(fold){
      if(shortcut.dataset.clock)fold.dataset.clock=shortcut.dataset.clock;
      else delete fold.dataset.clock;
    }
    shortcut.title=alert||tr('時間倍率','Time scale');
    shortcut.setAttribute('aria-label',[tr('時間倍率','Time scale'),alert,rate+'×'].filter(Boolean).join(' '));
  }
  const narrowWindow=window.matchMedia('(max-width:680px), (max-height:530px)');
  const smallFolded=new Set();
  function labelPanels(){
    const showing=!$('dash').classList.contains('folded');
    const engine=$('dash').classList.contains('showEngine');
    const drive=$('dash').matches('.driving:not(.showOrders)');
    const selected=drive?'quickThruster':engine?'quickEngine':'quickHelm';
    for(const id of ['quickHelm','quickEngine','quickThruster']){
      const active=showing&&id===selected;
      $(id).setAttribute('aria-pressed',String(active));
      $(id).setAttribute('aria-expanded',String(active));
    }
    $('seaTools').setAttribute('aria-label',tr('航行メニュー','Sailing menu'));
    for(const [id,ja,english] of panels){
      const panel=$(id),btn=panel.querySelector('.fold'),folded=panel.classList.contains('folded');
      const name=tr(ja,english);
      btn.textContent=folded?'＋ '+name:'−';
      btn.title=folded?tr(name+'を表示','Show '+name):tr(name+'を非表示','Hide '+name);
      btn.setAttribute('aria-label',btn.title);
      btn.setAttribute('aria-expanded',String(!folded));
      const shortcut=shortcuts.get(id);
      if(shortcut){
        shortcut.textContent=id==='training'?tr('航路・旗','Route'):
          id==='chart'?tr('海図','Chart'):id==='oceanData'?tr('気象・AIS','WX / AIS'):name;
        shortcut.setAttribute('aria-label',btn.title);
        if(id==='rate')clockStatus(closeRateNote);
        shortcut.setAttribute('aria-expanded',String(!folded));
      }else if(narrowWindow.matches&&!folded)btn.textContent=tr('閉じる','Close');
    }
  }
  for(const [id] of panels){
    const panel=$(id),btn=document.createElement('button');
    btn.type='button';btn.className='fold';panel.append(btn);
    if(id==='dash'){
      // The close button is a sibling of the sticky tab bar.
      panel.addEventListener('scroll',()=>btn.style.setProperty('--panel-scroll',Math.max(0,panel.scrollTop)+'px'),{passive:true});
    }
    if(id!=='dash'){
      const shortcut=document.createElement('button');
      shortcut.type='button';shortcut.setAttribute('aria-controls',id);
      shortcut.onclick=()=>btn.click();
      shortcuts.set(id,shortcut);$('seaTools').append(shortcut);
    }
    btn.onclick=()=>{
      btn.blur();
      if(narrowWindow.matches){
        if(panel.classList.contains('folded'))for(const [other] of panels)if(other!==id)foldSmall(other);
      }
      smallFolded.delete(id);
      panel.classList.toggle('folded');panel.scrollTop=0;labelPanels();mapDirty=true;
    };
  }
  // Leave a clear centre on handsets. Reopen only panels that we folded
  // automatically, preserving a user's explicit panel choices on resize.
  function foldSmall(id){
    const panel=$(id);
    if(!panel.classList.contains('folded')){
      smallFolded.add(id);panel.classList.add('folded');
    }
  }
  function fitPanels(){
    if(!narrowWindow.matches)$('dash').classList.remove('showOrders');
    // On phones the WX drawer covers the detached contact panel. Put the
    // same live controls in the drawer so a pinned target remains available.
    const contact=$('bridgeReadout');
    if(narrowWindow.matches){
      if(contact.parentElement!==$('oceanData'))$('timeChoice').after(contact);
    }else if(contact.parentElement===$('oceanData'))$('views').before(contact);
    for(const [id] of panels){
      if(narrowWindow.matches)foldSmall(id);
      else if(smallFolded.delete(id))$(id).classList.remove('folded');
    }
    labelPanels();
  }
  resetSailingPanels(panels,$,narrowWindow.matches,smallFolded);
  fitPanels();narrowWindow.addEventListener('change',fitPanels);
  $('routeChoice').onclick=()=>{
    const select=$('situation');select.focus();
    try{select.showPicker();}catch{select.click();}
  };
  const t=(id,v)=>{const el=$(id);if(el.textContent!==String(v)) el.textContent=v;};
  const positionCall=document.createElement('output');
  positionCall.setAttribute('role','status');
  positionCall.style.cssText='position:fixed;top:max(74px,12dvh);left:50%;transform:translateX(-50%);max-width:90vw;z-index:12;border:1px solid #7ee7db;border-radius:8px;padding:8px 14px;background:#082635ed;color:#bafbf3;font:600 14px/1.5 var(--type);text-align:center;pointer-events:none';
  positionCall.hidden=true;
  document.body.append(positionCall);
  const clicks=(id,fn)=>$(id).addEventListener('click',()=>{$(id).blur();fn();});
  const pressed=(id,yes)=>$(id).setAttribute('aria-pressed',yes);
  const deck=[...document.querySelectorAll('[data-en]')];
  for(const el of deck) el.dataset.ja=el.textContent;

  for(const id of ['quickHelm','quickEngine','quickThruster'])clicks(id,()=>{
    const dash=$('dash');
    const drive=id==='quickThruster';
    // Browsing controls must not reset a live thrust, rudder or DPS order.
    // Only an explicit order hands control back to the normal helm.
    if(drive&&!dockingActive(sim)){
      $('dockDriveOpen').click();
      if(!dockingActive(sim))return;
    }
    dash.classList.toggle('showOrders',!drive&&dockingActive(sim));
    if(!drive)dash.classList.toggle('showEngine',id==='quickEngine');
    dash.scrollTop=0;
    if(dash.classList.contains('folded'))dash.querySelector('.fold').click();
    else labelPanels();
  });
  const horn=setupHorn(()=>sim,tr);
  const historyPanel=setupHistory((at,ids)=>{
    sky='auto';request={at,ids,custom:true,history:true};restart('morning');
  },tr);
  const radio=setupRadio({getSim:()=>sim,english:()=>en});
  const forecastDialog=$('forecastDialog');
  $('departureForecast').onclick=()=>showDepartureForecast(sim,tr);
  const water=waterPanel(()=>sim,tr,()=>{feedClock=-1;mapDirty=true;});
  const refreshEquipment=()=>{feedClock=-1;mapDirty=true;};
  const routeSignals=setupRouteSignals({getSim:()=>sim,tr,refresh:refreshEquipment});
  const passage=setupPassage(()=>sim,tr,routeSignals.isDay,()=>{keys.clear();routeSignals.cancel();refreshEquipment();});
  const readout=setupBridgeReadout({$,t,tr,view,getSim:()=>sim,isEnglish:()=>en,
    openContact:id=>aisPanel.openFor(id),refresh:refreshEquipment});
  const anchors=anchorPanel(()=>sim,tr,refreshEquipment),tugs=tugPanel(()=>sim,tr,refreshEquipment);
  let observing=null,watchModule=null;
  async function observe(sailing=false,gulfRoute){
    const controller=observing=new AbortController();
    document.body.classList.add('watching');
    view.releaseCover();
    const loading=document.createElement('div');
    loading.id='watchLoading';loading.setAttribute('role','status');
    const title=document.createElement('strong'),stage=document.createElement('span');
    title.textContent=tr('読み込み中','Loading');
    stage.textContent=(sailing==='north'?tr('遠洋航海','Ocean passages'):sailing?tr('世界航行','World sailing'):tr('AIS鑑賞モード','AIS viewer'))+'　'+$('homePort').dataset.version;
    loading.classList.add('loadStatus');
    loading.append(title,stage);
    document.body.append(loading);
    controller.signal.addEventListener('abort',()=>loading.remove(),{once:true});
    try{
      if(sailing==='north'){
        const start=await readPack(NORTH_PACK);
        if(observing!==controller)return;
        await start(northThree,{signal:controller.signal,home:returnHome,readPack,makeBoat:watchBoat,gulfRoute,
          openPanama:id=>{
            if(excluded('panama',id))return;
            returnHome();launch.locate({id:'panama',part:0});
            $('launchShip').value=id;$('launchShip').dispatchEvent(new Event('change'));
          },
          roadstead:(scene,decode)=>roadstead(scene,terrain,decode),
          environment:northSea,wake:northWake,navigationLights,runtime:MODEL_RUNTIME,harbor:HARBOR_PACK,fleet:FLEET_PACK,crew:CREW_PACK});
        loading.remove();
        return;
      }
      const open=await (watchModule??=readPack(OBSERVER_PACK));
      if(observing!==controller)return;
      useDistanceFor(ships.container);
      open({signal:controller.signal,en,trackRequests,distanceScale,coast:tokyoShore,home:returnHome,marks:watchMarks,daylight:observerSun,
        nearFleet:view.nearFleet,
        sailing,saved:gulfRoute?.saved,goToArea:place=>{
          if(place.id?.startsWith('gulf-')){controller.abort();observe('north',place.id);return;}
          returnHome();launch.locate(place);
        },T:watchKit,makeBoat:watchBoat,spec:ships.container});
      loading.remove();
    }catch(error){
      watchModule=null;
      if(observing!==controller)return;
      console.warn('AIS viewer',error);
      loading.textContent=sailing==='north'?tr('遠洋航海を開けませんでした。','Could not load ocean passages.'):tr('観賞モードを開けませんでした。','Could not load viewer.');
      const retry=document.createElement('button');
      retry.textContent=tr('再試行','Retry');
      retry.onclick=()=>{controller.abort();observe(sailing,gulfRoute);};
      loading.append(retry);
    }
  }
  const pilotHUD=pilotPanel();
  const berthHUD=berthPanel(engine,helm);
  const marineHUD=noticeHud(()=>navMap.notices());
  const nahaHUD=nahaPanel();
  $('ambienceToggle').addEventListener('click',pilotHUD.cancel);
  $('ambienceVolume').addEventListener('input',pilotHUD.cancel);
  function pilotCheck(id,key,epoch,part){
    // In Tokyo Bay the scenario selects the own ship before the secondary picker updates.
    key=situations[id]?.[0]??key;
    const ship=ships[key];
    if(!ship)return preflight(id,null,false,en);
    if(regions[id]?.port||id==='chaophraya')return entryEstimate(id,ship,itineraries[id]?.chart,part,epoch,en);
    const point=kanmonRoute(id)?{lon:130.9593,lat:33.9614}:null;
    const night=!!point&&observerSun(epoch,point)<.5;
    return preflight(id,{...ship,height:estimatedAir(key),estimatedHeight:true},night,en,epoch,observerSun);
  }
  const launch=createLaunch({english:()=>en,prepareDeparture:view.prepareDeparture,prepareArea,observe,resume:loadRecord,
    checkPassage:(id,key,at,weather,part)=>{
      const epoch=at??Date.now(),result=pilotCheck(id,key,epoch,part);
      if(!bisanRoute(id))return result;
      const p=project(133.95,34.41),night=observerSun(epoch,p)<.5;
      const w=presetWeather(weather,p,epoch)??savedWeather(p,epoch);
      const advisory=bisanLaunch(id,ships[key],{night,visibility:w&&seaConditions(w).visibility},en);
      return {...result,message:[result?.message,advisory].filter(Boolean).join('　')};
    },
    preview:(at,weather,conditions)=>{
      previewEpoch=at??Date.now();
      cover.feed.weather=adjustedWeather(presetWeather(weather,cover.own,previewEpoch)??savedWeather(cover.own,previewEpoch)??presetWeather('fair',cover.own,previewEpoch),conditions);
      view.center();view.orbit(-95,9);view.zoom(.94);mapDirty=true;
    },
    start:(mode,at,enabled,weather,simulated,drive199,scene,conditions)=>{
      manualSea=cleanConditions(conditions);
      ships.ferry199=configure199(shipRegister.ferry199,drive199);
    ambience.depart();
    sky=weather;
    previewEpoch=null;drift=enabled;chosenEpoch=at??Date.now();
    request={at:chosenEpoch,ids:morningIds,calendar:mode==='morning',simulated,scene,sceneFor:select.value,
      polar:select.value==='syowa'&&at===syowaEpoch(+$('westPart').value),
      nightFerry:select.value==='ikiTsushima'&&at===ikiEpoch(+$('westPart').value)};
    radio.reset();flow='archive';setRate(0);
    if(narrowWindow.matches)$('dash').classList.remove('showEngine');
    resetSailingPanels(panels,$,narrowWindow.matches,smallFolded);
    fitPanels();mapDirty=true;
    restart(mode);
  },continueSailing:()=>{
    previewEpoch=null;continueAfterGoal(sim);keys.clear();toggleHold(false);sailing.reset();mapDirty=true;
  }});
  const tugDrill=tugExercise(cover,tr,()=>{sailing.reset();mapDirty=true;});
  const cargoPanel=landingPanel();
  const ambience=setupAmbience(tr);
  const helmTune=conditionControls($('helmConditions'),{english:()=>en,
    sample:()=>{
      const w=sim?.feed?.weather,c=sim?.current;
      return {wind:w?.wind,from:w?.from,wave:w&&seaConditions(w).wave,current:c?.speed/KNOT,set:c?.direction};
    },
    onChange:values=>{
      if(!sim?.feed||sim.syowa)return;
      const prior=sim.conditions??{};
      sim.conditions=manualSea=values;
      sim.driftOff=!drift&&values.current==null&&values.set==null;
      // Keep the unmodified weather for per-field resets and a new feed for rewind.
      const base=sim.feed.baseWeather??sim.feed.weather??presetWeather('fair',sim.own,sim.epoch);
      sim.feed={...sim.feed,baseWeather:base,weather:adjustedWeather(base,values)};
      if(sim.currentAt&&(prior.current!==values.current||prior.set!==values.set))
        setWater(sim,sim.epoch,sim.currentAt);
      if(prior.wind!==values.wind||prior.from!==values.from){
        if(sim.own.rig)sim.own.rig.userWind=false;
        if(sim.anchor&&!sim.anchor.override){
          sim.anchor.wind=sim.feed.weather.wind??5;
          sim.anchor.from=sim.feed.weather.from??0;
        }
      }
      feedClock=-1;mapDirty=true;
    }
  });
  window.addEventListener('uraga-language',()=>helmTune.language());
  const updateRig=cadetPanel(()=>sim,()=>en,()=>setBow(true));
  const bridgeSounds=setupBridgeSounds({getSim:()=>sim,english:()=>en});
  $('bridgeSoundsPanel').addEventListener('input',({target})=>{
    if(target.id==='bridgeSoundsEnable'||target.id==='bridgeSoundsVolume'){
      pilotHUD.cancel();radio.silence();
    }else if(target.id==='bridgeAmbient')pilotHUD.cancel();
  });
  const boats=tenderPanel(()=>sim,tr,()=>{keys.clear();setBow(false);setClean(false);if(navMap.active)navMap.close();mapDirty=true;});
  const recovery=rescueUI({ships,getSim:()=>sim,english:()=>en,home:returnHome,start:cfg=>{
    manualSea={};previewEpoch=null;select.value='free';sky='fair';chosenEpoch=cfg.epoch;drift=true;captured=null;request={at:chosenEpoch,ids:[],rescue:cfg};
    ambience.depart();restart('morning');view.orbit(235,35);
  },prepare:view.prepareDeparture,horn});
  function record(){
    if(sim?.rescue||sim?.tender)return null;
    if(!sim||sim.ended||sim.atPark||observing||launch.isOpen()||waiting)return null;
    const key=Object.keys(ships).find(k=>ships[k]===sim.own.spec)??$('westShip').value;
    return gameEntry(sim,{id:sim.scenario??sim.mode,key,part:acceptedPart,weather:sky,drift});
  }
  const autoRecord=automatic(record);
  $('logPortable').onclick=()=>openRecords(record);
  async function loadRecord(a){
    const {id,key}=a;
    if(!Object.hasOwn(ships,key)||![...select.options].some(o=>o.value===id)||
       (isYamato(id,a.part)&&!fitsYamato(ships[key]))||
       !shodoFits(shodoStart(id,a.part),key)||
       id==='izuRun'&&+a.part===beachPart&&key!=='transport80'||!sadoFits(sadoSite(id,a.part),ships[key])||!izuFits(izuPort(id,a.part),ships[key])||
       (isTane(id,a.part)&&!fitsTane(ships[key],a.part))||
       (itineraries[id]?excluded(id,key):situations[id]?.[0]!==key)||
       ![...$('westPart').options].some(o=>+o.value===a.part&&(!o.dataset.route||o.dataset.route===id)))
      throw Error('現在の海域・船の組み合わせでは再開できません');
    await prepareArea(id);
    const check=pilotCheck(id,key,a.epoch,a.part);
    if(check.blocked)throw Error(check.message||'この船では再開できません');
    ships.ferry199=configure199(shipRegister.ferry199,a.drive);
    $('westShip').value=key;$('westPart').value=a.part;select.value=id;
    manualSea=cleanConditions(a.conditions);
    chosenEpoch=a.epoch;sky=a.weather;drift=a.drift!==false;previewEpoch=null;
    request={at:chosenEpoch,ids:morningIds,calendar:true};captured=null;pendingDeparture=null;
    ambience.depart();restart('atlas');
    restoreGame(sim,a);
    // The first paused frame must show motion here, not at departure.
    if(sim.currentAt)setWater(sim,sim.epoch,sim.currentAt);
    orderBase=indicated(sim.own);visualTime=sim.time;
    checkpoints.clear();checkpoints.begin();sailing.reset();lastMap=-1;feedClock=-1;
    panel();syncClock();setClean(false);toggleHold(true);mapDirty=true;
  }
  function returnHome(){
    autoRecord();
    closePortGuide();
    navMap.close();
    pilotHUD.cancel();
    $('airPick').hidden=true;
    observing?.abort();observing=null;
    document.body.classList.remove('watching');
    bridgeSounds.leave();
    ambience.home();
    bridgeChoice++;
    $('areaStatus').hidden=true;
    // Unsubscribe this voyage immediately. The tab can still reuse its
    // pending area request if the next departure selects the same waters.
    pendingDeparture=null;
    if(sim.atPark)leavePark();
    waiting=false;
    keys.clear();routeSignals.cancel();horn.cancel();radio.reset();
    $('ending').hidden=true;
    syncClock();launch.home();
  }
  clicks('homePort',returnHome);
  const checkpoints=setupResume({getSim:()=>sim,tr,
    readControls:()=>({orderBase,paused,rate,visualTime,clean}),
    quiet:()=>{keys.clear();routeSignals.cancel();horn.cancel();radio.reset();},
    paint:ui=>{
      // The same simulation object now holds the checkpoint's VHF history.
      radio.reset();
      manualSea=cleanConditions(sim.conditions);helmTune.set(manualSea);
      orderBase=ui.orderBase;visualTime=ui.visualTime;
      sailing.reset();lastMap=-1;feedClock=-1;
      setRate(0);panel();syncClock();setClean(false);
      toggleHold(true);$('hold').blur();
    }
  });
  const hasModal=()=>passage.open||!!sim?.tender||$('aidPanel').open||$('instrumentPanel').open||$('graphicsPanel').open||checkpoints.isOpen()||sim.atPark||anchors.dialog.open||tugs.dialog.open||launch.isOpen()||$('voyagePanel').open||manual.open||aisPanel.open||historyPanel.open||forecastDialog.open||water.open||$('hornPanel').open||$('creditPanel').open;
  for(const dialog of [$('instrumentPanel'),forecastDialog,water,anchors.dialog,tugs.dialog,historyPanel,$('hornPanel')])dialog.addEventListener('close',()=>{keys.clear();sailing.reset();});
  function toggleHold(on){
    if(paused!==on)sailing.reset();
    paused=on; keys.clear();
    $('holdIcon').setAttribute('href',on?'#play':'#pause');
    $('paused').hidden=!on||manual.open||sim.ended;
    $('hold').title=on?tr('再開（Space）','Resume (Space)'):tr('一時停止（Space）','Pause (Space)');
    pressed('hold',on); mapDirty=true;
  }
  function setBow(v,internal=false,side=0){
    if(sim?.visit&&v)sim.visit.angle=0;
    if(!internal)optics.close();
    drag=null;
    view.resetLook(side);
    bow=v; pressed('bow',v&&!side);pressed('overhead',!v);
    pressed('wingPort',side<0);pressed('wingStarboard',side>0);
    document.body.classList.toggle('bridgeView',v);
    if(!v) view.center();
    mapDirty=true;
  }
  function wideView(){
    if(bow) setBow(false);
    view.wide();mapDirty=true;
  }
  function syncClock(){
    const v=sim.west;
    document.body.classList.toggle('western',!!v);
    $('westOptions').hidden=!v;
    for(const option of $('westShip').querySelectorAll('[data-route]'))option.hidden=option.dataset.route!==sim.mode;
    restrictSelect($('westShip'),sim.mode,en);
    $('westShip').title=limitNote(sim.mode,en);
    $('westShipNote').hidden=!v||!civilianNotice(sim.mode,en);
    $('westShipNote').textContent=civilianNotice(sim.mode,en);
    const notice=cubaNotice(sim.mode,en),box=$('cubaNotice');
    box.hidden=!notice;
    if(notice){
      if(box.dataset.route!==sim.mode)box.open=true;
      t('cubaShips',notice.ships);
      t('cubaCargo',notice.cargo);
    }
    box.dataset.route=sim.mode;
    const starts=sim.mode==='ondoKure'?ondoStarts:regions[sim.mode]?.starts??bisanStarts[sim.mode];
    for(const o of $('westPart').options)if(+o.value<3)o.textContent=starts?tr(...starts[+o.value]):regions[sim.mode]?.port?
      portStart(sim.mode,+o.value,en):en?o.dataset.en:o.dataset.ja;
    for(const option of $('westPart').querySelectorAll('[data-route]'))option.hidden=option.disabled=option.dataset.route!==sim.mode||
      ['126','127'].includes(option.value)&&!sim.own.spec.coastal499&&!approachPatrol(sim.own.spec)||ulcvStart(option.value)&&!isUlcv(sim.own)||tatsumiPart(option.value)&&!fitsTatsumi(sim.own.spec)||inletPart(option.value)&&!inletFits(sim.own.spec)||isSakura(sim.mode,+option.value)&&!fitsSakura(sim.own.spec);
    $('tideChoice').hidden=!v?.westPath;
    pressed('flowarchive',flow==='archive');pressed('flowN',flow==='N');pressed('flowS',flow==='S');
    t('flowN',tr('模擬 北流','Sim N'));t('flowS',tr('模擬 南流','Sim S'));
    $('fixedTime').hidden=$('fixedTime').disabled=publicEdition;
    t('fixedTime',v?tr('演習','Exercise'):tr('添付例','Sample'));
    const kanmon=sim.mode.startsWith('kanmon'),kii=['kiiOsaka','kiiNaruto','awaji','naruto'].includes(sim.mode);
    const title=v?.route.tane?['種子島・屋久島','Tanegashima / Yakushima']:v?.route.sakura?['桜島フェリー','Sakurajima Ferry']:regions[sim.mode]?.shortLabel??regions[sim.mode]?.label;
    for(const key of ['bisan','hiroshima']){
      const opt=$('situation').querySelector('option[value="'+key+'"]');
      if(opt){
        opt.dataset.offshoreLabel??=opt.textContent;
        opt.textContent=key===sim.mode&&v?.route.shodo?tr(v.route.name,v.route.en):opt.dataset.offshoreLabel;
      }
    }
    const nagoyaOption=$('situation').querySelector('option[value=irago]');
    if(nagoyaOption)nagoyaOption.textContent=v?.route.nagoya?tr(v.route.nagoya.ja,v.route.nagoya.en):tr(...regions.irago.route);
    const islandRoute=$('situation').querySelector('option[value="ryukyu"]');
    if(islandRoute)islandRoute.textContent=v?.route.sakura||v?.route.tane||v?.route.nahaEntry||isCall(sim.mode,+acceptedPart)?tr(...regions.ryukyu.starts[+acceptedPart]):tr(...regions.ryukyu.route);
    t('regionName',v?.route.shodo?(v.route.shodo.atata?tr('小方・阿多田島','Ogata / Atata'):tr('小豆島','Shodoshima')):v?.route.chart?title[en?1:0]:v?(kanmon?tr('関門海峡','Kanmon Strait'):kii?tr('紀伊水道','Kii Channel'):tr('瀬戸内海','Seto Inland Sea')):tr('浦賀水道','Uraga Channel'));
    t('regionEn',en?'SHIP SIMULATOR':v?.route.chart?title[1].toUpperCase():v?(kanmon?'KANMON STRAIT':kii?'KII CHANNEL':'SETO INLAND SEA'):'URAGA CHANNEL');
    $('morningTime').title=tr('出航日の朝8時に変更','Switch to 08:00 on the departure date');
    const real=waiting==='capture'||sim.feed.real&&!sim.feed.presetTime;
    const am=sim.feed.presetTime||waiting==='morning';
    const c=departureParts(sim.mode,sim.epoch);
    pressed('fixedTime',!real&&!am);pressed('realTime',real);
    for(const [key,h] of [['morningTime',8],['nightTime',20]])pressed(key,am&&!request.history&&c.hour===h&&c.minute===0);
    pressed('history',am&&!!request.history);
    $('nightTime').title=tr('出航日の夜8時に変更','Switch to 20:00 on the departure date');
    $('aisDetails').disabled=!!waiting;
    $('realTime').title=tr('この海域で最初に取得したAISを使用。実時間の気象・表層流は初回のみ取得','Use the area AIS snapshot. Capture current forecasts once per area.');

    feedClock=-1;mapDirty=true;
  }
  function chooseWeather(target,wx){
    target.feed.weatherMissing=!wx;
    target.feed.weather=wx??presetWeather('fair',target.own,target.epoch);
    if(view.windOverride!=null)target.feed.weather={...target.feed.weather,wind:view.windOverride,wave:undefined,waveTime:undefined};
    target.feed.baseWeather=target.feed.weather;
    target.feed.weather=adjustedWeather(target.feed.baseWeather,target.conditions);
    if(target.currentAt&&(wx?.weatherFetched||target.conditions?.current!=null||target.conditions?.set!=null))
      setWater(target,target.epoch,target.currentAt);
  }
  async function sampleNow(target,mode){
    const trip=departureFeeds(target.own,mode,request,sky,target.epoch);
    pendingDeparture=trip;
    const reserve=target.traffic;
    target.traffic=[];
    target.epoch=trip.start;
    target.feed.presetTime=mode==='morning';
    target.feed.simulated=mode==='morning'&&!!request.simulated;
    target.feed.historyRequested=mode==='morning'&&!!request.history;
    chooseWeather(target,presetWeather(sky,target.own,trip.start)??savedWeather(target.own,trip.start));
    if(request.scene)installScene(target,request.scene);
    const current=()=>target===sim&&pendingDeparture===trip;
    try{
      const record=await trip.record;
      if(!current()||target.ended)return;
      if(target.trafficScene){
        // Chiba already has the local chart's current and tide. A scene-only
        // departure may return a fixed water sample rather than an interpolator.
        if(!target.west&&typeof record.water==='function')setWater(target,record.epoch,(_,x,z)=>record.water(record.epoch,x,z));
      }
      else if(record.simulated)applyTraining(target,record,reserve);
      else{applyCapture(target,record);captured=record;}
    }catch(error){
      if(!current()||target.ended||target.trafficScene)return;
      fallbackTraffic(target,reserve);
      target.feed.failed=mode==='morning'&&request.history?'morning':true;
      target.feed.limited=error instanceof AISLimit;
      if(mode==='morning')target.feed.target=trip.start;
      // An AIS outage does not invalidate a successful marine forecast.
      if(!target.west&&trip.water){
        const field=await trip.water;
        if(current()&&!target.ended)setWater(target,trip.start,(_,x,z)=>field(trip.start,x,z));
      }
    }finally{
      const wx=await trip.weather.catch(()=>null);
      if(current()){
        pendingDeparture=null;
        waiting=false;
        if(!target.ended){
          chooseWeather(target,wx);
          if(captured)captured={...captured,weather:wx};
          checkpoints.begin();
        }
        syncClock();
      }
    }
  }
  let acceptedPart='0';
  function stopPolarSwitch(){
    select.value=sim.scenario??sim.mode;
    $('westShip').value=Object.keys(ships).find(key=>ships[key]===sim.own.spec)??situations[sim.mode]?.[0];
    $('westPart').value=acceptedPart;
    $('areaStatus').hidden=false;
    $('areaStatus').textContent=syowaBlocked(en)+tr('。スタート画面で砕氷船を選んでください（ゲーム内の制限）。',' · Select one on the start screen (simulator rule).');
  }
  function restart(mode='restart'){
    if(request.rescue&&select.value!=='free')delete request.rescue;
    // Restrict before restrictSelect can substitute a permitted ship automatically.
    if(select.value==='syowa'&&excluded('syowa',$('westShip').value))return stopPolarSwitch();
    optics.close();
    closePortGuide();
    navMap.close();
    bridgeChoice++;
    const id=$('situation').value;
    const changed=(sim.west||itineraries[id])&&(sim.mode!==id||!sim.west);
    if(request.y4&&mode==='restart'&&id==='yoshikura-escort150')mode='y4';
    if(publicEdition&&(mode==='fixed'||(mode==='restart'&&(changed||!captured)))){
      mode=request.calendar||request.history&&sim.feed?.presetTime?'morning':'capture';
    }
    const departure=mode==='morning'?request.at:mode==='capture'?Date.now():mode==='restart'&&!changed&&captured?(captured.epoch??captured.target??captured.fetched):chosenEpoch;
    restrictSelect($('westShip'),id,en);
    if(ulcvStart($('westPart').value)&&(id!=='bayTokyo'||$('westShip').value!=='container400'))$('westPart').value='0';
    if(tatsumiPart($('westPart').value)&&(id!=='bayTokyo'||!fitsTatsumi(ships[$('westShip').value])))$('westPart').value='0';
    if(inletPart($('westPart').value)&&(id!=='bayTokyo'||!inletFits(ships[$('westShip').value])))$('westPart').value='0';
    if(['126','127'].includes($('westPart').value)&&(id!==$('westPart').selectedOptions[0]?.dataset.route||!ships[$('westShip').value]?.coastal499&&!approachPatrol(ships[$('westShip').value])))$('westPart').value='0';
    const part=+$('westPart').value;
    const pilot=id==='izuRun'&&part===beachPart&&$('westShip').value!=='transport80'?
      {blocked:true,message:tr('着浜練習は輸送艦80m級のみ','80 m transport required')}:
      !sadoFits(sadoSite(id,part),ships[$('westShip').value])||!izuFits(izuPort(id,part),ships[$('westShip').value])?
      {blocked:true,message:tr('模擬岸壁の対象船外。小さい船を選択。','Select a smaller ship for this berth.')}:
      isYamato(id,part)&&!fitsYamato(ships[$('westShip').value])?
      {blocked:true,message:tr('倭口は内航499総トン型、73m級カーフェリー、全長73m以下かつ喫水5m未満の巡視船艇を選択。','Select a 499 GT coaster, the 73 m car ferry or a patrol craft up to 73 m with draft under 5 m.')}:
      !shodoFits(shodoStart(id,part),$('westShip').value)?{blocked:true,message:tr('小豆島の対象船を選んでください。','Choose a vessel for Shodoshima.')} :isTane(id,part)&&!fitsTane(ships[$('westShip').value],part)?
      {blocked:true,message:tr('このコースの指定船型を選んでください。','Select the vessel for this crossing.')}:
      isIseFerry(id,part)&&$('westShip').value!=='ferry73'&&!ships[$('westShip').value]?.patrol?
      {blocked:true,message:tr('73m級カーフェリーまたは巡視船艇を選択。','Select the 73 m car ferry or a patrol vessel.')}:
      isSakura(id,+$('westPart').value)&&!fitsSakura(ships[$('westShip').value])?
      {blocked:true,message:tr('桜島の模擬経路は全長175 m以下です。','Simulated Sakurajima crossing · LOA ≤175 m.')}:
      pilotCheck(id,$('westShip').value,departure,+$('westPart').value);
    if(pilot.blocked){
      $('situation').value=sim.mode;
      $('westShip').value=Object.keys(ships).find(k=>ships[k]===sim.own.spec)??situations[sim.mode]?.[0];
      $('westPart').value=acceptedPart;
      restrictSelect($('westShip'),sim.mode,en);
      $('areaStatus').textContent=pilot.message;
      $('areaStatus').hidden=false;
      return;
    }
    if(request.scene&&(request.history||request.sceneFor!==id||!validTrafficScene(id,request.scene)))request.scene='';
    acceptedPart=$('westPart').value;
    $('areaStatus').hidden=true;
    pendingDeparture=null;
    checkpoints.clear();routeSignals.cancel();horn.cancel();radio.reset();
    if(changed)captured=null;
    if(mode==='morning'){
      chosenEpoch=request.at;
      if(changed&&request.calendar)request.simulated=launch.simulatedFor(id);
      if(!hasCalendarTraffic(id))request.simulated=false;
    }
    if(request.scene==='dezu'&&(acceptedPart!=='127'||$('westShip').value!=='oil499'))request.scene='';
    if(request.scene==='works'&&(acceptedPart!=='127'||$('westShip').value!=='coastal499'))request.scene='';
    sim=itineraries[id]?startWest(ships,id,$('westShip').value,flow,Number($('westPart').value),departure,Number($('launchGroupSpeed').value)||12,request.scene):startSim(ships,ais,coastIndex,id);
    if(!sim.own.spec.patrol)applyPilotBoarding(sim,sim.west?Number(acceptedPart):0,rulesFor(id).fields.boarding);
    $('ghostSettings').hidden=!!sim.own.spec.patrol;
    if(sim.own.spec.patrol)ghosts.terminate();
    keepCharts(id);
    if(!sim.west)$('westShip').value=situations[id][0];
    silenceBugle();
    sim.atPark=id==='historic132';
    sim.freeSailing=!!sim.freeSailing||!!sim.west?.route?.shodo?.stop||!!sim.west?.route?.shodo?.quay||!!sim.west?.route?.shodo?.tide||!!sim.west?.route?.nagoya?.face||!!regions[id]?.free||!!regions[id]?.port||['bunkerPractice','anchorPractice','tugPractice','yoshikura','taura','historic132'].includes(sim.mode);
    sim.filmClock=0;sim.filmStart=null;
    $('parkIntro').hidden=!sim.atPark;
    if(sim.atPark){
      ambience.close();
      ambience.update(sim,false,view);
      readyBugle();
      $('parkIntro').style.setProperty('--veil','0');
      $('filmBar').style.width='0%';
      $('leavePark').focus({preventScroll:true});
    }
    document.body.classList.toggle('parked',sim.atPark);
    sim.conditions=sim.syowa?{}:manualSea;
    sim.driftOff=!drift&&sim.conditions.current==null&&sim.conditions.set==null;
    $('helmConditions').hidden=!!sim.syowa;
    helmTune.set(sim.conditions);helmTune.close();
    if(sim.west&&!drift)resetWest(sim,false,sim.epoch);
    visualTime=0;lastMap=-1;sailing.reset();
    // Long-range steering is also available on the AIS-enabled Cuba chart.
    const syntheticOnly=!!sim.west?.route.iseFerry||!!request.rescue||regions[id]?.long||id==='bunkerPractice';
    waiting=!syntheticOnly&&(mode==='capture'||mode==='morning')?mode:false;
    if(syntheticOnly){captured=null;if(!request.rescue&&id!=='bunkerPractice')fallbackTraffic(sim,sim.traffic);}
    if(mode!=='restart')captured=null;
    if(!sim.west)useSample(sim,ais,false,departure);
    if(captured){
      try {applyCapture(sim,captured);}
      catch {if(sim.west)resetWest(sim,true,chosenEpoch);else useSample(sim,ais,true,chosenEpoch);}
    }
    if(waiting)sampleNow(sim,mode);
    else{
      if(request.scene&&id!=='bunkerPractice')installScene(sim,request.scene);
      chooseWeather(sim,captured?captured.weather:presetWeather(sky,sim.own,sim.epoch)??sim.feed.weather);
    }
    // Synthetic traffic on the long routes does not disable the marine feed.
    // Keep polar stations and scenarios with prescribed conditions separate.
    if(syntheticOnly&&sky==='auto'&&!sim.syowa&&!request.rescue&&id!=='bunkerPractice'&&
      (mode==='morning'||mode==='capture')){
      const target=sim;
      const job=pendingDeparture=autoWeather(sim.own,mode==='capture',sim.epoch);
      job.then(wx=>{
        if(target!==sim||pendingDeparture!==job||target.ended)return;
        pendingDeparture=null;chooseWeather(target,wx);feedClock=-1;
      });
    }
    if(id==='yoshikura-escort150'&&(mode==='y4'||(mode==='restart'&&request.y4))){
      startCall(sim);request.y4=true;waiting=false;
    }else delete request.y4;
    if(request.rescue)recovery.begin(sim,request.rescue);
    preparePolar(sim,sky,()=>{mapDirty=true;});
    $('ending').hidden=true;$('notice').hidden=true;orderBase=indicated(sim.own);sim.own.routeSpeed=orderBase===routeKnots()&&merchantGear(sim.own.spec);panel();toggleHold(false);setBow(false);syncClock();setClean(false);
    startFlights(sim);
    if(!waiting&&!sim.rescue)checkpoints.begin();
    $('trackPilot').hidden=!sim.ocean;
    configureRates();
    setRate(0);chartChange(-4);
    if(id==='tugPractice')view.orbit(300,72);
    if(id==='bunkerPractice')view.orbit(190,72);
    if(sim.west?.route?.shodo?.tide||sim.west?.route?.shodo?.stop)view.center();
    if(sim.west?.route?.shodo?.quay)view.orbit(-sim.west.route.shodoQuay.dir*112+57,70);
    // Start on the water side, clear of the bridge cables and gantry cranes.
    const berth=sim.west?.route.exercise;
    if((berth?.ulcv&&berth.part!==154)||(berth?.part===130&&sim.own.spec.appearance==='ferry199'))view.orbit(245,58);
    if(id==='historic263')view.orbit(-338,21);
    if(['kurofune','destroyer129','destroyer118a','destroyer118b'].includes(id))view.orbit(-185,8);
  }
  function leavePark(){
    silenceBugle();
    sim.atPark=false;$('parkIntro').hidden=true;document.body.classList.remove('parked');
    visualTime=filmLength;view.center();keys.clear();toggleHold(false);sailing.reset();mapDirty=true;
    if(!waiting&&!sim.rescue)checkpoints.begin();
  }
  clicks('leavePark',leavePark);
  clicks('returnPark',returnHome);
  for(const [key,hour] of [['morningTime',8],['nightTime',20]])clicks(key,()=>{
    const {date}=departureParts(sim.mode,sim.epoch);
    sky='auto';const at=departureInstant(sim.mode,date,hour,0);
    request={at,ids:morningIds,calendar:true,simulated:!!sim.feed.simulated};restart('morning');
  });
  if(!publicEdition)clicks('fixedTime',()=>restart('fixed'));
  clicks('realTime',()=>{sky='auto';request={at:fixedEpoch,ids:morningIds,custom:false};restart('capture');});
  select.onchange=async()=>{
    select.blur();
    const id=select.value,revision=++bridgeChoice,status=$('areaStatus');
    if(id==='syowa'&&sim.own.spec!==ships.icebreaker)return stopPolarSwitch();
    const restriction=civilianNotice(id,en);
    if(restriction&&navalHull(sim.own.spec)){
      select.value=sim.scenario??sim.mode;
      status.hidden=false;
      status.textContent=restriction+tr('。民間船に変更してから出航してください。',' Select a civilian vessel before departure.');
      return;
    }
    const task=prepareArea(id);
    if(task){
      // The current ship and chart remain a valid pair throughout loading.
      // A restart or a return to the title cancels this change of voyage.
      select.value=sim.mode;
      toggleHold(true);
      status.hidden=false;
      status.textContent=tr('海域を読み込み中…','Loading chart…');
      try{await task;}
      catch{
        if(revision===bridgeChoice)status.textContent=tr('読み込み失敗。航路を選び直してください。','Load failed. Select the route again.');
        return;
      }
      if(revision!==bridgeChoice||launch.isOpen()||sim.ended)return;
      select.value=id;
    }
    $('westPart').value='0';flow='archive';
    if(id==='ryukyu')$('westShip').value='ferry145';
    if(id==='syowa'){
      request={at:syowaEpoch(0),ids:morningIds,calendar:true,polar:true};
    }else if(id==='ikiTsushima'){
      $('westPart').value='144';$('westShip').value='ropax';
      if(!request.calendar&&!request.history)request={at:ikiEpoch(144),ids:morningIds,calendar:true,nightFerry:true};
    }else if(request.nightFerry||request.polar)request={at:fixedEpoch,ids:morningIds,custom:false};
    restart(id==='encounter'?'fixed':'restart');
  };
  for(const id of ['westShip','westPart'])$(id).onchange=()=>{
    $(id).blur();
    const sd=shodoStart(sim.mode,$('westPart').value);
    if(sd&&!shodoFits(sd,$('westShip').value))$('westShip').value=sd.ship;
    const ng=nagoyaStart(sim.mode,$('westPart').value);
    if(ng&&(id==='westPart'&&!ships[$('westShip').value]?.patrol||!nagoyaFit(ng,ships[$('westShip').value])))$('westShip').value=ng.ship;
    if(id==='westPart'&&!ships[$('westShip').value]?.patrol&&isIseFerry(sim.mode,+$('westPart').value))$('westShip').value='ferry73';
    if(id==='westPart'&&isYamato(sim.mode,+$('westPart').value)&&!fitsYamato(ships[$('westShip').value]))$('westShip').value='coastal499';
    if(id==='westPart'&&!ships[$('westShip').value]?.patrol&&isTane(sim.mode,+$('westPart').value))$('westShip').value=taneShip(+$('westPart').value);
    if(id==='westPart'&&sim.mode==='ikiTsushima'){
      const k=+$('westPart').value;
      if(request.nightFerry)request.at=ikiEpoch(k);
      if(['cargoFerry121','ropax'].includes($('westShip').value))$('westShip').value=viaAshibe(k)?'ropax':'cargoFerry121';
    }
    if(id==='westPart'&&sim.mode==='syowa'&&request.polar)request.at=syowaEpoch(+$('westPart').value);
    restart('fixed');
  };
  for(const key of ['archive','N','S'])clicks('flow'+key,()=>{if(flow!==key){flow=key;restart('fixed');}});
  clicks('voyage',()=>{
    if(!sim.west)return;
    const note=$('voyagePanel').querySelector('p'),chart=sim.west.route.chart;
    if(chart?.deepWater)note.textContent=tr('白破線は選択航路、水色は対向、紫は深喫水船用、黄緑は横断。斜線はエリア外。各経路は推定。実航海には使用不可。','White · selected. Cyan · opposing. Purple · deep-water. Lime · crossing. Hatching · outside. Estimated routes. Not for navigation.');
    else note.textContent=chart?.fairways?tr('白破線は選択中の参考航路、水色は対向航路。斜線はエリア外。水深は推定です。実航海には使用不可。','White dashes · selected route. Cyan · opposing traffic. Hatching · outside area. Estimated depths. Not for navigation.'):tr(note.dataset.ja,note.dataset.en);
    if(regions[sim.mode]?.long)note.textContent=tr('斜線はエリア外。白破線は推定参考線。実航海には使用不可。','Hatching outside limits. Estimated track. Not for navigation.');
    if(sim.mode==='blackFree')note.textContent=tr('黒海・アゾフ海　自由航行。斜線はエリア外、白破線は推定参考線。現実の情勢を反映していません。','Black Sea & Sea of Azov · Free sailing. Hatched area outside bounds. Simulation only.');
    if(chart?.ortho)note.textContent=tr('白破線は練習用の参考航路、斜線はエリア外。標識位置は一部推定。実航海には使用不可。','White dashes show the practice route. Hatching marks the area outside. Some positions are estimated. Not for navigation.');
    if(regions[sim.mode]?.nz)note.textContent=tr(...nzHint);
    if(chart?.avoidance)note.textContent=tr('橙はフロリダキーズ船舶回避区域。白と水色は模擬往復コースで、法定分離通航帯を示すものではありません。実航海には使用不可。','Amber · Florida Keys Areas To Be Avoided. White and cyan · simulated tracks, no TSS implied. Not for navigation.');
    if(sim.mode==='cubaLoop')note.textContent=tr('白破線は選択区間。水色は浅瀬の推定範囲、橙は礁の概略。未収録の浅瀬・礁もあります。実航海には使用不可。','White · selected track. Turquoise · estimated shoals. Amber · approximate reefs. Incomplete coverage. Not for navigation.');
    if(sim.west.geography?.mode==='bay')note.textContent=tr('赤線は航路境界、紫は京浜港の錨地（概略）、橙は検疫区域、白破線は練習経路。実航海には使用不可。','Red · fairway boundaries. Violet · Keihin anchorages. Amber · quarantine. White dashes · training track. Not for navigation.');
    if(bisanRoute(sim.mode))note.textContent=tr('水色破線は推定中央線、白破線は練習経路。標識を選ぶと灯質などを表示します。実航海には使用不可。','Cyan dashes · estimated centre lines. White dashes · exercise track. Select an aid for details. Not for navigation.');
    $('tideVectors').hidden=!sim.west.westPath;
    tideCaption();
    callPanel(sim,$('amamiCalls'),en,()=>{
      sim.west.water(sim.epoch+sim.time*1000,sim.own.x,sim.own.z);
      drawVoyage($('voyageMap'),sim,en);mapDirty=true;
    });
    keys.clear();$('voyagePanel').showModal();
    t('voyageTitle',sim.mode==='cubaLoop'?tr(...regions.cubaLoop.starts[sim.west.part]):tr(sim.west.route.name,sim.west.route.en));
    drawVoyage($('voyageMap'),sim,en);
  });
  function tideCaption(){
    const on=!!sim.west?.vectors;
    $('tideVectors').setAttribute('aria-pressed',String(on));
    $('tideVectors').textContent=tr('来島の推定潮流','Kurushima · est. flow')+' (kt)'+(on?' ON':' OFF');
  }
  clicks('tideVectors',()=>{
    if(!sim.west?.westPath)return;
    sim.west.vectors=!sim.west.vectors;
    tideCaption();drawVoyage($('voyageMap'),sim,en);mapDirty=true;
  });
  clicks('voyageClose',()=>$('voyagePanel').close());
  $('voyagePanel').addEventListener('close',()=>{sailing.reset();mapDirty=true;});
  function setClean(hide){
    if(hide)closePortGuide();
    if(hide)ambience.close();
    clean=hide;
    document.body.classList.toggle('clean',clean);
    pressed('displayToggle',clean);
    t('toggleText',clean?tr('表示','Show'):tr('非表示','Hide'));
    const label=$('toggleText').textContent+' (V)';
    $('displayToggle').title=label;
    $('displayToggle').setAttribute('aria-label',label);mapDirty=true;
  }
  clicks('displayToggle',()=>setClean(!clean));setClean(false);
  function guide(){
    if(manual.open) manual.close();
    else {keys.clear();manual.showModal();$('paused').hidden=true;}
  }
  manual.addEventListener('close',()=>toggleHold(paused));
  manual.addEventListener('click',e=>{
    const r=manual.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)manual.close();
  });
  clicks('guide',guide);clicks('dismiss',guide);clicks('restart',restart);clicks('again',restart);
  clicks('credits',()=>{
    keys.clear();
    showVesselSources($('vesselSources'),sim.own.spec,en);
    $('creditPanel').showModal();
    $('creditPanel').scrollTop=0;
  });
  clicks('closeCredits',()=>$('creditPanel').close());
  $('creditPanel').addEventListener('close',()=>{sailing.reset();mapDirty=true;});
  clicks('hold',()=>toggleHold(!paused));
  clicks('bow',()=>setBow(true)); clicks('overhead',()=>setBow(false));
  clicks('wingPort',()=>setBow(true,false,-1));
  clicks('wingStarboard',()=>setBow(true,false,1));
  clicks('language',()=>{
    en=!en;document.documentElement.lang=en?'en':'ja';
    ambience.labels();
    for(const el of deck) el.textContent=el.dataset[en?'en':'ja'];
    for(const o of $('westPart').options)if(o.dataset.en&&o.dataset.ja)o.textContent=tr(o.dataset.ja,o.dataset.en);
    t('language',tr('EN','JA'));
    $('language').title=tr('English','Japanese');
    $('guide').title=tr('操作方法（H）','Controls (H)');
    $('logOpen').ariaLabel=$('logOpen').title=tr('記録から再開 (L)','Resume from a save (L)');
    $('resumePoint').ariaLabel=tr('再開時刻','Resume time');
    $('restart').title=tr('最初から（R）','Restart (R)');
    $('in').title=tr('海域図を拡大','Zoom in');$('out').title=tr('海域図を縮小','Zoom out');
    $('dismiss').title=tr('閉じる','Close');
    panel();toggleHold(paused);setClean(clean);syncClock();labelPanels();
    try{localStorage.setItem('uraga.language',en?'en':'ja');}catch{}
    document.title=tr('浦賀水道シミュレーター α版','Uraga Channel · Ship Simulator α');
    window.dispatchEvent(new Event('uraga-language'));
    helmLanguage(en);
    referenceLabels(en);
    const includeWest=$('westMarks').childElementCount>0;
    $('marks').replaceChildren();$('westMarks').replaceChildren();
    for(const m of [...named,...harborLights])listMark(m);
    if(includeWest)westernMarks.forEach(listMark);
  });
  function chartChange(delta){
    const zoom=chart.change(delta);$('in').disabled=zoom===4;$('out').disabled=zoom===0;mapDirty=true;
  }
  clicks('in',()=>chartChange(1));clicks('out',()=>chartChange(-1));
  $('map').addEventListener('click',event=>{if(!openLight(event,en))wideView();});
  $('map').title='標識を選んで詳細・他の場所で俯瞰 / Select a light or zoom out (M)';
  $('voyageMap').addEventListener('click',event=>openLight(event,en));
  clicks('aidClose',()=>$('aidPanel').close());
  $('aidPanel').addEventListener('close',()=>{delete $('aidPanel').dataset.side;sailing.reset();keys.clear();mapDirty=true;});
  clicks('routeOverlay',()=>{
    sim.hideRoutes=!sim.hideRoutes;
    pressed('routeOverlay',!sim.hideRoutes);
    mapDirty=true;
  });
  clicks('ownMotion',()=>{
    sim.hideOwnMotion=!sim.hideOwnMotion;
    pressed('ownMotion',!sim.hideOwnMotion);
    mapDirty=true;
  });
  const presets=[...$('presets').querySelectorAll('[data-rate]')];
  const oceanRates=presets.filter(el=>Number(el.dataset.rate)>=1000);
  const pace=$('pace');
  function configureRates(){
    const max=rateCeiling(sim);
    for(const btn of presets){
      btn.hidden=Number(btn.dataset.rate)>max;
      btn.disabled=false;
    }
    pace.max=presets.findLastIndex(btn=>!btn.hidden);
    $('presets').classList.toggle('openWater',max>=1000&&!sim.ocean);
  }
  configureRates();
  function toggleRam(){
    if(!sim.syowa||sim.ended)return;
    if(!setManualRam(sim,!sim.syowa.manualRam))return;
    if(dockingActive(sim))setDocking(sim,false);
    if(rate>=1000)setRate(0);
    orderBase=indicated(sim.own);refreshTrim();mapDirty=true;
  }
  $('trackPilot').onclick=()=>{if(sim.ocean){
    if(sim.syowa?.manualRam){toggleRam();return;}
    if(dockingActive(sim))setDocking(sim,false);
    manualControl(sim);
    setPilot(sim,!sim.ocean.pilot);if(!sim.ocean.pilot)setRate(0);mapDirty=true;
  }};
  // The selected rate remains the target. Compare actual simulated time with
  // uncapped active wall time so slow frames do not silently overstate it.
  let rateWall=0,rateAdvanced=0;
  function observeRate(wallSeconds,simSeconds){
    if(wallSeconds>0){
      rateWall+=wallSeconds;rateAdvanced+=simSeconds;
      if(rateWall<1)return;
    }
    const actual=rateWall?rateAdvanced/rateWall:rate;
    // Show elapsed simulation time per second even at modest acceleration.
    const showActual=wallSeconds>0&&(rate>1||actual<rate*.98);
    $('rateLabel').hidden=showActual;
    $('effectiveRate').hidden=!showActual;
    if(showActual){
      t('effectiveRate',tr('実効 ','Actual ')+(actual<10?actual.toFixed(1):Math.round(actual))+'×');
      $('effectiveRate').title=tr('実時間に対する進み方。右の値は設定倍率','Simulation seconds per real second. Selected speed on the right');
    }
    rateWall=rateAdvanced=0;
  }
  function setRate(index,automatic=null) {
    const requested=Number(presets[index].dataset.rate);
    const result=automatic??chooseRate(sim,requested);
    rate=result.rate;
    index=presets.findIndex(btn=>Number(btn.dataset.rate)===rate);
    clockStatus(result.note);
    observeRate(0,0);
    t('factor',rate+'×');$('factor').style.color=rate===3?'#ffa1c1':'';
    const percent=100*index/Number(pace.max);
    pace.value=index;
    pace.setAttribute('aria-valuetext',rate+'×');
    pace.style.setProperty('--track','linear-gradient(to right,#78efda '+percent+'%,#557484 '+percent+'%)');
    presets.forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
  }
  pace.oninput=()=>setRate(pace.valueAsNumber);
  presets.forEach((el,index)=>el.onclick=()=>{el.blur();setRate(index);});
  setRate(0);
  let dialLimit=30;
  const dialPosition=a=>(50+50*a/dialLimit)+'%';
  function rudderScale(p){
    dialLimit=rudderRange(p);
    $('ticks').replaceChildren();
    $('rudderGauge').setAttribute('aria-valuemin',-dialLimit);
    $('rudderGauge').setAttribute('aria-valuemax',dialLimit);
    $('rudScale').style.setProperty('--degrees',String(2*dialLimit));
    for(let angle=-dialLimit;angle<=dialLimit;angle+=5){
    const tick=document.createElement('span');
    tick.style.left=dialPosition(angle);tick.textContent=Math.abs(angle);
    if(!angle)tick.className='zero';
    $('ticks').append(tick);
    }
  }
  function helm(angle){
    manualControl(sim);
    if(sim.anchor)return;
    if(dockingActive(sim))setDocking(sim,false);
    if(sim.syowa)setPilot(sim,false);
    commandHelm(sim.own,angle);mapDirty=true;
  }
  for(let n=1;n<=10;n++)$('shiftAngle').add(new Option(n+'°',String(n),n===5,n===5));
  $('shiftAngle').onchange=()=>{$('shiftAngle').blur();mapDirty=true;};
  for(const [id,side] of [['toPort',-1],['toStarboard',1]]){
    clicks(id,()=>{if(!sim.ended&&!sim.anchor){manualControl(sim);if(dockingActive(sim))setDocking(sim,false);changeHeading(sim.own,side*Number($('shiftAngle').value));}mapDirty=true;});
  }
  clicks('cancelAim',()=>helm(0));
  for(const btn of $('pivotOrders').querySelectorAll('button')){
    clicks(btn.id,()=>{
      if(sim.anchor||sim.ended||orderBase!==0)return;
      manualControl(sim);
      if(commandPivot(sim.own,Number(btn.dataset.pivot)))mapDirty=true;
    });
  }
  function trimName(mark){
    if(mark===0)return tr('赤黒なし','No trim');
    return (mark<0?tr('赤','R'):tr('黒','B'))+Math.abs(mark);
  }
  function refreshTrim(){
    for(const btn of $('trim').children){
      const mark=Number(btn.dataset.trim);
      const v=trimmedSpeed(sim.own.spec,orderBase,mark);
      btn.disabled=v===null;
      btn.title=trimName(mark)+'　'+(v===null?tr('指示範囲外','Unavailable'):tr('指示 ','Order ')+v.toFixed(1)+' kt');
      btn.setAttribute('aria-label',btn.title);
    }
  }
  function engine(v,adjust=false,routeSpeed=false){
    manualControl(sim);
    if(sim.anchor)return;
    if(dockingActive(sim))setDocking(sim,false);
    if(sim.syowa)setPilot(sim,false);
    sim.own.routeSpeed=routeSpeed;
    if(sim.berthing?.assisted){
      sim.berthing.y=0;
      sim.berthing.assisted=sim.berthing.braking=false;
    }
    if(!adjust){orderBase=v;refreshTrim();}
    commandSpeed(sim.own,v);mapDirty=true;
    bridgeSounds.order(sim,!paused&&!hasModal(),true);
  }
  function button(parent,label,action,key,value,style=''){
    const btn=document.createElement('button');
    btn.textContent=label;btn.type='button';btn.className=style;
    if(key)btn.dataset[key]=value;
    btn.onclick=()=>{btn.blur();if(!sim.ended)action();};
    $(parent).appendChild(btn);
  }
  let highSpeed=false;
  function routeKnots(){return sim.west?.speedLimit?Math.floor(sim.west.speedLimit*10)/10:12;}
  function panel(){
    readout.reset();
    highSpeed=fastHelm(sim.own.spec,sim.own.speed);
    const o=orders(sim.own.spec,sim.own.speed/KNOT);
    for(const id of ['steer','lever','trim'])$(id).replaceChildren();
    $('steer').ariaLabel=tr('手動舵角','Manual rudder');
    const commercial=merchantGear(sim.own.spec);
    rudderScale(sim.own.spec);
    $('steer').classList.toggle('wheelOrders',commercial);
    $('dash').classList.toggle('smcp',commercial);
    for(const d of o.angles){
      const amount=Math.abs(d),side=d<0?tr('取舵','PORT'):tr('面舵','STBD');
      const command=wheelOrder(d);
      button('steer',d?'':commercial?'MID':tr('舵中央','MID'),()=>helm(d),'rudder',d,d<0?'red':d>0?'green':'');
      const btn=$('steer').lastChild;
      if(d){
        const word=document.createElement('span');
        word.textContent=commercial?(d<0?'PORT':'STBD'):side;
        btn.append(word,amount+'°');
      }
      btn.title=commercial?command+' · '+amount+'°':tr('手動舵角　'+(d?side+amount+'°':'中央'),'Manual rudder · '+command);
      btn.setAttribute('aria-label',btn.title);
    }
    $('lever').classList.toggle('steam',!!sim.own.spec.steam);
    $('lever').classList.toggle('navy',o.navy);
    $('lever').classList.toggle('merchant',o.cargo);
    $('steer').classList.toggle('merchant',o.cargo);
    const back=document.createElement('div');
    back.id='astern';back.className='strip';
    const caption=document.createElement('span');
    caption.textContent=tr('後進','ASTERN');back.append(caption);
    $('lever').append(back);
    for(const choice of [...o.astern].reverse().concat([{v:0}],o.ahead)){
      const reverse=choice.v<0,abs=Math.abs(choice.v);
      const desc=reverse?tr('後進','Astern'):tr('前進','Ahead');
      const civil=tr(choice.ja,choice.en);
      const short=en?(o.cargo?({'Dead slow':'D.S.','Slow':'SL','Half':'HF','Full':'FL','Standard':'STD','Fleet':'Fleet','Flank':'Flank','Route':'Route','Service':'SVC','Sea full':'SEA','Cruise':'CRS','All ahead full':'FULL'})[civil]:abs):civil;
      const primary=o.navy&&!choice.speedOnly&&choice.v===12;
      const shipOrder=commercial&&choice.v?choice.en.toUpperCase():'';
      const label=shipOrder|| (choice.speedOnly?(reverse?abs:civil):!choice.v?tr('停止','STOP'):reverse?(o.cargo?short:abs):primary?tr('原速','STD'):o.navy&&abs>=18?tr(choice.ja.endsWith('速')?choice.ja:choice.ja+'速',short):short);
      const parent=reverse?'astern':'lever';
      button(parent,label,()=>engine(choice.v),'knots',choice.v,reverse?'red':primary?'primaryOrder':'');
      const btn=$(parent).lastChild;
      btn.title=choice.speedOnly?tr('シミュレーター設定 ','Simulated setting ')+desc+' '+abs+' kt':choice.v?desc+' '+civil+' · '+abs+' kt':tr('機関停止','Stop engine');
      if(shipOrder)btn.title=shipOrder+(reverse?' ASTERN':' AHEAD')+' · '+tr(choice.ja+desc+' · ','')+abs+' kt';
      if(shipOrder&&sim.own.spec.guardType&&choice.v===sim.own.spec.maxKnots)btn.title+=' · '+tr(...sim.own.spec.speedNote);
      else if(shipOrder&&choice.v!==sim.own.spec.maxKnots&&!((sim.own.spec.cadet||sim.own.spec.appearance==='patrol428')&&choice.v===sim.own.spec.serviceKnots))btn.title+=tr(' · 推定',' · Estimated');
      btn.setAttribute('aria-label',btn.title);
      if(shipOrder){
        btn.classList.add('merchantOrder');
        if(choice.en==='Dead slow'||choice.en==='Nav. full'){
          const word=document.createElement('span');word.className='orderWord';word.textContent=shipOrder;
          const compact=document.createElement('span');compact.className='abbreviated';compact.textContent=choice.en==='Dead slow'?'D.SLOW':'NAV FULL';
          btn.replaceChildren(word,compact);
        }
      }
      if(!choice.speedOnly&&(primary||o.cargo&&choice.v>0||o.navy&&choice.v>0&&!en)){
        const speed=document.createElement('small');speed.textContent=abs+' kt';btn.append(speed);
      }
    }
    const target=routeKnots();
    if(sim.own.spec.maxKnots>=target){
      button('lever',tr('航路','ROUTE'),()=>engine(target,false,true),'routeSpeed',target,'routePreset');
      const preset=$('lever').lastChild;
      const speed=document.createElement('small');speed.textContent=target+' kt';preset.append(speed);
      preset.title=tr('対水'+target+' ktを指示 · 本作の設定。実際のログ速を確認してください','Order '+target+' kt through water · simulator preset. Check actual STW.');
      preset.setAttribute('aria-label',preset.title);
    }
    $('trim').hidden=!o.navy||!!sim.own.spec.telegraph?.speedDisplay;
    if(!$('trim').hidden){
      for(const mark of TRIMS){
        button('trim',trimName(mark),()=>{
          const v=trimmedSpeed(sim.own.spec,orderBase,mark);
          if(v!==null)engine(v,true);
        },'trim',mark,mark<0?'red':mark>0?'black':'noTrim');
        if(mark===0){
          const a=document.createElement('span'),b=document.createElement('span');
          a.textContent=tr('赤黒','No ');b.textContent=tr('なし','trim');
          $('trim').lastChild.replaceChildren(a,b);
        }
      }
      refreshTrim();
    }
    mapDirty=true;
  }
  panel();
  function stepCommand(key){
    const o=orders(sim.own.spec,sim.own.speed/KNOT);
    const up=key==='up',right=key==='right';
    if(up||key==='down'){
      const values=[...o.astern.map(a=>a.v).reverse(),0,...o.ahead.map(a=>a.v)];
      const value=indicated(sim.own);
      engine(up?(values.find(v=>v>value)??values.at(-1)):(values.reverse().find(v=>v<value)??values.at(-1)));
    }else{
      const a=o.angles;
      const at=sim.own.helm||0;
      helm(right?(a.find(v=>v>at)??a.at(-1)):(a.findLast(v=>v<at)??a[0]));
    }
  }
  pace.addEventListener('pointerup',()=>pace.blur());
  // A tap pins a 3D contact. Dragging from the same spot still orbits the camera.
  function pinContact(id){
    if(id==null||clean||observing||sim.ended||!sim.traffic.some(s=>s.active!==false&&!s.reference&&String(s.id)===String(id)))return;
    selectContact(sim,id);mapDirty=true;
  }
  $('labels').addEventListener('click',e=>{
    const label=e.target.closest('.aim[data-ship-id]:enabled');
    if(label)pinContact(label.dataset.shipId);
  });
  document.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0) return;
    const label=e.target.closest('#labels > .aim[data-ship-id]');
    if(!label&&e.target!==$('scene'))return;
    if(!label)e.target.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false,label};
  });
  document.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId) return;
    if(!drag.moved&&Math.hypot(drag.sx-e.clientX,drag.sy-e.clientY)<6)return;
    drag.moved=true;
    if(drag.label){
      $('scene').setPointerCapture(e.pointerId);
      drag.label=null;
    }
    view.orbit(drag.x-e.clientX,e.clientY-drag.y,bow);
    drag.x=e.clientX;drag.y=e.clientY;mapDirty=true;
  });
  function endLook(e){
    if(drag?.id!==e.pointerId)return;
    const tap=e.type==='pointerup'&&!drag.moved&&!drag.label&&Math.hypot(drag.sx-e.clientX,drag.sy-e.clientY)<6;
    drag=null;
    if(!tap||observing||hasModal()||sim.ended||navMap.active)return;
    const ship=view.pickContact(e.clientX,e.clientY);
    if(ship!=null&&!clean){pinContact(ship);return;}
    const aid=view.pickAid(e.clientX,e.clientY);
    if(aid){
      keys.clear();
      $('aidPanel').dataset.side=e.clientX<innerWidth/2?'right':'left';
      showAid(aid,en);
    }
  }
  document.addEventListener('pointerup',endLook);
  document.addEventListener('pointercancel',endLook);
  document.addEventListener('lostpointercapture',e=>{if(e.target.id==='scene')endLook(e);});
  // Browsers can omit the click for a second finger while the first pans the view.
  const dash=$('dash');
  let secondTap=null;
  dash.addEventListener('touchstart',e=>{
    const btn=e.target.closest('button');
    secondTap=bow&&drag&&btn&&e.touches.length===2&&Array.from(e.touches).some(t=>t.target===$('scene')||t.target.closest('#labels'))
      ?{btn,start:e.changedTouches[0],time:e.timeStamp}:null;
  },{passive:true});
  dash.addEventListener('touchcancel',()=>{secondTap=null;});
  dash.addEventListener('touchend',e=>{
    const tap=secondTap;
    secondTap=null;
    if(!tap||!bow||!drag||e.touches.length!==1||e.timeStamp-tap.time>400)return;
    const {btn,start}=tap,end=e.changedTouches[0];
    if(start.identifier!==end.identifier||Math.hypot(end.clientX-start.clientX,end.clientY-start.clientY)>12)return;
    if(!btn.contains(document.elementFromPoint(end.clientX,end.clientY)))return;
    if(e.cancelable)e.preventDefault();
    btn.click();
  },{passive:false});
  $('scene').onwheel=e=>{
    e.preventDefault();
    if(!bow) {view.zoom(Math.exp(clamp(e.deltaY,-200,200)*.0016));mapDirty=true;}
  };
  const navKeys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
    KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down'};
  window.addEventListener('keydown',e=>{
    if(observing||$('aidPanel').open||document.querySelector('dialog.portReview[open]'))return;
    if(checkpoints.isOpen()||$('graphicsPanel').open||$('instrumentPanel').open)return;
    if(sim.atPark){
      if(['Escape','Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)leavePark();}
      return;
    }
    if(radio.isOpen()&&e.code==='Escape'){radio.close();return;}
    if(sim?.tender||launch.isOpen()||e.altKey||e.ctrlKey||e.metaKey) return;
    const k=e.code;
    if(dockingActive(sim)&&!hasModal()&&!navMap.active){
      if(e.target.closest?.('#drivePanel input')&&k.startsWith('Arrow'))return;
      if(k==='KeyN'){e.preventDefault();manualControl(sim);driveHUD.stop();return;}
      if(navKeys[k]||k==='KeyX'){e.preventDefault();manualControl(sim);return;}
    }
    if(!e.repeat&&!hasModal()&&!navMap.active&&!sim.ended&&optics.key(k)){e.preventDefault();return;}
    if(optics.active&&k==='KeyG')optics.close();
    if(k==='KeyG'&&!e.repeat&&!hasModal()&&!sim.ended&&!clean&&!observing){navMap.toggle();return;}
    if(navMap.active){
      if(k==='Escape'&&!hasModal()){navMap.escape();return;}
      if(['KeyC','KeyV','KeyM'].includes(k)){navMap.close();return;}
    }
    if(e.target.tagName==='SELECT'||e.target===pace&&k.startsWith('Arrow'))return;
    if(sim.atPark||anchors.dialog.open||tugs.dialog.open||aisPanel.open||historyPanel.open||forecastDialog.open||water.open||$('hornPanel').open||$('creditPanel').open||$('voyagePanel').open)return;
    if(manual.open){if(k==='KeyH'&&!e.repeat)guide();return;}
    if(k==='KeyL'&&!e.repeat&&!waiting){checkpoints.open();return;}
    if(k==='KeyR'){if(!e.repeat)restart();return;}
    if(sim.ended) return;
    if(k==='Space' && e.target.tagName==='BUTTON') return;
    if(navKeys[k]){
      e.preventDefault();
      if(!paused && !keys.has(navKeys[k])){
        keys.add(navKeys[k]);
        stepCommand(navKeys[k]);
      }
      return;
    }
    if(e.repeat) return;
    if(k==='Space'){e.preventDefault();toggleHold(!paused);}
    if(k==='KeyB'){e.preventDefault();routeSignals.cancel();horn.play(e.shiftKey);}
    if(k==='KeyV'){setClean(!clean);}
    if(k==='KeyC') setBow(!bow);
    if(!navMap.active&&(k==='BracketLeft'||k==='BracketRight'))setBow(true,false,k==='BracketLeft'?-1:1);
    if(k==='KeyM') wideView();
    if(k==='KeyN')engine(0);
    if(k==='KeyX')helm(0);
    if(k==='KeyH') guide();
  });
  window.addEventListener('keyup',e=>keys.delete(navKeys[e.code]));
  window.addEventListener('blur',()=>{keys.clear();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){keys.clear();drag=null;silenceBugle();if(sim.atPark)sim.filmStart=null;}
  });
  window.addEventListener('resize',()=>{view.resize();if($('voyagePanel').open)drawVoyage($('voyageMap'),sim,en);mapDirty=true;});
  clicks('lockSkip',()=>{if(releasePassage(sim)||skipLock(sim))mapDirty=true;});
  let chartStamp=-Infinity,frames=0,elapsed=0;
  const polarPanel=createPolarPanel(toggleRam);
  function hud(){
    if((sim.automatic||sim.visit?.auto)&&orderBase!==indicated(sim.own)){orderBase=indicated(sim.own);refreshTrim();}
    driveHUD.refresh();
    polarPanel(sim,en,clean||sim.ended||navMap.active||previewEpoch!==null);
    if(sim.ocean){
      pressed('trackPilot',!!sim.ocean.pilot);
      const manual=!!sim.syowa?.manualRam;
      for(const btn of oceanRates)if(btn.disabled!==manual)btn.disabled=manual;
      const max=presets.length-1-(manual?oceanRates.length:0);
      if(+pace.max!==max){
        pace.max=max;
        setRate(Math.min(+pace.value,max));
      }
    }
    sim.airChart=$('airChart').checked;
    const air=airStatus(sim,tr);
    if($('airInfo').textContent!==air)t('airInfo',air);
    routeSignals.update(observerSun(sim.epoch+sim.time*1000,sim.own));
    const edge=availableSpace(sim.own,sim.coast.bounds,sim.coast.closed);
    $('edgeWarning').hidden=sim.ended||edge>Math.max(550,sim.own.spec.length*4);
    if(!$('edgeWarning').hidden)t('edgeWarning',tr('エリア境界まで ','Area limit in ')+formatDistance(Math.max(0,edge)));
    const state=sim.west?.lock;
    const passageWait=sim.ocean?.wait;
    $('lockTransit').hidden=!state&&!passageWait;
    $('dash').inert=!!state||!!passageWait;
    if(passageWait){
      const [title,clock]=waitText(sim,tr);
      t('lockName',title);t('lockLevel',clock);
    }else if(state){
      const l=sim.west.locks[state.index];
      t('lockName',tr(l.name,l.en)+' · '+(state.step+1)+' / '+l.steps);
      t('lockLevel',tr('自動通過中　水位 ','In transit · Level ')+sim.west.waterLevel.toFixed(1)+' → '+l.to+' m');
    }
    const b=sim.own, speed=b.speed/KNOT;
    const deg=((b.heading/RAD)%360+360)%360;
    const hdg=String(Math.round(deg)%360).padStart(3,'0');
    t('bearing',hdg+'°');t('course',hdg);
    t('cardinal',
      ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(deg/22.5)%16]);
    t('speed',(Math.abs(speed)<.05?0:speed).toFixed(1));
    const foil=b.spec.appearance==='jetfoil30';
    if($('foilState').hidden===foil)$('foilState').hidden=!foil;
    if(foil){
      const stage=foilStage(speed);
      t('foilState',stage==='hull'?tr('艇走','Hull'):stage==='foil'?tr('翼走','Foiling'):tr('浮上中','Lift'));
    }
    t('cog',formatCOG(sim.cog));
    t('sog',sim.sog.toFixed(1)+' kt');
    readout.update();
    t('position',positionText(b));
    const point=unproject(b);
    $('position').title=point.lat.toFixed(7)+', '+point.lon.toFixed(7);
    t('turnStatus',b.trial?tr('回頭中　','Turning ')+((b.heading-b.trial.heading)/RAD).toFixed(1)+'°':'');
    $('speedMetric').classList.toggle('exceed',sim.over);
    $('spdBar').style.setProperty('--limit',100*(sim.west?.speedLimit??12)/b.spec.maxKnots+'%');
    $('spdBar').classList.toggle('restricted',sim.zone.limit);
    $('fill').style.width=clamp(Math.abs(speed)/b.spec.maxKnots*100,0,100)+'%';
    if(highSpeed!==fastHelm(b.spec,b.speed))panel();
    const podControl=b.docking?.kind==='pod',electric=b.docking?.kind==='electric';
    t('rudTitle',foil?tr('操舵角','Steering'):electric?tr('ポッド角 左 / 右','Pod angle P/S'):podControl?tr('ポッド角','Pod angle'):b.docking?.kind==='twin'?tr('平均舵角','Mean rudder'):tr('実舵角','Actual rudder'));
    const rud=Math.round((podControl?b.docking.actual.podAngle:b.actualRudder)*10)/10,power=indicated(b);
    const rateNow=Math.round((b.rudderVelocity||0)*10)/10;
    t('rudSide',electric?'':rud<0?tr('左','P'):rud>0?tr('右','S'):'');
    $('rud').style.fontSize=electric?'0.66em':'';
    t('rud',electric?[b.docking.actual.portPodAngle,b.docking.actual.starboardPodAngle].map(Math.round).join(' / '):Math.abs(rud));
    t('rudRate',!electric&&rateNow?(rateNow>0?'→':'←')+Math.abs(rateNow).toFixed(1)+'°/s':'');
    $('actualNeedle').style.left=dialPosition(b.actualRudder);
    $('orderNeedle').style.left=dialPosition(b.rudder);
    $('rudderGauge').setAttribute('aria-valuenow',rud);
    $('rudderGauge').classList.toggle('counter',!!b.counter);
    $('rudderGauge').hidden=electric;
    $('rudderGauge').title=tr('白い針は実舵角、金色の三角は目標舵角','White · actual rudder / gold · target');
    const split=b.spec.twinShaft,ready=split&&orderBase===0&&!dockingActive(sim)&&b.spec.appearance!=='ferry224';
    $('pivotOrders').hidden=!ready;
    $('trim').hidden=!!ready||b.spec.model!=='escort'||!!b.spec.telegraph?.speedDisplay;
    if(ready){
      const block=Math.abs(speed)>split.maxEntryKt;
      $('pivotPort').disabled=$('pivotStbd').disabled=block;
      const rot=(b.yawRate+(sim.berthing?.turn??0))/RAD*60;
      t('pivotState',block?tr('対水','STW ≤')+split.maxEntryKt+tr(' kt以下',' kt'):
        (Math.abs(rot)<.05?'':rot<0?tr('左 ','P '):tr('右 ','S '))+Math.abs(rot).toFixed(1)+'°/min');
    }
    const independent=dockingActive(sim);
    t('quickEngine',b.spec.cutter?tr('櫂','Oars'):tr('機関','Engine'));
    t('driveMetricName',b.spec.cutter?tr('漕ぎ指示','Rowing'):tr('機関指示','Engine'));
    $('engineMetric').classList.toggle('split',!!b.pivot||independent);
    $('engineMetric').classList.toggle('precise',String(Math.abs(power)).length>4);
    t('power',independent?tr('離着岸','Dock'):b.pivot?b.pivot>0?tr('右回頭','STBD'):tr('左回頭','PORT'):Math.abs(power));
    $('powerUnit').hidden=!!b.pivot||independent;
    t('order',independent?tr('個別','IND'):b.pivot?tr('両舷','SPLIT'):b.routeSpeed?tr('航路','RTE'):power<0?tr('後進','REV'):power>0?tr('前進','FWD'):tr('中立','N'));
    const helmText=v=>merchantGear(b.spec)?wheelOrder(v):v?(v<0?tr('取舵','P'):tr('面舵','S'))+Math.abs(v)+'°':tr('中央','MID');
    const canChange=!b.pivot&&speed>=1 && b.throttle>=0;
    const shift=Number($('shiftAngle').value);
    const dest=delta=>courseText(plannedHeading(b,delta));
    t('toPort',tr('左 ','P ')+shift+'° → '+dest(-shift));
    t('toStarboard',tr('右 ','S ')+shift+'° → '+dest(shift));
    $('toPort').disabled=$('toStarboard').disabled=!canChange||!!sim.anchor;
    $('correction').classList.toggle('engaged',!!b.steady);
    $('cancelAim').disabled=!b.steady;
    const target=b.steady?courseText(b.steady.target):'';
    $('activeTarget').hidden=!b.steady;
    t('activeTarget',b.steady?tr('目標 ','SET ')+target:'');
    t('aimStatus',b.steady?(b.steady.holding?tr('保針 ','HOLD '):tr('目標 ','HDG '))+target:
      b.pivot?tr('その場回頭','Pivot'):canChange?tr('手動操舵','Manual'):tr('前進1 kt以上','Ahead ≥1 kt'));
    t('helmAction',b.steady?tr('自動 ','AUTO ')+helmText(Math.round(b.rudder*10)/10):b.counter?(b.rudder?tr('自動当て舵 ','AUTO ')+helmText(b.rudder):tr('復舵中 · 中央','Returning · MID')):(highSpeed?tr('高速 ','FAST '):merchantGear(b.spec)?'':tr('指示 ','SET '))+helmText(b.helm));
    const o=orders(b.spec,speed);
    const choice=[...o.ahead,...o.astern].find(c=>c.v===orderBase);
    const mark=Math.round(10*(Math.abs(power)-Math.abs(orderBase)));
    $('steamDial').hidden=!b.spec.steam;
    if(b.spec.steam){$('steamDial').firstChild.style.width=(b.draught*100)+'%';$('steamDial').title=tr('強圧通風の立上がり（演習値）','Forced draught build-up · model');}
    t('engineAction',b.spec.cutter?(b.rig?.assist?tr('櫂で補助','Oar assist'):b.rig?.mode==='sail'?tr('帆走','Sailing'):tr('三段引き','3-stage pull')):b.rig?.mode==='sail'&&!b.rig.assist?tr('帆走・機関停止','Sail · engine stopped'):b.pivot?(b.pivot>0?tr('左前進・右後進','P FWD · S REV'):tr('左後進・右前進','P REV · S FWD')):b.routeSpeed?tr('航路設定 · ','Route · ')+engineResponse(b,en):o.cargo?engineResponse(b,en):choice&&o.navy&&!b.spec.telegraph?.speedDisplay?tr(choice.ja,choice.en)+' · '+trimName(mark):tr('指示速力','ORDER'));
    for(const btn of $('orders').querySelectorAll('button')){
      const {rudder,knots,trim,pivot,routeSpeed}=btn.dataset;
      const selected=independent?false:routeSpeed!==undefined?!!b.routeSpeed&&power===Number(routeSpeed)&&!b.pivot:pivot!==undefined?Number(pivot)===b.pivot:rudder!==undefined?!b.steady&&Number(rudder)===(b.helm||0):knots!==undefined?!b.pivot&&!b.routeSpeed&&Number(knots)===(b.spec.cutter&&b.rig?.mode==='sail'&&!b.rig.assist?0:orderBase):mark===Number(trim);
      if(btn.getAttribute('aria-pressed')!==String(selected))btn.setAttribute('aria-pressed',selected);
    }
    const z=sim.zone;
    t('speedLimit',z.limit?tr('制限 12 kt','12 kt'):z.crossing?tr('横断中','Crossing'):tr('航路外','Outside'));
    pressed('routeOverlay',!sim.hideRoutes);
    pressed('ownMotion',!sim.hideOwnMotion);
    const area=z.id==='uraga'?tr('浦賀水道航路','Uraga'):z.id==='nakanose'?tr('中ノ瀬航路','Nakanose'):tr('航路外','Outside routes');
    t('zoneName',area+(z.crossing?tr(' ／ 横断・要避航',' · Crossing'):z.id?z.wrong?tr(' ／ 逆航注意',' · Wrong way'):z.north?tr(' ／ 北航',' · North'):tr(' ／ 南航',' · South'):sim.mode==='outside'?tr(' ／ 進入で終了',' · Stay clear'):sim.mode==='harumi'?tr(' ／ 晴海ふ頭',' · Harumi'):''));
    $('zoneName').classList.toggle('wrong',!!z.wrong);
    t('edgeDist',(z.limit?tr('対水 12 kt　','STW 12 kt · '):'')+tr('航路端 ','Edge ')+formatDistance(z.distance));
    const yoko=!sim.trip.foilWest&&!sim.trip.pilotApproach&&offersWestExit(sim.mode)&&(sim.mode!=='inbound'||sim.trip.entered);
    $('exitCue').hidden=!yoko;
    if(yoko){
      const past=fromYokosukaLine(b), done=sim.trip.yokoExit;
      const dedicated=sim.mode==='yokosuka';
      const sign=b.z<=centre[1].z&&!done&&dedicated;
      t('zoneName',done?tr('航路外 ／ 横須賀方面','Outside · Yokosuka'):sim.trip.yokoLeaving?tr('横須賀向け ／ 西へ離脱中','Yokosuka · Leaving west'):!dedicated?tr('浦賀水道航路 ／ 北航','Uraga · Northbound'):past<0?tr('横須賀向け ／ 北航を維持','Yokosuka · Follow north lane'):tr('横須賀向け ／ 西側から離脱','Yokosuka · West exit'));
      $('zoneName').classList.toggle('wrong',past<0&&z.wrong);
      $('exitCue').classList.toggle('past',done||past>=0);
      t('exitCue',done?tr('横須賀方面の破線は演習用推定 · 港内規則は対象外','Dashed line estimated · port rules not modelled'):
        (past<0?tr('第一海堡235°線まで ','235° line in ')+formatDistance(-past)+tr(' · 離脱不可',' · Stay in'):
        tr('235°線通過 · 南航船に注意','Beyond 235° · Give way'))+'\n'+tr('横須賀へは西側の緑線 · 第5号が目印','Yokosuka · Green west edge by No. 5')+
        (sign?'\n'+tr('昼間信号　第一代表旗 ＋ P旗','Day · 1st substitute over P'):''));
    }
    const inlet=['inbound','outbound','south'].includes(sim.mode)&&!z.id&&!sim.trip.yokoExit;
    if(inlet){
      const q=sim.trip.position,north=sim.mode==='inbound';
      const leg=north?tr('北航・東側','North · east'):tr('南航・西側','South · west');
      t('zoneName',q.fromE>0?tr('東京湾口 ／ E線手前','Bay entrance · Before E'):tr('東京湾口 ／ ','Bay entrance · ')+leg);
      $('zoneName').classList.toggle('wrong',sim.trip.advisory);
      t('edgeDist',tr('E線 ','E ')+formatDistance(Math.abs(q.fromE))+'  '+(q.section?'A–B '+(q.east?tr('東','E'):tr('西','W'))+formatDistance(Math.abs(q.fromAB)):''));
      if(sim.trip.advisory)t('zoneName',tr('できる限りA–B線の','Keep ')+(north?tr('東側へ','east of A–B'):tr('西側へ','west of A–B')));
    }
    if(speed<-.05 && z.id && z.wrong){
      t('zoneName',area+tr(' ／ 後進・逆航注意',' · Sternway · Check direction'));
      $('zoneName').classList.add('wrong');
    }
    if(sim.west){
      const info=westInfo(sim,tr);
      t('zoneName',info.status);t('edgeDist',info.distance);
      $('zoneName').classList.toggle('wrong',info.warn);
      $('exitCue').hidden=false;t('exitCue',info.cue);
      $('exitCue').classList.toggle('past',!info.warn);
      t('speedLimit',sim.west.speedLimit?limitText(sim.mode,sim.west.speedLimit)+(sim.west.limitSOG?' SOG':' STW'):sim.west.tide.inRoute?tr('来島','Kurushima'):tr('演習','SIM'));
    }
    nagoyaHud(sim,en);
    const guideLeg=channelCourse(sim);
    pilotHUD(sim,guideLeg,en,s=>entryEstimate(s.mode,s.own.spec,s.west?.route.chart,+acceptedPart,s.epoch,en));
    $('legMetric').hidden=$('legGuide').hidden=!guideLeg;
    if(guideLeg){
      const ref=guideLeg.axis?tr('航路基準線','Channel guide'):tr('コース線','Course line');
      t('legCourse',courseText(guideLeg.current));
      t('legOffset',offsetText(guideLeg.offset,en));
      $('legMetric').title=ref+tr('の真方位と、進行方向に見た自船の左右の偏位',' · true course and side of track in the direction of travel');
      t('legGuide',ref+' '+courseText(guideLeg.current)+' T'+(guideLeg.next==null?'':tr('　次 ','  Next ')+courseText(guideLeg.next)));
    }
    const alignment=sim.west&&transitFor(sim.own);
    $('leadLine').hidden=!alignment;
    if(alignment)t('leadLine',(en?alignment.id:alignment.name)+' '+transitBearingText(alignment.bearing)+' T　'+(Math.abs(alignment.offset)<5?tr('線上','On line'):(alignment.offset>0?tr('右 ','R '):tr('左 ','L '))+formatDistance(Math.abs(alignment.offset))));
    const rafts=sim.west&&oysterStatus(b);
    $('raftsCue').hidden=!rafts;
    if(rafts){
      const fast=rafts.warning&&Math.abs(speed)>6;
      $('raftsCue').classList.toggle('urgent',fast||rafts.inside);
      t('raftsCue',(en?'Oyster rafts (est.)':rafts.name)+' '+(rafts.inside?tr('区域内','Inside'):formatDistance(rafts.distance))+
        (rafts.warning?(fast?tr('\n引き波注意・減速してください','\nWake hazard · Reduce speed'):tr('\n引き波注意・低速で航行','\nKeep slow · Minimise wake')):''));
    }
    const risk=sim.contactAlert;
    $('nearby').hidden=!risk;
    if(risk)t('nearby',tr('接近 ','Closing ')+risk.name+' · '+formatDistance(risk.range)+'\nCPA '+formatDistance(risk.distance)+' / '+Math.ceil(risk.seconds)+' s');
    if(sim.freeSailing&&sim.trafficScene!=='works'){
      $('exitCue').hidden=!sim.west?.portRule;
      t('zoneName',tr('自由操船','Free sailing')+(z.id?' ／ '+area:''));
      if(sim.west)t('edgeDist',regions[sim.mode]?.port?tr('エリア境界まで ','Area limit in ')+formatDistance(Math.max(0,edge)):westInfo(sim,tr).status);
    }
    const localVts=bayInfo(sim,en)||sim.west&&inBisanArea(b)&&bisanInfo(sim,en,observerSun(sim.epoch+sim.time*1000,b)<.5);
    if(localVts){
      const {name,status,signal,warning}=localVts;
      if(localVts.bay){
        t('speedLimit',localVts.limited?'12 kt STW':z.crossing?tr('横断中','Crossing'):tr('安全な速力','Safe speed'));
        t('edgeDist',tr('航路端 ','Edge ')+formatDistance(localVts.distance));
        $('zoneName').classList.toggle('wrong',!!warning);
      }
      if(name)t('zoneName',[name,status].filter(Boolean).join(' · '));
      if(warning||signal){
        $('exitCue').hidden=false;
        $('exitCue').classList.toggle('past',!warning);
        t('exitCue',[warning,signal].filter(Boolean).join('\n'));
      }
    }
    positionCall.hidden=!localVts?.report||!!sim.ended||launch.isOpen();
    if(!positionCall.hidden&&positionCall.textContent!==localVts.report)positionCall.textContent=localVts.report;
    const workZone=sim.trafficScene==='works'?westInfo(sim,tr):null;
    $('notice').hidden=(!sim.over&&!sim.shallowWarning&&!rafts?.warning&&!workZone?.warn)||!!sim.ended;
    if(workZone?.warn&&!sim.over&&!sim.shallowWarning&&!rafts?.warning){
      $('notice').querySelector('b').textContent=workZone.distance;
      $('notice').querySelector('span').textContent=workZone.cue;
    }
    if(sim.shallowWarning){
      $('notice').querySelector('b').textContent=tr('浅瀬注意','Shallow water');
      $('notice').querySelector('span').textContent=sim.over?tr('制限速力 12 kt・減速してください','Reduce speed · Limit 12 kt'):tr('水深と船底余裕を確認','Check depth and clearance');
      if(sim.mode==='ondoKure'&&!sim.over)$('notice').querySelector('span').textContent=tr('現況水深・船底余裕は未確認','Actual depth and clearance unknown');
    }else if(sim.over){
      $('notice').querySelector('b').textContent=foil&&z.id&&!sim.west?tr('航路内・速力注意','In fairway · Speed'):tr('速力注意','Speed warning');
      $('notice').querySelector('span').textContent=sim.west?.speedLimit?tr('減速してください · ','Slow down · ')+limitText(sim.mode,sim.west.speedLimit)+(sim.west.limitSOG?' SOG':' STW'):tr('対水12 kt超・減速してください','STW > 12 kt · Slow down');
    }
    if(rafts?.warning&&!sim.over&&!sim.shallowWarning){
      $('notice').querySelector('b').textContent=tr('かき筏（推定）','Oyster rafts (est.)');
      $('notice').querySelector('span').textContent=Math.abs(speed)>6?tr('引き波注意・減速してください','Reduce speed · Minimise wake'):tr('引き波注意・低速で航行','Keep slow · Minimise wake');
    }
    if(sim.own.spec.patrol&&sim.patrolHold>sim.time&&!sim.ended){
      $('notice').hidden=false;
      $('notice').querySelector('b').textContent=tr('接触前に一時停止','Stopped before contact');
      $('notice').querySelector('span').textContent=tr('周囲を確認し、離れる方向へ操船してください','Check your surroundings and manoeuvre clear');
    }
    const barrier=$('spanWarning'),span=sim.crossing;
    // At the warehouse the railway is behind the quay, not across the basin.
    // Keep the detailed indication and all stop/clearance checks active.
    const behindTatsumi=sim.west?.route.exercise?.tatsumi&&span?.b.name==='りんかい線高架橋'&&
      !span.stop&&span.gap>100&&b.x>5340&&b.x<6400&&b.z> -43472&&b.z< -43000;
    barrier.hidden=!span?.reason||!!sim.ended||behindTatsumi;
    if(!barrier.hidden){
      const text=crossingText(span,tr);
      const alongside=sim.west?.route.exercise&&!span.stop&&span.gap>100&&Math.abs(b.speed)<.3*KNOT;
      t('spanAction',alongside?tr('橋下通航制限','Bridge limits'):text.label);
      t('spanReason',alongside?tr(span.b.name,span.b.en)+' · '+text.detail.split('\n')[0]:text.detail);
      barrier.classList.toggle('held',!!span.stop);
      $('notice').hidden=true;
    }
    // A route guide through a data gap is not an under-keel clearance.
    const unknown=sim.west?.route.exercise?.tatsumi&&!sim.ended?missingHullDepth(b):0;
    if(unknown){
      const message=tr('水深未確認','Depth unknown')+' '+unknown+'/9';
      if(!barrier.hidden){
        t('spanReason',$('spanReason').textContent+'\n'+message);
      }else{
        const notice=$('notice');
        if(notice.hidden){
          notice.hidden=false;
          notice.querySelector('b').textContent=message;
          notice.querySelector('span').textContent=tr('船底余裕は不明','Clearance unknown');
        }else{
          notice.querySelector('b').textContent+=' · '+message;
        }
      }
    }
    const net=!clean&&!sim.ended&&nearestNetBuoy(sim);
    if(net){
      const notice=$('notice'),message=tr('魚網ブイ 接近','Fishing net buoy nearby')+' '+Math.ceil(net.gap)+' m';
      if(!barrier.hidden)t('spanReason',$('spanReason').textContent+'\n'+message);
      else if(notice.hidden){
        notice.hidden=false;
        notice.querySelector('b').textContent=message;
        notice.querySelector('span').textContent=tr('出航時の位置 · 種別は推定','Departure fix · estimated type');
      }else notice.querySelector('b').textContent+=' · '+message;
    }
    const cargoNote=ulcvHud(sim,en);
    if(cargoNote&&!clean){
      const notice=$('notice');
      if(!barrier.hidden)t('spanReason',$('spanReason').textContent+'\n'+cargoNote[0]);
      else if(notice.hidden){
        notice.hidden=false;
        notice.querySelector('b').textContent=cargoNote[0];
        notice.querySelector('span').textContent=cargoNote[1];
      }else notice.querySelector('b').textContent+=' · '+cargoNote[0];
    }
    if(!clean)compass($('compass'),deg);
    if(!navMap.active&&!clean&&!$('chart').classList.contains('folded')&&(mapDirty||lastMap<0||
        (sim.time-lastMap>.22||sim.signal)&&sailing.last-chartStamp>=80)){
      chart.draw(sim,en);lastMap=sim.time;chartStamp=sailing.last;
    }
    if(atGoal(sim)&&!sim.berthVisit&&!checkpoints.isOpen()){
      manualControl(sim,false);
      if(!launch.isOpen()){
        ambience.close();
        routeSignals.cancel();horn.cancel();keys.clear();setClean(false);
        launch.goal($('situation').selectedOptions[0].textContent);
      }
      return;
    }
    if(sim.ended) {
      if($('ending').hidden){ambience.close();routeSignals.cancel();horn.cancel();radio.reset();}
      if(clean)setClean(false);
      const reasons={ghost:tr('実体化した船と接触しました。記録から再開できます。','Contact with a solid ghost. Resume from a save.'),entered:tr('航路外コースで航路に進入しました','Stay-outside exercise · Entered route'),
        polar:tr('波・氷の衝撃が続いたため、ここで終了しました','Sustained wave or ice impacts · exercise ended'),
        departed:tr('指定の浦賀水道航路を外れました','Left the assigned route'),
        earlyExit:tr('横須賀向けの235°線より手前で北航側を離れました','Left northbound lane before 235° line'),
        missedGate:tr('E線から南口への指定経路を外れました','Missed the south gate'),
        passed:sim.trip.exited?tr('東京湾口のE線を通過しました','Cleared Line E'):tr('指定の出口を通過しました','Cleared the assigned gate'),
        lane:tr('指定された航行方向の右側を外れました','Left the assigned lane'),
        shoal:tr('喫水より浅い水域に近づいたため、手前で終了しました','Stopped before water shallower than the vessel’s draft'),
        ...Object.fromEntries(['ship','raft','land','air'].map(k=>[k,tr('安全のため、ここで終了しました','Stopped for safety')])) ,
        blocked:tr('進入不可の水域に入ったため中断しました','Stopped at the no-entry zone'),
        edge:tr('エリア外に出たため中断しました','Outside the simulated area')};
      const warning=coastalStopWarning(sim,tr);
      $('ending').classList.toggle('coastalStop',!!warning);
      t('reason',warning??reasons[sim.ended]);
      checkpoints.ending();$('ending').hidden=false;keys.clear();
    }
  }
  const ghosts=ghostSession($('ghostSettings'),undefined,ghostTide);
  $('driveNearbyTug').onclick=()=>{
    const hint=$('tugHint');
    if(sim.ended||sim.tender||sim.rescue||observing||sim.atPark||launch.isOpen()||sim.ghostRaft){
      hint.textContent=tr('通常の操船に戻ってから選択してください。','Return to normal navigation first.');
      return;
    }
    if(!tugDrill.nearby(sim,ghosts)){
      hint.textContent=tr('周囲に対象船がいません。大型の商船などに近づくか、共有船を実体化してください。通常の漁船は対象外です。','No eligible ships nearby. Approach a merchant ship or make a shared ship solid. Fishing traffic is excluded.');
      return;
    }
    if(navMap.active)navMap.close();
    keys.clear();drag=null;setBow(false);setClean(false);
  };
  let ghostsDrawn=false;
  // Always leave exactly one pending frame, even when a display callback throws.
  let frameId;
  function frame(now){
    try{if(!document.hidden)tickFrame(now);}
    catch(error){
      mapDirty=true;
      warn('画面更新に失敗しました。再試行します。','Screen update failed. Retrying.',error);
    }finally{frameId=requestAnimationFrame(frame);}
  }
  function resumeFrame(){
    if(document.hidden)return;
    cancelAnimationFrame(frameId);
    keys.clear();drag=null;mapDirty=true;
    frameId=requestAnimationFrame(frame);
  }
  watchVoyage(sailing,now=>{
    if(observing||tugDrill.active||sim.atPark||sim.tender||launch.isOpen()){
      sailing.reset(now);return;
    }
    try{
      const seconds=sailing.read(now);
      const running=canSail();
      if(running)sailing.spend(seconds,advanceSailing);
      else{sailing.reset(now);syncShared(false);}
      mapDirty=true;
    }catch(error){
      toggleHold(true);
      warn('操船計算エラーのため一時停止中。','Paused due to a simulation error.',error);
    }
  },resumeFrame);
  function canSail(){
    return (!sim.visit||sim.visit.solid)&&!paused&&!hasModal()&&!sim.ended&&!sim.rescue?.done;
  }
  function syncShared(running){
    if(sim.ended){if(!tugDrill.assisting)ghosts.frame(null);return;}
    if(!sim.own.spec.patrol&&!sim.tender&&!sim.rescue&&!launch.isOpen()&&ghosts.frame(sim,sim.own.spec,()=>unproject(sim.own),sim.own.heading,waiting?1:rate,running))sim.ended='ghost';
  }
  function advanceSailing(dt){
    // Helm and engine remain responsive while traffic loads. Do not skip
    // minutes at high acceleration, or log an empty traffic snapshot.
    const activeRate=waiting?1:rate;
    const islandPilot=(sim.mode==='ikiTsushima'||sim.mode==='ryukyu'||sim.syowa)&&sim.ocean?.pilot;
    let limited;
    try{limited=runAtRate(sim,dt,activeRate,waiting||sim.rescue?null:checkpoints.log);}
    catch(error){
      toggleHold(true);
      warn('操船計算エラーのため一時停止中。','Paused due to a simulation error.',error);
      return false;
    }
    if(limited.rate<activeRate)setRate(0,limited);
    else if(activeRate>1&&limited.note?.[0]!==closeRateNote?.[0])clockStatus(limited.note);
    if(sim.syowa)applyStationForecast(sim);
    if(islandPilot&&!sim.ocean.pilot&&rate>1)setRate(0);
    if(sim.syowa?.warning&&rate>1)setRate(0);
    if(sim.crossing?.reason&&rate>1)setRate(0);
    if(sim.crossing?.stop&&sim.own.throttle===0&&orderBase!==0){orderBase=0;refreshTrim();}
    if(sim.mode==='redSea')sailConvoy(sim);
    if(rate>=1000&&sim.ocean&&!sim.freeSailing&&!sim.ocean.fast)setRate(0);
    visualTime+=dt*Math.min(2.5,Math.sqrt(activeRate));
    syncShared(true);
    return !sim.ended&&!sim.rescue?.done&&!paused;
  }
  function tickFrame(now){
    if(!tugDrill.assisting&&(sim.own.spec.patrol||sim.tender||sim.rescue||observing||sim.atPark||launch.isOpen()||sim.ended))ghosts.frame(null);
    if(navMap.active&&(sim.ended||launch.isOpen()||sim.atPark||observing))navMap.close();
    if(observing){marineHUD(sim,en,false);berthHUD(sim,tr,false);nahaHUD(sim,tr,false);pilotHUD.cancel();sailing.reset(now);return;}
    const activeSeconds=sim.atPark?0:sailing.read(now);
    const dt=Math.min(.20,activeSeconds);
    if(tugDrill.active){
      sailing.reset(now);
      const exercise=tugDrill.tick(dt);
      view.draw(exercise,false,exercise.time,en,true);
      return;
    }
    const boatFrame=boats(sim,dt);
    if(boatFrame)mapDirty=true;
    if(sim.atPark){
      if(document.hidden)sim.filmStart=null;
      // The film runs on a visible-tab clock, independently of AIS and weather.
      if(!document.hidden){
        sim.filmStart??=now-sim.filmClock*1000;
        sim.filmClock=Math.max(0,(now-sim.filmStart)/1000);
      }
      if(sim.filmClock<filmLength){
        if(sim.filmClock>=.75&&!sim.buglePlayed){sim.buglePlayed=true;sim.hasCall=soundBugle();}
        const still=departure(sim.filmClock,sim.own,{});
        $('parkIntro').style.setProperty('--veil',String(still.fade));
        $('filmBar').style.width=(100*still.clock/filmLength)+'%';
        t('filmTitle',tr('戦艦 131.7m級　出港用意','131.7 M BATTLESHIP　/　PREPARE TO SAIL'));
        const caption=still.park?tr('横須賀・三笠公園','Yokosuka · Mikasa Park'):tr('三笠公園沖','Off Mikasa Park');
        t('filmCaption',caption+(waiting?tr('　·　AIS取得中',' · Loading AIS'):''));
        view.draw(sim,false,sim.filmClock,en,true);
        return;
      }
      leavePark();
    }
    const running=!boatFrame&&canSail();
    if(!running)pilotHUD.cancel();
    try{
      ambience.update(sim,running,view);
      bridgeSounds.update(sim,activeSeconds,running);
    }catch(error){warn('音声の更新に失敗しました。','Audio update failed.',error);}
    if(running) {
      if(!navMap.active)view.frameTime(activeSeconds);
      if(!document.hidden&&activeSeconds>0&&activeSeconds<1){
        elapsed+=activeSeconds;frames++;
        if(elapsed>=1){
          const canvas=$('scene');
          t('graphicsInfo',view.chartMode?tr('海図表示','Chart mode'):canvas.width+' × '+canvas.height+' px · '+(frames/elapsed).toFixed(1)+' fps');
          elapsed=0;frames=0;
        }
      }
      const previousTime=sim.time,activeRate=waiting?1:rate;
      sailing.spend(activeSeconds,advanceSailing);
      if(!sim.ended&&rate===activeRate&&activeSeconds>0)observeRate(activeSeconds,sim.time-previousTime);
      else if(rateWall||!$('effectiveRate').hidden)observeRate(0,0);
    }else{
      sailing.reset(now);
      if(rateWall||!$('effectiveRate').hidden)observeRate(0,0);
      syncShared(false);
    }
    const wall=Date.now();
    const second=Math.floor((sim.epoch+sim.time*1000)/1000)+Math.floor(wall/60000);
    if(feedClock!==second||mapDirty){
      renderFeeds(sim,t,tr,wall,waiting,view.defaultWind);
      helmTune.readings();
      if(sim.west){
        const {feed:f,current:c,west:v}=sim;
        if(f.localSample&&!f.historyRequested){
          t('aisStatus',waiting?tr('現地のAISを照会中…','Loading local AIS…'):f.failed?tr('取得失敗 · 実時間ではありません','Offline · Not live'):tr('演習 · AIS未取得','Exercise · No AIS'));
          t('aisAge',sim.traffic.some(t=>t.etajima&&t.active)?tr('江田島フェリー・時刻表模擬','Etajima · timetable simulation'):tr('現地の船は実時間取得で配置','Capture to place local traffic'));t('aisDelay','');
        }
        const source=(v.local?.forecast||(!v.local&&v.tide.forecast&&v.inKuru))?tr('公表推算を補間','Forecast interpolated'):tr('模擬潮流','Model current');
        if(!c?.pointForecast&&!c?.manual)t('currentStatus',c?.speed>.002?source+' '+String(Math.round(c.direction)%360).padStart(3,'0')+'° '+(c.speed/KNOT).toFixed(2)+' kt':tr('局地潮流なし・範囲外または転流','No local flow applied'));
        t('projectionNote',tr('実際の余裕高は未確認','Actual clearance unknown'));
      }
      if(sim.syowa){
        t('aisStatus',tr('航海再現 · 自船のみ','Reconstruction · own ship only'));
        t('aisAge',tr('実AIS不使用・参考線は推定','No AIS · estimated track'));
      }else if(regions[sim.mode]?.long)t('aisAge',tr('架空交通・参考線は推定','Synthetic traffic · estimated track'));
      if(sim.mode==='ondoKure'){
        if(!sim.current?.manual)t('currentStatus',tr('現地の流向・流速は未確認','Local current unconfirmed'));
        t('projectionNote',tr('橋下余裕は未確認','Actual clearance unknown'));
      }
      if(sim.ocean)t('projectionNote',tr('水深資料は一部のみ・実航海不可','Partial soundings · not for navigation'));
      if(sim.driftOff&&!sim.current?.manual&&sim.mode!=='ondoKure')t('currentStatus',tr('潮流の影響 OFF','Current drift OFF'));
      const fallbackAIS=publicEdition&&sim.feed.failed&&!waiting;
      $('oceanData').classList.toggle('aisUnavailable',!!fallbackAIS);
      $('oceanData').classList.toggle('aisLoading',!!waiting);
      if(fallbackAIS){
        t('aisStatus',sim.feed.limited?tr('AIS照会上限・架空交通','AIS limit · simulated traffic'):
          sim.feed.failed==='morning'?tr('履歴AIS欠測・架空交通','No AIS history · simulated traffic'):
          tr('AIS取得失敗・架空交通','AIS unavailable · simulated traffic'));
        t('aisAge',sim.traffic.filter(ship=>ship.active).length+tr('隻 · 実時間ではありません',' ships · not live'));
        t('aisDelay','');
        $('aisStatus').classList.add('stale');
      }
      if(sim.west?.route.iseFerry){
        t('aisStatus',tr('伊良湖横断・模擬交通','Irago crossing · simulated traffic'));
        t('aisAge',tr('実AIS不使用','No live AIS'));t('aisDelay','');
      }else if(sim.feed.simulated){
        t('aisStatus',tr('日時別の模擬交通','Scheduled exercise traffic'));
        t('aisAge',waiting?tr('準備中…','Preparing…'):sim.traffic.filter(s=>s.active).length+tr('隻 · 実AIS不使用',' vessels · no live AIS'));
        t('aisDelay','');
      }
      if(sim.mode==='bunkerPractice'){
        t('aisStatus',tr('横浜沖・模擬補給','Yokohama · exercise'));
        t('aisAge',tr('模擬船 · 実AISなし','Simulated ferry · no AIS'));
      }else if(sim.trafficScene){
        const visible=sim.traffic.filter(ship=>ship.active);
        for(const ship of visible)ship.name=sceneTrafficLabel(ship,tr);
        t('aisStatus',tr('模擬 · ','Sim · ')+tr(...trafficOptions(sim.mode)[sim.trafficScene]));
        t('aisAge',visible.length+tr('隻 · 実AIS不使用',visible.length===1?' vessel · no AIS':' vessels · no AIS'));
        t('aisDelay',sim.trafficScene==='works'?westInfo(sim,tr).distance+tr(' · 黄標内航行禁止',' · Keep out of yellow marks'):'');
        t('projectionNote',tr('出航時の配置・針路は推定','Starting traffic and courses estimated'));
      }
      if(bisanRoute(sim.mode)&&!waiting){
        if(sim.feed.simulated||fallbackAIS){
          const {total,fishing,working,angling,pleasure}=exerciseCounts(sim.traffic);
          if(sim.feed.simulated)t('aisStatus',tr('日時別の模擬交通 · 実AIS不使用','Simulated traffic · no AIS'));
          t('aisAge',tr('漁船 '+fishing+'隻（うち操業 '+working+'・遊漁 '+angling+'）',
            'Fishing '+fishing+' (nets '+working+', angling '+angling+')'));
          t('aisDelay',tr('プレジャー '+pleasure+'隻 · 他船合計 '+total+'隻',
            'Pleasure '+pleasure+' · all vessels '+total));
        }else{
          const count=sim.traffic.filter(s=>s.seasonalBoat&&s.active).length;
          if(count)t('projectionNote',tr('模擬小型船の補完 '+count+'隻 · 実際の余裕高は未確認',count+' extra boats · clearance unknown'));
        }
      }
      $('aisAttribution').hidden=!!sim.feed.localSample||!!sim.feed.simulated||!!(publicEdition&&(waiting||sim.feed.failed));
      sampleLevel(sim,t,tr);
      if(sim.crossing)t('projectionNote',crossingText(sim.crossing,tr).status);
      if(sim.anchor?.override)t('weatherStatus',tr('演習風 ','Exercise wind ')+sim.anchor.from+'° '+sim.anchor.wind.toFixed(1)+' m/s');
      else if(sim.own.rig?.userWind)t('weatherStatus',tr('指定風 ','Custom wind ')+sim.own.rig.from+'° '+sim.own.rig.ms.toFixed(1)+' m/s');
      else if(view.windOverride!=null&&!sim.feed?.weather?.manualWind)t('weatherStatus',tr('風速指定 ','Wind override ')+view.windOverride.toFixed(1)+' m/s');
      feedClock=second;
    }

    if(ghostsDrawn||sim.ghosts?.length)mapDirty=true;
    ghostsDrawn=!!sim.ghosts?.length;
    if(running||mapDirty||(view.streaming&&(previewEpoch!==null||!sim.ended||atGoal(sim)))) {
      if(previewEpoch!==null){
        view.draw({...cover,epoch:previewEpoch},false,0,en,true);
      }else{
        if(!navMap.active&&(!sim.ended||atGoal(sim)))view.draw(sim,bow,visualTime,en,clean,readout.interior);
        if(navMap.active&&running&&!sim.ended)view.stepAir(sim);
        if(sim.ended==='air'&&navMap.active)navMap.close();
        if(!sim.ended&&optics.active)optics.update();
        hud();
        document.body.classList.toggle('moored',!!sim.anchor);
        anchors.update();tugs.update();
      }
      mapDirty=false;
    }
    else if(!navMap.active&&sim.signal&&!clean&&!$('chart').classList.contains('folded'))chart.draw(sim,en);
    drawWinter(clean||navMap.active||hasModal()||sim.cover, en);
    updateRig(clean||!!sim.visit||sim.atPark||navMap.active||previewEpoch!==null||hasModal());
    autoHUD(clean||!!sim.visit||sim.atPark||navMap.active||previewEpoch!==null||hasModal());
    cargoPanel(sim,!clean&&!sim.atPark&&!navMap.active&&previewEpoch===null&&!hasModal()&&!sim.ended,en);
    berthHUD(sim,tr,!clean&&!sim.atPark&&!navMap.active&&previewEpoch===null&&!paused&&!hasModal());
    marineHUD(sim,en,!clean&&!sim.atPark&&!sim.ended&&!navMap.active&&previewEpoch===null&&!hasModal());
    nahaHUD(sim,tr,!clean&&!sim.atPark&&!navMap.active&&previewEpoch===null&&!hasModal()&&!launch.isOpen());
    if(navMap.active)navMap.draw(now);
    recovery.frame(launch.isOpen()||observing);
    if(!checkpoints.isOpen()&&!sim.rescue)radio.update();
  }
  const drawWinter=winterControls(()=>sim,()=>{mapDirty=true;setBow(false);});
  function openWinter(){
    manualSea={};launch.close();previewEpoch=null;select.value='yoshikura-escort150';
    sky='fair';chosenEpoch=Date.parse('2026-12-31T16:08:00+09:00');drift=false;captured=null;
    request={at:chosenEpoch,ids:[],y4:true};restart('y4');
  }
  $('launchY4').addEventListener('click',openWinter);
  launch.home();
  if(new URLSearchParams(location.search).get('visit')==='y4')openWinter();
  try{if(localStorage.getItem('uraga.language')==='en'&&!en)$('language').click();}catch{}
  frame(performance.now());$('loading').hidden=true;
}
try {run();}catch(e){
  console.error(e);
  const english=$('loadTitle').textContent==='Loading';
  $('loading').classList.add('loadFailed');
  $('loadTitle').textContent=english?'Could not start':'起動エラー';
  $('loadText').textContent=english?'Please reload this page.':'ページを再読み込みしてください。';
}
