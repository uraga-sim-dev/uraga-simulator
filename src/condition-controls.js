import {cleanConditions,conditionLimits} from './conditions.js';

const fields=[
  ['wind','風速','Wind','m/s',2],
  ['from','風向','Wind from','°',0],
  ['wave','波高','Waves','m',.2],
  ['current','流速','Current','kt',0],
  ['set','流向','Set to','°',0]
];

export function conditionControls(host,{english=()=>false,onChange,sample=()=>({})}){
  const tr=(ja,en)=>english()?en:ja;
  let values={};
  const node=(tag,cls,parent)=>{
    const element=document.createElement(tag);
    if(cls)element.className=cls;
    if(tag==='button')element.type='button';
    parent.append(element);
    return element;
  };
  const panel=node('details','seaTune',host);
  const summary=node('summary','',panel);
  const title=node('span','',summary),badge=node('strong','',summary);
  const body=node('div','seaTuneBody',panel);
  const hint=node('p','',body);
  const rows=fields.map(([key,ja,en,unit,initial])=>{
    const max=conditionLimits[key],bearing=max===360,step=bearing?1:.1;
    const row=node('div','seaTuneRow',body);
    const label=node('label','',row);
    const name=node('span','',label);
    node('small','',label).textContent=unit;
    const down=node('button','',row);
    const field=node('input','',row);
    const up=node('button','',row);
    const clear=node('button','seaTuneClear',row);
    label.htmlFor=field.id=host.id+'-'+key;
    field.dataset.condition=key;
    field.type='number';field.inputMode=bearing?'numeric':'decimal';
    field.autocomplete='off';field.min=0;field.max=max;field.step=step;
    down.textContent='−';up.textContent='+';
    function edit(value,render=true){
      if(value===undefined)delete values[key];
      else values[key]=value;
      values=cleanConditions(values);
      onChange({...values});
      refresh(render?null:field);
    }
    function nudge(sign){
      const reading=sample()?.[key];
      const base=values[key]??(Number.isFinite(reading)?reading:initial);
      const next=Math.round((base+step*sign)/step)*step;
      edit(bearing?(next%360+360)%360:Math.max(0,Math.min(max,next)));
    }
    down.onclick=()=>nudge(-1);up.onclick=()=>nudge(1);clear.onclick=()=>edit();
    field.addEventListener('input',()=>{
      if(field.validity.badInput)return;
      if(!field.value)edit(undefined,false);
      else if(field.validity.valid)edit(field.valueAsNumber,false);
    });
    field.addEventListener('blur',()=>{
      if(Number.isFinite(field.valueAsNumber)&&!field.validity.valid)
        edit(Math.max(0,Math.min(max,field.valueAsNumber)));
      else refresh();
    });
    const updateReading=readings=>{
      const reading=readings?.[key];
      field.placeholder=Number.isFinite(reading)?fmt(reading):tr('自動','Auto');
    };
    const fmt=v=>bearing?String(Math.round(v)%360).padStart(3,'0'):v.toFixed(1);
    return {updateReading,render(skip){
      const caption=tr(ja,en),auto=tr('自動','Auto');
      name.textContent=caption;
      field.title=caption+' 0–'+max+' '+unit;
      down.setAttribute('aria-label',caption+tr('を下げる',' decrease'));
      up.setAttribute('aria-label',caption+tr('を上げる',' increase'));
      clear.setAttribute('aria-label',caption+tr('を自動に戻す',' reset to automatic'));
      clear.textContent=auto;clear.disabled=values[key]==null;
      row.classList.toggle('manual',values[key]!=null);
      if(skip!==field)field.value=values[key]==null?'':fmt(values[key]);
    }};
  });
  const reset=node('button','seaTuneReset',body);
  function refresh(skip){
    const n=Object.keys(values).length;
    title.textContent=tr('風・波・潮流','Wind, waves & current');
    badge.textContent=n?tr('指定 '+n,'Custom '+n):tr('自動','Auto');
    hint.textContent='0–30 m/s · 0–10 m · 0–12 kt\n'+tr('風向は吹いてくる方角、流向は流れる先。北0°、東90°。空欄は自動。','Wind from · current toward. N 0°, E 90°. Blank follows the model. Zero is a setting.');
    reset.textContent=tr('すべて自動に戻す','Reset all to automatic');
    reset.disabled=!n;
    for(const row of rows)row.render(skip);
    readings();
  }
  function readings(){
    if(!panel.open)return;
    const measured=sample();
    for(const row of rows)row.updateReading(measured);
  }
  reset.onclick=()=>{values={};onChange({});refresh()};
  panel.ontoggle=()=>{if(panel.open)refresh()};
  panel.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();e.target.blur();}
    if(e.key==='Escape'&&panel.open){e.preventDefault();panel.open=false;summary.focus();}
  });
  panel.addEventListener('change',e=>e.stopPropagation());
  panel.addEventListener('input',e=>e.stopPropagation());
  refresh();
  return {set(v){values=cleanConditions(v);refresh()},get(){return {...values}},
    readings,close(){panel.open=false},language(){refresh()}};
}
