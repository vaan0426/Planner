
'use strict';
const D=JSON.parse(document.getElementById('payload').textContent),$=id=>document.getElementById(id);
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SIZE={unload:164,depart:164,avizo:132,'gr-unload':112,'gr-depart':112,'gr-load':72,'gr-load-short':64,free:155};
const LABELS=['Общ график','Движения BG / GR / RO','Движения Европа','Почивки, отпуски и заетост','Карта на курса','Композиция и контрол','Нова поръчка за внос','Свободни поръчки за внос и съпоставяне','Ремарке','Общ график · Тръгване','Движения BG / GR / RO · Тръгване','Движения Европа · Разтоварване','Движения Европа · Тръгване','Планиране на тръгване'];
const DAYS=['Неделя','Понеделник','Вторник','Сряда','Четвъртък','Петък','Събота'];
const val=s=>s||'—',stamp=d=>!d?'—':d.slice(8,10)+'.'+d.slice(5,7)+(d.length>10?' · '+d.slice(11,16):' · без час');
const source=r=>r.src.join(' · ').replace(/[„“]/g,'');
let view=1,chosen='';
function cell(z,r){
  const label=r.client+' · '+val(r.reference)+' · '+val(r.destination)+' · '+source(r);
  if(z.style==='strip')return `<button class="record strip" style="height:${z.stride}px" data-record="${E(r.id)}" title="${E(label)}">${E(r.client)} · ${E(r.rawLoad||r.destination||'—')} · ${E(source(r))}</button>`;
  const hh=SIZE[z.style],img=D.sprites[z.pack]?.[r.id];
  const greek=z.style==='gr-unload'||z.style==='gr-depart';
  const extra=greek&&r.scope.includes('eu')&&D.demoChoose.includes(r.id)?'<button class="hot" aria-label="Съпоставяне във Внос" title="Съпоставяне във Внос" data-page="3" style="left:897px;top:56px;width:139px;height:25px"></button>':'';
  const target=greek&&r.id==='X-L33974'?'data-page="9"':`data-record="${E(r.id)}"`;
  return `<div class="item" style="height:${z.stride}px"><button class="record" ${target} title="${E(label)}" aria-label="${E(label)}"><img src="${img}" width="${z.style.startsWith('gr-load')?580:z.w}" height="${hh}" alt="" loading="lazy"></button>${extra}</div>`;
}
function zone(z){
  const rows=z.ids.map(id=>D.records[id]);let content='';
  if(z.group){const days={};for(const r of rows){const d=r[z.field].slice(0,10);(days[d]??=[]).push(r)}
    for(const [d,rs] of Object.entries(days)){
      const day=DAYS[new Date(d+'T12:00:00Z').getUTCDay()];
      content+=`<div class="gr-day"><div class="gr-head"><span>${day} · ${d.slice(8,10)}.${d.slice(5,7)}</span><span>${rs.length} ${rs.length===1?'ред':'реда'}</span></div>${rs.map(r=>cell(z,r)).join('')}</div>`;
    }
  }else content=rows.map(r=>cell(z,r)).join('');
  if(z.style.startsWith('gr-load'))content=`<div class="triples">${content}</div>`;
  if(!rows.length)return '';
  return `<div class="zone" tabindex="0" aria-label="${rows.length} записа. Превърти в този списък." style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;background:${z.fill}">${content}</div>`;
}
function detail(r,fields,page){
  const out=[];
  const values=D.demo[String(page)][r.id];
  for(const [i,s] of fields.entries()){
    const a=!s.side||s.side==='row'||s.side===r.dir?r:null;let v='—';
    if(a){
      const f=s.field;
      if(f==='source')v=source(a);else if(f==='adr')v=({yes:'Да',no:'Не'})[a.adrCargo]||'—';
      else if(f==='compSource')v=a.client+' · '+val(a.reference)+' · '+source(a);
      else if(f==='departArrival')v='Тръгване '+stamp(a.depart)+'   |   Пристигане —';
      else if(f==='refIntermediate')v=val(a.reference)+' · Междинна задача: —';
      else if(f==='originLoad')v=val(a.origin)+' · '+stamp(a.load);
      else if(f==='destUnload')v=val(a.destination)+' · '+stamp(a.unload);
      else if(['depart','load','unload'].includes(f))v=stamp(a[f]);
      else if(f==='kind')v='По Excel';else v=val(a[f]);
    }
    out.push(`<div class="value" style="left:${s.x}px;top:${s.y-s.size*.82}px;width:${s.w}px;font-size:${s.size}px;color:${s.color};font-weight:${s.bold?700:400}" title="${E(values[i])}">${E(values[i])}</div>`);
  }
  if(false)out.push(`<div class="value" style="left:36px;top:750px;width:1100px;font-size:10.5px;color:#456077">Данни от Excel · КС 46–47 · Часовете са показани както са записани</div>`);
  return out.join('');
}
function resize(){if(regionalUI.isCalendar(view))return;const p=D.pages[view];const s=Math.min(1,Math.max(.40,document.documentElement.clientWidth/p.w));const q=$('sheet');q.style.transform=`scale(${s})`;$('spacer').style.width=(p.w*s)+'px';$('spacer').style.height=(p.h*s)+'px'}
function show(n,record='',push=true,region=null,raw=''){
  if(n===15){ordersUI.go(record,push);return;}
  if(n===16){view=n;chosen=record;regionalUI.go(n,push,raw,region);return;}
  if(!D.pages[n])return;view=n;chosen=record;
  if(regionalUI.isCalendar(n)){regionalUI.go(n,push,raw,region);return}
  regionalUI.cleanup();const p=D.pages[n],r=(n===5||p.fields)&&D.records[record];
  document.title=`ДЕМО · CEE v1.22 · ${LABELS[n-1]} · КС 46–47`;
  const buttons=[...p.links,...(p.hits||[])].map(l=>`<button class="hot" aria-label="${E(l.label||LABELS[l.target-1])}" title="${E(l.label||LABELS[l.target-1])}" data-page="${l.target}" ${l.record?`data-choice="${E(l.record)}"`:''} style="left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px"></button>`).join('');
  const q=$('sheet');q.style.width=p.w+'px';q.style.height=p.h+'px';
  q.innerHTML=`<h1 class="sr">${E(LABELS[n-1])}</h1><img class="frame" src="${r?(p.blank||D.detailFrame):p.frame}" alt="${E(LABELS[n-1])}">${p.zones.map(zone).join('')}${r?detail(r,p.fields||D.detailFields,n):''}${buttons}`;
  resize();if(push)history.pushState({n,record},'',`#p${n}${record?'-'+record:''}`);
  window.scrollTo(0,0);
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.record){show(5,b.dataset.record);return}
  if(b.dataset.page){const n=Number(b.dataset.page),linked=(view===5&&n===6)||(view===6&&n===5);show(n,b.dataset.choice||(linked?chosen:''));}
});
window.addEventListener('resize',resize);window.addEventListener('popstate',e=>e.state?.n?show(e.state.n,e.state.record||'',false,e.state.region):loadHash());
/* Shared calendar and scenario logic. All production inputs are read-only here. */
const REGIONAL = (() => {
  'use strict';
  const COUNTRIES={BG:'България',GR:'Гърция',RO:'Румъния',UNKNOWN:'За уточняване'};
  const IS_REGIONAL=x=>['BG','GR','RO'].includes(x);
  const EUROPE={DE:'Германия',AT:'Австрия',BE:'Белгия',NL:'Нидерландия',FR:'Франция',
    CZ:'Чехия',SK:'Словакия',PL:'Полша',HU:'Унгария',IT:'Италия',ES:'Испания',
    DK:'Дания',SE:'Швеция',LU:'Люксембург',SI:'Словения',HR:'Хърватия',
    RS:'Сърбия',TR:'Турция',GB:'Великобритания',CH:'Швейцария',NO:'Норвегия',PT:'Португалия'};
  const EUROPE_HINTS={
    DE:'germany|германия|hamburg|berlin|braunschweig|wallduern|rostock|trier|saalburg|seligenporten|burgheim',
    AT:'austria|австрия|vienna|виена|linz|линц',BE:'belgium|белгия',NL:'netherlands|нидерландия',
    FR:'france|франция|barr|st brice',CZ:'czechia|чехия|brno|sviadnov|ostrava|plzen',
    SK:'slovakia|словакия|zilina',PL:'poland|полша|pelplin|ropczyce',HU:'hungary|унгария'
  };
  const IS_COUNTRY=code=>IS_REGIONAL(code)||Object.hasOwn(EUROPE,code);
  const CITY={
    BG:'bozhurishte|bojurishte|божурище|sofia|софия|plovdiv|пловдив|ruse|русе|vidin|видин|varna|варна|burgas|бургас|пирдоп|pirdop|велико търново|veliko tarnovo|долна баня|dolna banya|главиница|glavinitsa|елин пелин|elin pelin|дупница|dupnitsa|перник|pernik|кюстендил|kyustendil|монтана|montana|горно сахране|gorno sahrane|айтос|aytos|шумен|shumen|хасково|haskovo|стара загора|stara zagora|пазарджик|pazardzhik|ловеч|lovech|благоевград|blagoevgrad',
    GR:'larissa|larisa|лариса|thessaloniki|thessalonica|солун|komotini|комотини|athens|атина|patra|patras|патра|corinth|korinthos|коринт|xanthi|ксанти|inofyta|oinofyta|onifyta|aspropyrgos|аспропиргос|grevena|volos|sindos|platykampos',
    RO:'bucuresti|bucurest|bucharest|букурещ|brasov|брашов|buzau|бузау|calafat|калафат|giurgiu|гюргево|arad|aradul|craiova|крайова|timisoara|тимишоара|constanta|констанца|cluj|клуж|дробета|drobeta|sibiu|сибиу|ploiesti|плоещ|pitesti|питещ|oradea|орадя|iasi|яш|bacau|бакау|slatina|слатина|maglavit|маглавит'
  };
  const norm=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/https?:\/\/\S+/gi,' ');
  const boundary=(part,hay)=>new RegExp('(?:^|[^\\p{L}\\p{N}])(?:'+part+')(?=$|[^\\p{L}\\p{N}])','u').test(hay);
  function country(raw,structured){
    if(structured && /^[A-Z]{2}$/.test(structured))return IS_REGIONAL(structured)?structured:'OTHER';
    const original=String(raw||'').replace(/https?:\/\/\S+/gi,' ');
    const a=norm(original);
    if(!a.trim())return 'UNKNOWN';
    const explicit=new Set();
    for(const [k,v] of Object.entries({BG:'bulgaria|българия',GR:'greece|гърция|гръция|hellas|ellada|ελλαδα',RO:'romania|румъния'})){
      if(boundary(norm(v),a))explicit.add(k);
      const code='(?:^|[,;:+ /–—-])'+k+'(?=$|[\\s,;:+ /–—-]|\\d{4,6}\\b)';
      if(new RegExp(code,'u').test(original))explicit.add(k);
      if(new RegExp('(?:^|[ ,;])'+k+'[- ]*\\d{4,6}\\b','iu').test(original))explicit.add(k);
    }
    if(/(?:^|[,;+ /–—-])EL(?=\s*[- ]?\s*\d{4,6}\b)/u.test(original))explicit.add('GR');
    const codes='DE|AT|BE|NL|FR|CZ|SK|PL|HU|IT|ES|DK|SE|LU|SI|HR|RS|TR|GB|CH|NO|PT';
    const outsideCode=new RegExp('(?:^|[,;+ /–—-])(?:'+codes+')(?=$|[\\s,;+ /–—-]|\\d{4,6}\\b)','u').test(original);
    const outside=outsideCode
      || /(?:^|\s)D[- ]?\d{5}\b/.test(original)
      || boundary('germany|германия|france|франция|poland|полша|slovakia|austria|австрия|belgium|нидерландия|hamburg|berlin|braunschweig|wallduern|rostock|trier|saalburg|seligenporten|barr|burgheim|st brice|brno|sviadnov|zilina|pelplin',a);
    if(outside)explicit.add('OTHER');
    if(explicit.size>1)return 'UNKNOWN';
    const cities=Object.entries(CITY).filter(([,v])=>boundary(norm(v),a)).map(([k])=>k);
    if(explicit.size===1){
      const ex=[...explicit][0];
      if(ex!=='OTHER'&&cities.some(k=>k!==ex))return 'UNKNOWN';
      return ex;
    }
    return cities.length===1?cities[0]:'UNKNOWN';
  }
  function addressCountry(raw,structured){
    if(IS_COUNTRY(structured))return structured;
    const local=country(raw);
    const original=String(raw||'').replace(/https?:\/\/\S+/gi,' ');
    const normalized=norm(original);
    const codes=Object.keys(EUROPE).filter(code=>
      new RegExp('(?:^|[^A-Z0-9])'+code+'(?=$|[^A-Z0-9]|[0-9]{4,6}\\b)','u').test(original)||
      boundary(EUROPE_HINTS[code]||norm(EUROPE[code]),normalized));
    if(/(?:^|\s)D[- ]?\d{5}\b/u.test(original)&&!codes.includes('DE'))codes.push('DE');
    if(codes.length===1&&!IS_REGIONAL(local))return codes[0];
    if(!codes.length&&IS_REGIONAL(local))return local;
    return 'UNKNOWN';
  }
  const DAYNAMES=['Понеделник','Вторник','Сряда','Четвъртък','Петък','Събота','Неделя'];
  const START='2026-11-09',END='2026-11-22';
  const datePart=s=>/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d)?$/.test(s||'')?s.slice(0,10):'';
  const addDays=(date,n)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
  const shortDate=s=>s?s.slice(8,10)+'.'+s.slice(5,7):'';
  const time=s=>s?.length>10?s.slice(11,16):'';
  const displayDate=s=>datePart(s)?shortDate(s)+(time(s)?' · '+time(s):' · без час'):'—';
  const validDate=s=>{
    if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return false;
    try{return new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s}catch{return false}
  };
  function monday(s){const d=new Date(s+'T12:00:00Z');return addDays(s,-((d.getUTCDay()+6)%7))}
  function weekNo(s){const d=new Date(monday(s)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+3);const b=new Date(Date.UTC(d.getUTCFullYear(),0,1,12));return 1+Math.floor((d-b)/604800000)}
  function weeks(from,to){
    const out=[];
    for(let s=monday(from);s<=to;s=addDays(s,7))
      out.push({start:s,end:addDays(s,6),no:weekNo(s),days:DAYNAMES.map((name,i)=>({name,date:addDays(s,i)}))});
    return out;
  }
  const stateText={
    UNKNOWN:'Непотвърдено',UNLOADED:'Разтоварено',UNLOAD_SITE:'На разтоварен адрес',LOAD_SITE:'На товарен адрес',
    PLANNED:'Планирано',TRACKING:'Натоварено · проследява се',EXPECTED:'Към пункт за предаване',
    WAIT_RECEIPT:'Чака приемане',WAIT_RELEASE:'Прието · чака освобождаване',WAIT_CLOSE:'Чака затваряне на входящия етап',
    LOCKED:'Нотификация · без разкачване',READY:'Готово за следващ етап',ASSIGNED:'Зачислено · чака тръгване',RUNNING:'Следващ етап в движение',
    EMPTY_REPOSITION:'Празно · преместване',EMPTY_AT_LOAD:'Празно · чака товарене',EMPTY_AT_HANDOVER:'Празно · чака предаване',
    EMPTY_HANDED_OVER:'Празно · предадено',EMPTY_FINISHED:'Празният етап приключи',DELIVERED:'Разтоварено'
  };
  const townName={BOZH:'Божурище',METRO:'Паркинг Метро'};
  const evs=[['loaded','Товарене потвърдено'],['heading','Към пункт за предаване'],['gate','Пристигане в пункт'],['accepted','Ремарке прието'],['released','Ремарке освободено'],['closed','Входящ етап затворен'],['departed','Потегляне за доставка'],['unloaded','Разтоварване потвърдено']];
  const scenarios=[
    {id:'demo-gr',client:'Демо · доставка до Солун',reference:'DEMO-GR-01',trailer:'≈ Р-Д101',tractor:'≈ Т-Д01',driver:'≈ Сменник GR 01',
     origin:'Линц, Австрия',originCountry:'AT',destination:'Солун, Гърция',destCountry:'GR',nextAddress:'Склад, София',nextCountry:'BG',
     load:'2026-11-10T07:45',unload:'2026-11-13T16:00',depart:'2026-11-13T11:30',nextLoad:'2026-11-16T09:00',nextDepart:'2026-11-16T07:30',
     mode:'VIA',hub:'BOZH',loaded:true,heading:true,gate:true,accepted:true,released:true,closed:true,departed:false,unloaded:false,locked:false,arrival:'2026-11-13T08:00'},
    {id:'demo-gr-way',client:'Демо · доставка до Комотини',reference:'DEMO-GR-09',trailer:'≈ Р-Д109',tractor:'≈ Т-Д09',driver:'≈ Сменник GR 09',
     origin:'Линц, Австрия',originCountry:'AT',destination:'Комотини, Гърция',destCountry:'GR',nextAddress:'',nextCountry:'',
     load:'2026-11-10T08:30',unload:'2026-11-12T16:30',depart:'2026-11-12T11:40',
     mode:'VIA',hub:'METRO',loaded:true,heading:true,gate:false,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false,
     arrival:'2026-11-12T10:20',km:137},
    {id:'demo-gr-metro',client:'Демо · доставка до Солун',reference:'DEMO-GR-10',trailer:'≈ Р-Д110',tractor:'≈ Т-Д10',driver:'≈ Сменник GR 10',
     origin:'Пловдив, България',originCountry:'BG',destination:'Солун, Гърция',destCountry:'GR',nextAddress:'',nextCountry:'',
     load:'2026-11-16T11:30',unload:'2026-11-17T12:00',depart:'2026-11-17T06:30',
     mode:'VIA',hub:'METRO',loaded:true,heading:true,gate:true,accepted:true,released:true,closed:true,departed:false,unloaded:false,locked:false,
     arrival:'2026-11-16T16:00'},
    {id:'demo-bg',client:'Демо · разтоварване в София',reference:'DEMO-BG-02',trailer:'≈ Р-Д102',tractor:'≈ Т-Д02',driver:'≈ Сменник BG 02',
     origin:'Ойнофита, Гърция',originCountry:'GR',destination:'София, България',destCountry:'BG',nextAddress:'Букурещ, Румъния',nextCountry:'RO',
     load:'2026-11-11T14:00',unload:'2026-11-12T14:30',depart:'2026-11-12T12:00',nextLoad:'2026-11-13T17:00',nextDepart:'',
     mode:'VIA',hub:'METRO',loaded:true,heading:true,gate:true,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false,arrival:'2026-11-12T10:15'},
    {id:'demo-bg-week',client:'Демо · доставка до Пирдоп',reference:'DEMO-BG-13',trailer:'≈ Р-Д113',tractor:'≈ Т-Д13',driver:'≈ Сменник BG 13',
     origin:'Солун, Гърция',originCountry:'GR',destination:'Пирдоп, България',destCountry:'BG',nextAddress:'',nextCountry:'',
     load:'2026-11-08T14:30',unload:'2026-11-09T10:00',depart:'2026-11-09T08:30',mode:'VIA',hub:'BOZH',
     loaded:true,heading:true,gate:true,accepted:true,released:true,closed:true,departed:false,unloaded:false,locked:false,
     arrival:'2026-11-09T07:00'},
    {id:'demo-ro-week',client:'Демо · доставка до Брашов',reference:'DEMO-RO-14',trailer:'≈ Р-Д114',tractor:'≈ Т-Д14',driver:'≈ Сменник RO 14',
     origin:'София, България',originCountry:'BG',destination:'Брашов, Румъния',destCountry:'RO',nextAddress:'',nextCountry:'',
     load:'2026-11-12T14:00',unload:'2026-11-13T10:00',depart:'2026-11-13T05:30',mode:'VIA',hub:'METRO',
     loaded:true,heading:true,gate:true,accepted:true,released:true,closed:true,departed:false,unloaded:false,locked:false,
     arrival:'2026-11-12T19:00'},
    {id:'demo-ro',client:'Демо · доставка до Букурещ',reference:'DEMO-RO-03',trailer:'≈ Р-Д103',tractor:'≈ Т-Д03',driver:'≈ Сменник RO 03',
     origin:'Солун, Гърция',originCountry:'GR',destination:'Букурещ, Румъния',destCountry:'RO',nextAddress:'Калафат, Румъния',nextCountry:'RO',
     load:'2026-11-16T07:00',unload:'2026-11-18T11:00',depart:'2026-11-17T17:30',nextLoad:'2026-11-18T15:00',nextDepart:'2026-11-18T13:00',
     mode:'VIA',hub:'METRO',loaded:true,heading:true,gate:false,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false,arrival:'2026-11-17T12:50',km:106},
    {id:'demo-empty',client:'Демо · празно ремарке за товарене',reference:'DEMO-EMPTY-04',trailer:'≈ Р-Д104',tractor:'≈ Т-Д04',driver:'≈ Сменник BG 04',
     origin:'Паркинг Метро, България',originCountry:'BG',destination:'Букурещ, Румъния',destCountry:'RO',nextAddress:'Русе, България',nextCountry:'BG',
     load:'2026-11-17T09:30',unload:'2026-11-19T15:00',depart:'2026-11-18T08:30',nextLoad:'2026-11-20T08:00',nextDepart:'2026-11-20T06:30',
     mode:'DIRECT',hub:'',empty:true,emptyTo:'Пирдоп, България',loaded:false,heading:false,gate:false,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false},
    {id:'demo-empty-transfer',client:'Демо · празно от база към Солун',reference:'DEMO-EMPTY-05',trailer:'≈ Р-Д105',tractor:'≈ Т-Д05',driver:'≈ Сменник GR 05',
     origin:'Божурище, България',originCountry:'BG',destination:'Солун, Гърция',destCountry:'GR',nextAddress:'',nextCountry:'',
     load:'2026-11-20T10:30',unload:'2026-11-21T09:00',depart:'2026-11-20T06:30',nextLoad:'',nextDepart:'',
     mode:'DIRECT',hub:'',empty:true,emptyOnly:true,emptyTo:'Солун, Гърция',loaded:false,heading:false,gate:false,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false},
    {id:'demo-direct',client:'Демо · директно до Калафат',reference:'DEMO-RO-06',trailer:'≈ Р-Д106',tractor:'≈ Т-Д06',driver:'≈ Сменник RO 06',
     origin:'Брашов, Румъния',originCountry:'RO',destination:'Калафат, Румъния',destCountry:'RO',nextAddress:'',nextCountry:'',
     load:'2026-11-19T06:45',unload:'2026-11-20T13:30',depart:'2026-11-19T08:00',nextLoad:'',nextDepart:'',
     mode:'DIRECT',hub:'',loaded:true,heading:true,gate:false,accepted:false,released:false,closed:false,departed:true,unloaded:false,locked:false},
    {id:'demo-unknown',client:'Демо · чака потвърден адрес',reference:'DEMO-CHK-07',trailer:'≈ Р-Д107',tractor:'',driver:'',
     origin:'Божурище, България',originCountry:'BG',destination:'Адрес предстои',destCountry:'',nextAddress:'',nextCountry:'',
     load:'',unload:'',depart:'',nextLoad:'',nextDepart:'',mode:'VIA',hub:'BOZH',loaded:true,heading:true,gate:true,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false},
    {id:'demo-tracking',client:'Демо · товар от Гърция към София',reference:'DEMO-BG-08',trailer:'≈ Р-Д108',tractor:'≈ Т-Д08',driver:'≈ Сменник BG 08',
     origin:'Ойнофита, Гърция',originCountry:'GR',destination:'София, България',destCountry:'BG',nextAddress:'',nextCountry:'',
     load:'2026-11-16T08:15',unload:'2026-11-17T16:30',depart:'2026-11-17T13:00',nextLoad:'',nextDepart:'',
     mode:'VIA',hub:'BOZH',loaded:false,heading:false,gate:false,accepted:false,released:false,closed:false,departed:false,unloaded:false,locked:false,arrival:'2026-11-17T10:30'}
  ];
  function scenario(id){const s=scenarios.find(x=>x.id===id);return s?{...s}:null}
  function state(s){
    if(s.emptyOnly)return s.released?'EMPTY_HANDED_OVER':s.gate?'EMPTY_AT_HANDOVER':'EMPTY_REPOSITION';
    if(s.unloaded)return 'DELIVERED';
    if(s.empty&&!s.loaded)return s.gate?'EMPTY_AT_LOAD':'EMPTY_REPOSITION';
    if(s.departed)return 'RUNNING';
    if(s.mode==='VIA'&&s.loaded){
      if(s.gate){
        if(s.locked)return 'LOCKED';
        if(!s.accepted)return 'WAIT_RECEIPT';
        if(!s.released)return 'WAIT_RELEASE';
        return s.closed?(s.assigned?'ASSIGNED':'READY'):'WAIT_CLOSE';
      }
      return s.heading?'EXPECTED':'TRACKING';
    }
    return s.loaded?'TRACKING':'PLANNED';
  }
  function transition(s,action){
    if(!s||s.unloaded||s.emptyOnly&&s.released)return null;
    const n={...s};
    const via=s.mode==='VIA';
    if(s.emptyOnly){
      if(action==='gate'&&!s.gate)n.gate=true;
      else if(action==='release'&&s.gate&&!s.released)n.released=true;
      else return null;
      return n;
    }
    if(action==='gate'&&!s.gate&&((s.empty&&!s.loaded)||(via&&s.loaded&&s.heading)))n.gate=true;
    else if(action==='load'&&!s.loaded&&(!s.empty||s.gate)){n.loaded=true;n.gate=false;}
    else if(action==='heading'&&via&&s.loaded&&!s.heading)n.heading=true;
    else if(action==='accept'&&via&&s.loaded&&s.gate&&!s.accepted)n.accepted=true;
    else if(action==='release'&&via&&s.loaded&&s.accepted&&!s.released&&!s.locked)n.released=true;
    else if(action==='close'&&via&&s.loaded&&s.gate&&!s.closed)n.closed=true;
    else if(action==='assign'&&via&&state(s)==='READY'&&s.tractor&&s.driver)n.assigned=true;
    else if(action==='depart'&&!s.departed&&s.loaded&&s.tractor&&s.driver&&(!via||state(s)==='ASSIGNED'))n.departed=true;
    else if(action==='unload'&&s.departed&&!s.unloaded){n.unloaded=true;n.locked=false;}
    else return null;
    return n;
  }
  function steps(s){
    if(s.emptyOnly)return [['Преместване без товар',true],['Предаване на празно ремарке',s.gate],['Потвърдено освобождаване',s.released]];
    if(s.empty)return [['Преместване без товар',true],['На товарния адрес',s.gate||s.loaded],['Фактическо товарене',s.loaded],['Натоварено движение',s.departed],['Крайно разтоварване',s.unloaded]];
    if(s.mode==='DIRECT')return [['Товарене потвърдено',s.loaded],['Директно потегляне',s.departed],['Крайно разтоварване',s.unloaded]];
    return [...evs.slice(0,6),['assigned','Състав потвърден за следващия етап'],...evs.slice(6)].map(([k,t])=>[t,Boolean(s[k])]);
  }
  function demoActions(s){
    const via=s.mode==='VIA', result=[];
    for(const [k,cap] of (s.emptyOnly?[['gate','На точката за предаване'],['release','Потвърди освобождаване']]:
      [...(s.empty&&!s.loaded?[['gate','На товарния адрес']]:[]),['load','Потвърди товарене'],
       ...(via?[['heading','Към пункт за предаване'],['gate','Пристига в пункта'],['accept','Приеми ремаркето'],['release','Освободи ремаркето'],['close','Затвори входящия етап'],['assign','Потвърди състав']]:[]),
       ['depart','Потегли'],['unload','Потвърди разтоварване']])){
       if(transition(s,k))result.push([k,cap]);
    }
    return result;
  }
  function recorded(r){
    const txt=norm(r.status);
    if(/^разтоварил[аи]?\b/u.test(txt)||/^разтоварил(?:\s|$)/u.test(txt))return ['UNLOADED',r.status,'teal'];
    if(/^(?:на )?разтоварен адрес/.test(txt))return ['UNLOAD_SITE','На разтоварен адрес','blue'];
    if(/^(?:на )?товарен адрес/.test(txt))return ['LOAD_SITE','На товарен адрес','blue'];
    return ['UNKNOWN','Непотвърдено','muted'];
  }
  function makeOps(records,demostate=null){
    const out=[];
    const entries=Object.values(records);
    const byId=new Map(entries.map(r=>[r.id,r]));
    const previous=new Map();
    for(const r of entries){
      const next=byId.get(r.nextStageId);
      if(!next||next.id===r.id)continue;
      const dest=country(r.destination,r.destinationCountry);
      if(!IS_REGIONAL(dest)||country(next.origin,next.originCountry)!==dest)continue;
      const a=previous.get(next.id)||[];
      a.push(r);previous.set(next.id,a);
    }
    for(const r of entries){
      const operational=r.kind==='course',avizo=r.kind==='avizo';
      if(!operational&&!avizo)continue;
      const dest=country(r.destination,r.destinationCountry);
      const oc=country(r.origin,r.originCountry);
      const regionalSource=r.scope?.includes('gr');
      const next=byId.get(r.nextStageId);
      const linked=next&&previous.get(next.id)?.length===1&&previous.get(next.id)[0].id===r.id;
      const relation=r.next?String(r.next).replace(/https?:\/\/\S+/gi,'').trim():'';
      const [s,cap,skin]=recorded(r);
      const base={ref:r.reference,client:r.client,trailer:r.trailer,tractor:r.tractor,driver:r.driver,recordId:r.id,previous:r.origin,
        link:linked?next.origin:relation,relatedId:linked?next.id:null,verifiedLink:Boolean(linked),
        provenance:'Excel',state:s,status:cap,tone:skin,scenario:false,depart:r.departField==='Ден последващо тръгване'?'':r.depart};
      const terminalNote=oc==='GR'&&dest==='OTHER'?'Крайно разтоварване: Внос · Западна Европа':'';
      const regionalDestination=IS_REGIONAL(dest)||(dest==='UNKNOWN'&&(regionalSource||IS_REGIONAL(oc)));
      const regionalLoad=IS_REGIONAL(oc)||(oc==='UNKNOWN'&&(regionalSource||previous.has(r.id))&&Boolean(r.load||previous.has(r.id)||avizo));
      if(operational && regionalDestination){
        out.push({...base,id:r.id+':u',role:'unload',country:dest,address:r.destination,when:r.unload,nextAddress:linked?next.origin:'',note:relation&&!linked?'Бележка за следващ товар (Excel)':''});
      }
      if((operational||avizo)&&regionalLoad){
        const prev=previous.get(r.id),isNext=prev?.length===1;
        out.push({...base,id:r.id+':l',role:isNext?'next':'load',country:oc,address:r.origin,when:r.load,previous:r.destination,
          depart:r.pickupDeparture||'',note:terminalNote,link:isNext?prev[0].destination:'',relatedId:isNext?prev[0].id:null,
          state:'PLANNED',status:avizo?'Авизирано товарене':'Товарене по Excel',tone:'teal'});
      }
      if(relation&&!linked&&operational){
        // An unverified note is visible for review, but is never a planned operation in a country.
        out.push({...base,id:r.id+':n',role:'review',country:'UNKNOWN',address:'',when:'',depart:'',note:'Следващ товар · адресът предстои',state:'UNKNOWN',status:'За уточняване',tone:'amber'});
      }
    }
    if(demostate)for(const d of Object.values(demostate)){
      const s=state(d), stat=stateText[s], tone=['READY','ASSIGNED','DELIVERED','UNLOADED','EMPTY_HANDED_OVER'].includes(s)?'teal':
        ['WAIT_RECEIPT','WAIT_RELEASE','WAIT_CLOSE','LOCKED','EMPTY_AT_LOAD','EMPTY_AT_HANDOVER','EMPTY_REPOSITION','EXPECTED'].includes(s)?'amber':'blue';
      const dest=country(d.destination,d.destCountry);
      const nextCountry=country(d.nextAddress,d.nextCountry);
      const carrier={ref:d.reference,client:d.client,trailer:d.trailer,tractor:d.tractor,driver:d.driver,scenario:true,scenarioId:d.id,provenance:'Симулация',
        state:s,status:stat,tone,hub:d.hub,arrival:d.arrival,link:'',mode:d.mode,empty:false,locked:d.locked};
      if(!d.emptyOnly){
        out.push({...carrier,id:d.id+':u',role:'unload',country:dest,address:d.destination,previous:d.origin,
          when:d.unload,depart:d.depart,note:d.mode==='DIRECT'?'Директна доставка':'Следващ етап след приемане'});
      }
      if(d.nextAddress)out.push({...carrier,id:d.id+':n',role:'next',country:nextCountry,address:d.nextAddress,previous:d.destination,when:d.nextLoad,depart:d.nextDepart,
        note:'Отделен етап',status:'Планирано',state:'PLANNED',tone:'blue',hub:'',arrival:''});
      if(d.empty){
        const finished=d.emptyOnly?d.released:d.loaded;
        out.push({...carrier,id:d.id+':e',role:'empty',country:country(d.emptyTo),address:d.emptyTo,previous:d.origin,when:d.emptyOnly?d.unload:d.load,
          depart:d.emptyOnly?d.depart:'',empty:!finished,emptyClosed:finished,
          status:d.loaded?stateText.EMPTY_FINISHED:stat,tone:finished?'muted':'amber',
          link:d.emptyOnly?'':d.destination,note:d.emptyOnly?'Празно предаване без товар':'Към товарен адрес'});
        if(!d.emptyOnly)out.push({...carrier,id:d.id+':l',role:'load',country:country(d.emptyTo),address:d.emptyTo,previous:d.origin,
          when:d.load,depart:'',link:d.destination,note:'Фактическото товарене променя статуса'});
      }else if(IS_REGIONAL(country(d.origin,d.originCountry))){
        out.push({...carrier,id:d.id+':l',role:'load',country:country(d.origin,d.originCountry),address:d.origin,previous:d.destination,
          when:d.load,depart:'',link:d.destination,note:d.loaded?'Потвърдено товарене':'Товарене предстои',status:d.loaded?'Натоварено':'Планирано',tone:d.loaded?'teal':'blue',hub:'',arrival:''});
      }
    }
    return out;
  }
  const roleText={unload:'Разтоварване',load:'Товарене',next:'Следващо товарене',empty:'Празно движение',review:'Следващ товар',depart:'Тръгване'};
  const motionKey=(op,mode)=>mode==='depart'?op.depart:op.when;
  function filterOps(ops,c,filters={}){
    const q=norm(filters.search).trim();
    return ops.filter(o=>(o.country===c||(c==='ALL'&&(filters.allCountries||IS_REGIONAL(o.country))))&&
      (!filters.direction||filters.direction===o.direction)&&
      (!filters.role||filters.role===o.role||(filters.role==='load'&&o.role==='next'))
      &&(!filters.empty||o.empty)&&(!q||norm([o.client,o.address,o.trailer,o.tractor,o.driver,o.ref].join(' ')).includes(q)));
  }
  function board(ops,c,mode,from,to,filters={}){
    const selected=filterOps(ops,c,filters);
    const order=(a,b)=>{
      // 00:00 is an explicit time; date-only sorts last on its day.
      const av=time(motionKey(a,mode))||'25:00', bv=time(motionKey(b,mode))||'25:00';
      return av.localeCompare(bv)||Number(b.role==='unload')-Number(a.role==='unload')||a.id.localeCompare(b.id);
    };
    const dated=selected.filter(o=>datePart(motionKey(o,mode))>=from&&datePart(motionKey(o,mode))<=to);
    return {weeks:weeks(from,to).map(w=>({...w,days:w.days.map(d=>({...d,items:dated.filter(o=>datePart(motionKey(o,mode))===d.date).sort(order)}))})),count:dated.length};
  }
  return {COUNTRIES,EUROPE,IS_REGIONAL,IS_COUNTRY,DAYNAMES,START,END,addDays,datePart,shortDate,time,displayDate,validDate,monday,weeks,country,addressCountry,scenario,scenarios,state,transition,steps,demoActions,makeOps,motionKey,roleText,stateText,recorded,filterOps,board,townName};
})();
if(typeof module==='object'&&module.exports)module.exports=REGIONAL;





/* Operational data for the regional calendar. The Excel payload stays intact. */
/* v1.22: pure route/window evaluator. Minutes and kilometres must come from
   a route/tachograph provider or an explicitly labelled manual estimate. */
const PREDESTINATION = (() => {
  const numeric = x => x !== '' && x !== null && x !== undefined && Number.isFinite(Number(x)) && Number(x) >= 0;
  const stamp = value => {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(value||''))) return NaN;
    const t=Date.parse(value+'Z');
    return Number.isFinite(t)&&new Date(t).toISOString().slice(0,16)===value?t:NaN;
  };
  const add = (t,minutes) => t+Number(minutes)*60000;
  const iso = t => Number.isFinite(t)?new Date(t).toISOString().slice(0,16):'';
  const unique = list => [...new Set(list)];
  function evaluate(plan, order, route, now='') {
    const issues=[], missing=[];
    const need=(ok,text)=>{if (!ok) missing.push(text);};
    for (const field of ['directKm','thresholdKm','drivingBudgetMin','capacityKg']) need(numeric(plan?.[field]),field);
    for (const field of ['releaseAt','mainLoadFrom','mainLoadUntil']) need(Number.isFinite(stamp(plan?.[field])),field);
    need(Boolean(plan?.timesVerified),'проверени времена и почивки');
    need(Boolean(plan?.mainVerified),'потвърден основен обратен товар');
    need(Boolean(plan?.source),'източник на маршрутните данни');
    for (const field of ['toLoadKm','toLoadMin','loadedKm','loadedMin','toMainKm','toMainMin','restBeforeLoadMin','restBeforeLoadedMin','restBeforeMainMin'])
      need(numeric(route?.[field]),field);
    for (const field of ['when','loadUntil','unloadFrom','unloadUntil']) need(Number.isFinite(stamp(order?.[field])),field);
    for (const field of ['loadServiceMin','unloadServiceMin','weightKg']) need(numeric(order?.[field]),field);
    need(Boolean(route?.source),'източник на междинния маршрут');
    const captions={directKm:'директни празни км',thresholdKm:'праг в км',drivingBudgetMin:'достъпно управление',capacityKg:'капацитет',releaseAt:'час на освобождаване',mainLoadFrom:'начало на основно товарене',mainLoadUntil:'краен час на основно товарене',toLoadKm:'км до междинното товарене',toLoadMin:'минути до междинното товарене',loadedKm:'натоварени км',loadedMin:'минути по натоварения участък',toMainKm:'км до основния товар',toMainMin:'минути до основния товар',restBeforeLoadMin:'първа почивка',restBeforeLoadedMin:'втора почивка',restBeforeMainMin:'трета почивка',when:'начало на товарене',loadUntil:'край на товарене',unloadFrom:'начало на разтоварване',unloadUntil:'край на разтоварване',loadServiceMin:'време за товарене',unloadServiceMin:'време за разтоварване',weightKg:'тегло'};
    if (missing.length) return {status:'check',issues:['Липсват: '+unique(missing).map(x=>captions[x]||x).join(', ')],emptyKm:null,savedKm:null};
    const directKm=Number(plan.directKm), emptyKm=Number(route.toLoadKm)+Number(route.toMainKm), savedKm=directKm-emptyKm;
    if (directKm<=Number(plan.thresholdKm)) issues.push('Празният пробег не е над зададения праг.');
    if (savedKm<=0) issues.push('Няма намаление на празните километри.');
    const release=stamp(plan.releaseAt), mainFrom=stamp(plan.mainLoadFrom), mainUntil=stamp(plan.mainLoadUntil);
    const loadFrom=stamp(order.when), loadUntil=stamp(order.loadUntil), unloadFrom=stamp(order.unloadFrom), unloadUntil=stamp(order.unloadUntil);
    if (mainFrom>mainUntil||loadFrom>loadUntil||unloadFrom>unloadUntil) issues.push('Невалиден часови прозорец.');
    const arriveLoad=add(release,Number(route.restBeforeLoadMin)+Number(route.toLoadMin));
    const loadStart=Math.max(arriveLoad,loadFrom), loadEnd=add(loadStart,order.loadServiceMin);
    const arriveUnload=add(loadEnd,Number(route.restBeforeLoadedMin)+Number(route.loadedMin));
    const unloadStart=Math.max(arriveUnload,unloadFrom), unloadEnd=add(unloadStart,order.unloadServiceMin);
    const arriveMain=add(unloadEnd,Number(route.restBeforeMainMin)+Number(route.toMainMin));
    const mainStart=Math.max(arriveMain,mainFrom);
    if (loadEnd>loadUntil) issues.push('Не достига времето за междинното товарене.');
    if (unloadEnd>unloadUntil) issues.push('Не достига времето за междинното разтоварване.');
    if (mainStart>mainUntil) issues.push('Риск от пропускане на основния товарен прозорец.');
    const drivingMin=Number(route.toLoadMin)+Number(route.loadedMin)+Number(route.toMainMin);
    if (drivingMin>Number(plan.drivingBudgetMin)) issues.push('Недостатъчно оставащо време за управление.');
    if (Number(order.weightKg)>Number(plan.capacityKg)) issues.push('Теглото надвишава свободния капацитет.');
    if (order.adr&&plan.driverAdr!=='yes') issues.push('ADR товар изисква потвърдена ADR правоспособност на водача.');
    if (order.notification&&plan.compositionVerified!==true) issues.push('Нотификацията изисква проверен и запазен състав.');
    const restMin=Number(route.restBeforeLoadMin)+Number(route.restBeforeLoadedMin)+Number(route.restBeforeMainMin);
    return {status:issues.length?'rejected':'suitable',issues:unique(issues),directKm,emptyKm,savedKm,drivingMin,restMin,
      arriveLoad:iso(arriveLoad),loadEnd:iso(loadEnd),arriveUnload:iso(arriveUnload),unloadEnd:iso(unloadEnd),arriveMain:iso(arriveMain),mainStart:iso(mainStart),
      from:plan.releaseAt,to:iso(mainStart),source:route.source};
  }
  function priceIssue(order, filter, loadedKm, now='') {
    if (!numeric(filter?.minTotal)||!numeric(filter?.minPerKm)||!filter?.currency) return 'Задай ценовите условия за търсенето.';
    if (!numeric(order?.price)||!order?.currency||!order?.sourceName||!order?.externalId) return 'Офертата няма пълна цена, източник или външен номер.';
    if (order.currency!==filter.currency) return 'Валутата е различна от зададената; няма автоматично превалутиране.';
    if (Number(order.price)<Number(filter.minTotal)) return 'Цената е под минималната обща цена.';
    if (!numeric(loadedKm)||Number(loadedKm)<=0) return 'Няма потвърден платен пробег за цената на километър.';
    if (Number(order.price)/Number(loadedKm)<Number(filter.minPerKm)) return 'Цената е под минималната цена на платен километър.';
    if (!Number.isFinite(stamp(order.expiresAt))||!Number.isFinite(stamp(now))) return 'Провери срока на валидност на офертата.';
    return stamp(order.expiresAt)<=stamp(now)?'Офертата е с изтекла валидност.':'';
  }
  return {numeric,stamp,iso,evaluate,priceIssue};
})();

/* All sample route distances, timing and quotes below are SIMULATED. */
const V121_DEMO = (() => {
  const op=(id,when)=>({id:id+':u',recordId:'',scenario:true,scenarioId:'',role:'unload',country:'DE',direction:'out',
    client:'≈ Демо · '+(id==='demo-spot'?'Спот след проверка':'Предестинация 280 → 50 км'),ref:id==='demo-spot'?'DEMO-SPOT':'DEMO-PRE',
    address:'DE Франкфурт · примерен адрес A',when,depart:when.slice(0,10)+'T04:00',tractor:id==='demo-spot'?'≈ Т-П02':'≈ Т-П01',
    trailer:id==='demo-spot'?'≈ Р-П02':'≈ Р-П01',driver:id==='demo-spot'?'≈ Водач П02':'≈ Водач П01',state:'PLANNED',status:'В движение · пример',tone:'blue',
    adrCargo:'no',adrDriver:'yes',provenance:'Симулация'});
  const operations=[op('demo-predestination','2026-11-17T08:00'),op('demo-spot','2026-11-19T08:00')];
  const main=(id,date)=>({id,client:'≈ Демо · основен обратен товар за Гърция',ref:id,origin:'DE Кьолн · примерен адрес D',destination:'GR Солун · примерен адрес E',
    when:date+'T18:00',loadUntil:date+'T19:00',unload:date==='2026-11-17'?'2026-11-20T10:00':'2026-11-22T10:00',country:'DE',destinationCountry:'GR',demo:true,loaded:false});
  const internal=(id,date,late=false)=>({id,client:late?'≈ Демо · неподходящ час':'≈ Демо · свободен вътрешен курс',ref:id,
    origin:'DE Висбаден · примерен адрес B',destination:'DE Бон · примерен адрес C',country:'DE',destinationCountry:'DE',
    when:date+(late?'T18:00':'T09:00'),loadUntil:date+(late?'T18:30':'T10:30'),unloadFrom:date+(late?'T21:00':'T12:00'),unloadUntil:date+(late?'T23:00':'T13:30'),
    loadServiceMin:60,unloadServiceMin:60,weightKg:18000,adr:false,notification:false,internal:true,demo:true,loaded:false});
  const orders=[main('demo-main-17','2026-11-17'),main('demo-main-19','2026-11-19'),internal('demo-internal-17','2026-11-17'),internal('demo-late-17','2026-11-17',true)];
  const quote={...internal('demo-quote-19','2026-11-19'),spot:true,client:'≈ Демо · оферта от борса',price:420,currency:'EUR',sourceName:'≈ Симулация на борса',externalId:'DEMO-Q19',expiresAt:'2026-11-30T23:59'};
  orders.push(quote,{...quote,id:'demo-low-quote-19',ref:'demo-low-quote-19',externalId:'DEMO-LOW19',price:120,client:'≈ Демо · ниска цена'});
  const route={toLoadKm:20,toLoadMin:20,loadedKm:240,loadedMin:120,toMainKm:30,toMainMin:30,restBeforeLoadMin:45,restBeforeLoadedMin:0,restBeforeMainMin:0,source:'≈ Симулация · 280/50 км'};
  const plan=(orderId,date)=>({orderId,releaseAt:date+'T08:00',mainLoadFrom:date+'T18:00',mainLoadUntil:date+'T19:00',
    directKm:280,thresholdKm:150,directDriveMin:280,directRestMin:45,drivingBudgetMin:300,capacityKg:24000,driverAdr:'yes',
    mainVerified:true,timesVerified:true,compositionVerified:true,source:'≈ Симулация · ръчно проверен пример',priceFilter:{currency:'EUR',minTotal:300,minPerKm:1.3},routes:{}});
  const plans={'demo-predestination:u':plan('demo-main-17','2026-11-17'),'demo-spot:u':plan('demo-main-19','2026-11-19')};
  plans['demo-predestination:u'].routes={'demo-internal-17':{...route},'demo-late-17':{...route}};
  plans['demo-spot:u'].routes={'demo-quote-19':{...route},'demo-low-quote-19':{...route}};
  const assignments={'demo-predestination:u':{orderId:'demo-main-17',loaded:false},'demo-spot:u':{orderId:'demo-main-19',loaded:false}};
  return {operations,orders,plans,assignments};
})();

/* CEE v1.22 — one order register, client catalogue, immutable revisions and
   calendar projections. No transport allocation is inferred from an order. */
const ORDERS = (() => {
  const M=REGIONAL;
  const clean=v=>String(v??'').trim();
  const norm=v=>clean(v).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
  const clone=v=>structuredClone(v);
  const now=()=>new Date().toISOString();
  const uid=prefix=>prefix+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  const VAT=v=>clean(v).toUpperCase().replace(/[\s.\-]/g,'').replace(/^GR/,'EL');
  const fields=['customerId','number','reference','cargo','pallets','palletWeightKg','palletSize','weightKg','loadAddress','loadCountry','loadAt','loadUntil','unloadAddress','unloadCountry','unloadAt','unloadUntil','departAt','adr','notification','commercialType','purpose','mainOrderId','status','notes','sourceType'];
  const labels={customerId:'Клиент',number:'Номер на поръчката',reference:'Референция',cargo:'Стока',pallets:'Палети',palletWeightKg:'кг / пале',palletSize:'Размер на пале',weightKg:'Тегло, кг',loadAddress:'Товарен адрес',loadCountry:'Държава товарене',loadAt:'Дата товарене',loadUntil:'Край на товарен прозорец',unloadAddress:'Разтоварен адрес',unloadCountry:'Държава разтоварване',unloadAt:'Дата разтоварване',unloadUntil:'Край на разтоварен прозорец',departAt:'Планирано тръгване',adr:'ADR товар',notification:'Нотификация',commercialType:'Вид превоз',purpose:'Предестинация',mainOrderId:'Основна поръчка',status:'Статус',notes:'Бележки',sourceType:'Източник'};
  function ensure(data) {
    data.orders22 ||= {customers:{},orders:{},revisions:{},batches:{},messages:{},receipts:{},profile:{name:'Диспонент · демо',id:'local-dispatcher'},agent:{enabled:false,processed:{},log:[]},watch:{}};
    const s=data.orders22;
    for(const key of ['customers','orders','revisions','batches','messages','receipts','watch'])s[key]||={};
    s.profile||={name:'Диспонент · демо',id:'local-dispatcher'};s.agent||={enabled:false,processed:{},log:[]};s.agent.processed||={};s.agent.log||=[];
    return s;
  }
  function clientName(r) {
    const full=clean(r.client),ref=clean(r.reference);
    if(ref&&full.endsWith(' '+ref)&&full.length>ref.length+2)return full.slice(0,-ref.length).trim();
    return full||'Клиент за уточняване';
  }
  const clientId=name=>'source-client:'+encodeURIComponent(norm(name));
  const sourceClients=new Map();
  const sourceOrders=new Map();
  for(const raw of Object.values(D.records)) {
    if(!['course','avizo'].includes(raw.kind))continue;
    const r={...raw,...D.regional?.[raw.id]},name=clientName(r),customerId=clientId(name);
    if(!sourceClients.has(customerId))sourceClients.set(customerId,{id:customerId,name,vat:'',country:'',address:'',email:'',contact:'',phone:'',regular:null,source:'Planning CEE',version:1,verified:false});
    const text=norm(r.status);
    const status=/^разтоварен|^разтоварил/.test(text)?'completed':/^натоварен|^натоварил|^тръгнал/.test(text)?'loaded':r.tractor||r.trailer||r.driver?'planned':'free';
    sourceOrders.set(r.id,{id:r.id,customerId,number:r.reference||r.id,reference:r.reference||'',cargo:'',pallets:'',palletWeightKg:'',palletSize:'',weightKg:'',
      loadAddress:r.origin||'',loadCountry:M.addressCountry(r.origin,r.originCountry),loadAt:r.load||'',loadUntil:'',
      unloadAddress:r.destination||'',unloadCountry:M.addressCountry(r.destination,r.destinationCountry),unloadAt:r.unload||'',unloadUntil:'',
      departAt:r.departField==='Ден последващо тръгване'?'':r.depart||'',adr:r.adrCargo==='yes'?'yes':r.adrCargo==='no'?'no':'unknown',
      notification:r.flags?.some(f=>/нотиф|notification/i.test(String(f)))||false,commercialType:'auto',purpose:'main',mainOrderId:'',status,notes:r.note||'',
      sourceType:'excel',sourceLabel:'Planning CEE',sourceRef:r.src?.join(' · ')||'',sourceRecordId:r.id,version:1,createdBy:{id:'source:excel',name:'Авторът липсва в източника'},createdAt:null,updatedAt:null});
  }
  const legacyEntries=data=>[...(D.demo?V121_DEMO.orders:[]),...Object.values(data.manualOrders||{})];
  function customers(data){const map=new Map(sourceClients);for(const o of legacyEntries(data)){const id=clientId(o.client);if(!map.has(id))map.set(id,{id,name:o.client,vat:'',country:'',address:'',email:'',contact:'',phone:'',regular:null,source:o.demo?'≈ Демо · v1.22':'Ръчно · v1.22',version:1});}for(const [id,c]of Object.entries(ensure(data).customers))map.set(id,c);return map;}
  function getOrder(data,id){return ensure(data).orders[id]||sourceOrders.get(id)||legacyOrder(data,id);}
  function legacyOrder(data,id) {
    const o=data.manualOrders?.[id]||(D.demo?V121_DEMO.orders.find(o=>o.id===id):null);if(!o)return null;
    const customerId=clientId(o.client);
    return {id,customerId,customerName:o.client,number:o.ref||id,reference:o.ref||'',cargo:'',loadAddress:o.origin||'',loadCountry:o.country||M.addressCountry(o.origin),loadAt:o.when||'',loadUntil:o.loadUntil||'',unloadAddress:o.destination||'',unloadCountry:o.destinationCountry||M.addressCountry(o.destination),unloadAt:o.unload||o.unloadUntil||'',unloadUntil:o.unloadUntil||'',adr:o.adr?'yes':'no',notification:!!o.notification,commercialType:o.spot?'spot':'auto',purpose:o.internal?'predestination':'main',mainOrderId:'',status:o.loaded?'loaded':'free',version:1,sourceType:o.spot?'spot':'manual',sourceLabel:o.demo?'≈ Демо · v1.22':'Ръчно · v1.22',demo:!!o.demo,weightKg:o.weightKg??'',createdBy:{id:'source:v121',name:'Авторът липсва в източника'}};
  }
  function all(data) {
    const s=ensure(data),map=new Map(sourceOrders);
    for(const item of legacyEntries(data))if(!map.has(item.id))map.set(item.id,legacyOrder(data,item.id));
    for(const [id,o]of Object.entries(s.orders))map.set(id,o);
    const cs=customers(data);
    return [...map.values()].map(o=>({...o,customerName:cs.get(o.customerId)?.name||o.customerName||'Клиент за уточняване',classification:classify(o,cs.get(o.customerId))}));
  }
  function classify(order,client) {
    const from=order.loadCountry||M.addressCountry(order.loadAddress),to=order.unloadCountry||M.addressCountry(order.unloadAddress);
    const regional=c=>['BG','GR','RO'].includes(c),europe=c=>Object.hasOwn(M.EUROPE,c);
    let direction=regional(from)&&europe(to)?'out':europe(from)&&regional(to)?'in':from&&from!=='UNKNOWN'&&from===to?'internal':regional(from)&&regional(to)?'regional':'unknown';
    const commercial=order.sourceType==='spot'||order.commercialType==='spot'?'spot':order.commercialType==='regular'||order.commercialType==='auto'&&client?.regular===true?'regular':order.commercialType==='ad_hoc'||client?.regular===false?'ad_hoc':'unknown';
    return {direction,commercial,predestination:order.purpose==='predestination',regularClient:client?.regular===true,reason:'Направление по адреси; вид по източник и клиентски договор.'};
  }
  const actor=data=>({id:ensure(data).profile.id||'local-dispatcher',name:clean(ensure(data).profile.name)||'Диспонент · демо'});
  function validateClient(c) {
    if(!clean(c.name))return 'Попълни име на клиента.';
    if(c.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))return 'Провери имейла на клиента.';
    if(c.vat&&!/^[A-Z]{2}[A-Z0-9]{2,14}$/.test(VAT(c.vat)))return 'VAT номерът трябва да включва държава и номер; пример BG… или EL….';
    return '';
  }
  function saveClient(data,input,expected=null,provenance={}) {
    const s=ensure(data),cs=customers(data),id=input.id||uid('CLIENT-'),old=cs.get(id),c={...old,...input,id,vat:VAT(input.vat??old?.vat),name:clean(input.name??old?.name)};
    for(const f of ['address','email','contact','phone','country'])c[f]=clean(c[f]);
    const issue=validateClient(c);if(issue)return {error:issue};
    if(old&&expected!==old.version)return {error:'Клиентът е променен. Отвори актуалната версия.'};
    const duplicate=c.vat&&[...cs.values()].find(x=>x.id!==id&&VAT(x.vat)===c.vat);
    if(duplicate)return {error:'Този VAT номер вече е при '+duplicate.name+'.',duplicateId:duplicate.id};
    const changes=['name','vat','country','address','email','contact','phone','regular'].filter(f=>JSON.stringify(old?.[f]??'')!==JSON.stringify(c[f]??''));
    if(old&&!changes.length)return {id,unchanged:true};
    c.version=(old?.version||0)+1;c.updatedAt=now();c.updatedBy=actor(data);c.source=provenance.source||old?.source||'Ръчно';
    c.fieldSources={...old?.fieldSources,...Object.fromEntries(changes.map(f=>[f,{source:c.source,at:c.updatedAt,actor:c.updatedBy.name}]))};
    s.customers[id]=c;return {id,client:c};
  }
  function complete(o) {
    if(!o.customerId)return 'Избери клиент.';
    if(!clean(o.number))return 'Попълни номер на поръчката.';
    if(!clean(o.cargo))return 'Попълни вид стока.';
    if(!clean(o.loadAddress)||!clean(o.unloadAddress)||!validAt(o.loadAt)||!validAt(o.unloadAt))return 'Попълни валидни адреси и дати за товарене и разтоварване.';
    if(o.unloadAt<o.loadAt)return 'Разтоварването не може да е преди товаренето.';
    if(o.loadUntil&&o.loadUntil<o.loadAt||o.unloadUntil&&o.unloadUntil<o.unloadAt)return 'Невалиден часови прозорец.';
    for(const f of ['pallets','palletWeightKg','weightKg'])if(o[f]!==''&&o[f]!==undefined&&o[f]!==null&&(!Number.isFinite(Number(o[f]))||Number(o[f])<0))return 'Количествата не могат да са отрицателни.';
    if(o.pallets!==''&&o.pallets!==undefined&&!Number.isInteger(Number(o.pallets)))return 'Броят палети трябва да е цяло число.';
    if(o.purpose==='predestination'&&!o.mainOrderId)return 'Свържи предестинацията с основна поръчка.';
    return '';
  }
  function validAt(value) {const s=clean(value);if(!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2})?$/.test(s))return false;const full=s.length===10?s+'T00:00':s;const t=Date.parse(full+'Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,16)===full;}
  function changed(old,next) {return fields.filter(f=>JSON.stringify(old?.[f]??'')!==JSON.stringify(next?.[f]??'')).map(f=>({field:f,label:labels[f],before:old?.[f]??'',after:next?.[f]??''}));}
  function matchOrder(data,customerId,number) {return all(data).filter(o=>o.customerId===customerId&&norm(o.number)===norm(number)&&o.status!=='cancelled');}
  function saveOrder(data,input,{expected=null,source='Ръчно',sourceKey='',sourceAt='',by=null,reason=''}={}) {
    const s=ensure(data),id=input.id||uid('ORD-'),old=getOrder(data,id);
    if(old&&expected!==old.version)return {error:'Поръчката вече е променена. Прегледай актуалната версия.'};
    const o={...old,...clone(input),id};
    for(const f of ['number','reference','cargo','loadAddress','unloadAddress','notes'])o[f]=clean(o[f]);
    o.sourceType=old?.sourceType||o.sourceType||'manual';o.commercialType||='auto';o.purpose||='main';o.status||='free';o.adr||='unknown';o.notification=!!o.notification;
    o.loadCountry=o.loadCountry&&o.loadCountry!=='UNKNOWN'?o.loadCountry:M.addressCountry(o.loadAddress);
    o.unloadCountry=o.unloadCountry&&o.unloadCountry!=='UNKNOWN'?o.unloadCountry:M.addressCountry(o.unloadAddress);
    if(!customers(data).has(o.customerId)&&!old?.customerName)return {error:'Клиентът не е намерен в номенклатурата.'};
    const incomplete=complete(o);
    if(incomplete&&!['draft','review','cancelled'].includes(o.status))return {error:incomplete};
    if(o.purpose==='predestination'&&o.mainOrderId===id)return {error:'Поръчката не може да е собствена предестинация.'};
    if(o.purpose==='predestination'&&o.mainOrderId&&!getOrder(data,o.mainOrderId))return {error:'Основната поръчка не е намерена.'};
    const duplicates=matchOrder(data,o.customerId,o.number).filter(x=>x.id!==id);
    if(duplicates.length)return {error:'За този клиент номерът вече съществува. Отвори поръчката за изменение.',duplicateId:duplicates[0].id};
    const changes=changed(old,o);
    if(old&&!changes.length)return {id,unchanged:true,order:old};
    const who=by||actor(data),at=now();
    o.version=(old?.version||0)+1;o.createdAt=old?.createdAt||at;o.createdBy=old?.createdBy||who;o.updatedAt=at;o.updatedBy=who;
    o.sourceLabel=source;o.incomplete=incomplete||'';o.sourceAt=sourceAt||'';
    s.revisions[id]||=old?[{number:old.version,at:old.updatedAt||old.createdAt||null,actor:old.updatedBy||old.createdBy||{name:'Няма данни'},source:old.sourceLabel||'Импорт',changes:[],snapshot:clone(old)}]:[];
    s.revisions[id].push({number:o.version,at,actor:who,source,sourceKey,sourceAt,reason,changes,snapshot:clone(o)});
    s.orders[id]=o;
    const routeChanged=changes.some(x=>['loadAt','loadUntil','loadAddress','loadCountry','unloadAt','unloadUntil','unloadAddress','unloadCountry','adr','notification','weightKg'].includes(x.field));
    if(routeChanged&&old)for(const [opId,assignment]of Object.entries(data.assignments||{})) {
      if(opId===id+':u'||assignment.orderId===id){data.movements[opId]={...data.movements[opId],orderChangedAt:at,orderVersion:o.version};if(data.returnPlans?.[opId])data.returnPlans[opId].staleReason='Променени данни на поръчката · v'+o.version;}
    }
    s.watch[id]={orderId:id,version:o.version,route:{loadAddress:o.loadAddress,loadAt:o.loadAt,unloadAddress:o.unloadAddress,unloadAt:o.unloadAt},status:'watching',updatedAt:at};
    return {id,order:o,changes};
  }
  function rows(data) {
    const map=new Map(all(data).map(o=>[o.id,o]));
    return Object.fromEntries(Object.entries(D.records).map(([id,raw])=>{
      const o=map.get(id);if(!o)return[id,raw];
      return [id,{...raw,client:o.customerName,reference:o.reference||o.number,origin:o.loadAddress,originCountry:o.loadCountry,destination:o.unloadAddress,destinationCountry:o.unloadCountry,
        load:o.loadAt,unload:o.unloadAt,depart:o.departAt||raw.depart,adrCargo:o.adr,note:o.notes,orderVersion:o.version,orderCancelled:o.status==='cancelled'}];
    }));
  }
  function legacy(o) {
    return {id:o.id,client:o.customerName||'',origin:o.loadAddress,destination:o.unloadAddress,country:o.loadCountry,destinationCountry:o.unloadCountry,
      when:o.loadAt,loadUntil:o.loadUntil,unload:o.unloadAt,ref:o.reference||o.number,adr:o.adr==='yes',notification:!!o.notification,loaded:['loaded','completed'].includes(o.status),
      internal:o.purpose==='predestination'||o.loadCountry===o.unloadCountry,loadServiceMin:o.loadServiceMin,unloadServiceMin:o.unloadServiceMin,
      weightKg:o.weightKg,unloadFrom:o.unloadAt,unloadUntil:o.unloadUntil||o.unloadAt,version:o.version,demo:!!o.demo,source:'Модул Поръчки'};
  }
  function project(data,operations) {
    const list=all(data),lookup=new Map(list.map(o=>[o.id,o])),newOps=[];
    for(const op of operations) {
      const o=lookup.get(op.recordId);if(!o)continue;
      const load=['load','next'].includes(op.role);
      Object.assign(op,{client:o.customerName,ref:o.reference||o.number,address:load?o.loadAddress:o.unloadAddress,country:load?o.loadCountry:o.unloadCountry,
        when:load?o.loadAt:o.unloadAt,orderId:o.id,orderVersion:o.version,orderUpdatedAt:o.updatedAt,classification:o.classification,
        adrCargo:o.adr,notification:o.notification,cancelled:o.status==='cancelled'});
      if(o.departAt)op.depart=o.departAt;
    }
    for(const o of list) {
      if(sourceOrders.has(o.id)||!ensure(data).orders[o.id]||['draft','review','cancelled'].includes(o.status))continue;
      const base={recordId:o.id,orderId:o.id,order22:true,orderVersion:o.version,orderUpdatedAt:o.updatedAt,classification:o.classification,direction:o.classification.direction,
        client:o.customerName,ref:o.reference||o.number,tractor:'',trailer:'',driver:'',scenario:!!o.demo,provenance:o.sourceType==='manual'?'Ръчно':'Импорт',state:'PLANNED',
        status:'Свободна поръчка · без състав',tone:'blue',adrCargo:o.adr,adrDriver:'unknown',notification:o.notification};
      const u={...base,id:o.id+':u',role:'unload',country:o.unloadCountry,address:o.unloadAddress,when:o.unloadAt,depart:o.departAt||'',previous:o.loadAddress};
      const l={...base,id:o.id+':l',role:'load',country:o.loadCountry,address:o.loadAddress,when:o.loadAt,depart:o.departAt||'',previous:o.unloadAddress};
      newOps.push(u,l,{...u,id:o.id+':d',role:'depart',linkedCourse:u.id});
    }
    return {newOps,orders:list,lookup};
  }
  function returning(data,ops) {
    const s=ensure(data),watched=Object.values(s.watch).map(w=>getOrder(data,w.orderId)).filter(Boolean),units=new Map();
    for(const op of ops)if(op.tractor&&op.role==='unload'&&!op.cancelled) {
      const c=op.country;if(!['BG','GR','RO'].includes(c))continue;
      const key=op.trailer||op.tractor;
      const item={key,tractor:op.tractor,trailer:op.trailer,driver:op.driver,expectedAt:op.when||'',location:op.address||'',orderId:op.recordId||'',status:op.status||'',source:op.provenance||'План'};
      const prior=units.get(key);if(!prior||String(item.expectedAt)>String(prior.expectedAt))units.set(key,item);
    }
    return {orders:watched,units:[...units.values()].sort((a,b)=>a.expectedAt.localeCompare(b.expectedAt)),matchingEnabled:false};
  }
  const aliases={name:['име','клиент','фирма','име на клиент','customer','client','company','name'],vat:['ват','vat','vatnumber','vat number','ддс','ддс номер','еик','булстат'],country:['държава','country'],address:['адрес','address'],email:['email','e-mail','мейл','имейл'],contact:['лице за контакт','контакт','contact','contact person'],phone:['телефон','phone','telephone','tel'],regular:['регулярен','regular'],number:['номер поръчка','номер на поръчка','поръчка','order','order number','order no','orderno'],reference:['референция','reference','ref'],cargo:['стока','вид стока','cargo','goods'],pallets:['палети','брой палети','pallets'],palletWeightKg:['тегло на пале','pallet weight'],palletSize:['размер пале','pallet size'],weightKg:['тегло','тегло кг','weight','weight kg','kg'],loadAddress:['товарен адрес','адрес товарене','loading address','load address','pickup address'],unloadAddress:['разтоварен адрес','адрес разтоварване','unloading address','unload address','delivery address'],loadAt:['дата товарене','товарене','loading date','load date','pickup date'],unloadAt:['дата разтоварване','разтоварване','unloading date','unload date','delivery date'],loadCountry:['държава товарене','loading country'],unloadCountry:['държава разтоварване','unloading country'],adr:['адр','adr'],notification:['нотификация','notification'],commercialType:['вид превоз','type','commercial type'],purpose:['предестинация','purpose'],mainOrderId:['основна поръчка','main order']};
  const header=v=>norm(v).replace(/[._:\-]/g,' ').replace(/\s+/g,' ').trim();
  function mapHeaders(headers,kind) {
    const allowed=kind==='clients'?['name','vat','country','address','email','contact','phone','regular']:Object.keys(aliases).filter(k=>!['address','country'].includes(k));
    return Object.fromEntries(headers.map((h,i)=>[i,allowed.find(k=>header(k)===header(h)||aliases[k].some(a=>header(a)===header(h)))||'']));
  }
  function dateValue(v) {
    const s=clean(v);if(!s)return '';
    if(/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?$/.test(s))return s.replace(' ','T');
    const d=s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/);
    if(d)return d[3]+'-'+d[2].padStart(2,'0')+'-'+d[1].padStart(2,'0')+(d[4]?'T'+d[4].padStart(2,'0')+':'+d[5]:'');
    return s;
  }
  function normalizeRow(raw,kind) {
    const row={...raw};for(const k of Object.keys(row))row[k]=clean(row[k]);
    if(kind==='clients'){row.vat=VAT(row.vat);if(row.regular!==undefined)row.regular=/^(да|yes|true|1)$/i.test(row.regular);return row;}
    row.loadAt=dateValue(row.loadAt);row.unloadAt=dateValue(row.unloadAt);
    if(row.adr)row.adr=/^(да|yes|true|1|adr)$/i.test(row.adr)?'yes':/^(не|no|false|0)$/i.test(row.adr)?'no':'unknown';
    if(row.notification)row.notification=/^(да|yes|true|1)$/i.test(row.notification);
    if(row.commercialType)row.commercialType=/spot|спот/i.test(row.commercialType)?'spot':/regular|регуляр/i.test(row.commercialType)?'regular':'auto';
    if(row.purpose)row.purpose=/pre|предест|^да$/i.test(row.purpose)?'predestination':'main';
    for(const k of ['weightKg','palletWeightKg'])if(row[k])row[k]=row[k].replace(/\s/g,'').replace(',','.');
    return row;
  }
  function preview(data,rawRows,kind,{fileName='Импорт',sourceType='excel',confidence=1,sourceKey=''}={}) {
    const cs=customers(data),seen=new Set();
    return rawRows.map((raw,index)=>{
      const row=normalizeRow(raw,kind),issues=[];let targetId='',expected=null,clientMatch=null;
      if(kind==='clients') {
        if(!row.name)issues.push('Липсва име');const vat=VAT(row.vat);const match=vat?[...cs.values()].filter(c=>VAT(c.vat)===vat):[];
        if(match.length===1){targetId=match[0].id;expected=match[0].version;}
        if(!vat)issues.push('Без VAT · провери дублиране');
        const key=vat||norm(row.name)+'|'+norm(row.address);if(seen.has(key))issues.push('Повторен ред в този файл');seen.add(key);
        const e=validateClient(row);if(e)issues.push(e);
      }else{
        const vat=VAT(row.vat),matches=[...cs.values()].filter(c=>vat?VAT(c.vat)===vat:norm(c.name)===norm(row.name));
        if(matches.length===1)clientMatch=matches[0];else if(matches.length>1)issues.push('Нееднозначен клиент');
        if(!row.name&&!clientMatch)issues.push('Липсва клиент');
        const dupe=clientMatch&&row.number?matchOrder(data,clientMatch.id,row.number):[];
        if(dupe?.length===1){targetId=dupe[0].id;expected=dupe[0].version;}else if(dupe?.length>1)issues.push('Нееднозначна поръчка');
        const key=(clientMatch?.id||vat||norm(row.name))+'|'+norm(row.number);if(seen.has(key))issues.push('Повторен ред в този файл');seen.add(key);
        const o={...row,customerId:clientMatch?.id||'new-client'};const incomplete=complete(o);if(incomplete)issues.push(incomplete);
      }
      if(confidence<.95)issues.push('Разпознат документ · провери полетата');
      return {index,row,kind,targetId,expected,clientId:clientMatch?.id||'',source:fileName,sourceType,sourceKey:sourceKey+':'+index,confidence,issues,selected:!issues.length,status:targetId?'update':'new'};
    });
  }
  function applyPreview(data,items,{confirmed=false,by=null}={}) {
    if(!confirmed)return {error:'Провери полетата и потвърди избраните редове.'};
    const work=clone(data),done=[];
    for(const item of items.filter(i=>i.selected)) {
      if(item.issues.some(x=>/Повторен|Нееднозначен/.test(x)))return {error:'Има дублиран или нееднозначен ред.'};
      const row=clone(item.row);let res;
      if(item.kind==='clients')res=saveClient(work,{...Object.fromEntries(Object.entries(row).filter(([,v])=>v!==''&&v!==undefined)),id:item.targetId||undefined},item.expected,{source:item.source});
      else{
        let customerId=item.clientId;
        if(!customerId){
          const vat=VAT(row.vat),match=[...customers(work).values()].find(c=>vat?VAT(c.vat)===vat:norm(c.name)===norm(row.name));
          if(match)customerId=match.id;
          else {const c=saveClient(work,{name:row.name,vat:row.vat||'',address:'',email:row.email||'',phone:row.phone||'',contact:row.contact||'',regular:null},null,{source:item.source});if(c.error)return c;customerId=c.id;}
        }
        const old=item.targetId?getOrder(work,item.targetId):null;
        const input={...old,...Object.fromEntries(Object.entries(row).filter(([k,v])=>v!==''&&v!==undefined)),id:item.targetId||undefined,customerId,sourceType:item.sourceType,status:old?.status||'free'};
        res=saveOrder(work,input,{expected:item.expected,source:item.source,sourceKey:item.sourceKey,by});
      }
      if(res.error)return res;done.push(res);
    }
    if(!done.length)return {error:'Няма избрани редове.'};
    Object.assign(data,work);return {done};
  }
  function processMessage(data,message,{auto=false}={}) {
    const s=ensure(data),receipt=(message.mailboxId||'demo')+'|'+message.id+'|'+(message.revision||message.receivedAt||'1');
    if(s.receipts[receipt])return {unchanged:true};
    if(!message.rows?.length){s.messages[message.id]={...message,status:'review',error:'Няма еднозначно разчетени полета.'};return {review:true};}
    const previews=preview(data,message.rows,'orders',{fileName:'Имейл · '+message.subject,sourceType:'email',sourceKey:receipt,confidence:message.confidence??.6});
    const trusted=message.demo===true||message.trusted===true;
    const safe=trusted&&previews.every(p=>!p.issues.length)&&previews.every(p=>!p.targetId||getOrder(data,p.targetId)?.status==='free');
    if(auto&&safe){
      const result=applyPreview(data,previews,{confirmed:true,by:{id:'agent:orders',name:'Агент Поръчки'}});
      if(!result.error){const committed=ensure(data);committed.receipts[receipt]=now();committed.messages[message.id]={...message,status:'processed',orderIds:result.done.map(x=>x.id),processedAt:now()};return result;}
      s.messages[message.id]={...message,status:'review',error:result.error};return result;
    }
    s.messages[message.id]={...message,status:'review',previews};return {review:true};
  }
  return {fields,labels,clean,norm,VAT,ensure,customers,all,getOrder,classify,actor,saveClient,saveOrder,complete,changed,matchOrder,rows,legacy,project,returning,mapHeaders,normalizeRow,preview,applyPreview,processMessage,sourceOrders};
})();

const regionalPlan = (() => {
  const M = REGIONAL;
  const key = 'cee-regional-plan-2026-ks46';
  const hubs = {BOZH:'База Божурище', METRO:'Паркинг Метро'};
  const normalize = text => String(text || '').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
  const plate = text => String(text || '').toUpperCase().replace(/[АВЕКМНОРСТУХ]/g,c=>'ABEKMHOPCTYX'['АВЕКМНОРСТУХ'.indexOf(c)]).replace(/[^A-Z0-9]/g,'');
  const identity = (type, label) => type === 'driver' ? normalize(label).replace(/\s+/g,' ') : plate(label);
  const same = (type, a, b) => Boolean(a && b && identity(type,a) === identity(type,b));
  const refTime = s => M.datePart(s) ? s.replace('T',' ') : '';
  const records = Object.fromEntries(Object.entries(D.records).map(([key,r])=>[key,{...r,...D.regional?.[key]}]));
  const sourceRows = Object.values(records);
  const stateLabels = {
    ready:['Наличен','green'], base:['В базата','green'], incoming:['Прибира се','blue'],
    service:['Сервиз','red'], rest:['Почивка','amber'], leave:['Отпуск','violet'], sick:['Болничен','red'], compensation:['Компенсация','violet'],
    expected:['Очакван','blue'], unavailable:['Временна неналичност','red'], unknown:['За проверка','muted'],
    empty:['Празно · свободно','green'], moving:['Празно · в движение','blue'], booked:['Празно · планирано','amber'],
    loaded:['Натоварено','muted']
  };
  const groupStates = {
    truck:['base','incoming','service','unavailable','unknown'],
    driver:['ready','rest','compensation','leave','sick','expected','unavailable','unknown'],
    trailer:['empty','booked','moving','service','loaded','unknown']
  };
  const demoReturns = [
    {id:'return-gr-46-01',client:'Демо · обратен товар от Солун',origin:'Солун, Гърция',destination:'София, България',when:'2026-11-13T19:30',ref:'DEMO-RET-461',demo:true},
    {id:'return-gr-46-02',client:'Демо · обратен товар от Комотини',origin:'Комотини, Гърция',destination:'Пловдив, България',when:'2026-11-12T20:30',ref:'DEMO-RET-462',demo:true},
    {id:'return-gr-47-01',client:'Демо · пратка от Солун',origin:'Солун, Гърция',destination:'Русе, България',when:'2026-11-17T15:00',ref:'DEMO-RET-471',demo:true},
    {id:'return-gr-47-02',client:'Демо · обратен товар от Солун',origin:'Солун, Гърция',destination:'София, България',when:'2026-11-21T13:30',ref:'DEMO-RET-472',demo:true},
    {id:'return-bg-46-01',client:'Демо · обратен товар от Пирдоп',origin:'Пирдоп, България',destination:'Солун, Гърция',when:'2026-11-09T12:30',ref:'DEMO-RET-BG46',demo:true},
    {id:'return-bg-46-02',client:'Демо · обратен товар от София',origin:'София, България',destination:'Букурещ, Румъния',when:'2026-11-12T18:30',ref:'DEMO-RET-BG462',demo:true},
    {id:'return-ro-46-01',client:'Демо · обратен товар от Брашов',origin:'Брашов, Румъния',destination:'София, България',when:'2026-11-13T14:00',ref:'DEMO-RET-RO46',demo:true},
    {id:'return-ro-47-01',client:'Демо · обратен товар от Букурещ',origin:'Букурещ, Румъния',destination:'Русе, България',when:'2026-11-18T15:30',ref:'DEMO-RET-RO47',demo:true}
  ];
  const demoFleet = {
    truck:[
      {id:'truck-demo-01',label:'≈ Т-Д01',status:'base',location:'База Божурище',exportPlan:'unplanned',motion:'demo-gr:u'},
      {id:'truck-demo-09',label:'≈ Т-Д09',status:'incoming',location:'Към Паркинг Метро',eta:'2026-11-12T10:20',motion:'demo-gr-way:u'},
      {id:'truck-demo-10',label:'≈ Т-Д10',status:'base',location:'Паркинг Метро',exportPlan:'planned',exportDate:'2026-11-17',motion:'demo-gr-metro:u'},
      {id:'truck-demo-11',label:'≈ Т-Д11',status:'service',location:'Сервиз София',eta:'2026-11-18T08:00'}
    ],
    driver:[
      {id:'driver-demo-01',label:'≈ Сменник GR 01',status:'ready',location:'База Божурище',motion:'demo-gr:u'},
      {id:'driver-demo-10',label:'≈ Сменник GR 10',status:'ready',location:'Паркинг Метро',motion:'demo-gr-metro:u'},
      {id:'driver-demo-09',label:'≈ Сменник GR 09',status:'expected',location:'Към Паркинг Метро',eta:'2026-11-12T10:20',motion:'demo-gr-way:u'},
      {id:'driver-demo-11',label:'≈ Сменник BG 11',status:'rest',location:'База Божурище',eta:'2026-11-16T14:30'},
      {id:'driver-demo-12',label:'≈ Сменник RO 12',status:'compensation',eta:'2026-11-17T17:00'}
    ],
    trailer:[
      {id:'trailer-demo-01',label:'≈ Р-Д111',status:'empty',location:'База Божурище'},
      {id:'trailer-demo-02',label:'≈ Р-Д112',status:'empty',location:'Паркинг Метро'},
      {id:'trailer-demo-04',label:'≈ Р-Д104',status:'moving',location:'Към товарен адрес',scenario:'demo-empty'},
      {id:'trailer-demo-05',label:'≈ Р-Д105',status:'booked',location:'База Божурище',scenario:'demo-empty-transfer'}
    ]
  };
  const seededAssignments = D.demo ? {'demo-gr-metro:u':{orderId:'return-gr-47-01',loaded:false},...V121_DEMO.assignments} : {};
  const initial = {movements:{}, assignments:seededAssignments, manualOrders:{}, resources:{}, scenarios:{},
    schemaVersion:21,v21Seeded:true,returnPlans:D.demo?V121_DEMO.plans:{},intermediates:{},audit:[]};
  function upgrade(saved) {
    const next={...structuredClone(initial),...saved};
    if (!saved?.v21Seeded&&D.demo) {
      next.assignments={...V121_DEMO.assignments,...next.assignments};
      next.returnPlans={...V121_DEMO.plans,...next.returnPlans};
    }
    next.schemaVersion=22;next.v21Seeded=true;ORDERS.ensure(next);
    return next;
  }
  let memory = initial;
  let persistent = true;
  let dirty = false;

  function read() {
    try {
      const saved = localStorage.getItem(key);
      if (!dirty) memory = upgrade(saved ? JSON.parse(saved) : structuredClone(initial));
      persistent = !dirty;
    } catch {
      persistent = false;
    }
    return memory;
  }

  async function update(change) {
    let committed = false;
    const commit = () => {
      committed = true;
      const next = structuredClone(persistent ? read() : memory);
      const error = change(next);
      if (error) return error;
      memory = next;
      try {
        localStorage.setItem(key,JSON.stringify(next));
        persistent = true;
        dirty = false;
      } catch {
        persistent = false;
        dirty = true;
      }
      return '';
    };
    if (navigator.locks && persistent) {
      try {
        return await navigator.locks.request(key,commit);
      } catch (error) {
        if (committed || !['SecurityError','NotSupportedError'].includes(error.name)) throw error;
      }
    }
    return commit();
  }

  function arrivalInStatus(r) {
    const text = normalize(r?.status);
    if (/^(?:(?:на|в|пристигнал[аи]? в)\s+)?(?:базата|база\s+божурище|божурище)(?=$|[ .,\/–-])/u.test(text)) return 'BOZH';
    if (/^(?:(?:на|в|пристигнал[аи]? в)\s+)?(?:паркинг\s+)?метро(?=$|[ .,\/–-])/u.test(text)) return 'METRO';
    return '';
  }

  function arrival(op, data, scenarios) {
    if (op.role !== 'unload') return null;
    if (['UNLOADED','DELIVERED','RUNNING'].includes(op.state)) return {state:'done'};
    const saved = data.movements[op.id]?.arrival;
    if (saved) return {...saved,manual:true};
    const s = scenarios[op.scenarioId];
    if (s?.mode === 'VIA' && s.loaded) {
      if (s.gate) return {state:'arrived',hub:s.hub,eta:'',km:null,actual:s.arrival};
      if (s.heading) return {state:'incoming',hub:s.hub,eta:s.arrival,km:s.km ?? null};
    }
    const r = D.records[op.recordId];
    const hub = arrivalInStatus(r);
    if (hub) return {state:'arrived',hub,eta:'',km:null,source:'Excel'};
    if (/^прибира се/u.test(normalize(r?.status))) return {state:'incoming',hub:'',eta:'',km:null,source:'Excel'};
    return {state:'unknown',hub:'',eta:'',km:null};
  }

  function confirmIssue(op, data, scenarios) {
    if (!op) return 'Движението вече не е налично.';
    const a = arrival(op,data,scenarios);
    if (!a || a.state !== 'arrived') return 'Потвърди пристигането в Божурище или Метро.';
    if (!op.tractor || !op.trailer || !op.driver) return 'Композицията трябва да има влекач, ремарке и шофьор.';
    if (inService(op,data)) return 'Влекачът е отбелязан за сервиз.';
    const driver = Object.values(data.resources).find(r=>r.type==='driver'&&same('driver',r.label,op.driver));
    if (driver && ['rest','compensation','leave','sick','unavailable'].includes(driver.status))
      return 'Шофьорът е отбелязан със статус „'+stateLabels[driver.status][0]+'“.';
    const scenario = scenarios[op.scenarioId];
    if (scenario?.mode === 'VIA' && !['READY','ASSIGNED'].includes(M.state(scenario)))
      return 'Ремаркето трябва да е прието и освободено, а входящият етап – затворен.';
    if (!scenario) {
      const facts=data.movements[op.id]?.handover;
      if (!facts?.accepted||!facts.released||!facts.closed||facts.hub!==a.hub)
        return 'Потвърди прием, освобождаване и затваряне на входящия етап в същия пункт.';
    }
    const profile=records[op.recordId]||op;
    if (profile.adrCargo==='yes'&&(driver?.adr||profile.adrDriver)!=='yes') return 'Няма потвърдена ADR правоспособност за ADR товара.';
    if (!a.manual && /проблем|първо|чака|сервиз/u.test(normalize(D.records[op.recordId]?.status)))
      return 'Провери бележката от Excel и запиши потвърденото пристигане.';
    return '';
  }

  function readiness(op,data,scenarios,arrived=arrival(op,data,scenarios)) {
    if (arrived?.state!=='arrived'||!hubs[arrived.hub]||confirmIssue(op,data,scenarios)) return null;
    return {hub:arrived.hub,confirmed:Boolean(data.movements[op.id]?.confirmedAt)};
  }

  function toOrder(r) {
    return {id:r.id,client:r.client,origin:r.origin,destination:r.destination,when:r.load,rawLoad:r.rawLoad,src:r.src,
      country:M.addressCountry(r.origin,r.originCountry),destinationCountry:M.addressCountry(r.destination,r.destinationCountry),
      ref:r.reference,demo:false,adr:r.adrCargo === 'yes',unload:r.unload,internal:M.addressCountry(r.origin,r.originCountry)===M.addressCountry(r.destination,r.destinationCountry),
      loaded:/^натоварен|^натоварил|^тръгнал|^разтоварен|^разтоварил/u.test(normalize(r.status))};
  }

  const freeInOriginal = new Set(D.pages[8].zones.flatMap(zone=>zone.ids));
  const freeImportIds = new Set([...freeInOriginal].filter(id=>records[id]?.kind==='avizo'));
  // Display ambiguous imports with their original address and leave the
  // loading country unresolved until there is enough information to match it.
  const freeImports = [...freeImportIds].map(id=>toOrder(records[id]));
  const isExportRow = r => r.kind==='course'&&r.dir==='out'&&/^Износ КС \d+ от /u.test(r.block);
  const freeFromExcel = sourceRows
    .filter(r => !r.tractor && !r.trailer && !r.driver && !r.composition && M.datePart(r.load) &&
      (freeInOriginal.has(r.id)||isExportRow(r)))
    .map(toOrder)
    .filter(order=>M.IS_REGIONAL(order.country)&&order.destinationCountry!==order.country&&
      (M.IS_COUNTRY(order.destinationCountry)||M.country(order.destination)==='OTHER'));
  const bookedReturns = sourceRows.filter(r=>isExportRow(r)&&r.tractor&&r.trailer&&M.datePart(r.load))
    .map(r=>({order:toOrder(r),record:r}))
    .filter(({order})=>M.IS_REGIONAL(order.country)&&(M.IS_COUNTRY(order.destinationCountry)||M.country(order.destination)==='OTHER')&&
      order.destinationCountry!==order.country);
  const returnIds = new Set(freeFromExcel.map(order=>order.id));
  const isReturn = op => op?.role==='unload'&&!op.intermediate&&!op.cancelled&&M.IS_COUNTRY(op.country);
  const boardRows = (page,styles) => [...new Set(D.pages[page].zones.filter(z=>styles.includes(z.style)).flatMap(z=>z.ids))].map(id=>records[id]);
  const generalRows = boardRows(1,['unload','strip']);
  const generalDepartureRows = boardRows(10,['depart','strip']);
  const europeUnloadRows = boardRows(12,['unload']);
  const europeDepartureRows = boardRows(13,['depart','strip']);
  const europeAvizoRows = boardRows(3,['avizo','strip']);
  const originalEuropeIds = new Set(europeUnloadRows.map(r=>r.id));
  const europeRows = [...europeUnloadRows,...sourceRows.filter(r=>r.kind==='course'&&r.scope.includes('eu')&&!originalEuropeIds.has(r.id))];

  function courseOperation(r,role) {
    const load = role==='load';
    const following = r.departField==='Ден последващо тръгване';
    const [state,status,tone] = M.recorded(r);
    const address = load?r.origin:r.destination;
    return {id:r.id+(load?':l':':u'),role,recordId:r.id,direction:r.dir,client:r.client,ref:r.reference,
      country:M.addressCountry(address,load?r.originCountry:r.destinationCountry),address,
      when:load?r.load:r.unload,depart:following?'':r.depart,nextDeparture:following?r.depart:'',
      tractor:r.tractor,trailer:r.trailer,driver:r.driver,
      state:load?'PLANNED':state,status:load?'Авизирано товарене':r.status||status,tone:load?'teal':tone,
      link:'',note:r.note,scenario:false,provenance:'Excel'};
  }

  function departureOperation(r) {
    const course = courseOperation(r,'unload');
    return {...course,id:r.id+':d',role:'depart',depart:r.depart,
      status:r.status||'Планирано тръгване',linkedCourse:r.kind==='course'&&M.datePart(r.unload)?course.id:''};
  }

  const regularByPage = {
    1:generalRows.map(r=>courseOperation(r,'unload')),
    10:generalDepartureRows.map(departureOperation),
    3:europeAvizoRows.map(r=>courseOperation(r,'load')),
    12:europeRows.map(r=>courseOperation(r,'unload')),
    13:europeDepartureRows.map(departureOperation)
  };
  const v21Ops=D.demo?V121_DEMO.operations:[];
  const v21Departures=v21Ops.map(op=>({...op,id:op.id.replace(':u',':d'),role:'depart',linkedCourse:op.id}));
  const regularOps = [...new Map(Object.values(regularByPage).flat().map(op=>[op.id,op])).values(),...v21Ops,...v21Departures];

  function boardOperations(page,context) {
    const dynamic=context.ops.filter(o=>o.order22&&!o.cancelled);
    if(page===16)return context.loadingOps.filter(o=>!o.cancelled);
    const regular=regularByPage[page];
    if (!regular) return context.regionalOps.filter(o=>!o.cancelled);
    const simulated = page===1||page===10 ? context.regionalOps.filter(op=>op.scenario&&op.role==='unload') : [];
    const examples=[1,12].includes(page)?v21Ops:[10,13].includes(page)?v21Departures:[];
    const intermediate=context.ops.filter(o=>o.intermediate&&([1,12].includes(page)?o.role==='unload':[10,13].includes(page)?o.role==='depart':false));
    const added=page===3?dynamic.filter(o=>o.role==='load'&&Object.hasOwn(M.EUROPE,o.country)):[1,12].includes(page)?dynamic.filter(o=>o.role==='unload'&&(page===1||Object.hasOwn(M.EUROPE,o.country)||Object.hasOwn(M.EUROPE,context.byId.get(o.recordId+':l')?.country))):[10,13].includes(page)?dynamic.filter(o=>o.role==='depart'):[];
    return [...regular.map(op=>context.byId.get(op.id)),...simulated,...examples.map(op=>context.byId.get(op.id)),...intermediate,...added].filter(o=>o&&!o.cancelled);
  }
  const areas = {
    GR:[
      ['solun',/thessalonik[ia]|thessalonica|sindos|солун|синдос/u],
      ['komotini',/komotini|комотини/u],['xanthi',/xanthi|ксанти/u],
      ['larissa',/lariss?a|лариса|platykampos/u],['inofyta',/[o]?inofyta|onifyta|ойнофита|инофита/u],
      ['aspropyrgos',/aspropyrgos|аспропиргос/u],['athens',/athens|атина/u],
      ['patra',/patras?|патра/u],['corinth',/corinth|korinthos|коринт/u],
      ['grevena',/grevena|гревена/u],['volos',/volos|волос/u],['mandra',/mandra|мандра/u]
    ],
    BG:[
      ['sofia',/sofia|софия|bozhurishte|bojurishte|божурище/u],['pirdop',/pirdop|пирдоп/u],['pernik',/pernik|перник/u],
      ['plovdiv',/plovdiv|пловдив/u],['ruse',/ruse|русе/u],['vidin',/vidin|видин/u],['varna',/varna|варна/u],
      ['burgas',/burgas|бургас/u],['dolna-banya',/dolna banya|долна баня/u],['glavinitsa',/glavinitsa|главиница/u],
      ['tarnovo',/veliko tarnovo|велико търново/u],['elin-pelin',/elin pelin|елин пелин/u],['dupnitsa',/dupnitsa|дупница/u],
      ['montana',/montana|монтана/u],['kyustendil',/kyustendil|кюстендил/u],['shumen',/shumen|шумен/u],
      ['haskovo',/haskovo|хасково/u],['stara-zagora',/stara zagora|стара загора/u],['pazardzhik',/pazardzhik|пазарджик/u],
      ['lovech',/lovech|ловеч/u],['blagoevgrad',/blagoevgrad|благоевград/u]
    ],
    RO:[
      ['bucharest',/bucurest|bucharest|букурещ/u],['brasov',/brasov|брашов/u],['buzau',/buzau|бузау/u],
      ['calafat',/calafat|калафат/u],['giurgiu',/giurgiu|гюргево/u],['arad',/\barad(?:ul)?\b/u],['craiova',/craiova|крайова/u],
      ['timisoara',/timisoara|тимишоара/u],['constanta',/constanta|констанца/u],['cluj',/cluj|клуж/u],
      ['drobeta',/drobeta|дробета/u],['sibiu',/sibiu|сибиу/u],['ploiesti',/ploiesti|плоещ/u],['pitesti',/pitesti|питещ/u],
      ['oradea',/oradea|орадя/u],['iasi',/\biasi\b|яш/u],['bacau',/bacau|бакау/u],['slatina',/slatina|слатина/u],
      ['maglavit',/maglavit|маглавит/u]
    ],
    DE:[
      ['hamburg',/hamburg|хамбург/u],['berlin',/berlin|берлин/u],['rostock',/rostock|росток/u],
      ['braunschweig',/braunschweig|брауншвайг/u],['seligenporten',/seligenporten/u],['saalburg',/saalburg/u]
    ],
    CZ:[
      ['brno',/\bbrno\b|бърно|брно/u],['hradec',/hradec|храдец/u],['ostrava',/ostrava|острава/u],['plzen',/plzen|пилзен/u]
    ],
    AT:[
      ['linz',/\blinz\b|линц/u],['vienna',/vienna|wien|виена/u]
    ],
    PL:[
      ['pelplin',/pelplin/u],['ropczyce',/ropczyce/u]
    ],
    SK:[
      ['zilina',/zilina|жилина/u]
    ]
  };
  function area(address,country) {
    const a = normalize(address);
    const matches = (areas[country]||[]).filter(([,pattern])=>pattern.test(a));
    if (matches.length===1) return matches[0][0];
    if (M.IS_REGIONAL(country)) return '';
    // Postal codes identify exact localities. Multiple unloading addresses
    // require an explicit choice rather than an automatic match.
    const postcodes = a.match(/(?<![\p{L}\p{N}])\d{4,6}(?![\p{L}\p{N}])/gu);
    return postcodes?.length===1?'post-'+postcodes[0]:'';
  }
  const sameArea = (a,b,country) => {
    const left=area(a,country), right=area(b,country);
    if (left&&left===right) return true;
    if (M.IS_REGIONAL(country)) return false;
    const codes = text=>normalize(text).match(/(?<![\p{L}\p{N}])\d{4,6}(?![\p{L}\p{N}])/gu)||[];
    const l=codes(a), r=codes(b);
    return l.length===1&&r.length===1&&l[0]===r[0];
  };

  function occursAfter(op, order) {
    const a = M.datePart(op.when), b = M.datePart(order.when);
    if (!a || !b) return false;
    return b > a || b === a && (!M.time(op.when) || !M.time(order.when) || order.when >= op.when);
  }

  function sameCountry(op,order) {
    return isReturn(op)&&order?.country===op.country;
  }

  function bookedByComposition(ops) {
    const choicesByOp = new Map(), choicesByOrder = new Map();
    for (const op of ops) {
      if (!isReturn(op)||op.scenario||!op.tractor||!op.trailer||!M.datePart(op.when)) continue;
      const choices = bookedReturns.filter(({order,record})=>
        order.id!==op.recordId&&sameCountry(op,order)&&same('truck',op.tractor,record.tractor)&&same('trailer',op.trailer,record.trailer)&&
        occursAfter(op,order)&&M.datePart(order.when)<=M.addDays(M.datePart(op.when),1));
      choicesByOp.set(op,choices);
      for (const {order} of choices) choicesByOrder.set(order.id,(choicesByOrder.get(order.id)||0)+1);
    }
    const links = new Map();
    for (const [op,choices] of choicesByOp) {
      if (choices.length!==1) continue;
      const {order} = choices[0];
      if (choicesByOrder.get(order.id)!==1) continue;
      links.set(op.id,{order,loaded:order.loaded,linked:true,excel:true,clockUncertain:!(M.time(op.when)&&M.time(order.when))});
    }
    return links;
  }

  function assignmentIssue(op, order, context) {
    if (!isReturn(op) || !order || !op.tractor) return 'Избери движение за разтоварване с влекач и уточнена държава.';
    if (!sameCountry(op,order)) return 'Държавата на товарене трябва да съвпада с тази на разтоварване.';
    if (Boolean(op.scenario) !== Boolean(order.demo)) return 'Избери поръчка от същия източник.';
    if (inService(op,context.data)) return 'Влекачът е отбелязан за сервиз.';
    if (!occursAfter(op,order)) return 'Датата на товарене трябва да е след разтоварването.';
    const profile=records[op.recordId]||op;
    const driverProfile=Object.values(context.data.resources).find(r=>r.type==='driver'&&same('driver',r.label,op.driver));
    if (order.adr&&(driverProfile?.adr||profile.adrDriver)!=='yes') return 'За ADR товар е нужна потвърдена ADR правоспособност.';
    if (assetUnavailable(op,order,context.data)) return 'Водачът или влекачът не е наличен за тази дата и час.';
    if (context.data.intermediates?.[op.id]) return 'Първо освободи свързаната предестинация.';
    if (Object.values(context.data.intermediates||{}).some(link=>link.orderId===order.id)) return 'Тази поръчка вече е зачислена като предестинация.';
    const current = context.assigned.get(op.id);
    if (current?.loaded || current?.linked) return 'Обратният товар по движението вече е натоварен или свързан по Excel.';
    for (const [other, assignment] of context.assigned) {
      if (other === op.id) continue;
      if (assignment.order.id === order.id) return 'Поръчката вече е зададена на друго движение.';
      const otherOp = context.byId.get(other);
      const duplicate=otherOp&&['truck','driver','trailer'].find(type=>same(type,otherOp[{truck:'tractor',driver:'driver',trailer:'trailer'}[type]],op[{truck:'tractor',driver:'driver',trailer:'trailer'}[type]]));
      if (duplicate && M.datePart(assignment.order.when) === M.datePart(order.when))
        return 'Влекачът, водачът или ремаркето вече има обратен товар за тази дата.';
    }
    return order.loaded ? 'Поръчката вече е натоварена.' : '';
  }

  function matchReturns(context, candidates=context.ops) {
    const {data,assigned,open} = context;
    const unloads = candidates.filter(o=>isReturn(o)&&o.tractor&&!o.empty&&!assigned.has(o.id)&&M.datePart(o.when));
    const suggestionsByOrder = new Map(), suggestionsByOp = new Map();
    const used = new Set();
    for (const order of open) {
      const choices = unloads.filter(op=>!suggestionsByOp.has(op.id) && sameCountry(op,order) &&
        M.datePart(order.when)>=M.datePart(op.when)&&M.datePart(order.when)<=M.addDays(M.datePart(op.when),1) &&
        sameArea(op.address,order.origin,op.country)&&
        !used.has(plate(op.tractor)+'/'+M.datePart(order.when)) && !assignmentIssue(op,order,context) &&
        (!order.adr || (records[op.recordId]||op).adrDriver === 'yes') && !assetUnavailable(op,order,data));
      choices.sort((a,b)=>refTime(b.when).localeCompare(refTime(a.when))||a.id.localeCompare(b.id));
      if (!choices.length) continue;
      const op = choices[0];
      const suggestion = {order,op,clockUncertain:!(M.time(op.when)&&M.time(order.when))};
      suggestionsByOrder.set(order.id,suggestion);
      suggestionsByOp.set(op.id,suggestion);
      used.add(plate(op.tractor)+'/'+M.datePart(order.when));
    }
    return {suggestionsByOrder,suggestionsByOp};
  }

  const excelLinks = bookedByComposition(M.makeOps(records));

  function context(data) {
    const scenarios = D.demo ? Object.fromEntries(M.scenarios.map(s=>[s.id,{...s,...data.scenarios[s.id]}])) : {};
    const effectiveRecords=ORDERS.rows(data);
    const regionalOps = M.makeOps(effectiveRecords,D.demo ? scenarios : null);
    const byId = new Map(regularOps.map(o=>[o.id,{...o}]));
    for (const op of regionalOps) {
      const regular=byId.get(op.id);
      byId.set(op.id,regular?{...op,direction:regular.direction,nextDeparture:regular.nextDeparture}:op);
    }
    const ops = [...byId.values()];
    const projection=ORDERS.project(data,ops);
    for(const op of projection.newOps){ops.push(op);byId.set(op.id,op);if(M.IS_REGIONAL(op.country)&&op.role!=='depart')regionalOps.push(op);}
    for(let i=0;i<regionalOps.length;i++)if(byId.has(regionalOps[i].id))regionalOps[i]=byId.get(regionalOps[i].id);
    const loadingOps=Object.values(effectiveRecords).filter(r=>['course','avizo'].includes(r.kind)).map(r=>({...courseOperation(r,'load'),orderId:r.id,orderVersion:r.orderVersion||1,cancelled:r.orderCancelled}));
    loadingOps.push(...projection.newOps.filter(o=>o.role==='load'));
    const priorOrders = [...(D.demo ? [...demoReturns,...V121_DEMO.orders] : []),...Object.values(data.manualOrders)]
      .map(o=>({...o,country:M.addressCountry(o.origin),destinationCountry:M.addressCountry(o.destination)}))
      .filter(o=>M.IS_COUNTRY(o.country));
    const stock = new Map([...freeFromExcel,...freeImports,...priorOrders].map(o=>[o.id,o]));
    for(const order of projection.orders){
      if(ORDERS.ensure(data).orders[order.id]){
        if(['draft','review','cancelled','completed'].includes(order.status))stock.delete(order.id);
        else stock.set(order.id,ORDERS.legacy(order));
      }
    }
    const assigned = new Map();
    for (const op of ops.filter(isReturn)) {
      const chosen = data.assignments[op.id];
      const order = chosen && stock.get(chosen.orderId);
      if (order&&sameCountry(op,order)&&Boolean(op.scenario)===Boolean(order.demo))
        assigned.set(op.id,{order,loaded:Boolean(chosen.loaded),linked:false});
      else if (op.verifiedLink&&records[op.relatedId]) {
        const linked = toOrder(records[op.relatedId]);
        if (sameCountry(op,linked)) assigned.set(op.id,{order:linked,loaded:linked.loaded,linked:true,excel:true});
      }
      if (!assigned.has(op.id)&&excelLinks.has(op.id)) assigned.set(op.id,excelLinks.get(op.id));
    }
    const blockedOrders = new Set([...assigned.values()].map(a=>a.order.id).concat(Object.values(data.intermediates||{}).map(x=>x.orderId)));
    const open = [...stock.values()].filter(o=>!o.loaded && !blockedOrders.has(o.id))
      .sort((a,b)=>a.when.localeCompare(b.when)||a.client.localeCompare(b.client,'bg')||a.id.localeCompare(b.id));
    const openImports = open.filter(o=>freeImportIds.has(o.id)||Object.hasOwn(M.EUROPE,o.country));
    for (const [parentId,link] of Object.entries(data.intermediates||{})) {
      const parent=byId.get(parentId),order=stock.get(link.orderId);
      if (!parent||!order||link.returnOrderId!==assigned.get(parentId)?.order.id) continue;
      const step={id:'intermediate:'+parentId+':u',recordId:order.id,parentId,intermediate:true,scenario:Boolean(order.demo),role:'unload',
        direction:parent.direction,country:order.destinationCountry,address:order.destination,client:'↳ '+order.client,ref:order.ref,
        when:order.unloadUntil,depart:link.result.loadEnd,tractor:parent.tractor,trailer:parent.trailer,driver:parent.driver,
        state:'PLANNED',status:'Планирана предестинация',tone:'blue',adrCargo:order.adr?'yes':'no',adrDriver:data.returnPlans?.[parentId]?.driverAdr||'unknown',
        notification:order.notification,provenance:order.demo?'Симулация':'Ръчно'};
      const departing={...step,id:step.id.replace(/:u$/,':d'),role:'depart',linkedCourse:step.id};
      ops.push(step,departing);byId.set(step.id,step);byId.set(departing.id,departing);
    }
    return {data,scenarios,ops,regionalOps,byId,stock,assigned,open,openImports,returnIds,loadingOps};
  }

  function assetUnavailable(op,order,data) {
    return Object.values(data.resources).some(row=>{
      const driver = row.type==='driver'&&same('driver',row.label,op.driver)&&['rest','compensation','leave','sick','unavailable'].includes(row.status);
      const truck = row.type==='truck'&&same('truck',row.label,op.tractor);
      const overlaps = !row.eta || refTime(row.eta)>refTime(order.when);
      return ((driver||(truck&&row.status==='unavailable'))&&overlaps) ||
        (truck&&row.exportPlan==='planned'&&row.exportDate===M.datePart(order.when));
    });
  }

  function inService(op,data) {
    return Object.values(data.resources).some(r=>r.type==='truck' && r.status==='service' && same('truck',r.label,op.tractor)) ||
      /^сервиз/u.test(normalize(D.records[op.recordId]?.status));
  }

  const plannedOut = sourceRows.filter(r=>r.kind === 'course' && r.dir === 'out' && M.datePart(r.load||r.depart) &&
    M.country(r.origin,r.originCountry) === 'BG' && ['GR','RO','OTHER'].includes(M.country(r.destination,r.destinationCountry)));
  function fleet(type, context) {
    const {data,scenarios} = context;
    const entries = new Map();
    if (D.demo) for (const original of demoFleet[type]) {
      if (original.scenario && type === 'trailer' && scenarios[original.scenario]?.loaded) continue;
      const item = {...original,demo:true,type};
      const op = context.byId.get(item.motion);
      const a = op && arrival(op,data,scenarios);
      if (a?.state === 'arrived') {
        item.status = type === 'truck' ? 'base' : 'ready';
        item.location = hubs[a.hub] || item.location;
        item.eta = '';
        item.availableAt = a.actual || '';
      } else if (a?.state === 'incoming') {
        item.status = type === 'truck' ? 'incoming' : 'expected';
        item.location = hubs[a.hub] ? 'Към '+hubs[a.hub] : item.location;
        item.eta = a.eta || '';
      } else if (a?.state === 'done') {
        item.status = 'unknown';
        item.location = 'По движение';
        item.eta = '';
      }
      const s = scenarios[original.scenario];
      if (s?.emptyOnly && s.released) item.status = 'empty';
      entries.set(item.id,item);
    }
    if (type !== 'trailer') {
      const target = type === 'truck' ? 'tractor' : 'driver';
      for (const r of sourceRows.filter(r=>r[target]&&(r.kind==='resource'||arrivalInStatus(r)))) {
        const label = r[target], id = type+'-'+identity(type,label);
        const item = entries.get(id);
        const text = normalize(r.status);
        const hub = arrivalInStatus(r);
        const kind = type === 'truck' ? 'base' : 'ready';
        const status = /сервиз/u.test(text) && type === 'truck' ? 'service'
          : /компенсац/u.test(text) && type === 'driver' ? 'compensation'
          : /почивка/u.test(text) && type === 'driver' ? 'rest'
          : /^прибира се/u.test(text) ? (type === 'truck' ? 'incoming' : 'expected')
          : /неналичност/u.test(text) ? 'unavailable' : hub ? kind : 'unknown';
        if (item && (status === 'unknown' || item.status !== 'unknown' && r.kind !== 'resource')) continue;
        const scheduled = r.depart && plannedOut.find(x=>same(type,x[target],label)&&M.datePart(r.depart)===M.datePart(x.depart||x.load));
        entries.set(id,{id,label,type,status,location:hubs[hub]||'',source:r.status,eta:'',
          exportPlan:scheduled ? 'planned' : 'unknown',exportDate:scheduled ? r.depart : '',exportId:scheduled?.id,recordedDepart:r.depart || ''});
      }
    }
    if (D.demo&&type!=='trailer') {
      const target = type==='truck'?'tractor':'driver';
      const known = new Set([...entries.values()].map(row=>identity(type,row.label)));
      for (const op of context.ops.filter(o=>o.scenario&&o.role==='unload'&&o[target])) {
        const label = op[target], code = identity(type,label);
        if (!code||known.has(code)) continue;
        known.add(code);
        const a = arrival(op,data,scenarios);
        const atHub = a?.state==='arrived', incoming = a?.state==='incoming';
        const status = atHub ? (type==='truck'?'base':'ready') : incoming ? (type==='truck'?'incoming':'expected') : 'unknown';
        const location = hubs[a?.hub] ? (incoming?'Към ':'')+hubs[a.hub] : '';
        const id = type+'-'+code;
        entries.set(id,{id,type,label,status,location,eta:a?.eta||'',availableAt:a?.actual||'',demo:true});
      }
    }
    if (type !== 'trailer') {
      const target = type==='truck'?'tractor':'driver';
      const updates = Object.entries(data.movements).sort(([,a],[,b])=>String(a.arrival?.updatedAt||'').localeCompare(String(b.arrival?.updatedAt||'')));
      for (const [opId] of updates) {
        const op = context.byId.get(opId);
        if (!op?.[target]) continue;
        const a = arrival(op,data,scenarios);
        if (!a?.manual) continue;
        const label = op[target];
        const original = [...entries.values()].find(r=>same(type,r.label,label));
        const id = original?.id || type+'-'+identity(type,label);
        const status = a.state==='arrived' ? (type==='truck'?'base':'ready')
          : a.state==='incoming' ? (type==='truck'?'incoming':'expected') : 'unknown';
        const location = hubs[a.hub] ? (a.state==='incoming'?'Към ':'')+hubs[a.hub] : '';
        entries.set(id,{...original,id,type,label,status,location,eta:a.eta||'',availableAt:a.actual||'',demo:Boolean(op.scenario)});
      }
    }
    for (const saved of Object.values(data.resources)) {
      if (saved.type !== type) continue;
      entries.set(saved.id,{...entries.get(saved.id),...saved});
    }
    const rank = {empty:0, ready:0, base:0, incoming:1, expected:1, moving:1, booked:2, rest:2, compensation:3, service:4, unavailable:4, unknown:5};
    return [...entries.values()].sort((a,b)=>((a.demo?0:1)-(b.demo?0:1))||(rank[a.status]??9)-(rank[b.status]??9)||String(a.eta||'').localeCompare(String(b.eta||''))||a.label.localeCompare(b.label,'bg'));
  }

  const getStamp = value => M.datePart(value) ? value : '';
  const earliest = value => M.time(value) ? value : value+'T00:00';
  const latest = value => M.time(value) ? value : value+'T23:59';
  const fitRank = {ready:0, expected:1, check:2, blocked:3};
  const unavailableStates = new Set(['rest','compensation','leave','sick','service','unavailable']);
  const usable = row => ['base','ready'].includes(row.status);
  const canPlan = op => ['unload','depart','load'].includes(op.role)&&!['UNLOADED','DELIVERED','RUNNING','UNLOAD_SITE'].includes(op.state);

  function movementWindow(op) {
    const end = getStamp(op.when);
    if (op.role==='load') return {from:end,to:end,reversed:false};
    const depart = getStamp(op.depart);
    const reversed = Boolean(depart&&end&&earliest(depart)>latest(end));
    const hasDeparture = Boolean(depart&&!reversed);
    const deadline = hasDeparture?depart:end;
    return {from:deadline,to:end||deadline,reversed};
  }

  function bookingIndex(type,context) {
    const index = new Map();
    const target = {truck:'tractor',driver:'driver',trailer:'trailer'}[type];
    function add(label, id, name, from, to) {
      if (!label || (!from&&!to)) return;
      const pickup = from||to;
      const drop = to&&latest(to)>=earliest(pickup)?to:pickup;
      const key = identity(type,label);
      if (!index.has(key)) index.set(key,[]);
      index.get(key).push({id,name,from:pickup,to:drop});
    }
    for (const r of Object.values(ORDERS.rows(context.data))) {
      if(r.orderCancelled)continue;
      if (r.kind==='resource'&&/^тръгва(?:\s|$)/u.test(normalize(r.status))) {
        add(r[target],r.id,'тръгване по Excel',getStamp(r.depart),'');
        continue;
      }
      if (!['avizo','course'].includes(r.kind)) continue;
      const departure = r.departField==='Ден последващо тръгване'?'':getStamp(r.depart);
      add(r[target],r.id,r.client,departure||getStamp(r.load),getStamp(r.unload));
    }
    for (const s of Object.values(context.scenarios)) {
      const depart = getStamp(s.depart);
      if (depart||s.departed||s.unloaded) add(s[target],s.id,s.client,depart||getStamp(s.load),getStamp(s.unload));
    }
    for (const [id,assignment] of context.assigned) {
      if (assignment.linked) continue;
      const order = assignment.order;
      add(context.byId.get(id)?.[target],order.id,order.client,getStamp(order.when),getStamp(order.unload));
    }
    for (const [id,link] of Object.entries(context.data.intermediates||{})) {
      const order=context.stock.get(link.orderId),op=context.byId.get(id);
      if (order&&op&&link.returnOrderId===context.assigned.get(id)?.order.id)
        add(op[target],order.id,'предестинация · '+order.client,link.result.from,link.result.to);
    }
    return index;
  }

  function conflict(window, booking) {
    if (earliest(window.from)>latest(booking.to)||earliest(booking.from)>latest(window.to)) return '';
    const certain = latest(window.from)<=earliest(booking.to)&&latest(booking.from)<=earliest(window.to);
    return certain?'blocked':'check';
  }

  function hubOf(location) {
    const place = normalize(location);
    if (/\b(?:bozhurishte|bojurishte)\b|божурище/u.test(place)) return 'BOZH';
    if (/\bmetro\b|метро/u.test(place)) return 'METRO';
    return '';
  }

  function movementFit(row,slot,bookings,type) {
    const {op,window,hub} = slot;
    const result = (status,reason) => ({status,reason,op});
    const availableNow = usable(row);
    const availableAt = getStamp(row.eta)||getStamp(row.availableAt);
    if (unavailableStates.has(row.status)&&!availableAt)
      return result('blocked',stateLabels[row.status][0]+' · липсва край на заетостта.');
    if (availableAt&&earliest(availableAt)>latest(window.from))
      return result('blocked',getStamp(op.depart)&&!window.reversed?'Наличен след планираното тръгване.':'Наличен след часа на операцията.');
    const own = op.recordId||op.scenarioId;
    let possibleBooking = '';
    for (const booking of bookings) {
      if (booking.id===own) continue;
      const overlap = conflict(window,booking);
      if (overlap==='blocked') return result('blocked','Конфликт с '+booking.name+'.');
      if (overlap==='check') possibleBooking = booking.name;
    }
    if (possibleBooking) return result('check','Провери заетостта по '+possibleBooking+'.');
    if (!availableNow&&!availableAt) return result('check','Липсва потвърдена наличност или ETA.');
    const atHub = hubOf(row.location);
    if (atHub&&hub&&atHub!==hub) return result('check','Ресурсът е в друг пункт · провери преместването.');
    if (hub&&!atHub) return result('check','Провери пункта, от който ще тръгне ресурсът.');
    const record = records[op.recordId];
    if (type==='driver'&&record?.adrCargo==='yes'&&(!same(type,row.label,op.driver)||record.adrDriver!=='yes'))
      return result('check','Провери ADR правоспособността.');
    if (window.reversed) return result('check','Планираното тръгване е след разтоварването.');
    if (op.role==='load'&&!M.time(op.when)) return result('check','Липсва точен час за товарене.');
    if (op.role!=='load'&&!M.time(op.depart)) return result('check','Липсва точен час за тръгване.');
    if (op.role!=='load'&&!M.time(op.when)) return result('check','Липсва точен час за разтоварване.');
    if (availableAt&&latest(availableAt)>earliest(window.from)) return result('check','Провери часа на наличност.');
    const action = op.role==='load'?'товарене':'тръгване';
    return availableNow ? result('ready','Наличен за планираното '+action+'.') : result('expected','Очаква се навреме за '+action+'.');
  }

  function dailyFleet(type,context,movements) {
    const rows = fleet(type,context);
    const index = bookingIndex(type,context);
    const target = type==='truck'?'tractor':'driver';
    const slots = movements.filter(canPlan)
      .map(op=>({op,window:movementWindow(op),hub:arrival(op,context.data,context.scenarios)?.hub||op.hub}))
      .filter(slot=>slot.window.from);
    return rows.map(row=>{
      const code = identity(type,row.label);
      const bookings = [...(index.get(code)||[])];
      const exportDate = getStamp(row.exportDate);
      if (type==='truck'&&row.exportPlan==='planned'&&exportDate) {
        const id = row.exportId||context.byId.get(row.motion)?.scenarioId||'export-'+row.id;
        if (!bookings.some(booking=>booking.id===id)) bookings.push({id,name:'планиран износ',from:exportDate,to:exportDate});
      }
      const relevant = slots.filter(slot=>Boolean(row.demo)===Boolean(slot.op.scenario));
      const own = relevant.filter(slot=>same(type,slot.op[target],row.label));
      const fit = (own.length?own:relevant).map(slot=>movementFit(row,slot,bookings,type))
        .sort((a,b)=>fitRank[a.status]-fitRank[b.status]||Number(Boolean(M.time(b.op.depart)))-Number(Boolean(M.time(a.op.depart))))[0];
      const unavailable = unavailableStates.has(row.status)&&!getStamp(row.eta);
      return {...row,fit:fit||{status:unavailable?'blocked':'check',
        reason:unavailable?stateLabels[row.status][0]+' · липсва край на заетостта.':'Няма подходящо разтоварване за избора.'}};
    }).sort((a,b)=>fitRank[a.fit.status]-fitRank[b.fit.status]);
  }

  function freeResources(type,context,rows,day) {
    const bookings=day?bookingIndex(type,context):null;
    return rows.filter(row=>{
      const free = type==='trailer'?row.status==='empty':usable(row);
      if (!day) return free&&row.exportPlan!=='planned';
      if (!free&&row.fit?.status!=='expected') return false;
      if (M.datePart(row.eta||row.availableAt)>day) return false;
      if (row.fit?.status==='blocked'||row.exportPlan==='planned'&&M.datePart(row.exportDate)===day) return false;
      const intervals = bookings.get(identity(type,row.label))||[];
      return !intervals.some(booking=>M.datePart(booking.from)<=day&&M.datePart(booking.to)>=day);
    });
  }

  // v1.22: reservations, explicit route inputs and dispatcher audit.
  const Q = PREDESTINATION;
  const europeReturn = (op,order) => isReturn(op)&&Object.hasOwn(M.EUROPE,op.country)&&order?.destinationCountry==='GR';
  const nowLocal = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sofia',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()).replace(' ','T');
  function event(data,type,opId,detail) {
    data.audit ||= [];
    data.audit.push({id:crypto.randomUUID?.()||String(Date.now())+'-'+Math.random(),type,opId,detail,actor:'Диспонент · локално демо',at:new Date().toISOString()});
  }
  function returnPlan(op,ctx) {
    const chosen=ctx.assigned.get(op?.id), plan=ctx.data.returnPlans?.[op?.id];
    return chosen&&plan?.orderId===chosen.order.id?plan:null;
  }
  function candidateIssue(op,order,ctx,allowOwn=false) {
    const current=ctx.assigned.get(op?.id);
    if (!current||!europeReturn(op,current.order)) return 'Избери основен обратен товар от Европа за Гърция.';
    if (current.loaded) return 'Основният обратен товар вече е натоварен.';
    if (!order||!order.internal||order.country!==op.country||order.destinationCountry!==op.country) return 'Междинният курс трябва да е вътрешен за държавата на разтоварването.';
    if (Boolean(order.demo)!==Boolean(op.scenario)) return 'Демо и Excel поръчки се планират отделно.';
    if (order.loaded) return 'Междинната поръчка вече е натоварена.';
    if (assetUnavailable(op,current.order,ctx.data)||inService(op,ctx.data)) return 'Съставът не е наличен за този интервал.';
    if (!op.tractor||!op.trailer||!op.driver) return 'Провери влекач, ремарке и водач.';
    const driverProfile=Object.values(ctx.data.resources).find(r=>r.type==='driver'&&same('driver',r.label,op.driver));
    const recordedAdr=driverProfile?.adr||(records[op.recordId]||op).adrDriver;
    if (order.adr&&recordedAdr&&recordedAdr!=='yes') return 'Актуалният профил на водача няма потвърден ADR.';
    for (const [id,item] of ctx.assigned) if (item.order.id===order.id) return 'Поръчката вече е зачислена като обратен товар.';
    for (const [id,link] of Object.entries(ctx.data.intermediates||{})) {
      if (id===op.id&&allowOwn&&link.orderId===order.id) continue;
      if (link.orderId===order.id) return 'Поръчката е зачислена като предестинация.';
      if (id===op.id) return 'Първо освободи текущата предестинация.';
    }
    return '';
  }
  function evaluateIntermediate(op,order,ctx,allowOwn=false) {
    const issue=candidateIssue(op,order,ctx,allowOwn);
    if (issue) return {status:'rejected',issues:[issue]};
    const plan=returnPlan(op,ctx);
    if (!plan) return {status:'check',issues:['Въведи проверени маршрутни и времеви данни за основния товар.']};
    if(plan.staleReason)return {status:'check',issues:[plan.staleReason+' · провери отново маршрута.']};
    const route=plan.routes?.[order.id];
    if (route?.excluded) return {status:'rejected',issues:['Изключено от диспонент: '+route.excluded]};
    // Time impossibility is known even before asking for route data.
    if (Q.stamp(order.loadUntil)<Q.stamp(plan.releaseAt)||Q.stamp(order.when)>Q.stamp(plan.mainLoadUntil))
      return {status:'rejected',issues:['Междинният товар е извън времевия прозорец.']};
    const result=Q.evaluate(plan,order,route,nowLocal());
    if (result.status==='suitable') {
      const firstDriveAt=Q.iso(Q.stamp(plan.releaseAt)+Number(route.restBeforeLoadMin)*60000);
      for (const row of Object.values(ctx.data.resources)) {
        const target={truck:'tractor',driver:'driver',trailer:'trailer'}[row.type];
        if (!target||!same(row.type,row.label,op[target])) continue;
        if (['rest','compensation','leave','sick','unavailable','service'].includes(row.status)&&(!row.eta||latest(row.eta)>firstDriveAt)) {
          result.status='rejected';result.issues.push('Ресурсът не е наличен при началото на междинния преход.');
        }
      }
    }
    if (result.status==='suitable'&&order.spot) {
      const priceIssue=Q.priceIssue(order,plan.priceFilter,route.loadedKm,nowLocal());
      if (priceIssue) { result.status='rejected'; result.issues.push(priceIssue); }
    }
    if (result.status==='suitable') {
      const from=result.from,to=result.to;
      for (const type of ['truck','driver','trailer']) {
        const target={truck:'tractor',driver:'driver',trailer:'trailer'}[type];
        const ownIds=new Set([op.recordId,op.scenarioId,op.id,currentOrderId(ctx,op.id),order.id].filter(Boolean));
        for (const b of bookingIndex(type,ctx).get(identity(type,op[target]))||[]) {
          if (ownIds.has(b.id)) continue;
          if (conflict({from,to},b)) {result.status='rejected';result.issues.push('Застъпване на '+({truck:'влекача',driver:'водача',trailer:'ремаркето'})[type]+' с '+b.name+'.');break;}
        }
      }
    }
    return result;
  }
  const currentOrderId=(ctx,id)=>ctx.assigned.get(id)?.order.id;
  function intermediateOptions(op,ctx) {
    const current=ctx.assigned.get(op?.id),plan=returnPlan(op,ctx);
    if (!current||!europeReturn(op,current.order)||!plan) return {internal:[],spot:[],suitable:[],pending:[],canSearch:false};
    const eligible=[...ctx.stock.values()].filter(o=>o.internal&&o.country===op.country&&o.destinationCountry===op.country&&Boolean(o.demo)===Boolean(op.scenario));
    const internal=eligible.filter(o=>!o.spot).map(order=>({order,result:evaluateIntermediate(op,order,ctx,true)}));
    const suitable=internal.filter(x=>x.result.status==='suitable').sort((a,b)=>b.result.savedKm-a.result.savedKm||a.result.arriveMain.localeCompare(b.result.arriveMain)||a.order.id.localeCompare(b.order.id));
    const pending=internal.filter(x=>x.result.status==='check');
    const canSearch=Number(plan.directKm)>Number(plan.thresholdKm)&&!suitable.length&&!pending.length&&!ctx.data.intermediates?.[op.id];
    const spot=canSearch?eligible.filter(o=>o.spot).map(order=>({order,result:evaluateIntermediate(op,order,ctx,true)})).sort((a,b)=>(b.result.savedKm||0)-(a.result.savedKm||0)):[];
    return {internal,spot,suitable,pending,canSearch};
  }
  function saveReturnPlan(data,ctx,id,plan) {
    const op=ctx.byId.get(id),current=ctx.assigned.get(id);
    if (!europeReturn(op,current?.order)) return 'Нужен е избран обратен товар за Гърция.';
    if (current.loaded) return 'Не редактирай маршрута след натоварване на основния товар.';
    if (data.intermediates?.[id]) return 'Освободи предестинацията преди промяна на маршрутните данни.';
    for (const f of ['directKm','thresholdKm','directDriveMin','directRestMin','drivingBudgetMin','capacityKg']) if (!Q.numeric(plan[f])) return 'Попълни неотрицателни километри и минути.';
    for (const f of ['releaseAt','mainLoadFrom','mainLoadUntil']) if (!Number.isFinite(Q.stamp(plan[f]))) return 'Попълни точен валиден час за '+f+'.';
    if (plan.releaseAt.slice(0,10)<M.datePart(op.when)||M.time(op.when)&&plan.releaseAt<op.when) return 'Освобождаването не може да е преди разтоварването.';
    if (plan.mainLoadFrom>plan.mainLoadUntil||plan.releaseAt>plan.mainLoadUntil) return 'Провери основния товарен прозорец.';
    if (M.time(current.order.when)&&plan.mainLoadFrom!==current.order.when) return 'Началото на основния товарен прозорец трябва да съвпада с избраната поръчка.';
    if (!plan.mainVerified||!plan.timesVerified||!plan.source?.trim()) return 'Потвърди основния товар, времената, почивките и източника.';
    if (!Q.numeric(plan.priceFilter?.minTotal)||!Q.numeric(plan.priceFilter?.minPerKm)||!['EUR','BGN','RON'].includes(plan.priceFilter?.currency)) return 'Провери валутата и минималните цени.';
    data.returnPlans||={};
    data.returnPlans[id]={...plan,orderId:current.order.id,routes:data.returnPlans[id]?.orderId===current.order.id?data.returnPlans[id].routes||{}:{},updatedAt:new Date().toISOString()};
    event(data,'return-plan',id,{orderId:current.order.id});
    return '';
  }
  function reserveIntermediate(data,ctx,id,orderId) {
    const op=ctx.byId.get(id),order=ctx.stock.get(orderId);
    const result=evaluateIntermediate(op,order,ctx);
    if (result.status!=='suitable') return result.issues.join(' ');
    if (order.spot&&!intermediateOptions(op,ctx).canSearch) return 'Първо използвай подходящите свободни вътрешни поръчки от планера.';
    data.intermediates||={};
    data.intermediates[id]={orderId,returnOrderId:currentOrderId(ctx,id),result,tractor:op.tractor,trailer:op.trailer,driver:op.driver,selectedAt:new Date().toISOString(),status:'planned'};
    event(data,'intermediate-reserved',id,{orderId,returnOrderId:currentOrderId(ctx,id),emptyKm:result.emptyKm,savedKm:result.savedKm});
    return '';
  }
  function cancelIntermediate(data,ctx,id,reason) {
    const current=data.intermediates?.[id];
    if (!current) return 'Предестинацията вече е променена.';
    if (!reason?.trim()) return 'Напиши причина за освобождаването.';
    delete data.intermediates[id];
    event(data,'intermediate-cancelled',id,{...current,reason:reason.trim()});
    return '';
  }
  function saveHandover(data,ctx,id,facts) {
    const op=ctx.byId.get(id),a=arrival(op,data,ctx.scenarios);
    if (!a||a.state!=='arrived'||!hubs[a.hub]) return 'Първо потвърди пристигането в пункт.';
    if (op.scenarioId&&ctx.scenarios[op.scenarioId]) return 'Използвай последователните демо събития.';
    if (data.movements[id]?.confirmedAt) return 'Първо отмени готовността.';
    if (facts.released&&!facts.accepted||facts.closed&&!facts.released) return 'Спази реда: прием, освобождаване, затваряне.';
    if (!facts.source?.trim()) return 'Посочи източник на потвърждението.';
    data.movements[id]={...data.movements[id],handover:{...facts,hub:a.hub,at:new Date().toISOString()}};
    event(data,'handover',id,{hub:a.hub,...facts});
    return '';
  }

  return {key,hubs,stateLabels,groupStates,identity,read,update,persistent:()=>persistent,arrival,readiness,confirmIssue,isReturn,context,boardOperations,matchReturns,assignmentIssue,fleet,canPlan,dailyFleet,freeResources,
    europeReturn,returnPlan,intermediateOptions,evaluateIntermediate,saveReturnPlan,reserveIntermediate,cancelIntermediate,saveHandover,event,bookingIndex};
})();





/* The three planning areas use the same calendar and interaction controls. */
const CEE_SPEC = [{"type": "h2", "text": "01   ТРАНСПОРТЕН ПЛАНЕР CEE"}, {"type": "h1", "text": "Техническо задание за планера CEE"}, {"type": "p", "text": "Етап 1 · Версия v1.22 · 3 декември 2026 г."}, {"type": "p", "text": "Заданието описва как да се реализира планерът от приложеното интерактивно демо. Трите основни екрана използват една календарна организация, а поръчките, движенията, композициите и наличността се водят в общи записи. Диспонентът може да избере ден, да види подходящия ресурс, да потвърди готовност за тръгване и да зададе обратен товар."}, {"type": "p", "text": "Визуална референция: CEE_Planer_Demo_v1_22_KS46-47_2026.html. v1.22 добавя „Поръчки и клиенти“, импорт, версии и автоматична проекция в календарите. Оформлението на трите графика следва v1.22. Периодът 9–22 ноември е период на данните. Заданието се отваря и от бутона „Техническо задание“."}, {"type": "h2", "text": "Как се чете заданието"}, {"type": "table", "rows": [["Част", "За какво служи"], ["Екрани и календар", "Общ график, движения BG/GR/RO и Движения Европа. Седмица, ден, филтри и табове."], ["Оперативен процес", "Пристигане и потвърждение на композиция, празни ремаркета, внос и обратен товар."], ["Данни и реализация", "Идентификатори, събития, проверки при запис, импорт и интеграции."], ["Приемане", "Сценарии за проверка на интерфейса, правилата и синхронизацията."]]}, {"type": "h2", "text": "Обхват и предимство на версиите"}, {"type": "p", "text": "v1.22 е текущата референция за изпълнение. Раздели 01–13 пазят правилата и процесите на v1.22. Раздели 14–20 добавят поръчки, клиенти, файлове, поща, история и календарна проекция. При противоречие новите раздели имат предимство за тези функции. Пълната архитектура и планът за оперативна реализация са приложени и като TECHNICAL_PROJECT_BG.md."}, {"type": "h2", "text": "Какво е демонстрирано"}, {"type": "p", "text": "HTML е локално демо с 438 непроменени записа от Planning CEE_Ivan.xlsx: 319 курса, 95 авиза и 24 записа за ресурси. Добавени са два отделни сценария за предестинация и спот оферта. „≈ Демо“ отличава примерните поръчки, километри, времена и цени. Промените от работещите форми се пазят в браузъра. Сървърните интеграции и общата работа на диспонентите са отделна реализация."}, {"type": "h2", "text": "02   ИЗГЛЕДИ И НАВИГАЦИЯ"}, {"type": "h1", "text": "Екрани и календарни режими"}, {"type": "p", "text": "Трите основни екрана имат един дизайн на картите, избор на период, седмичен и дневен изглед. Същото движение отваря един и същ запис за поръчка, състав и потвърден статус."}, {"type": "table", "rows": [["Изглед в HTML", "Какво се показва"], ["01 и 10 · Общ график", "По разтоварване или по тръгване. Филтри по държава, Внос/Износ и търсене. Вдясно: свободни влекачи, ремаркета и шофьори. Долу: свободни обратни товари."], ["02 и 11 · Движения BG/GR/RO", "Всички регионални държави или отделно BG, GR, RO и „За уточняване“. Филтър по операция и „Само празни“. Вдясно: „Празни ремаркета“ или „Шофьори и влекачи“."], ["03, 12, 13 · Движения Европа", "„Авизо · товарене“, „По разтоварване“ и „По тръгване“. Филтри по държава и Внос/Износ; панел „Свободни поръчки за внос“. Вход към „Нова поръчка“ и „Съпоставяне“."], ["04–09 и 14 · Детайли", "Наличност на шофьори; карта на курс; композиция и контрол; нова поръчка; свободни поръчки и съпоставяне; история по ремарке; планиране на тръгване. В демото част от тях са графични референции."]]}, {"type": "h2", "text": "Седмица и ден"}, {"type": "p", "text": "1. Седмиците се подреждат една под друга. Колоните са от понеделник до неделя и показват дата, брой и карти по час. 00:00 е валиден час. При еднакъв час разтоварванията са първи, после устойчив ID. Запис с дата без час остава в същия ден след записите с точен час."}, {"type": "p", "text": "2. Натискане на заглавието на ден избира този ден за поръчките и ресурсите. В седмичен режим календарът остава цял; повторно натискане или „Изчисти деня“ премахва избора. Дневният изглед показва една дата, със стрелки и избор на дата; панелите са отстрани."}, {"type": "p", "text": "3. Поддържайте 1, 2, 3 седмици, месец и „По дати“ до 42 календарни дни включително. При смяна на режим в рамките на екрана пазете периода, избрания ден, държавата и приложимите филтри. Не допускайте навигация извън периода."}, {"type": "p", "text": "4. В BG/GR/RO няма секция „Без дата на операцията“. В Общ график и Европа записите без приложима дата са в отделен сгъваем панел за разтоварване, товарене или тръгване. Пазете непълните записи за уточняване."}, {"type": "p", "text": "Часовете „По тръгване“, „По разтоварване“ и „Авизо · товарене“ имат отделни полета. „Ден последващо тръгване“ от Excel се показва с този етикет и не се ползва като старт на текущия разтоварващ етап."}, {"type": "h2", "text": "03   КАРТА НА ДВИЖЕНИЕТО"}, {"type": "h1", "text": "Държава и адрес на операцията"}, {"type": "p", "text": "Държавата се определя за всяка операция по нейния адрес. Разтоварването е по крайния разтоварен адрес. Товаренето е по товарния адрес. Празното движение е по мястото на бъдещото товарене или на предаването без товар. Използвайте потвърден код от номенклатурата на адресите с предимство пред разпознаването по свободен текст."}, {"type": "table", "rows": [["Случай", "Правило за показване"], ["Разтоварване в BG и следващо товарене в RO", "Две свързани операции с отделни ID, всяка под своята дата и държава. Следващото товарене в RO не е допустимо като обратен товар от мястото на разтоварване в BG."], ["Краен адрес в Западна Европа", "Крайното разтоварване е в европейския изглед. Отделна товарна операция в BG, GR или RO може да присъства в регионалния график."], ["Неизвестен адрес или държава", "„За уточняване“, с видим оригинален адрес. Не създавайте автоматичен избор на обратен товар от свободна бележка."], ["Тип и статус", "Товарене, разтоварване, тръгване и празно движение имат различим цвят и икона. Кодът на държавата и текстът остават четими без цветове."]]}, {"type": "h2", "text": "Полета на компактната карта"}, {"type": "p", "text": "Горе покажете вид операция, държава и час или „Без час“. Водещ е регистрационният номер на влекача или „Без влекач“. Под него: клиент, адрес, ремарке, водач, планов час и текущ статус. В режим „По тръгване“ се вижда и разтоварването. На авизото се вижда и крайният адрес на поръчката, ако е наличен. Добавете отделни компактни индикатори за АДР на товара, АДР на водача и нотификация. Липсваща квалификация се показва с „?“. АДР водач и АДР товар са независими полета."}, {"type": "p", "text": "При операция за разтоварване добавете отделна долна част за обратен товар: „Предложение“, „Планиран“, „Натоварен“ или действие за добавяне. Без състав покажете „Чака влекач“. Ако свързано разтоварване се вижда и от картата за тръгване, действието ползва ID на разтоварването, за да няма второ зачисляване."}, {"type": "h2", "text": "Детайл и състояния"}, {"type": "p", "text": "При отваряне покажете адрес и референция, уговорени времена, състав, статус и бележка от Excel, свързани операции и достъп до картата на курса. Видими са и останалите километри и ETA до пункта, когато са налични. Разграничавайте ETA до Божурище/Метро и ETA до крайния разтоварен адрес. При липса на данни показвайте „—“."}, {"type": "p", "text": "Статичният макет не определя фактическия състав. В работната система различавайте планирания от установения влекач/ремарке, покажете разминаването и източника, запазете историята и изисквайте потвърдена смяна. При невалиден или липсващ VIN не приемайте съвпадение по предположение."}, {"type": "h2", "text": "04   ПУНКТ И ГОТОВНОСТ"}, {"type": "h1", "text": "Пристигане и потвърждение"}, {"type": "p", "text": "След потвърдено товарене започва проследяване. При маршрут през база се показва пунктът, посоката, оставащите km и ETA. Пристигане в геозоната е отделен факт и само по себе си не означава, че композицията е готова."}, {"type": "table", "rows": [["Състояние", "Показване и действие"], ["В движение към пункт", "„В движение“, Божурище или Паркинг Метро, ETA и оставащи km. Позволете ръчно въвеждане на пункт и прогнозни стойности с проверка за неотрицателни km."], ["Пристигнал", "Покажете пункта и „Чака готовност“. Пазете часа и източника. За готовност са нужни потвърден прием, освобождаване и затворен входящ етап при маршрут с предаване."], ["Готово за потвърждение", "Има влекач, ремарке и шофьор. Проверете сервиз, почивка, компенсация, неналичност, застъпване, квалификации и предаване. Отметката и тънката лента показват пункта: зелено за Божурище и лилаво за Метро."], ["Потвърдено от диспонент", "Запазете индикацията за пункта и покажете „Готово за тръгване · потвърдено“, автор и час. Потвърждението не е фактическо тръгване."], ["Промяна на пристигането", "След потвърждение първо отменете готовността и запишете причината. Ако движението е тръгнало или приключило, използвайте коригиращо събитие, а не редакция на стария факт."]]}, {"type": "h2", "text": "Празно ремарке и директен курс"}, {"type": "p", "text": "Празното ремарке до товарен адрес остава празно до фактическо натоварване. Това приключва празния етап и активира отделния натоварен етап със същото ремарке. При предаване без товар приключете с потвърден прием и освобождаване, без факт „Разтоварена стока“. Филтърът „Само празни“ показва активните празни етапи."}, {"type": "p", "text": "Директното движение не чака база. Маршрутът с предаване изисква свързване на стар и нов етап. При активна нотификация блокирайте разделяне и смяна на заключения състав преди потвърденото крайно разтоварване."}, {"type": "p", "text": "В HTML приемът, освобождаването и затварянето на входящия етап се потвърждават отделно с източник. За готовност са нужни и трите факта за същия пункт. Отмяна на готовността изисква причина. Демо сценариите запазват последователните събития. В реализацията водещите източници се свързват с екипите на Божурище и Метро."}, {"type": "h2", "text": "05   РЕСУРСИ"}, {"type": "h1", "text": "Неназначени ресурси и наличност"}, {"type": "p", "text": "В „Общ график“ табовете са „Влекачи“, „Ремаркета“ и „Шофьори“. По подразбиране е отворена една колона: „Влекачи“. В режим с една колона изборът на друг таб заменя отворения. „Покажи трите колони“ отваря всички; в този режим могат да се скриват отделни колони, като поне една остава видима. „Само една колона“ връща компактния изглед."}, {"type": "table", "rows": [["Панел", "Правило за списъка"], ["Свободни влекачи", "Регистрация, статус, местоположение, ETA или час на наличност, планиран износ и дата. Сервиз, временна неналичност и вече планиран износ са пречки за избор."], ["Свободни ремаркета", "Регистрация, място и статус: празно свободно, празно планирано, в движение, в сервиз или натоварено. В свободния списък влизат само действително свободните празни ремаркета."], ["Свободни шофьори", "Име и статус: наличен, очакван, почивка, компенсация, отпуск, болничен, временно неналичен или за проверка. Показвайте дата и час на наличност, ако са известни."], ["Регионален и европейски панел", "Един активен таб: „Празни ремаркета“ или „Шофьори и влекачи“. Във втория има превключвател за вида ресурс. Празните ремаркета имат собствен филтър по статус."]]}, {"type": "h2", "text": "Проверка за избран ден"}, {"type": "p", "text": "Оценете влекача и водача за конкретно движение. За доставка прозорецът е от планираното тръгване до разтоварването; за товарене използвайте товарния слот. Проверете ETA, час на освобождаване, пункт, резервации за други задачи и АДР. В Общ график свободните ресурси за деня се сверяват с всички заетости през датата. „Очакван навреме“ остава условна наличност."}, {"type": "table", "rows": [["Видим резултат", "Кога се показва"], ["Наличен / очакван навреме", "Съставът е наличен или има подходящ ETA, а прозорецът, пунктът и данните позволяват избор."], ["За проверка", "Непълен час, неясен пункт, различен пункт, възможно застъпване, неизвестна готовност или непотвърдена квалификация. Покажете причината."], ["Зает / неналичен", "Потвърден конфликт, ETA след старта, сервиз или отсъствие без край. В регионалния/европейския изглед може да се покаже чрез „Виж неналичните“."]]}, {"type": "h2", "text": "Добавяне и редакция"}, {"type": "p", "text": "Записвайте вид, регистрация или име, статус, местоположение и дата/час на наличност. За влекач има отделно „Планиран по износ“ и дата. Нормализирайте регистри, интервали и кирилски/латински съответствия за сравнение, а оригиналното изписване пазете за показване. Работната идентичност е постоянен resourceId, с номенклатура за VIN, регистрация и служебен ID на водач. При редакция проверете за дубликат и застъпване на състава."}, {"type": "h2", "text": "06   ОБРАТНИ ТОВАРИ"}, {"type": "h1", "text": "Подбор и зачисляване на товар"}, {"type": "p", "text": "Панелът се свива до заглавие и брой. В седмичен изглед е под календара; в дневен изглед е до движенията. За BG/GR/RO показвайте свободните поръчки за товарене в съответната държава. В „Движения Европа“ панелът е за свободните поръчки за внос."}, {"type": "h2", "text": "Приложимост на предложението"}, {"type": "p", "text": "1. Изберете движение за разтоварване с влекач и уточнена държава. Търсете товарене в същата държава. Разтоварване в Гърция не допуска свободен товар от България или Румъния."}, {"type": "p", "text": "2. При автоматичен подбор търсете същия разпознат район и товарене на същата дата или на следващия календарен ден. Точният час не може да е преди края на разтоварването. При липсващ час покажете „Провери часа“. При избран ден панелът показва поръчките за този ден и съвпадащите предложения по избраните движения."}, {"type": "p", "text": "3. Предложението е ориентир и не резервира. Пазете максимум едно предложение на движение и една предложена комбинация за влекач и дата в текущия подбор. Не смесвайте демо и Excel записи. Не извеждайте потвърден пробег от съвпадение на град или пощенски код."}, {"type": "p", "text": "4. При ръчен избор от свободни поръчки проверете държава, последователност, сервиз, АДР, заетост и вече зачислена поръчка. Нов ръчен товар изисква клиент, товарен и разтоварен адрес и дата/час на товаренето; референцията е отделна. Не допускайте повторно въвеждане на същата поръчка."}, {"type": "table", "rows": [["Етап", "Действие"], ["Предложение", "„Приеми предложението“ или избери друга допустима поръчка. Покажете източника, основанието за район и проверката за час."], ["Планиран", "След запис поръчката излиза от свободния списък. Вижда се в картата. Допустимо е освобождаване преди натоварване."], ["Натоварен", "След потвърдено товарене запишете факта. В HTML може да се върне в „Планирани“; в работната система корекцията носи автор, час и причина."], ["Свързан по Excel", "Покажете източника и проверката за час. Еднозначното съвпадение по влекач, ремарке, държава и интервал е индикация; при двусмислие е нужна сверка. Не го презаписвайте като ръчно зачисляване без решение на диспонент."]]}, {"type": "p", "text": "Основното предложение за обратен товар ползва района и датата. Предестинацията във v1.22 има отделни проверки по въведени маршрутни километри, управление, почивки, обслужване и часови прозорци. Районът не доказва разстояние. За оперативна работа използвайте актуални интервали, действителен състав, капацитет и проверени маршрутни и тахографски данни."}, {"type": "h2", "text": "06   ОБРАТНИ ТОВАРИ"}, {"type": "h1", "text": "Предестинация между два курса"}, {"type": "p", "text": "Когато диспонентът избере обратен товар за Гърция въпреки празния пробег над зададения праг, планерът предлага предестинация. Това е междинен вътрешен курс с товар след разтоварването в Европа и преди товаренето за Гърция. Той използва част от прехода, който иначе би бил празен. В v1.22 прагът е настройка в детайла на курса; 150 км в примера е начална демо стойност, която се променя от диспонента."}, {"type": "h2", "text": "Първа версия"}, {"type": "p", "text": "Търсете сред свободните вътрешни курсове, вече въведени в планера. Междинното товарене е след освобождаването на състава. Отчетете времето за придвижване, товарене, разтоварване и почивки. Съставът трябва да е подходящ за междинния товар и да стигне в уговорения прозорец за основното товарене."}, {"type": "p", "text": "Сравнете празните километри при директен преход със сбора на двата празни участъка при предестинация. Първият е до междинното товарене. Вторият е от междинното разтоварване до основното товарене. Предлагайте курс при по-малък общ празен пробег. Покажете двата адреса, часовете, прогнозното пристигане за основния товар и спестените километри."}, {"type": "p", "text": "Покажете резултата в картата на курса в „Движения Европа“. При избор от диспонента проверете наличността отново и свържете междинния курс с избрания обратен товар. При липса на подходящ курс покажете „Няма подходяща предестинация“ и оставете директния преход като вариант за диспонента."}, {"type": "p", "text": "Пример с 280 км директен празен пробег. С предестинация съставът минава 20 км празен до междинното товарене и 30 км празен след междинното разтоварване. Общият празен пробег е 50 км, със спестени 230 км."}, {"type": "h2", "text": "Търсене в товарни борси"}, {"type": "p", "text": "При интеграция с товарни борси и липса на подходящ курс в планера потърсете налични оферти. Приложете същите проверки за маршрут и време и ценовите условия, зададени от диспонента. Покажете офертата с цена, валута и източник за избор от диспонента."}, {"type": "h2", "text": "Проверки за приемане"}, {"type": "p", "text": "При 280 км директен пробег и 50 км с наличен подходящ курс картата предлага предестинацията и показва 230 км спестяване. При риск от пропускане на товарния прозорец или при равен или по-голям празен пробег курсът отпада от предложенията. При липса на наличен курс проверете съобщението. За етапа с борсите проверете, че офертите отговарят на въведената цена и товарния прозорец."}, {"type": "h2", "text": "07   ЕДИН ОПЕРАТИВЕН ЗАПИС"}, {"type": "h1", "text": "Данни и записи на събития"}, {"type": "p", "text": "Една поръчка може да има няколко движения. Всяко движение може да има товарна, разтоварна, тръгваща или празна операция. Изгледите са прочит на същите записи; промяната по един курс се отразява на картите, панела за товари и ресурсите."}, {"type": "table", "rows": [["Запис", "Основни полета"], ["Поръчка", "orderId, източник и външно ID, отделна референция, клиент, товар, тегло, адреси, часови прозорци, направление, АДР, нотификация."], ["Движение и операция", "stageId и operationId, поръчка и родителски етап, вид, адрес и държава, план за старт, крайна уговорка, сценарий за пункт и версия."], ["Състав и ресурс", "resourceId, вид, регистрация/VIN или ID на водач, планиран и фактически състав, интервали на заетост, статут на наличност и източник."], ["Предаване", "Ремарке, входящ stageId, пункт, товарене, пристигане, приемане, освобождаване, затваряне и следващ stageId. Всеки факт има час, източник и статус на проверка."], ["Обратен товар", "ID на разтоварването и orderId на следващия товар, държава, статус, час на зачисляване и натоварване, автор и версия."], ["Източник на събитие", "Външен ID, настъпило на, получено на, източник, автор при ръчен запис и причина при корекция."]]}, {"type": "h2", "text": "Запис с проверка на версията"}, {"type": "p", "text": "Проверете право за екип и операция, очаквана версия и уникален ключ за заявката. В една транзакция сверете, че съставът и поръчката са свободни, и запишете промяната с история. Резервираният влекач, ремарке или водач не могат да бъдат зачислени за застъпващ се интервал. Повторен факт не създава втори етап. Закъсняло събитие може да се пази за сверка, без да връща потвърдения статус назад."}, {"type": "p", "text": "Съхранявайте точните фактически времена в UTC и показвайте в Europe/Sofia. Пазете локалната уговорка, часова зона и точност дата/час по отделни полета. Не замествайте липсващ час с потвърдено 00:00. Различавайте прогнозен час, планов час и факт."}, {"type": "p", "text": "В HTML промените се пазят в localStorage, когато е достъпно. При отказ на браузъра остават в текущата сесия. Това не осигурява обща синхронизация между диспоненти. За работната версия използвайте сървърно съхранение, контрол на версията и изрично обновяване на всички засегнати екрани."}, {"type": "h2", "text": "08   ВХОДОВЕ И ИЗХОДИ"}, {"type": "h1", "text": "Интеграции и внедряване"}, {"type": "p", "text": "За импорта използвайте потвърден Excel експорт от Зерон. Приложеният HTML показва контролна извадка от Planning CEE_Ivan.xlsx. Сверете колоните и уникалния ключ на реалния експорт преди пилот. Непълен ред се показва за корекция със запазени оригинален лист и номер на реда."}, {"type": "table", "rows": [["Вход", "Използване в планера"], ["Excel и ръчен вход", "Клиенти и поръчки, адреси, товар и часови прозорци. Предварителен преглед „Нов / Променен / Вече внесен / Непълен“. Внесен повторно ID не създава дубликат. Поддоставчик се води отделно от водача."], ["LocTracker и телематика", "Последна валидна позиция, движение и геозони, ETA, фактически влекач/ремарке когато има проверени данни за закачване. Отделно проследяване по ремарке."], ["Тахограф и номенклатури", "Фактическа наличност, почивки и компенсации; отделно отпуск/болничен. Валидност на АДР и идентификатори на водач, влекач и ремарке."], ["Божурище и Метро", "Потвърден прием и освобождаване по ремарке, затваряне на входящия етап при маршрут с предаване. Геозоната е сигнал за пристигане."], ["Маршрутизиране и задачи", "Маршрут на камион за ETA и празни km; изпращане на версия на потвърдената задача и отговор с външен ID. При липса на източник покажете „За проверка“."]]}, {"type": "h2", "text": "Вътрешни операции за реализация"}, {"type": "table", "rows": [["Операция", "Вход и резултат"], ["Четене на календар и наличност", "Екран, режим, период, ден, държава, посока или тип операция. Връща операции по дати, броеве, източници, наличност и причини за изключване."], ["Запис на ресурс и зачисляване", "ID на състав, прозорец, етап и очаквана версия. При конфликт върнете засегнат ресурс, задача и интервал."], ["Факт и потвърждение", "ID на етап, пункт, тип събитие, време, доказателство и автор. Връща актуалния проверен статус."], ["Обратен товар", "При четене: свободни поръчки и отделни предложения. При запис: движение, поръчка и версия, проверка за двойно разпределение и видим статус."]]}, {"type": "p", "text": "В базовия обхват остават предупрежденията за уговорен час и риск за доставката, сигналът при 90% от маршрута без потвърден внос и подготовката на спот търсене. Те се приемат отделно с налични оперативни данни. Отделен етап са директен API на Зерон, клиентски портал, имейл импорт и автоматичен обмен със спот платформи."}, {"type": "h2", "text": "09   СЦЕНАРИИ ЗА ПРИЕМАНЕ"}, {"type": "h1", "text": "Проверки на изгледите и записите"}, {"type": "p", "text": "Изпълнете пробите първо върху контролни записи, след което на една сверена седмица от реалния процес. Приложете резултат, екран, дата и идентификатор на движение. Тестовете по-долу допълват базовото задание и не са отчет за вече внедрена система."}, {"type": "table", "rows": [["Тест", "Действие и очакван резултат"], ["V20-01 · Основни екрани", "Отворете Общ график, BG/GR/RO и Европа. Седмиците имат седем дни; дневният изглед показва една дата и странични списъци. Навигацията към детайлите работи."], ["V20-02 · Режим и ден", "Превключете между разтоварване, тръгване и авизо в приложимите екрани. Периодът и денят се пазят; календарът се сортира по датата на режима. Избор на ден филтрира задачите за подбор и ресурсите."], ["V20-03 · Без дата", "Подайте дата с 00:00, дата без час и липсваща дата. Първите две остават в деня. Третата е в сгъваемия панел на Общ график/Европа; в регионалния календар не се прави секция „Без дата“."], ["V20-04 · Колони", "Отворете Влекачи, Ремаркета и Шофьори последователно в Общ график. В компактен режим има точно една колона. При „Покажи трите колони“ могат да се скрият отделни."], ["V20-05 · Държави", "Разтоварване в София и отделно свързано товарене в Букурещ остават в BG и RO. При разтоварване в Солун не се предлага свободен товар от BG или RO."], ["V20-06 · Готовност", "Примерът „към Метро“ показва ETA и km. При пристигане няма автоматичен статус „Потвърдено“. След прием, освобождаване, затваряне и проверен състав диспонентът потвърждава."], ["V20-07 · Празен етап", "До товарния адрес ремаркето е празно. Потвърденото товарене приключва празния етап. При предаване на празно няма факт за разтоварена стока."], ["V20-08 · Ресурс", "Пробвайте водач в почивка, влекач в сервиз, друг пункт, конфликтна резервация и ETA след старта. Причината се вижда и блокира неподходящо зачисляване."], ["V20-09 · Обратен товар", "Предложете товар от същия район и след разтоварване. Липсващият час иска сверка. При приемане поръчката излиза от свободните; при освобождаване се връща."], ["V20-10 · Конкурентен запис", "Двама диспоненти задават една поръчка или един ресурс в застъпващ прозорец. Един запис успява; другият получава конфликт. Промяната се вижда във всички свързани изгледи."], ["V20-11 · Неясен факт", "Подайте несъвпадащ VIN, липсващ GPS, закъсняло или повторено събитие. Планът и фактическата история се пазят и няма фиктивен статус или дубликат."]]}, {"type": "p", "text": "Преди пилот сверете по една реална композиция за Божурище и Метро, един празен курс, един обратен товар и конфликт за състав. Уточнете кой източник е водещ за всяко потвърждение и как се коригира сгрешен запис."}, {"type": "h2", "text": "10   РЕВИЗИЯ v1.22"}, {"type": "h1", "text": "Приложени корекции"}, {"type": "p", "text": "Версията прилага уточнената логика в съществуващите екрани. Седмиците, дните, режимите на календара и организацията на панелите са запазени. Всички нови действия работят върху общия запис на движението."}, {"type": "table", "rows": [["Област", "Реализирано в HTML v1.22"], ["Предестинация", "При избран обратен товар Европа → Гърция и празен пробег над прага: първо свободен вътрешен курс; после оферти от борса. Не се предлага курс без намаление на празния пробег."], ["Маршрут и време", "Три участъка с отделни километри и минути, почивки преди всеки участък, обслужване и два прозореца на междинния курс. Видими са празните km, спестяването и ETA до основното товарене."], ["Ресурс", "Проверка за влекач, ремарке, водач, съществуващи резервации, сервиз, отпуск, болничен, почивка и компенсация. Отделни данни за АДР и капацитет."], ["Свързани панели", "Избраната междинна поръчка излиза от свободните, създава свързана планова операция и резервира състава. Общ график и Европа четат същия запис."], ["Готовност в пункт", "Пристигане без прием, освобождаване и затваряне не дава готовност. Пунктът трябва да съвпада. Причината за отмяна се пази в историята."], ["Документация", "Вградено техническо задание в HTML; същото съдържание в DOCX, PDF и отделен четим HTML. Приложени са код, проверки и описание на промените."]]}, {"type": "h2", "text": "Къде се проверява"}, {"type": "p", "text": "Движения Европа → „≈ Предестинация“ отваря примера с 280 км директен празен пробег и 50 км с вътрешен курс. „≈ Спот вариант“ показва липса на подходящ вътрешен товар и филтриране на примерни цени. В реален курс секцията е в детайла след избора на обратен товар за Гърция."}, {"type": "p", "text": "Прототипът няма свързана товарна борса, LocTracker, тахограф или маршрутизатор. „Подготви спот търсене“ създава заявка за свързване, без изпращане или търговска резервация. Ръчно въведената оферта се проверява със същите правила."}, {"type": "h2", "text": "11   АЛГОРИТЪМ"}, {"type": "h1", "text": "Избор на междинен курс"}, {"type": "h2", "text": "Входове и точност"}, {"type": "p", "text": "Основният обратен товар е избран и потвърден от диспонент. Задължителни са край на разтоварването/освобождаването, начало и край на основното товарене, директен празен пробег, директни минути управление и почивки, праг, достъпно управление за прехода, капацитет и източник. Липсващ час не се превръща в 00:00."}, {"type": "p", "text": "Междинният курс е свободна вътрешна поръчка в държавата на разтоварването. Нужни са адреси, товарен и разтоварен прозорец, продължителност на обслужването, тегло, АДР и нотификация. Демо и Excel поръчки не се смесват. Изключване на непроверен кандидат е ръчно действие с причина."}, {"type": "table", "rows": [["Участък", "Използвани данни"], ["A → B", "От текущото разтоварване до междинното товарене: празни km, минути управление, почивка преди участъка."], ["B → C", "Междинният натоварен курс: платени km, минути управление, почивка преди участъка, време за товарене и разтоварване."], ["C → D", "От междинното разтоварване до основното товарене за Гърция: празни km, минути управление, почивка преди участъка."]]}, {"type": "h2", "text": "Изчисляване"}, {"type": "p", "text": "Празни с предестинация = km(A,B) + km(C,D). Спестени km = km(A,D) − празни с предестинация. Кандидатът отпада при спестени km ≤ 0. Пробегът B → C е натоварен и се показва отделно."}, {"type": "p", "text": "Начало на междинното товарене = max(освобождаване + първа почивка + управление A → B, начало на прозореца B). Добавете обслужването в B, втората почивка и управление B → C. Началото на разтоварването е max(пристигане C, начало на прозореца C). Добавете обслужването, третата почивка и управление C → D."}, {"type": "p", "text": "Обслужването трябва да завърши в съответния междинен прозорец. За основния товар пристигането е не по-късно от края на неговия прозорец; при по-ранно пристигане се чака до началото. Сборът управление по трите участъка не надвишава потвърденото достъпно управление. Престоят не се счита автоматично за законна почивка."}, {"type": "h2", "text": "Резултат"}, {"type": "p", "text": "„Подходяща“: всички данни и проверки са положителни. „За проверка“: липсват маршрут, час, наличност или потвърдени времена. „Не е подходяща“: конкретен конфликт. Подходящите се подреждат по най-много спестени km, после по най-ранно ETA до D и устойчив ID. При непроверени вътрешни кандидати не обявявайте автоматично, че няма подходящ курс."}, {"type": "h2", "text": "12   РЕАЛИЗАЦИЯ"}, {"type": "h1", "text": "Записи, борси и готовност"}, {"type": "table", "rows": [["Запис / операция", "Договор за реализация"], ["ReturnPlan", "operationId, returnOrderId, releaseAt, mainLoadFrom/Until, directKm, thresholdKm, directDriveMin, directRestMin, drivingBudgetMin, capacityKg, driverAdr, timesVerified, compositionVerified, source, routes и priceFilter."], ["RouteCandidate", "orderId; toLoadKm/Min, loadedKm/Min, toMainKm/Min; restBeforeLoadMin, restBeforeLoadedMin, restBeforeMainMin; source/version; или excluded + причина."], ["IntermediateLink", "operationId, internalOrderId, returnOrderId, планов интервал, снимка на резултата и състава, статус planned, автор, selectedAt, версия. Промяна на основния товар изисква първо освобождаване на връзката."], ["SpotRequest / Quote", "Заявка: адреси A/D, прозорци, състав, капацитет, квалификация, minTotal, minPerKm и валута. Оферта: външен ID, източник, цена, валута, срок на валидност и всички данни на междинния курс."], ["Handover / Audit", "Отделни факти accepted/released/closed за същия пункт, източник и време. Журнал на прием, готовност, зачисляване, освобождаване и корекции; автор, време, ID, причина и предишна версия."]]}, {"type": "h2", "text": "Последователност на спот търсенето"}, {"type": "p", "text": "Първо оценете вътрешните поръчки. При поне една подходяща оферти от борса не се предлагат. Ако няма подходящи или непроверени вътрешни кандидати, подгответе заявка към конфигурирания адаптер. При липса на адаптер покажете „Няма свързана борса“ и запазете заявката като prepared-not-sent."}, {"type": "p", "text": "Офертата преминава същите проверки за маршрут, ресурс и времена, плюс обща цена ≥ minTotal и цена / платени km ≥ minPerKm. Валутата трябва да съвпада; без курс не превалутирайте. Изтекла оферта не се избира. При избор сверете наличността през борсата повторно. Външната резервация е отделно потвърдено действие с устойчив ключ и външен ID."}, {"type": "h2", "text": "Транзакции и интеграции"}, {"type": "p", "text": "Сървърните операции evaluateIntermediate, reserveIntermediate и cancelIntermediate приемат очаквана версия и идемпотентен ключ. В една транзакция проверете всички застъпващи се резервации на влекач, ремарке и водач и заетостта на поръчката. Обновете календарите, свободните поръчки, ресурсите и историята чрез едно събитие за версията."}, {"type": "p", "text": "Маршрутният адаптер връща проверени разстояния и времена за камион. Тахографският адаптер връща разположени във времето почивки, достъпно управление и legalFeasibility за целия преход. Забрани и ограничения участват в оценката. При липса или остарели данни: „За проверка“. Ръчната оценка в HTML е планиране, а не доказателство за регулаторно съответствие."}, {"type": "h2", "text": "13   ПРИЕМАНЕ НА v1.22"}, {"type": "h1", "text": "Контролни сценарии"}, {"type": "table", "rows": [["ID", "Действие и очакван резултат"], ["V21-01", "438 изходни записа са запазени. Общ график, регионални движения и Европа имат по 7 дни на седмица и същите календарни режими."], ["V21-02", "280 км директно празни, 20 + 30 км с вътрешен курс: резултат 50 км, спестени 230 км; ETA до основното товарене е видимо."], ["V21-03", "Променете прозореца или празните km: просрочен курс, равен или по-голям празен пробег отпадат с причина."], ["V21-04", "Недостатъчно управление, почивки извън прозореца, неподходящ ADR водач, надвишен капацитет или непроверена нотификация блокират кандидата."], ["V21-05", "Подходящ вътрешен курс спира спот предложенията. Непроверен вътрешен маршрут иска уточнение. При липса: заявка и ценови филтър; ниска цена, друга валута или изтекла оферта отпадат."], ["V21-06", "При избор поръчката излиза от свободните и съставът се резервира. Втори избор на същата поръчка/зает състав се отказва. Освобождаване с причина я връща."], ["V21-07", "Пристигане в геозона не е готовност. Потвърдете прием → освобождаване → затваряне в същия пункт и едва после готовност. Друг пункт е конфликт."], ["V21-08", "Отпуск, болничен, почивка, компенсация, сервиз или конфликтна заетост блокират неподходящото зачисляване."], ["V21-09", "След оценка променете наличността. При избор се прави нова проверка; остарялото предложение не създава резервация."], ["V21-10/11", "Старите ръчни записи на v1.20 се запазват при миграцията. Неуспешен запис не оставя частично зачисляване. Изборът се отразява в свързаните панели."], ["UI21-01–06", "Отворете всички календарни режими, ресурсните табове, ден/седмица, двата примера и „Техническо задание“. Проверете диалозите и обновяването след избор."]]}, {"type": "h2", "text": "Граница на приемането"}, {"type": "p", "text": "Приложените автоматизирани проверки изпълняват JavaScript логиката и интерфейсния код в Node VM. Те не измерват браузърното оформление и не удостоверяват реални телематични данни. Пилотното приемане включва реален браузър, достъпните интеграции, две едновременни сесии и сверени оперативни записи."}, {"type": "p", "text": "Сигналът за липсващ внос остава при 90% от целия маршрут, не при 90 километра. Ремаркето е водещата проследима единица през смени на влекач и водач. Фактите за прием в Божурище/Метро и крайните фиксове продължават да определят предаването и алармите."}, {"type": "h2", "text": "14   ПОРЪЧКИ И КЛИЕНТИ"}, {"type": "h1", "text": "Единен регистър"}, {"type": "p", "text": "Отделният раздел „Поръчки“ е част от навигацията на планера. Той събира поръчките за внос, износ, предестинация, спот по внос и спот по износ. Няма отделно копие на поръчката за всеки календар. Всяка карта използва същия ID и версия."}, {"type": "table", "rows": [["Подраздел", "Действие"], ["Всички поръчки", "Търсене по клиент, номер, референция, адрес и автор. Филтри за направления, предестинация, спот и регулярни клиенти. Видими са товарене/разтоварване, статус и последна версия."], ["Клиенти", "Обща номенклатура с VAT, адрес, имейл, лице за контакт, телефон и договорен статус „Регулярен“. Ръчен вход и масов импорт."], ["Входящи файлове", "Drag and drop на Excel, PDF или снимка. Преглед на полета, избор на лист, съпоставяне на колони, корекции и потвърден запис."], ["Поща и агент", "Делегиран достъп до поща, прочит на писма, разчетени полета, нови/изменени поръчки и опашка за преглед."], ["Прибиращи се", "Автоматично наблюдение след запис на поръчка и график на прибиране на влекачи/композиции. Нов алгоритъм за предложение ще се добави с отделното бизнес допълнение."]]}, {"type": "h2", "text": "Без промяна на одобрената организация"}, {"type": "p", "text": "Общ график, BG/GR/RO и Европа запазват седмичната/дневната структура. В Общ график е добавен режим „По товарене“. Поръчка без зачислен влекач, ремарке или водач остава видима като свободна. В трите графика се отваря връзка към нейния регистърен запис."}, {"type": "p", "text": "Изходните 438 записа са запазени. Примерните писма, VAT номера и допълнителните сценарии са обозначени като демо. Авторът от стария Excel остава „няма данни“, когато източникът не го съдържа."}, {"type": "h2", "text": "15   НОМЕНКЛАТУРА"}, {"type": "h1", "text": "Клиент и VAT справка"}, {"type": "table", "rows": [["Поле", "Правило"], ["Име", "Задължително. Избор от номенклатура; ако липсва — създаване от формата на поръчката и връщане към попълнената форма."], ["VAT / ДДС номер", "Код на държава и номер. Нормализация на регистър, интервали и GR→EL. Съществуващ номер води към съществуващ клиент, без дубликат."], ["Държава и адрес", "Официални данни, когато са предоставени от справката; оригинал и източник се пазят. Не се измислят липсващи стойности."], ["Имейл, контакт, телефон", "От клиентски документ, договор или ръчен вход. VAT справката не обещава пълен набор от контактни данни."], ["Регулярен клиент", "Да / Не / За уточняване. Договорна настройка, използвана при класификацията; не се определя само от честотата на минали поръчки."], ["Версия и произход", "Всяко изменение пази версия, автор, време и източник на променените полета."]]}, {"type": "h2", "text": "Импорт на клиенти"}, {"type": "p", "text": "Поддържат се Excel/CSV партиди с проверка на колоните, полета и дубликати. Съпоставянето по VAT е водещо. При липсващ VAT се изисква преглед, а не автоматично обединяване по подобно име. Празен контакт в нов файл запазва проверения стар контакт."}, {"type": "h2", "text": "Снимка и външна справка"}, {"type": "p", "text": "Снимка или PDF се разчитат от локалния помощник. Разпознатите данни се показват за корекция преди създаване. При различни фирми в един документ операторът проверява коя е клиентът. Справката по VAT попълва наличните фирмени данни и отделно показва потвърден / непотвърден / недостъпен резултат."}, {"type": "p", "text": "VIES е източник за VAT проверка. Неполучен отговор не се записва като валиден номер. Контактите се допълват от потвърден източник. Официална референция: https://europa.eu/youreurope/business/finance-and-tax/vat/check-vat-number-vies/index_en.htm"}, {"type": "h2", "text": "16   РЪЧЕН ВХОД"}, {"type": "h1", "text": "Поръчка и класификация"}, {"type": "table", "rows": [["Реквизит", "Изискване"], ["Клиент, номер, референция", "Клиентът е от номенклатурата. Номерът на поръчката е задължителен; референцията е отделно поле."], ["Стока и количества", "Вид стока; палети, тегло на пале, размер и общо тегло при наличие. Отрицателно тегло/брой и дробен брой палети са недопустими."], ["Товарене", "Адрес и дата; час само когато е уговорен. При само дата не се създава потвърдено 00:00."], ["Разтоварване", "Адрес и дата; час при наличие. Разтоварването не може да предхожда товаренето."], ["ADR и нотификация", "Отделни индикатори. ADR на водача е ресурсно поле, независимо от ADR на стоката."], ["Роля и основна поръчка", "Основна / предестинация. Предестинацията се свързва с друга съществуваща основна поръчка."], ["Статус", "Свободна, чернова, за проверка и приложимите оперативни статуси. Непълен вход не се обявява за годна свободна поръчка."]]}, {"type": "h2", "text": "Независими оси"}, {"type": "p", "text": "Направлението се определя по адресите: BG/GR/RO към Западна Европа е износ; обратната посока е внос. Вътрешен и регионален маршрут са изрично обозначени. Неясната държава остава за уточняване."}, {"type": "p", "text": "Търговският вид е регулярен, еднократен, спот или за уточняване. Спот се определя от източник или потвърден избор. Регулярен клиент може да има спот поръчка. Предестинацията е роля и може да бъде изпълнена по вътрешна или спот поръчка."}, {"type": "h2", "text": "Автор"}, {"type": "p", "text": "В работната система авторът идва от установения потребител. В локалното демо профилът е обозначен като демо и е редактируем. Агентът е отделен системен автор. Не се дописва автор за исторически ред без данни."}, {"type": "h2", "text": "17   ФАЙЛОВЕ"}, {"type": "h1", "text": "Импорт, преглед и версия"}, {"type": "p", "text": "Приемът на файл не е окончателно вписване. След разчитане операторът вижда разпознатите полета и избира редовете за запис. Има оригинален източник/hash, лист/ред, резултат „нов / изменение / за проверка“ и причина при проблем."}, {"type": "table", "rows": [["Етап", "Проверка"], ["Файл", "XLSX/CSV в браузъра; XLS/PDF/снимка през помощника. Максимум 20 MB, до 5000 реда на лист; текстов PDF до 30 страници, сканиран до 10."], ["Разчитане", "PDF текст или OCR. Налични езици bul+eng; липсващ език се отбелязва. Текущият текстов разпознавател е по обозначени полета, с ръчен преглед при неясен документ."], ["Съпоставяне", "Избор на лист и колони. Едно поле не се присвоява на две колони. Стандартните български и английски заглавия се разпознават."], ["Идентичност", "Клиент по VAT/еднозначен запис; поръчка по клиент и номер. При двусмислие не се обновява автоматично."], ["Преглед", "Поправка на разчетените стойности, избор на редове и потвърждение. OCR изисква проверка; липсващ реквизит остава за попълване."], ["Запис", "Партидата се проверява изцяло. Неуспех не оставя частичен запис. Повторен непроменен ред не добавя поръчка или версия."]]}, {"type": "h2", "text": "История"}, {"type": "p", "text": "Изменението пази същия orderId и добавя OrderRevision: номер, снимка, разлики преди/след, автор, време, източник и причина. В регистъра и календарната карта се виждат версията и датата на актуализация."}, {"type": "p", "text": "Празно поле при изменение запазва проверената предишна стойност. За изрично изтриване работната система предвижда отделно действие с причина. Версията, видяна при отваряне на форма, се проверява при запис."}, {"type": "h2", "text": "18   КАЛЕНДАРНА ПРОЕКЦИЯ"}, {"type": "h1", "text": "Автоматично нанасяне"}, {"type": "p", "text": "След успешно създаване на свободна поръчка се създават приложимите планови операции за товарене и разтоварване. Те използват orderId и версията на поръчката, независимо от липсата на транспортен състав."}, {"type": "table", "rows": [["Изглед", "Нанасяне"], ["Общ график", "По разтоварване — на разтоварната дата. По товарене — на товарната дата. По тръгване — по отделния планов старт, когато е известен."], ["Движения Европа", "Авизо за приложимо европейско товарене; разтоварване и последващи свързани операции според адресите и режима."], ["BG / GR / RO", "Всяка операция е в държавата на своя адрес. Товаренето и разтоварването могат да са в различни регионални държави."], ["Свободни товари", "Поръчката влиза в приложимия списък за подбор. Зачисляването я премахва от свободните по същия общ запис."], ["Наблюдение", "След запис се включва наблюдение на графика на прибиране. То не резервира и не предлага автоматично ресурс по нова бизнес логика."]]}, {"type": "h2", "text": "Промяна на дата или адрес"}, {"type": "p", "text": "Актуализацията премества същата карта, без да оставя стар дубликат. Индикаторът ↻ vN показва изменението. Свързаните оценки за предестинация се маркират за нова проверка. Планова редакция не променя потвърден факт за реално товарене, пристигане или разтоварване."}, {"type": "h2", "text": "Изпълнение"}, {"type": "p", "text": "Потвърдените събития идват от установения оперативен източник. Влекач, ремарке и водач се резервират отделно след проверка за интервал, наличност и квалификация. Нова поръчка в календара не означава, че е възложена или натоварена."}, {"type": "p", "text": "Предстоящото допълнение за предложение на поръчка е отделна задача. Текущото наблюдение показва планови времена и адреси; не ги представя като актуални GPS факти."}, {"type": "h2", "text": "19   ПОЩА И АГЕНТ"}, {"type": "h1", "text": "Нови заявки и изменения"}, {"type": "p", "text": "Достъпът до Outlook/Gmail е делегиран OAuth и само четене. Писмата се показват като данни в панела. Оригиналният messageId, mailboxId, получено време и revision се запазват. В HTML не се поставят пароли, access или refresh токени."}, {"type": "table", "rows": [["Случай", "Действие"], ["Еднозначна нова заявка", "Разпознат клиент, номер, стока, адреси и валидни времена. При включен автоматичен прием свободната поръчка се вписва с автор „Агент Поръчки“."], ["Изменение", "Съпоставя същия клиент/номер. Добавя версия и разлики, показва дата на актуализация и обновява календарите."], ["Повторен факт", "Ключ mailboxId + messageId + revision и проверка на съдържанието. Няма втори запис или излишна версия."], ["Неясни данни", "OCR, ниска увереност, нееднозначен клиент/поръчка и непълен реквизит водят към преглед."], ["Планиран/натоварен курс", "Промяната се оставя за диспонентски преглед, за да не се подмени възложена задача без сверка."], ["Паралелна редакция", "Остаряла форма получава конфликт. Фоновият прием пази незаписаната форма и не я затваря."]]}, {"type": "h2", "text": "Граница на текущия адаптер"}, {"type": "p", "text": "Outlook използва Graph delta за папката Inbox. Gmail чете последните 25 писма от 14 дни. Текущият текстов разпознавател използва обозначени полета; score е правило за пълнота, не статистическа гаранция. Оперативната реализация добавя пълен backfill, устойчиви курсори, обработка на attachments и OCR/AI адаптер по схема."}, {"type": "p", "text": "В локалното демо вписването работи при отворен HTML. За непрекъсната работа са нужни постоянен сървърен worker и общо сървърно хранилище на поръчките. Помощникът може да събира писма в локална опашка."}, {"type": "h2", "text": "20   ИЗПЪЛНЕНИЕ И ПРИЕМАНЕ"}, {"type": "h1", "text": "Договори и контролни сценарии"}, {"type": "table", "rows": [["Група", "Приемане"], ["Регистър и клиенти", "VAT без дубликат; запазени контакти; независимо направление/спот/регулярен клиент; създаване на клиент от поръчка."], ["Календари", "Нова поръчка без състав; товарене/разтоварване в точните дни; изменение на същия ID; без стар дубликат; индикатор за версия."], ["Импорт", "Реален XLSX/PDF/PNG; преглед на OCR; съпоставяне на колони; повторен файл; невалидни редове; атомарност на партида."], ["Имейл", "Нова и изменена заявка; автор на агента; повторен message/revision; неясен вход; преглед на възложен курс."], ["Конкурентност", "Проверка на очаквана версия от отварянето; конфликт при по-нов запис; без частична промяна или загуба на незаписана форма."], ["Интеграции", "Няма фиктивно потвърден VAT/поща. Неуспешен OAuth, невалиден state и различен origin се отказват. Живите услуги се приемат отделно."]]}, {"type": "h2", "text": "Локален старт"}, {"type": "p", "text": "HTML работи самостоятелно за преглед, ръчни записи и XLSX/CSV. За PDF/OCR/VAT/поща: инсталирайте backend/requirements.txt; Tesseract с bul+eng; настройте backend/config.env локално; стартирайте python backend/server.py и отворете http://127.0.0.1:8765."}, {"type": "h2", "text": "Проект за сървърната версия"}, {"type": "p", "text": "Приложени са TECHNICAL_PROJECT_BG.md, модел на базата, OpenAPI на текущия помощник, сценарии за приемане и план за внедряване. Сървърните поръчки, права, транзакционни резервации, постоянен агент, телематика и многопотребителски пилот са отделни етапи с проследими задачи."}, {"type": "p", "text": "Проверките на бизнес логиката, интерфейсния код и локалното разчитане са приложени в пакета. Те не заменят браузърно визуално приемане или потвърдена връзка с фирмена поща, VIES, LocTracker и тахограф."}];
const regionalUI = (() => {
  const M = REGIONAL;
  const P = regionalPlan;
  const isDemo = Boolean(D.demo);
  const esc = E;
  const countries = {ALL:'Всички',BG:'България',GR:'Гърция',RO:'Румъния',...M.EUROPE,UNKNOWN:'За уточняване'};
  const resourceLabels = {truck:'Влекачи',driver:'Шофьори',trailer:'Празни ремаркета'};
  const freeLabels = {truck:'Свободни влекачи',trailer:'Свободни ремаркета',driver:'Свободни шофьори'};
  const columnLabels = {truck:'Влекачи',trailer:'Ремаркета',driver:'Шофьори'};
  const resourceTypes = Object.keys(freeLabels);
  const routeModes = {
    general:[[1,'По разтоварване'],[16,'По товарене'],[10,'По тръгване']],
    regional:[[2,'По разтоварване'],[11,'По тръгване']],
    europe:[[3,'Авизо · товарене'],[12,'По разтоварване'],[13,'По тръгване']]
  };
  const areaNames = {general:'Общ график',regional:'Движения BG / GR / RO',europe:'Движения Европа'};
  const areaOf = page => Object.keys(routeModes).find(key=>routeModes[key].some(([id])=>id===page));
  const defaultOptions = () => ({country:'ALL',from:M.START,to:M.END,role:'',empty:false,search:'',direction:'',
    period:'2',custom:false,layout:'week',day:'',resourcePanels:['truck'],multipleResources:false,compactResource:'truck'});
  const periods = {'1':M.addDays(M.START,6),'2':M.END,'3':M.addDays(M.START,20),month:'2026-11-30'};
  const icons = {
    alert:'<path d="m8 2 6.5 12h-13L8 2Z"/><path d="M8 6v4m0 2v.1"/>',
    check:'<path stroke-width="1.16" d="m3 8 3 3 7-7"/>',
    pin:'<path d="M13.5 6.5c0 3.5-5.5 7.5-5.5 7.5S2.5 10 2.5 6.5a5.5 5.5 0 1 1 11 0Z"/><circle cx="8" cy="6.5" r="1.5"/>',
    clock:'<circle cx="8" cy="8" r="5.75"/><path d="M8 4.5V8l2.5 1.5"/>',
    drop:'<path d="M8 2.5v10m-4-4 4 4 4-4M3 14h10"/>',
    pickup:'<path d="M8 12.5v-10m-4 4 4-4 4 4M3 14h10"/>',
    truck:'<path d="M2 3.5h8v7H2zM10 6h2.5L15 8.75v1.75h-2M5 10.5h6"/><circle cx="4.5" cy="11.5" r="1.5"/><circle cx="12" cy="11.5" r="1.5"/>',
    trailer:'<path d="M1.5 3.5h11v7h-11zm11 7H15"/><circle cx="4" cy="12" r="1.25"/><circle cx="8" cy="12" r="1.25"/>',
    turn:'<path d="M3 3v5a2 2 0 0 0 2 2h8m-3-3 3 3-3 3"/>',
    chevron:'<path d="m4 6 4 4 4-4"/>'
  };
  const icon = name => '<svg class="reg-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
  const day = d => M.shortDate(d)+'.'+d.slice(0,4);
  const date = d => M.datePart(d) ? M.displayDate(d) : '—';
  const count = (n,one,many) => n+' '+(n===1 ? one : many);
  const pill = (label,tone) => '<span class="reg-pill '+tone+'">'+esc(label)+'</span>';
  const demoMark = () => pill('≈ Демо','violet');
  let opts = defaultOptions();
  let current = 2;
  const areaOptions = new Map();
  let details = null;
  let live = '';
  let sideTab = 'trailers';
  let resourceType = 'truck';
  let resourceFilter = '';
  let includeUnavailable = false;
  let returnCountry = 'ALL';
  let returnPanelOpen = true;
  let planning;
  let visibleMatches;
  let selectedMovements = [];
  let undatedItems=[];
  const area = () => areaOf(current);
  const calendarMode = () => [10,11,13].includes(current)?'depart':'operation';
  const returnFilter = () => area()==='regional'&&opts.country!=='ALL' ? opts.country : returnCountry;
  const calendarFilters = () => area()==='regional' ? opts :
    {...opts,allCountries:true,role:'',empty:false};
  const displayReturnTitle = () => area()==='europe'?'Свободни поръчки за внос':'Свободни обратни товари';
  const fitLabels = {
    ready:['Наличен за тръгване','green'],expected:['Очакван навреме','blue'],
    check:['За проверка','amber'],blocked:['Зает / неналичен','red']
  };

  function url(push) {
    const p = new URLSearchParams({country:opts.country,from:opts.from,to:opts.to});
    if (opts.role) p.set('operation',opts.role);
    if (opts.empty) p.set('empty','1');
    if (opts.layout==='day') p.set('layout','day');
    if (opts.day) p.set('day',opts.day);
    if (opts.direction) p.set('direction',opts.direction);
    if (area()==='general') {
      p.set('resources',opts.resourcePanels.join(','));
      if (opts.multipleResources) {
        p.set('resourceMode','multiple');
        p.set('compactResource',opts.compactResource);
      }
    }
    const state = {n:current,record:'',region:{...opts}};
    history[push?'pushState':'replaceState'](state,'','#p'+current+'?'+p);
  }

  function applyParams(raw) {
    if (!raw) return;
    const p = new URLSearchParams(raw);
    if (Object.hasOwn(countries,p.get('country'))) opts.country = p.get('country');
    const from = p.get('from'), to = p.get('to');
    if (M.validDate(from) && M.validDate(to) && from <= to && to <= M.addDays(from,41)) {
      opts.from = from; opts.to = to;
    }
    if (['','load','unload','empty'].includes(p.get('operation')||'')) opts.role = p.get('operation')||'';
    opts.direction = ['in','out'].includes(p.get('direction'))?p.get('direction'):'';
    opts.empty = p.get('empty') === '1';
    opts.layout = p.get('layout')==='day'?'day':'week';
    opts.day = p.get('day')||'';
    if (area()==='general'&&p.has('resources')) {
      const panels=p.get('resources').split(',');
      opts.resourcePanels=resourceTypes.filter(type=>panels.includes(type));
      if (!opts.resourcePanels.length) opts.resourcePanels=['truck'];
      opts.multipleResources=opts.resourcePanels.length>1||p.get('resourceMode')==='multiple';
      opts.compactResource=opts.resourcePanels.includes(p.get('compactResource'))?p.get('compactResource'):opts.resourcePanels[0];
    }
    ensureActiveDay();
    opts.period = opts.from===M.START ? Object.keys(periods).find(k=>opts.to===periods[k])||'custom'
      : opts.from==='2026-11-01' && opts.to===periods.month ? 'month' : 'custom';
  }

  function ensureActiveDay() {
    if (!M.validDate(opts.day)||opts.day<opts.from||opts.day>opts.to) opts.day = opts.layout==='day'?opts.from:'';
  }

  function options(choices,currentValue) {
    return choices.map(([key,label])=>'<option value="'+esc(key)+'"'+(key===currentValue?' selected':'')+'>'+esc(label)+'</option>').join('');
  }

  function actionButton(label,cmd,value='',cls='',attrs='') {
    return '<button type="button" class="reg-btn '+cls+'" data-reg="'+cmd+'" data-value="'+esc(value)+'" '+attrs+'>'+label+'</button>';
  }

  function pageLink(n,label) {
    return '<button type="button" class="reg-btn" data-reg-page="'+n+'">'+label+'</button>';
  }

  function countryChip(code) {
    const value=Object.hasOwn(countries,code)?code:'UNKNOWN';
    return '<span class="reg-countrytag country-'+value+'" title="'+esc(countries[value])+'">'+(value==='UNKNOWN'?'?':value)+'</span>';
  }

  function countryFilter() {
    if (area()!=='regional') return '';
    return '<nav class="reg-countrydock" aria-label="Филтър по държава"><span class="reg-docklabel">Движения</span>'+
      ['ALL','GR','BG','RO'].map(code=>actionButton(code==='ALL'?'Всички':countryChip(code),'country',code,'reg-countrybutton',
        'aria-label="'+(code==='ALL'?'Всички държави':countries[code]+' ('+code+')')+'" aria-pressed="'+(opts.country===code)+'"')).join('')+'</nav>';
  }

  function filterBar() {
    const buttons = [['1','1 седмица'],['2','2 седмици'],['3','3 седмици'],['month','Месец'],['custom','По дати']]
      .map(([key,label])=>actionButton(label,'period',key,opts.period===key?'chosen':'','aria-pressed="'+(opts.period===key)+'"')).join('');
    const toggle = (n,label) => '<button type="button" class="reg-btn '+(current===n?'chosen':'')+'" aria-pressed="'+(current===n)+'" data-reg-mode="'+n+'">'+label+'</button>';
    const layoutButtons = [['week','Седмичен изглед'],['day','Дневен изглед']].map(([key,label])=>
      actionButton(label,'layout',key,opts.layout===key?'chosen':'','aria-pressed="'+(opts.layout===key)+'"')).join('');
    const kinds = [['','Всички операции'],['unload','Разтоварване'],['load','Товарене'],['empty','Празно движение']];
    const codes = area()==='regional' ? ['ALL','BG','GR','RO','UNKNOWN'] : ['ALL','BG','GR','RO',...Object.keys(M.EUROPE),'UNKNOWN'];
    const orderActions = area()==='europe'?actionButton('+ Нова поръчка','registry-new')+pageLink(8,'Съпоставяне')+(isDemo?actionButton('≈ Предестинация','intermediate-demo')+actionButton('≈ Спот вариант','spot-demo'):''):'';
    return '<div class="reg-bar"><div class="reg-controls" role="group" aria-label="Период">'+buttons+
      '<span class="reg-period">'+day(opts.from)+' – '+day(opts.to)+'</span></div>'+
      '<div class="reg-controls reg-view" role="group" aria-label="Изглед">'+layoutButtons+'</div></div>'+
      (opts.custom?'<form id="reg-dates" class="reg-custom"><label>От <input type="date" name="from" value="'+opts.from+'" required></label><label>До <input type="date" name="to" value="'+opts.to+'" required></label><button type="submit" class="reg-btn chosen">Приложи</button><span id="reg-date-error" role="alert"></span></form>':'')+
      '<div class="reg-filters"><label><span class="sr">Държава</span><select id="reg-country">'+options(codes.map(code=>[code,countries[code]]),opts.country)+'</select></label>'+
      (area()==='regional'?'<label><span class="sr">Вид операция</span><select id="reg-role">'+options(kinds,opts.role)+'</select></label>':
        '<label><span class="sr">Внос или износ</span><select id="reg-direction">'+options([['','Внос и износ'],['in','Внос'],['out','Износ']],opts.direction)+'</select></label>')+
      '<label class="reg-search"><span class="sr">Търсене</span><input type="search" id="reg-search" placeholder="Влекач, водач, клиент или адрес" value="'+esc(opts.search)+'"></label>'+
      (area()==='regional'?actionButton('Само празни','empty','',opts.empty?'chosen':'','aria-pressed="'+opts.empty+'"'):'')+
      orderActions+actionButton('Техническо задание','technical')+pageLink(14,'Планирай тръгване')+(isDemo&&area()!=='europe'?actionButton('Демо сценарии','scenarios','','reg-accent'):'')+
      '<div class="reg-controls reg-mode" role="group" aria-label="Режим на календара">'+routeModes[area()].map(([id,label])=>toggle(id,label)).join('')+'</div></div>';
  }

  function arrivalBadge(op,arrival=P.arrival(op,planning.data,planning.scenarios),ready=P.readiness(op,planning.data,planning.scenarios,arrival)) {
    if (!arrival) return pill(op.status,op.tone);
    if (arrival.state === 'done') return pill(op.status,op.tone);
    const hub = P.hubs[arrival.hub] || '';
    if (arrival.state === 'arrived') {
      const subtitle = ready?.confirmed ? 'Готово за тръгване · потвърдено' : ready ? 'Готово за потвърждение' : 'Чака готовност';
      return '<span class="reg-vehicle-state arrived">'+icon(ready?'check':'pin')+'<span><b>Пристигнал · '+esc(hub)+'</b><small>'+subtitle+'</small></span></span>';
    }
    if (arrival.state === 'incoming') {
      const km = Number.isFinite(arrival.km) ? arrival.km+' км' : 'км —';
      return '<span class="reg-vehicle-state incoming">'+icon('clock')+'<span><b>В движение'+(hub?' · '+esc(hub):'')+'</b><small>'+km+' · ETA '+date(arrival.eta)+'</small></span></span>';
    }
    const label = op.state!=='UNKNOWN' ? op.status : 'Чака данни за пристигане';
    const note = D.records[op.recordId]?.status || '';
    const distance = note.match(/\b(\d+)\s*км\s+от\s+разтоварен адрес/iu)?.[1];
    return '<span class="reg-vehicle-state pending">'+icon('pin')+'<span><b>'+esc(area()!=='regional'&&!distance&&note?note:label)+'</b>'+
      (distance?'<small>'+esc(distance)+' км до разтоварване · Excel</small>':'')+'</span></span>';
  }

  function orderCaption(order) {
    const source = countries[order.country]||order.country;
    const stamp=M.datePart(order.when)?date(order.when):order.rawLoad||'Без дата за товарене';
    return (order.internal?pill('Вътрешен курс','violet'):'')+'<strong class="reg-ordername" title="'+esc(order.client)+'">'+esc(order.client)+'</strong>'+
      '<span class="reg-orderroute" title="'+esc(order.origin+' → '+order.destination)+'">'+esc(order.origin+' → '+order.destination)+'</span>'+
      '<span class="reg-ordertime" title="'+esc('Товарене от '+source)+'">'+icon('clock')+esc(stamp)+'</span>';
  }

  function returnStatus(assignment) {
    return assignment.loaded?'Натоварен':assignment.excel?'План от Excel':'Зададен';
  }

  function returnCard(op) {
    const confirmed = planning.assigned.get(op.id);
    const offer = visibleMatches.suggestionsByOp.get(op.id);
    const order = confirmed?.order || offer?.order;
    const status = confirmed ? returnStatus(confirmed) : offer ? 'Предложение' : '';
    return '<span class="reg-return '+(confirmed?'assigned':offer?'offered':'empty')+'">'+
      '<span class="reg-return-heading">'+icon('turn')+'Обратен товар'+(order?countryChip(order.country):'')+(status?pill(status,confirmed?'green':'amber'):'')+'</span>'+
      (order?orderCaption(order)+((offer||confirmed)?.clockUncertain?'<span class="reg-ordertime">Часът е за проверка</span>':''):
        op.tractor?'<span class="reg-return-add">+ Товар от '+countries[op.country]+'</span>':'<span class="reg-return-add">Чака влекач</span>')+predestinationBadge(op)+'</span>';
  }

  function operationCard(op) {
    const when = M.motionKey(op,calendarMode());
    const time = M.time(when);
    const load = op.role==='load' || op.role==='next';
    const cls = load?'pickup':op.role==='unload'?'drop':op.role==='depart'?'departure':'empty-move';
    const use = [op.trailer,op.driver].filter(Boolean).join(' · ');
    const suggestion = visibleMatches.suggestionsByOp.get(op.id);
    const actualReturn=planning.byId.get(op.linkedCourse)||op;
    const arrival = P.arrival(actualReturn,planning.data,planning.scenarios);
    const ready = P.readiness(actualReturn,planning.data,planning.scenarios,arrival);
    const readiness = ready ? ' ready-'+ready.hub : '';
    const readyText = ready ? 'Готовност · '+P.hubs[ready.hub]+(ready.confirmed?' · потвърдено':'') : '';
    const type=op.role==='load'&&area()==='europe'?'Авизо · товарене':M.roleText[op.role];
    let crossDate='';
    if (calendarMode()==='depart'&&M.datePart(op.when)) crossDate='Разтоварване '+date(op.when);
    if (calendarMode()!=='depart'&&area()!=='regional') {
      if (M.datePart(op.depart)) crossDate='Планирано тръгване '+date(op.depart);
      else if (M.datePart(op.nextDeparture)) crossDate='Следващо тръгване '+date(op.nextDeparture);
    }
    return '<button type="button" class="reg-operation '+cls+readiness+'" data-reg="open" data-value="'+esc(op.id)+'" aria-label="'+esc(type+' · '+op.client+' · '+op.address+(op.tractor?' · '+op.tractor:'')+(ready?' · '+readyText:'')+(suggestion?' · Предложен обратен товар':''))+'">'+
      '<span class="reg-operation-top"><span>'+icon(load?'pickup':op.role==='unload'?'drop':op.role==='depart'?'truck':'trailer')+esc(type)+'</span><span class="reg-operation-tags">'+
      (op.intermediate?pill('↔','muted'):op.direction==='out'?'<span class="v21-direction" title="Износ" aria-label="Износ">↑</span>':op.direction==='in'?'<span class="v21-direction" title="Внос" aria-label="Внос">↓</span>':'')+
      (ready?'<span class="reg-ready-icon" title="'+esc(readyText)+'">'+icon('check')+'</span>':'')+countryChip(op.country)+'</span></span>'+
      '<span class="reg-card-main">'+
      '<span class="reg-card-meta">'+(when?'<time datetime="'+esc(when)+'">'+(time||'Без час')+'</time>':pill('Без дата','amber'))+(op.scenario?demoMark():'')+'</span>'+
      '<strong class="reg-card-tractor" title="'+esc(op.tractor||'Без влекач')+'">'+(op.tractor?icon('truck'):'')+esc(op.tractor||'Без влекач')+'</strong>'+
      (op.orderVersion>1?'<span class="ord-calendar-change" title="'+esc('Актуализирана поръчка · v'+op.orderVersion+' · '+(op.orderUpdatedAt||''))+'">↻ v'+op.orderVersion+'</span>':'')+
      '<span class="reg-card-client" title="'+esc(op.client)+'">'+esc(op.client)+'</span>'+
      (op.ref?'<span class="reg-unit">№ '+esc(op.ref)+'</span>':'')+
      '<span class="reg-card-location" title="'+esc(op.address||'Адрес за уточняване')+'">'+esc(op.address||'Адрес за уточняване')+'</span>'+
      (load&&area()==='europe'&&D.records[op.recordId]?.destination?'<span class="reg-unit" title="'+esc(D.records[op.recordId].destination)+'">До '+esc(D.records[op.recordId].destination)+'</span>':'')+
      (crossDate?'<span class="reg-unit reg-cross-date">'+esc(crossDate)+'</span>':'')+
      (use?'<span class="reg-unit" title="'+esc(use)+'">'+esc(use)+'</span>':'')+
      qualificationIcons(op)+arrivalBadge(actualReturn,arrival,ready)+'</span>'+
      (P.isReturn(actualReturn)?returnCard(actualReturn):'')+'</button>';
  }

  function activeLabel() {
    return opts.day ? M.DAYNAMES[(new Date(opts.day+'T12:00:00Z').getUTCDay()+6)%7]+' '+M.shortDate(opts.day) : '';
  }

  function returnPanel() {
    const source = returnFilter();
    const orders = panelOrders().filter(order=>{
      if (source!=='ALL'&&order.country!==source) return false;
      const d = M.datePart(order.when);
      return opts.day ? d===opts.day||visibleMatches.suggestionsByOrder.has(order.id) : !d||d>=opts.from&&d<=opts.to;
    });
    const codes = area()==='regional' ? ['GR','BG','RO'] : [...new Set(panelOrders().map(o=>o.country))].sort();
    const filter = area()!=='regional'||opts.country==='ALL'
      ? ['ALL',...codes].map(code=>actionButton(code==='ALL'?'Всички':countryChip(code),'return-country',code,'reg-countrybutton',
        'aria-label="'+(code==='ALL'?'Всички държави на товарене':'Обратни товари от '+countries[code])+'" aria-pressed="'+(source===code)+'"')).join('')
      : countryChip(source)+' <span class="reg-return-filter-date">'+
        (source==='UNKNOWN'?'Държава за уточняване':'Товарене от '+countries[source])+'</span>';
    const list = orders.map(order=>{
      const offer = visibleMatches.suggestionsByOrder.get(order.id);
      return '<button type="button" class="reg-free-order" data-reg="order" data-value="'+esc(order.id)+'">'+
        '<span class="reg-free-country">'+countryChip(order.country)+(order.demo?demoMark():'')+'</span>'+
        '<span class="reg-free-title">'+orderCaption(order)+'</span>'+
        (opts.day&&M.datePart(order.when)!==opts.day?'<span class="reg-return-related">По избраното движение</span>':'')+
        '<span class="reg-free-proposal">'+(offer?icon('truck')+'<b>'+esc(offer.op.tractor)+'</b><span>'+(offer.clockUncertain?'Провери часа':'Предложен влекач')+'</span>':'<span>Без предложение</span>')+'</span></button>';
    }).join('');
    return '<details id="reg-return-panel" class="reg-return-panel" '+(returnPanelOpen?'open':'')+'><summary>'+icon('turn')+
      '<b>'+displayReturnTitle()+'</b>'+pill(String(orders.length),'teal')+icon('chevron')+'</summary>'+
      '<div class="reg-return-toolbar"><div role="group" aria-label="Държава на товарене">'+filter+'</div>'+
      (opts.day?'<span class="reg-return-filter-date">'+esc(activeLabel())+'</span>':'')+'</div>'+
      (list?'<div class="reg-order-grid" data-scroll-key="orders">'+list+'</div>':'<p class="reg-empty">Няма свободни поръчки за избора.</p>')+'</details>';
  }

  function panelOrders() {
    if (area()==='europe') return planning.openImports;
    if (area()==='regional') return planning.open.filter(o=>M.IS_REGIONAL(o.country));
    return planning.open;
  }

  function dayButton(d) {
    const disabled = d.date<opts.from || d.date>opts.to;
    const isActive = opts.day===d.date;
    return actionButton('<b>'+d.name+'</b><time datetime="'+d.date+'">'+M.shortDate(d.date)+'</time>',
      'day',d.date,'reg-dayhead','aria-label="'+esc(d.name+' '+day(d.date)+' · '+count(d.items.length,'операция','операции'))+
      '" aria-pressed="'+isActive+'"'+(disabled?' disabled':''));
  }

  function weekCalendar(board) {
    return board.weeks.map(week=>{
      const n = week.days.reduce((sum,d)=>sum+d.items.length,0);
      return '<section class="reg-week" aria-label="КС '+week.no+'" data-week-start="'+week.start+'"><header class="reg-section"><h2>КС '+week.no+
        ' <span>'+M.shortDate(week.start)+' – '+M.shortDate(week.end)+'</span></h2><span>'+count(n,'операция','операции')+'</span></header>'+
        '<div class="reg-grid-scroll" data-scroll-key="week-'+week.start+'"><div class="reg-grid">'+week.days.map(d=>
          '<div class="reg-day'+(d.date===opts.day?' selected':'')+(d.date<opts.from||d.date>opts.to?' out':'')+'">'+dayButton(d)+
          '<div class="reg-stack" '+(d.items.length?'tabindex="0"':'')+' data-scroll-key="date-'+d.date+'" data-day="'+d.date+
          '" aria-label="'+esc(d.name+' · '+count(d.items.length,'операция','операции'))+'">'+
          (d.items.length?d.items.map(operationCard).join(''):'<span class="reg-emptyday">Няма операции</span>')+'</div></div>').join('')+
        '</div></div></section>';
    }).join('');
  }

  function dayCalendar(board) {
    const week = board.weeks.find(w=>opts.day>=w.start&&opts.day<=w.end);
    const d = week.days.find(item=>item.date===opts.day);
    const adjacent = n => {
      const value = M.addDays(opts.day,n);
      return actionButton(n<0?'← Предишен ден':'Следващ ден →','day',value,'',
        value<opts.from||value>opts.to?'disabled':'');
    };
    return '<div class="reg-day-strip" data-scroll-key="day-strip"><div class="reg-day-navigation">'+adjacent(-1)+
      '<label><span class="sr">Дата за дневния изглед</span><input type="date" id="reg-active-date" value="'+d.date+'" min="'+opts.from+'" max="'+opts.to+'"></label>'+
      adjacent(1)+'</div><div class="reg-day-buttons" role="group" aria-label="Дни в КС '+week.no+'">'+week.days.map(dayButton).join('')+'</div></div>'+
      '<section class="reg-day-agenda" aria-label="'+esc(activeLabel())+'"><header class="reg-section"><h2>'+esc(activeLabel())+
      ' <span>КС '+week.no+'</span></h2><span>'+count(d.items.length,'операция','операции')+'</span></header>'+
      '<div class="reg-day-operations">'+(d.items.length?d.items.map(operationCard).join(''):'<p class="reg-empty">Няма операции за този ден.</p>')+'</div></section>';
  }

  function calendar(board) {
    const departures = calendarMode()==='depart';
    const operationLegend = departures ? pill('Тръгване','departure') :
      (current!==3?pill('↓ Разтоварване','drop'):'')+(area()==='regional'||current===3?pill('↑ Товарене','pickup'):'');
    return '<div class="reg-calendar-meta"><strong>'+countries[opts.country]+'</strong><span>'+count(board.count,'операция с дата','операции с дата')+'</span>'+
      (opts.layout==='week'&&opts.day?actionButton(esc(activeLabel())+' ×','clear-day','','reg-clear-day','aria-label="Изчисти избора на ден"'):
        opts.layout==='week'?'<span class="reg-day-hint">'+(area()==='europe'?'Избери ден за поръчките и ресурсите':'Избери ден за обратните товари')+'</span>':'')+
      (opts.layout==='week'?'<a class="reg-return-jump" href="#reg-return-panel" data-reg-jump>Към '+(area()==='europe'?'поръчките':'обратните товари')+' ↓</a>':'')+
      '<div class="reg-legend">'+operationLegend+
      '<span class="reg-hub-key ready-BOZH" title="Готова композиция в Божурище">'+icon('check')+'Божурище</span>'+
      '<span class="reg-hub-key ready-METRO" title="Готова композиция на паркинг Метро">'+icon('check')+'Метро</span></div></div>'+
      (opts.layout==='day'?dayCalendar(board):weekCalendar(board));
  }

  function undatedPanel(items) {
    if (area()==='regional'||!items.length) return '';
    const title=current===3?'Без дата за товарене':calendarMode()==='depart'?'Без планирано тръгване':'Без дата за разтоварване';
    return '<details class="reg-return-panel reg-undated"><summary>'+icon('clock')+'<b>'+title+'</b>'+
      pill(String(items.length),'amber')+icon('chevron')+'</summary><div class="reg-undated-grid" data-scroll-key="undated" data-count="'+items.length+'"></div></details>';
  }

  function renderUndated(panel) {
    const grid=panel?.querySelector('.reg-undated-grid');
    if (grid&&panel.open&&!grid.firstElementChild) grid.innerHTML=undatedItems.map(operationCard).join('');
  }

  function resourceCard(row) {
    const [status,tone] = P.stateLabels[row.status];
    const plan = row.type==='truck' ?
      (row.exportPlan==='planned'?pill('Планиран по износ','blue'):row.exportPlan==='unplanned'?pill('Без планиран износ','muted'):pill('Износ · за проверка','muted')):'';
    return '<button type="button" class="reg-resource" data-reg="resource" data-value="'+esc(row.type+'|'+row.id)+'">'+
      '<span class="reg-resource-top"><strong>'+esc(row.label)+'</strong>'+(row.demo?demoMark():'')+'</span>'+
      '<span class="reg-resource-status">'+pill(status,tone)+plan+'</span>'+
      (row.fit?resourceFit(row.fit):'')+
      (row.location?'<span class="reg-resource-line">'+icon('pin')+esc(row.location)+'</span>':'')+
      (row.eta||['incoming','expected','rest','compensation'].includes(row.status)?'<span class="reg-resource-line">'+icon('clock')+(row.status==='service'?'От сервиз: ':row.type==='truck'&&row.status==='incoming'?'ETA до база: ':'Наличен от: ')+date(row.eta)+'</span>':'')+
      (row.exportDate||row.recordedDepart?'<span class="reg-resource-line">'+(row.exportDate?'Износ: ':'Тръгване по Excel: ')+date(row.exportDate||row.recordedDepart)+'</span>':'')+
      (row.source&&row.status==='unknown'?'<span class="reg-resource-line" title="'+esc(row.source)+'">'+esc(row.source)+'</span>':'')+'</button>';
  }

  function resourceFit(fit) {
    const route = fit.op;
    const [label,tone]=fitLabels[fit.status];
    const status=fit.status==='ready'&&route?.role==='load'?'Наличен за товарене':label;
    return '<span class="reg-resource-fit">'+pill(status,tone)+'<span>'+esc(fit.reason)+'</span>'+
      (route?'<span class="reg-fit-route" title="'+esc(route.client+' · '+route.address)+'">'+countryChip(route.country)+' '+esc(route.client)+'</span>'+
        '<span>'+(route.role==='load'?'Товарене '+date(route.when):'Тръгване '+date(route.depart)+' · разтоварване '+date(route.when))+'</span>':'')+'</span>';
  }

  function resourceRows(type) {
    return opts.day&&type!=='trailer' ? P.dailyFleet(type,planning,selectedMovements) : P.fleet(type,planning);
  }

  function generalSide() {
    const active=opts.resourcePanels;
    const controls=resourceTypes.map(type=>actionButton(columnLabels[type],'general-resource',type,'reg-side-tab',
      'aria-label="'+freeLabels[type]+'" aria-pressed="'+active.includes(type)+'" aria-controls="general-resources-'+type+'"')).join('');
    const columns=resourceTypes.map(type=>{
      const shown=active.includes(type);
      const rows=shown ? P.freeResources(type,planning,resourceRows(type),opts.day) : [];
      const title=freeLabels[type];
      const add=type==='trailer'?'+ Ремарке':type==='truck'?'+ Влекач':'+ Шофьор';
      return '<section class="reg-resource-column" id="general-resources-'+type+'" aria-label="'+freeLabels[type]+'"'+(shown?'':' hidden')+'>'+
        '<div class="reg-resource-column-head"><b>'+title+'</b>'+pill(String(rows.length),'blue')+actionButton(add,'resource',type+'|')+'</div>'+
        '<div class="reg-resources" data-scroll-key="general-'+type+'" tabindex="0" aria-label="'+freeLabels[type]+'">'+
        (rows.length?rows.map(resourceCard).join(''):'<p class="reg-empty">Няма свободни ресурси за избора.</p>')+'</div></section>';
    }).join('');
    return '<aside class="reg-side reg-general-side" aria-label="Неназначени ресурси"><div class="reg-section"><h2>Неназначени ресурси</h2>'+
      (opts.day?'<span>'+esc(activeLabel())+'</span>':'')+'</div><div class="reg-side-tabs reg-general-tabs" role="group" aria-label="Колони с ресурси">'+
      controls+'</div><div class="reg-general-actions">'+
      actionButton(opts.multipleResources?'Само една колона':'Покажи трите колони','general-columns')+'</div>'+
      '<div class="reg-resource-columns" data-count="'+active.length+'">'+columns+'</div></aside>';
  }

  function side() {
    if (area()==='general') return generalSide();
    const type = sideTab==='trailers'?'trailer':resourceType;
    const dayFilter = Boolean(opts.day&&type!=='trailer');
    const fleet = resourceRows(type);
    const byStatus = fleet.filter(row=>resourceFilter ? row.status===resourceFilter : row.status!=='loaded');
    const hidden = dayFilter ? byStatus.filter(row=>row.fit.status==='blocked').length : 0;
    const selected = byStatus.filter(row=>!dayFilter||includeUnavailable||row.fit.status!=='blocked');
    const tab = (label,key) => actionButton(label,'side',key,'reg-side-tab','aria-pressed="'+(sideTab===key)+'"');
    const resourceSwitch = [['truck','Влекачи'],['driver','Шофьори']].map(([key,label])=>
      actionButton(label,'resourceType',key,resourceType===key?'chosen':'','aria-pressed="'+(resourceType===key)+'"')).join('');
    return '<aside class="reg-side" aria-label="Ремаркета, влекачи и шофьори"><div class="reg-side-tabs" role="group" aria-label="Панел вдясно">'+
      tab('Празни ремаркета','trailers')+tab('Шофьори и влекачи','fleet')+'</div>'+
      '<div class="reg-side-content">'+(sideTab==='fleet'?'<div class="reg-resource-switch" role="group" aria-label="Вид ресурс">'+resourceSwitch+'</div>':'')+
      (dayFilter?'<div class="reg-resource-day"><strong>'+esc(activeLabel())+'</strong><span>'+
        (selectedMovements.length?count(selectedMovements.length,'операция','операции'):'Няма планирани операции')+'</span>'+
        (hidden?actionButton(includeUnavailable?'Скрий неналичните':'Виж неналичните · '+hidden,'resource-unavailable','','',
          'aria-pressed="'+includeUnavailable+'"'):'')+'</div>':'')+
      '<div class="reg-side-toolbar"><label><span class="sr">Статус на ресурса</span><select id="reg-resource-filter">'+
      options([['',type==='trailer'?'Всички празни':'Всички статуси'],...P.groupStates[type].map(k=>[k,P.stateLabels[k][0]])],resourceFilter)+'</select></label>'+
      actionButton(type==='trailer'?'+ Ремарке':type==='truck'?'+ Влекач':'+ Шофьор','resource',type+'|')+'</div>'+
      '<div class="reg-resources" data-scroll-key="resources-'+type+'" tabindex="0" aria-label="'+resourceLabels[type]+'">'+(selected.length?selected.map(resourceCard).join(''):'<p class="reg-empty">Няма записи с този статус.</p>')+'</div>'+
      (isDemo?'<p class="reg-side-note">≈ Примерни ресурси</p>':'')+'</div></aside>';
  }

  function body() {
    planning = P.context(P.read());
    const ops = P.boardOperations(current,planning).filter(op=>area()!=='regional'||!['load','next'].includes(op.role)||!planning.returnIds.has(op.recordId));
    const filters=calendarFilters();
    const board = M.board(ops,opts.country,calendarMode(),opts.from,opts.to,filters);
    const visible = board.weeks.flatMap(week=>week.days.flatMap(d=>d.items));
    const subset = opts.day ? visible.filter(op=>M.datePart(M.motionKey(op,calendarMode()))===opts.day) : visible;
    selectedMovements = opts.day ? M.filterOps(ops,opts.country,{...filters,role:area()==='regional'?'unload':'',empty:false})
      .filter(op=>M.datePart(M.motionKey(op,calendarMode()))===opts.day&&P.canPlan(op)) : [];
    const source = returnFilter();
    const inView = panelOrders().filter(o=>(source==='ALL'||o.country===source)&&
      (opts.day||M.datePart(o.when)>=opts.from&&M.datePart(o.when)<=opts.to));
    const returnCandidates=subset.map(op=>planning.byId.get(op.linkedCourse)||op);
    visibleMatches = P.matchReturns({...planning,open:inView},returnCandidates);
    const layoutClass=area()==='general'?' reg-layout-general general-cols-'+opts.resourcePanels.length:'';
    undatedItems=M.filterOps(ops,opts.country,filters).filter(op=>!M.datePart(M.motionKey(op,calendarMode())));
    const calendarPanel='<div class="reg-calendar">'+calendar(board)+undatedPanel(undatedItems)+'</div>';
    if (opts.layout==='day') {
      return '<section class="reg-layout reg-layout-day'+layoutClass+'">'+calendarPanel+
        '<div class="reg-day-sidebar" data-scroll-key="plan-sidebar" aria-label="Планиране">'+returnPanel()+side()+'</div></section>';
    }
    return '<section class="reg-layout reg-layout-week'+layoutClass+'">'+calendarPanel+side()+returnPanel()+'</section>';
  }

  function render(reset=false) {
    const place = $('sheet'), focused = document.activeElement;
    const anchor = focused?.dataset?.reg ? [focused.dataset.reg,focused.dataset.value] : null;
    $('wrap').classList.add('regional');
    $('spacer').classList.add('regional-spacer');
    place.classList.add('regional-sheet');
    $('spacer').style.width = '100%';
    $('spacer').style.height = 'auto';
    place.style.width = '100%';
    place.style.height = 'auto';
    place.style.transform = 'none';
    const title=areaNames[area()];
    document.title = 'CEE v1.22 · '+title+(isDemo?' · Демо':'');
    const mainNav=[['general',1],['regional',2],['europe',3]].map(([key,id])=>
      key===area()?'<span class="reg-current" aria-current="page">'+areaNames[key]+'</span>':pageLink(id,areaNames[key])).join('');
    place.innerHTML = '<div class="reg-root"><header class="reg-banner"><div class="reg-top"><span>ТРАНСПРЕС / ОПЕРАТИВНО ПЛАНИРАНЕ CEE</span>'+
      (isDemo?demoMark():'')+'</div><h1>'+title+'</h1></header>'+
      '<nav class="reg-nav" aria-label="Основно меню"><b>CEE Планер</b>'+mainNav+pageLink(15,'Поръчки')+pageLink(4,'Наличност на шофьори')+'</nav>'+
      filterBar()+'<div id="reg-body">'+body()+'</div>'+
      '<footer class="reg-foot"><span>'+esc(D.source)+' · ≈ Симулация · Ръчни промени в този браузър</span><span>CEE · v1.22</span></footer>'+
      '<p id="reg-storage" class="reg-storage" role="status" '+(P.persistent()?'hidden':'')+'>Съхранението е изключено. Промените важат до затваряне на страницата.</p>'+
      '<div id="reg-live" class="sr" aria-live="polite">'+esc(live)+'</div>'+countryFilter()+'</div>'+
      '<dialog id="reg-dialog" class="reg-dialog" aria-labelledby="reg-dialog-title"></dialog>';
    $('reg-dialog').addEventListener('close',()=>{details = null;});
    if (reset) window.scrollTo(0,0);
    if (anchor) [...place.querySelectorAll('button[data-reg]')].find(b=>b.dataset.reg===anchor[0]&&b.dataset.value===anchor[1])?.focus({preventScroll:true});
  }

  function refresh() {
    const container = $('reg-body');
    const positions = new Map([...container.querySelectorAll('[data-scroll-key]')].map(node=>[node.dataset.scrollKey,[node.scrollLeft,node.scrollTop]]));
    const focused = document.activeElement;
    const openUndated=container.querySelector('.reg-undated')?.open;
    container.innerHTML = body();
    const undated=container.querySelector('.reg-undated');
    if (undated&&openUndated) { undated.open=true; renderUndated(undated); }
    container.querySelectorAll('[data-scroll-key]').forEach(node=>{
      if (positions.has(node.dataset.scrollKey)) [node.scrollLeft,node.scrollTop] = positions.get(node.dataset.scrollKey);
    });
    if (focused?.id && !document.contains(focused)) $(focused.id)?.focus({preventScroll:true});
    if (focused?.dataset?.reg && !document.contains(focused)) {
      [...container.querySelectorAll('button[data-reg]')].find(b=>b.dataset.reg===focused.dataset.reg&&b.dataset.value===focused.dataset.value)?.focus({preventScroll:true});
    }
    $('reg-live').textContent = live;
    $('reg-storage').hidden = P.persistent();
  }

  function go(n,push=true,raw='',saved=null) {
    areaOptions.set(area(),{opts,returnCountry,returnPanelOpen});
    const previous=areaOptions.get(areaOf(n));
    current = n;
    opts = raw ? defaultOptions() : {...(previous?.opts||defaultOptions())};
    returnCountry=previous?.returnCountry||'ALL';
    returnPanelOpen=previous?.returnPanelOpen??true;
    if (saved) opts={...opts,...saved,custom:false};
    else applyParams(raw);
    ensureActiveDay();
    details = null;
    render(true);
    if (push) url(true);
  }

  function cleanup() {
    $('wrap').classList.remove('regional');
    $('spacer').classList.remove('regional-spacer');
    $('sheet').classList.remove('regional-sheet');
    details = null;
  }

  function dialogHead(title) {
    return '<div class="reg-dhead"><h2 id="reg-dialog-title">'+esc(title)+'</h2>'+actionButton('Затвори','close')+'</div>'+
      '<p id="reg-dialog-error" class="reg-error" role="alert" hidden></p>';
  }

  function field(label,value) {
    return '<div><dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd></div>';
  }

  function input(label,name,value='',type='text',attrs='') {
    return '<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value||'')+'" '+attrs+'></label>';
  }

  function select(label,name,choices,currentValue) {
    return '<label>'+esc(label)+'<select name="'+name+'">'+options(choices,currentValue)+'</select></label>';
  }

  function arrivalForm(op) {
    const arrival = P.arrival(op,planning.data,planning.scenarios);
    if (op.intermediate||!arrival || arrival.state==='done' || (op.scenario&&planning.scenarios[op.scenarioId]?.mode==='DIRECT')) return '';
    const status = arrival.state;
    const disabled = planning.data.movements[op.id]?.confirmedAt?' disabled':'';
    return '<details class="reg-edit-arrival" '+(details.extra==='arrival'?'open':'')+'><summary>'+icon('pin')+'Пристигане в база / Метро</summary>'+
      '<form id="reg-arrival-form" class="reg-form"><fieldset '+disabled+'><legend class="sr">Статус до пункта</legend><div class="reg-form-grid">'+
      select('Статус','status',[['unknown','За проверка'],['incoming','В движение'],['arrived','Пристигнал']],status)+
      select('Пункт','hub',[['','Избери пункт'],...Object.entries(P.hubs)],arrival.hub)+
      input('Оставащи километри','km',arrival.km===0?'0':arrival.km,'number','min="0" step="any"')+
      input('ETA до пункта','eta',M.time(arrival.eta)?arrival.eta:'','datetime-local')+'</div>'+
      '<button type="submit" class="reg-btn">Запази местоположение</button></fieldset></form></details>';
  }

  function confirmation(op) {
    if (op.intermediate||op.role!=='unload' || P.arrival(op,planning.data,planning.scenarios)?.state==='done' ||
      op.scenario&&planning.scenarios[op.scenarioId]?.mode==='DIRECT') return '';
    const confirmed = planning.data.movements[op.id]?.confirmedAt;
    const issue = P.confirmIssue(op,planning.data,planning.scenarios);
    if (confirmed) {
      const timestamp = new Intl.DateTimeFormat('bg-BG',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Sofia'}).format(new Date(confirmed));
      return '<section class="reg-confirm '+(issue?'':'done')+'"><div>'+icon('check')+'<strong>Потвърдено от диспонент</strong><span>'+esc(issue||'Готово за тръгване · '+timestamp)+'</span></div>'+
        actionButton('Отмени потвърждението','unconfirm',op.id)+'</section>';
    }
    return '<section class="reg-confirm"><div><strong>Потвърждение от диспонент</strong><span>'+esc(issue||'Композицията е на място и може да бъде потвърдена.')+'</span></div>'+
      actionButton('Потвърди готовността','confirm',op.id,'ready',issue?'disabled':'')+'</section>';
  }

  function returnForm(op) {
    if (!P.isReturn(op)) return '';
    const current = planning.assigned.get(op.id);
    const offer = visibleMatches.suggestionsByOp.get(op.id);
    const canEdit = op.tractor && (!current || (!current.loaded&&!current.linked));
    const allowed = canEdit ? planning.open.filter(order=>!P.assignmentIssue(op,order,planning)) : [];
    return '<section class="reg-return-edit"><h3>'+icon('turn')+'Обратен товар '+countryChip(op.country)+'</h3>'+
      (current?'<div class="reg-order-preview">'+orderCaption(current.order)+pill(returnStatus(current),'green')+
        (current.clockUncertain?'<span>Часът на товарене или разтоварване е за проверка.</span>':'')+'</div>'+
        (current.excel&&current.order.src?.length?'<p class="reg-order-source">'+esc(current.order.src.join(' · '))+'</p>':''):
      offer?'<div class="reg-order-preview offer">'+orderCaption(offer.order)+pill(offer.clockUncertain?'Предложение · провери часа':'Предложение','amber')+
        actionButton('Приеми предложението','accept',offer.order.id,'chosen')+'</div>':'<p>Няма зададен товар от '+countries[op.country]+'.</p>')+
      (canEdit&&allowed.length?'<form id="reg-assign-form" class="reg-inline-form">'+
        select('Свободна поръчка','orderId',[['','Избери поръчка'],...allowed.map(order=>[order.id,date(order.when)+' · '+order.client+' · '+order.origin+(order.ref?' · '+order.ref:'')+' · '+order.id])],'')+
        '<button type="submit" class="reg-btn">Задай</button></form>':'')+
      (canEdit?actionButton('Въведи товар','manual-order',op.id):'')+
      (current&&!current.linked&&!current.loaded?'<div class="reg-dialog-actions">'+actionButton('Отбележи като натоварен','loaded',op.id,'ready')+actionButton('Освободи поръчката','unassign',op.id)+'</div>':'')+
      (current?.loaded&&!current.linked?actionButton('Върни в планирани','unload-return',op.id):'')+'</section>';
  }

  function operationDetails() {
    const op = planning.byId.get(details.id);
    if (!op) return dialogHead('Операция');
    const d = planning.scenarios[op.scenarioId];
    const record = D.records[op.recordId];
    const registered=op.orderId&&ORDERS.getOrder(planning.data,op.orderId);
    const relatedOps=area()==='regional'?planning.regionalOps:planning.ops;
    const others = relatedOps.filter(other=>other.id!==op.id&&((d?other.scenarioId===d.id:op.recordId&&(other.recordId===op.recordId||other.recordId===op.relatedId))||other.parentId===op.id||other.id===op.parentId));
    const arrivalOp=planning.byId.get(op.linkedCourse)||op;
    const related = others.filter(other=>!(P.isReturn(op)&&other.role==='next'&&other.country!==op.country));
    const steps = d ? '<details class="reg-edit-arrival"><summary>'+icon('clock')+'Демо събития по ремаркето</summary><ol class="reg-demo-timeline">'+
      M.steps(d).map(([label,done])=>'<li class="'+(done?'done':'')+'">'+(done?'✓ ':'○ ')+esc(label)+'</li>').join('')+'</ol><div class="reg-dialog-actions">'+
      M.demoActions(d).map(([cmd,label])=>actionButton(esc(label),'step',cmd)).join('')+
      actionButton('Върни примерното състояние','reset',d.id)+'</div></details>' : '';
    const kindTone = {unload:'drop',load:'pickup',next:'pickup',depart:'departure',empty:'amber'}[op.role]||'muted';
    return dialogHead(op.client)+'<div class="reg-dmeta">'+countryChip(op.country)+pill(M.roleText[op.role],kindTone)+
      (op.scenario?demoMark():pill('Excel','muted'))+'</div>'+
      '<dl class="reg-detail">'+field('Адрес',op.address)+field('Референция',op.ref)+
      field(op.role==='load'?'Товарене':'Разтоварване',date(op.when))+field(op.nextDeparture&&!op.depart?'Следващо тръгване':'Планирано тръгване',date(op.depart||op.nextDeparture))+
      (op.role==='load'&&record?.destination?field('Разтоварен адрес',record.destination):'')+
      field('Влекач',op.tractor)+field('Ремарке',op.trailer)+field('Шофьор',op.driver)+
      (op.link?field(op.verifiedLink?'Свързан адрес':'Следващ товар · бележка от Excel',op.link):'')+
      (record?.status?field('Статус по Excel',record.status):'')+
      (record?.note?field('Бележка по Excel',record.note):'')+'</dl>'+
      (arrivalOp.role==='unload'?'<div class="reg-arrival-summary">'+arrivalBadge(arrivalOp)+'</div>':'')+
      arrivalForm(arrivalOp)+handoverForm(arrivalOp)+confirmation(arrivalOp)+returnForm(arrivalOp)+predestinationSection(arrivalOp)+steps+
      (registered?'<div class="reg-dialog-actions">'+actionButton('Отвори поръчка · v'+registered.version,'registered-order',registered.id)+'</div>':'')+
      (op.recordId&&D.records[op.recordId]?'<div class="reg-dialog-actions"><button type="button" class="reg-btn" data-reg-record="'+esc(op.recordId)+'">Отвори карта на курса</button></div>':'')+
      (related.length?'<div class="reg-related"><h3>Свързани операции</h3>'+related.map(o=>actionButton(countryChip(o.country)+' '+esc(M.roleText[o.role]+' · '+(o.address||'Адрес предстои')),'open',o.id)).join('')+'</div>':'');
  }

  function orderDetails() {
    const order = planning.stock.get(details.id);
    if (!order) return dialogHead('Обратен товар');
    const offer = visibleMatches.suggestionsByOrder.get(order.id);
    const scope = area()==='regional' ? planning.regionalOps : P.boardOperations(area()==='europe'?12:1,planning);
    const choices = scope.filter(op=>!P.assignmentIssue(op,order,planning))
      .sort((a,b)=>a.when.localeCompare(b.when)||a.id.localeCompare(b.id));
    return dialogHead(order.client)+'<div class="reg-dmeta">'+countryChip(order.country)+(order.demo?demoMark():pill(order.id.startsWith('manual-')?'Въведено ръчно':'Excel','muted'))+'</div>'+
      '<dl class="reg-detail">'+field('Товарене от '+countries[order.country],order.origin)+field('Разтоварен адрес',order.destination)+
      field('Товарене',M.datePart(order.when)?date(order.when):order.rawLoad)+field('Референция',order.ref)+
      (order.src?.length?field('Ред в Excel',order.src.join(' · ')):'')+'</dl>'+
      (offer?'<div class="reg-order-preview offer">'+icon('truck')+'<strong>'+esc(offer.op.tractor)+'</strong>'+pill('Предложен влекач','amber')+
        '<span>'+esc(offer.op.address)+' · разтоварване '+date(offer.op.when)+'</span>'+
        (offer.clockUncertain?'<span>Часът на товарене или разтоварване е за проверка.</span>':'')+
        actionButton('Приеми предложението','choose-offer',offer.op.id,'chosen')+'</div>':'<p>Няма предложение за същия район и подходяща дата.</p>')+
      (choices.length?'<form id="reg-select-op-form" class="reg-inline-form">'+
        select('Влекач по планирано разтоварване','opId',[['','Избери движение'],...choices.map(op=>[op.id,(op.tractor||'')+' · '+date(op.when)+' · '+op.address+' · '+op.client])],'')+
        '<button type="submit" class="reg-btn">Задай товар</button></form>':'');
  }

  function resourceDetails() {
    const [type,id] = details.id.split('|');
    const list = resourceRows(type);
    const row = list.find(item=>item.id===id);
    const source = row || {};
    return dialogHead(row?row.label:({truck:'Добави влекач',driver:'Добави шофьор',trailer:'Добави ремарке'})[type])+
      (row?.demo?'<div class="reg-dmeta">'+demoMark()+'</div>':'')+
      (row?.fit?resourceFit(row.fit):'')+
      '<form id="reg-resource-form" class="reg-form"><div class="reg-form-grid">'+
      (row?'':input(type==='driver'?'Име':'Регистрационен номер','label','','text','required maxlength="100"'))+
      select('Статус','status',P.groupStates[type].map(key=>[key,P.stateLabels[key][0]]),source.status||'unknown')+
      input('Местоположение','location',source.location,'text','maxlength="120"')+
      input('Дата на наличност','etaDate',M.datePart(source.eta),'date')+
      input('Час на наличност','etaTime',M.time(source.eta),'time')+
      (type==='driver'?select('ADR правоспособност','adr',[['unknown','За проверка'],['yes','Потвърден ADR'],['no','Без ADR']],source.adr||'unknown'):'')+
      (type==='truck'?select('Планиран по износ','exportPlan',[['unknown','За проверка'],['planned','Да'],['unplanned','Не']],source.exportPlan||'unknown')+
       input('Дата по износ','exportDate',M.datePart(source.exportDate),'date'):'')+
      '</div><button type="submit" class="reg-btn chosen">Запази ресурс</button></form>';
  }

  function dialogMarkup() {
    if (details.kind==='scenarios') return dialogHead('Демо сценарии')+
      '<div class="reg-scenario-list">'+Object.values(planning.scenarios).map(s=>actionButton(esc(s.client)+pill(M.stateText[M.state(s)],'muted'),'scenario',s.id)).join('')+'</div>';
    if (details.kind==='technical') return dialogHead('Техническо задание · v1.22')+'<div class="v21-spec">'+CEE_SPEC.map(x=>x.type==='table'?'<table><thead><tr>'+x.rows[0].map(c=>'<th scope="col">'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+x.rows.slice(1).map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':x.type==='h1'?'<h2>'+esc(x.text)+'</h2>':x.type==='h2'?'<h3>'+esc(x.text)+'</h3>':'<p>'+esc(x.text)+'</p>').join('')+'</div>';
    if (details.kind==='intermediate-route') return intermediateRouteDialog();
    if (details.kind==='intermediate-new') return intermediateNewDialog();
    if (details.kind==='cancel-ready') return dialogHead('Отмяна на готовност')+'<form id="v21-unconfirm-form" class="reg-form">'+input('Причина за отмяната','reason','','text','required maxlength="200"')+'<button type="submit" class="reg-btn">Запиши отмяната</button></form>';
    if (details.kind==='resource') return resourceDetails();
    if (details.kind==='order') return orderDetails();
    if (details.kind==='manual') {
      const op = planning.byId.get(details.id);
      return dialogHead('Нов обратен товар')+'<form id="reg-manual-order-form" class="reg-form"><div class="reg-form-grid">'+
        input('Клиент / поръчка','client','','text','required maxlength="140"')+
        input('Референция','ref','','text','maxlength="80"')+
        input('Товарен адрес ('+op.country+')','origin','','text','required maxlength="180"')+
        input('Разтоварен адрес','destination','','text','required maxlength="180"')+
        input('Дата и час на товарене','when','','datetime-local','required min="'+M.datePart(op.when)+(M.time(op.when)?'T'+M.time(op.when):'T00:00')+'"')+
        '</div><div class="reg-dialog-actions"><button type="submit" class="reg-btn chosen">Запази и задай товар</button>'+actionButton('Назад','open',op.id)+'</div></form>';
    }
    return operationDetails();
  }

  function open(kind,id='',extra='') {
    details = {kind,id,extra};
    const dialog = $('reg-dialog');
    dialog.classList.toggle('v21-wide',kind==='technical');
    dialog.innerHTML = dialogMarkup();
    const arrival = dialog.querySelector('#reg-arrival-form');
    if (arrival) setArrivalFields(arrival);
    if (!dialog.open) dialog.showModal();
  }

  function error(message) {
    const alert = $('reg-dialog-error');
    if (!alert) return;
    alert.hidden = false;
    alert.textContent = message;
  }

  async function mutate(change,message,next={...details}) {
    const dialog = $('reg-dialog');
    if (dialog.dataset.saving) return;
    dialog.dataset.saving = '1';
    try {
      const issue = await P.update(data=>change(data,P.context(data)));
      if (issue) { error(issue); return; }
      live = message;
      refresh();
      if (dialog.isConnected && dialog.open && details && next.kind) {
        open(next.kind,next.id,next.extra);
        dialog.querySelector('[data-reg="close"]')?.focus({preventScroll:true});
      }
    } catch (failure) {
      console.error(failure);
      error('Промяната не беше записана. Опитай отново.');
    } finally {
      delete dialog.dataset.saving;
    }
  }

  function assign(opId,orderId) {
    return mutate((data,ctx)=>{
      const op = ctx.byId.get(opId), order = ctx.stock.get(orderId);
      const issue = P.assignmentIssue(op,order,ctx);
      if (issue) return issue;
      if (data.returnPlans?.[opId]?.orderId!==orderId) delete data.returnPlans[opId];
      data.assignments[opId] = {orderId,loaded:false};
      P.event(data,'return-assigned',opId,{orderId});
      return '';
    },'Обратният товар е зададен.',{kind:'open',id:opId});
  }

  function changeAssignment(cmd,opId) {
    return mutate((data,ctx)=>{
      const saved = ctx.assigned.get(opId);
      if (!saved || saved.linked) return 'Поръчката вече е променена.';
      if (data.intermediates?.[opId]&&cmd==='unassign') return 'Първо освободи предестинацията.';
      if (cmd==='unassign') {
        if (saved.loaded) return 'Върни товара в планирани, преди да освободиш поръчката.';
        delete data.assignments[opId];
        delete data.returnPlans[opId];
      } else {
        data.assignments[opId].loaded = cmd==='loaded';
      }
      P.event(data,'return-'+cmd,opId,{orderId:saved.order.id});
      return '';
    },({loaded:'Обратният товар е отбелязан като натоварен.',unassign:'Поръчката е върната при свободните товари.',
      'unload-return':'Обратният товар е върнат в планирани.'})[cmd]);
  }

  function saveArrival(form) {
    const status = form.get('status'), hub = form.get('hub'), supplied = form.get('km');
    const km = supplied==='' || supplied===null ? null : Number(supplied);
    const eta = form.get('eta') || '';
    if (!['unknown','incoming','arrived'].includes(status) || (status!=='unknown'&&!P.hubs[hub])) {
      error('Избери пункт – база Божурище или паркинг Метро.');
      return;
    }
    if (status==='incoming' && ((km!==null&&(!Number.isFinite(km)||km<0)) || (eta&&!M.datePart(eta)))) {
      error('Провери оставащите километри и ETA.');
      return;
    }
    const id = activeCourse();
    return mutate((data,ctx)=>{
      const op = ctx.byId.get(id);
      if (P.arrival(op,data,ctx.scenarios)?.state==='done') return 'Движението вече е потеглило или приключило.';
      if (data.movements[id]?.confirmedAt) return 'Отмени потвърждението, за да промениш пристигането.';
      const previous=data.movements[id]?.arrival;
      if (status!=='arrived'||previous?.hub!==hub) {if(data.movements[id]) delete data.movements[id].handover;}
      data.movements[id] = {...data.movements[id],arrival:{state:status,hub:status==='unknown'?'':hub,
        eta:status==='incoming'?eta:'',km:status==='incoming'?km:null,updatedAt:new Date().toISOString()}};
      const scenario = ctx.scenarios[op.scenarioId];
      if (scenario?.mode==='VIA') {
        if (!scenario.loaded && status!=='unknown') return 'Потвърди товаренето в демо събитията, преди да зададеш пристигане.';
        data.scenarios[scenario.id] = {...scenario,hub:P.hubs[hub]?hub:scenario.hub,gate:status==='arrived',
          heading:status!=='unknown',arrival:eta||scenario.arrival,km,
          ...(status==='arrived'?{}:{accepted:false,released:false,closed:false,assigned:false})};
      }
      return '';
    },'Статусът на пристигане е записан.',{...details,extra:'arrival'});
  }

  function setConfirmation(id,confirmed,reason='') {
    return mutate((data,ctx)=>{
      if (confirmed) {
        const op = ctx.byId.get(id);
        const issue = P.confirmIssue(op,data,ctx.scenarios);
        if (issue) return issue;
        const scenario = ctx.scenarios[op.scenarioId];
        if (scenario && M.state(scenario)==='READY') data.scenarios[scenario.id] = M.transition(scenario,'assign');
      }
      if (!confirmed&&!reason.trim()) return 'Напиши причина за отмяната.';
      const active=ctx.byId.get(id);
      if (!confirmed&&['UNLOADED','DELIVERED','RUNNING'].includes(active?.state)) return 'Движението вече е тръгнало; нужна е корекция на събитие.';
      data.movements[id] = {...data.movements[id]};
      P.event(data,confirmed?'ready-confirmed':'ready-cancelled',id,{reason});
      if (confirmed) data.movements[id].confirmedAt = new Date().toISOString();
      else {delete data.movements[id].confirmedAt;const s=ctx.scenarios[active?.scenarioId];if (s&&!s.departed) data.scenarios[s.id]={...s,assigned:false};}
      return '';
    },confirmed?'Потвърдено от диспонент. Готово за тръгване.':'Потвърждението е отменено.',{kind:'open',id});
  }

  function demoStep(cmd,value) {
    const op = planning.byId.get(details.id);
    return mutate((data,ctx)=>{
      const scenario = ctx.scenarios[op?.scenarioId];
      const next = scenario && (cmd==='reset' ? M.scenario(scenario.id) : M.transition(scenario,value));
      if (!next) return 'Операцията не може да се приложи в текущия статус.';
      const unloadId = scenario.id+':u';
      if (cmd==='step' && value==='depart' && scenario.mode==='VIA' && !data.movements[unloadId]?.confirmedAt)
        return 'Диспонентът трябва да потвърди композицията за тръгване.';
      data.scenarios[scenario.id] = next;
      if (cmd==='reset') delete data.movements[unloadId];
      else if (data.movements[unloadId]?.arrival && (value==='gate' || value==='heading' || value==='load')) delete data.movements[unloadId].arrival;
      return '';
    },'Демо събитието е записано.');
  }

  function saveManualOrder(form) {
    const opId = details.id;
    const client = String(form.get('client')||'').trim(), origin = String(form.get('origin')||'').trim();
    const destination = String(form.get('destination')||'').trim(), when = String(form.get('when')||'');
    const ref = String(form.get('ref')||'').trim();
    if (!client || !origin || !destination || !M.datePart(when)) {
      error('Попълни клиент, адресите и датата на товаренето.');
      return;
    }
    const country = M.addressCountry(origin);
    const movement = planning.byId.get(opId);
    if (!movement || country!==movement.country) {
      error('Посочи товарен адрес в '+(countries[movement?.country]||'държавата на разтоварване')+'.');
      return;
    }
    return mutate((data,ctx)=>{
      const op = ctx.byId.get(opId);
      const order = {id:'manual-'+(crypto.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)),
        client,origin,destination,country,when,ref,demo:Boolean(op?.scenario),loaded:false};
      const issue = P.assignmentIssue(op,order,ctx);
      if (issue) return issue;
      const duplicate = [...ctx.stock.values()].find(existing=>existing.demo===order.demo&&
        (ref ? existing.ref && existing.ref.toLowerCase()===ref.toLowerCase()
          : [existing.client,existing.origin,existing.destination,existing.when].join('|').toLowerCase()===[client,origin,destination,when].join('|').toLowerCase()));
      if (duplicate) return 'Тази поръчка вече е въведена. Избери я от свободните поръчки.';
      data.manualOrders[order.id] = order;
      data.assignments[opId] = {orderId:order.id,loaded:false};
      return '';
    },'Обратният товар е добавен.',{kind:'open',id:opId});
  }

  function saveResource(form) {
    const [type,existingId] = details.id.split('|');
    const status = form.get('status'), location = String(form.get('location')||'').trim();
    const adr=type==='driver'?String(form.get('adr')||'unknown'):undefined;
    const etaDate = form.get('etaDate')||'', etaTime = form.get('etaTime')||'';
    const eta = etaDate ? etaDate+(etaTime?'T'+etaTime:'') : '';
    const exportPlan = form.get('exportPlan')||'unknown', exportDate = form.get('exportDate')||'';
    if (!P.groupStates[type]?.includes(status) || (etaTime&&!etaDate) || (etaDate&&!M.validDate(etaDate)) || (exportDate&&!M.validDate(exportDate))) {
      error('Провери статуса и въведените дати.');
      return;
    }
    const existing = existingId ? P.fleet(type,planning).find(row=>row.id===existingId) : null;
    const label = existing?.label || String(form.get('label')||'').trim();
    const code = P.identity(type,label);
    if (!code) { error('Въведи име или регистрационен номер.'); return; }
    const id = existingId || type+'-'+code;
    return mutate((data,ctx)=>{
      const matching = P.fleet(type,ctx).find(row=>P.identity(type,row.label)===code);
      if (!existingId && (matching || data.resources[id])) return 'Този ресурс вече съществува. Отвори го от списъка.';
      data.resources[id] = {adr,id,type,label,status,location,eta,exportPlan,exportDate:exportPlan==='planned'?exportDate:'',
        demo:Boolean(existing?.demo),source:existing?.source||''};
      return '';
    },'Ресурсът е записан.',{kind:'resource',id:type+'|'+id});
  }

  // v1.22: retain the calendar layout; route planning lives in course details.
  function predestinationBadge(op) {
    const selected=planning.assigned.get(op.id),plan=P.returnPlan(op,planning);
    if (!selected||!P.europeReturn(op,selected.order)) return '';
    const link=planning.data.intermediates?.[op.id];
    if (link) {
      const checked=P.evaluateIntermediate(op,planning.stock.get(link.orderId),planning,true);
      const changed=checked.status!=='suitable';
      return '<span class="v21-km '+(changed?'warning':'ok')+'" title="'+esc(changed?checked.issues.join(' '):'Двата празни участъка; спестяване спрямо директния преход')+'">'+
        icon(changed?'alert':'turn')+esc(changed?'Предестинация · провери':link.result.emptyKm+' км празни · −'+link.result.savedKm+' км')+'</span>';
    }
    if (!plan) return '<span class="v21-km muted">'+icon('pin')+'Празен пробег · за изчисляване</span>';
    if (Number(plan.directKm)<=Number(plan.thresholdKm)) return '<span class="v21-km">'+icon('pin')+esc(plan.directKm)+' км празни</span>';
    const choice=P.intermediateOptions(op,planning);
    return '<span class="v21-km warning">'+icon('alert')+esc(plan.directKm)+' км празни · '+(choice.suitable.length?'предестинация':choice.pending.length?'провери маршрут':'търси предестинация')+'</span>';
  }
  function qualificationIcons(op) {
    const record={...(D.records[op.recordId]||op),...(op.orderVersion?{adrCargo:op.adrCargo,notification:op.notification}:{})};
    const profile=Object.values(planning.data.resources).find(r=>r.type==='driver'&&P.identity('driver',r.label)===P.identity('driver',op.driver));
    const cargo=record.adrCargo,driver=profile?.adr||record.adrDriver;
    const notice=record.notification===true||op.locked===true||record.flags?.some(x=>/нотиф|notification/i.test(String(x)));
    const label=(title,text,cls='')=>'<span class="v21-qualification '+cls+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+text+'</span>';
    return '<span class="v21-qualifications">'+
      label('Товар ADR: '+(cargo==='yes'?'да':cargo==='no'?'не':'няма данни'),'◇'+(cargo==='yes'?'!':cargo==='no'?'–':'?'),cargo==='yes'?'adr':'')+
      label('Водач ADR: '+(driver==='yes'?'да':driver==='no'?'не':'няма данни'),'♙'+(driver==='yes'?'✓':driver==='no'?'–':'?'),driver==='yes'?'driver':'')+
      (notice?label('Нотификация · заключен състав','▣','notice'):'')+'</span>';
  }
  const metric=(label,value)=>'<div class="v21-metric"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
  const checkbox=(name,label,checked=false)=>'<label class="v21-check"><input type="checkbox" name="'+name+'" '+(checked?'checked':'')+'>'+esc(label)+'</label>';
  const numberInput=(label,name,value='',step='1')=>input(label,name,value,'number','min="0" max="1000000" step="'+step+'" required');
  const auditLabels={'return-plan':'Маршрут и условия','intermediate-reserved':'Зачислена предестинация','intermediate-cancelled':'Освободена предестинация','handover':'Прием в пункт','ready-confirmed':'Потвърдена готовност','ready-cancelled':'Отменена готовност','return-assigned':'Зададен обратен товар','return-loaded':'Натоварен обратен товар','return-unassign':'Освободен обратен товар','return-unload-return':'Върнат в планирани','candidate-excluded':'Изключен кандидат','intermediate-route':'Проверен междинен маршрут','spot-offer':'Въведена оферта','internal-order':'Вътрешна поръчка','spot-search-prepared':'Подготвено спот търсене'};
  function predestinationSection(op) {
    const chosen=planning.assigned.get(op.id);
    if (!chosen||!P.europeReturn(op,chosen.order)) return '';
    const plan=P.returnPlan(op,planning),link=planning.data.intermediates?.[op.id];
    const scan=P.intermediateOptions(op,planning);
    const possible=plan&&Number(plan.directKm)>Number(plan.thresholdKm);
    const editDisabled=link||chosen.loaded;
    const directETA=plan?PREDESTINATION.iso(PREDESTINATION.stamp(plan.releaseAt)+(Number(plan.directDriveMin||0)+Number(plan.directRestMin||0))*60000):'';
    const directLate=plan&&directETA>plan.mainLoadUntil;
    const actorLog=(planning.data.audit||[]).filter(x=>x.opId===op.id).slice(-7).reverse();
    return '<section class="v21-predestination"><h3>'+icon('turn')+'Предестинация преди обратния товар за Гърция</h3>'+
      '<p>Първо свободен вътрешен курс от планера. Борса се проверява след изчерпване на подходящите вътрешни поръчки.</p>'+
      (plan?'<div class="v21-metrics">'+metric('Директно празни',plan.directKm+' км')+metric('Праг',plan.thresholdKm+' км')+metric('Директно ETA',date(directETA))+'</div>':'')+
      (directLate?'<p class="v21-warning">'+icon('alert')+'Директният преход също не достига основния товарен прозорец.</p>':'')+
      '<details class="reg-edit-arrival" '+(!plan?'open':'')+'><summary>'+icon('pin')+'Маршрут, времеви прозорци и цени'+(plan?' · '+esc(plan.source):'')+'</summary>'+
      '<form id="v21-plan-form" class="reg-form"><fieldset '+(editDisabled?'disabled':'')+'><div class="reg-form-grid">'+
      input('Освобождаване след разтоварване','releaseAt',plan?.releaseAt||(M.time(op.when)?op.when:''),'datetime-local','required')+
      input('Основно товарене · начало','mainLoadFrom',plan?.mainLoadFrom||chosen.order.when,'datetime-local','required')+
      input('Основно товарене · краен час','mainLoadUntil',plan?.mainLoadUntil||chosen.order.loadUntil||'','datetime-local','required')+
      numberInput('Директен празен пробег (км)','directKm',plan?.directKm??'','0.1')+
      numberInput('Праг за предестинация (км)','thresholdKm',plan?.thresholdKm??150,'0.1')+
      numberInput('Директно управление (мин)','directDriveMin',plan?.directDriveMin??'')+
      numberInput('Почивки при директен преход (мин)','directRestMin',plan?.directRestMin??'')+
      numberInput('Достъпно управление за целия преход (мин)','drivingBudgetMin',plan?.drivingBudgetMin??'')+
      numberInput('Капацитет за междинния товар (кг)','capacityKg',plan?.capacityKg??'')+
      select('Водач · ADR','driverAdr',[['unknown','Няма потвърждение'],['yes','Потвърден ADR'],['no','Без ADR']],plan?.driverAdr||'unknown')+
      input('Източник на маршрут и времена','source',plan?.source||'','text','required maxlength="160" placeholder="Маршрутизатор / ръчна проверка"')+
      select('Валута за спот търсене','currency',[['EUR','EUR'],['BGN','BGN'],['RON','RON']],plan?.priceFilter?.currency||'EUR')+
      numberInput('Минимална обща цена','minTotal',plan?.priceFilter?.minTotal??0,'0.01')+
      numberInput('Минимална цена / платен км','minPerKm',plan?.priceFilter?.minPerKm??0,'0.01')+
      '</div>'+checkbox('mainVerified','Потвърдих основната поръчка и нейния товарен прозорец',plan?.mainVerified)+
      checkbox('timesVerified','Проверих наличното управление и задължителните почивки за този интервал',plan?.timesVerified)+
      checkbox('compositionVerified','Съставът е проверен и ще се запази при нотификация',plan?.compositionVerified)+
      '<p class="v21-note">Офлайн проверка на въведените времена. Няма свързан тахограф или маршрутизатор; полетата не заменят оперативното потвърждение.</p>'+
      '<button type="submit" class="reg-btn chosen">Запази и пресметни</button></fieldset></form></details>'+
      (link?intermediateSelection(op,link):plan&&possible?'<div class="v21-priority"><b>1 · Свободни вътрешни поръчки в планера</b>'+actionButton('+ Вътрешна поръчка','intermediate-new',op.id)+'</div>'+
        (scan.internal.length?scan.internal.map(x=>intermediateCandidate(op,x)).join(''):'<p>Няма подходяща предестинация от въведените поръчки.</p>')+
        (scan.pending.length?'<p class="v21-warning">'+icon('alert')+'Има непроверени маршрути. Уточни ги или запиши причина за изключване преди търсене в борса.</p>':'')+
        (scan.canSearch?spotSection(op,plan,scan):scan.suitable.length?'<p class="v21-note">Има подходяща вътрешна поръчка. Търсенето в борси остава след нея.</p>':''):
        plan?'<p class="v21-note">Директният празен пробег е до прага; не се изисква предестинация.</p>':'')+
      (actorLog.length?'<details class="reg-edit-arrival"><summary>История на промените</summary><ol class="v21-history">'+actorLog.map(item=>'<li><b>'+esc(auditLabels[item.type]||'Промяна по курса')+'</b> · '+esc(new Intl.DateTimeFormat('bg-BG',{timeZone:'Europe/Sofia',dateStyle:'short',timeStyle:'short'}).format(new Date(item.at)))+'<small>'+esc(item.actor)+' · '+esc(item.detail?.reason||item.detail?.orderId||item.detail?.hub||'Проверени данни')+'</small></li>').join('')+'</ol></details>':'')+'</section>';
  }
  function intermediateCandidate(op,item) {
    const {order,result}=item;
    return '<article class="v21-candidate '+result.status+'"><div class="v21-candidate-head"><strong>'+esc(order.client)+'</strong>'+pill(result.status==='suitable'?'Подходяща':result.status==='check'?'За проверка':'Не е подходяща',result.status==='suitable'?'green':result.status==='check'?'amber':'muted')+'</div>'+
      '<p>'+esc(order.origin)+' → '+esc(order.destination)+'</p><small>'+esc(order.ref||order.id)+' · '+date(order.when)+' – '+date(order.loadUntil)+'</small>'+
      (order.spot?'<p>'+esc(order.price)+' '+esc(order.currency)+' · '+esc(order.sourceName)+' · '+esc(order.externalId)+'</p>':'')+
      (result.emptyKm!==undefined&&result.emptyKm!==null?'<div class="v21-metrics">'+metric('Празни с курса',result.emptyKm+' км')+metric('Спестени',result.savedKm+' км')+metric('ETA основен товар',date(result.arriveMain))+'</div>':'')+
      (result.issues.length?'<p class="v21-note">'+esc(result.issues.join(' '))+'</p>':'')+
      '<div class="reg-dialog-actions">'+(result.status==='suitable'?actionButton('Избери предестинация','intermediate-select',op.id+'|'+order.id,'chosen'):'')+
      actionButton('Маршрут и проверка','intermediate-route',op.id+'|'+order.id)+'</div></article>';
  }
  function intermediateSelection(op,link) {
    const order=planning.stock.get(link.orderId),result=P.evaluateIntermediate(op,order,planning,true);
    return '<div class="v21-selected"><b>'+icon('check')+'Зачислена предестинация</b><p>'+esc(order?.client||link.orderId)+' · '+esc(order?.origin||'')+' → '+esc(order?.destination||'')+'</p>'+
      '<div class="v21-metrics">'+metric('Директно празни',link.result.directKm+' км')+metric('С предестинация',link.result.emptyKm+' км')+metric('Спестяване',link.result.savedKm+' км')+'</div>'+
      '<p>Основен обратен товар: '+esc(planning.assigned.get(op.id)?.order.client||'—')+' · ETA '+date(link.result.arriveMain)+'</p>'+
      (result.status!=='suitable'?'<p class="v21-warning">'+icon('alert')+'Промяна в наличността: '+esc(result.issues.join(' '))+'</p>':'')+
      '<form id="v21-cancel-form" class="reg-form">'+input('Причина за освобождаване','reason','','text','required maxlength="200"')+'<button type="submit" class="reg-btn">Освободи предестинацията</button></form></div>';
  }
  function spotSection(op,plan,scan) {
    const request=planning.data.returnPlans?.[op.id]?.lastRequest;
    return '<div class="v21-spot"><div class="v21-priority"><b>2 · Няма подходяща предестинация · товарни борси</b>'+actionButton('Подготви спот търсене','spot-request',op.id)+'</div>'+
      '<p>Минимум '+esc(plan.priceFilter.minTotal)+' '+esc(plan.priceFilter.currency)+' и '+esc(plan.priceFilter.minPerKm)+' / платен км.</p>'+
      '<p class="v21-note">Няма свързана борса. Подготвя се заявка с маршрут, часове и ценови условия; не се изпраща и не се прави резервация.</p>'+
      (request?'<div class="v21-request"><b>Подготвено търсене</b><p>'+esc(op.address)+' → '+esc(planning.assigned.get(op.id).order.origin)+'</p><small>Чака свързване с борса · '+esc(request.id)+'</small>'+actionButton('Изтегли заявката · JSON','spot-export',op.id)+'</div>':'')+
      actionButton('+ Въведи оферта от борса','spot-new',op.id)+(scan.spot.length?scan.spot.map(x=>intermediateCandidate(op,x)).join(''):'<p>Няма въведени оферти.</p>')+'</div>';
  }
  function intermediateRouteDialog() {
    const op=planning.byId.get(details.id),order=planning.stock.get(details.extra),plan=P.returnPlan(op,planning);
    if (!op||!order||!plan) return dialogHead('Маршрутът вече не е наличен');
    const route=plan.routes?.[order.id]||{};
    return dialogHead('Междинен маршрут · '+order.client)+'<p>'+esc(op.address)+' → '+esc(order.origin)+' → '+esc(order.destination)+' → '+esc(planning.assigned.get(op.id)?.order.origin)+'</p>'+
      '<form id="v21-route-form" class="reg-form"><div class="reg-form-grid">'+
      numberInput('До междинното товарене · км','toLoadKm',route.toLoadKm??'','0.1')+numberInput('До междинното товарене · управление мин','toLoadMin',route.toLoadMin??'')+
      numberInput('Междинен натоварен участък · км','loadedKm',route.loadedKm??'','0.1')+numberInput('Натоварен участък · управление мин','loadedMin',route.loadedMin??'')+
      numberInput('До основното товарене · км','toMainKm',route.toMainKm??'','0.1')+numberInput('До основното товарене · управление мин','toMainMin',route.toMainMin??'')+
      numberInput('Почивка преди първи участък · мин','restBeforeLoadMin',route.restBeforeLoadMin??'')+
      numberInput('Почивка преди натоварения участък · мин','restBeforeLoadedMin',route.restBeforeLoadedMin??'')+
      numberInput('Почивка преди последния участък · мин','restBeforeMainMin',route.restBeforeMainMin??'')+
      input('Източник / версия на маршрута','source',route.source||'','text','required maxlength="160"')+'</div>'+
      '<button type="submit" class="reg-btn chosen">Запази маршрут и провери</button></form>'+
      '<form id="v21-exclude-form" class="reg-form v21-exclude">'+input('Или изключи тази поръчка с причина','reason',route.excluded||'','text','required maxlength="200"')+
      '<button type="submit" class="reg-btn">Изключи от предложенията</button></form>'+actionButton('Назад към курса','open',op.id);
  }
  function intermediateNewDialog() {
    const op=planning.byId.get(details.id),spot=details.extra==='spot';
    return dialogHead(spot?'Оферта от борса':'Свободна вътрешна поръчка')+
      '<form id="v21-order-form" class="reg-form"><div class="reg-form-grid">'+
      input('Клиент','client','','text','required maxlength="140"')+input('Референция','ref','','text','required maxlength="80"')+
      input('Товарен адрес · '+op.country,'origin','','text','required maxlength="180"')+input('Разтоварен адрес · '+op.country,'destination','','text','required maxlength="180"')+
      input('Товарене · начало','when','','datetime-local','required')+input('Товарене · краен час','loadUntil','','datetime-local','required')+
      input('Разтоварване · начало','unloadFrom','','datetime-local','required')+input('Разтоварване · краен час','unloadUntil','','datetime-local','required')+
      numberInput('Товарене · обслужване мин','loadServiceMin',60)+numberInput('Разтоварване · обслужване мин','unloadServiceMin',60)+numberInput('Тегло · кг','weightKg','')+
      (spot?numberInput('Обща цена','price','','0.01')+select('Валута','currency',[['EUR','EUR'],['BGN','BGN'],['RON','RON']],P.returnPlan(op,planning)?.priceFilter.currency||'EUR')+
        input('Борса / източник','sourceName','','text','required maxlength="120"')+input('Външен номер на офертата','externalId','','text','required maxlength="100"')+
        input('Валидна до · София','expiresAt','','datetime-local','required'):'')+'</div>'+checkbox('adr','ADR товар')+checkbox('notification','Нотификация · запазва се съставът')+
      '<button type="submit" class="reg-btn chosen">Запази свободна поръчка</button></form>'+actionButton('Назад към курса','open',op.id);
  }
  function handoverForm(op) {
    if (op.role!=='unload'||planning.scenarios[op.scenarioId]||P.arrival(op,planning.data,planning.scenarios)?.state!=='arrived') return '';
    const facts=planning.data.movements[op.id]?.handover||{},locked=planning.data.movements[op.id]?.confirmedAt;
    return '<details class="reg-edit-arrival" '+(!locked?'open':'')+'><summary>'+icon('check')+'Прием и освобождаване в пункт</summary>'+
      '<form id="v21-handover-form" class="reg-form"><fieldset '+(locked?'disabled':'')+'>'+checkbox('accepted','Ремаркето е прието',facts.accepted)+checkbox('released','Освободено е за следващ етап',facts.released)+
      checkbox('closed','Входящият етап е затворен',facts.closed)+input('Източник / служител на пункта','source',facts.source||'','text','required maxlength="160"')+
      '<button type="submit" class="reg-btn">Запази потвържденията</button></fieldset></form></details>';
  }
  function saveV21Plan(form) {
    const fields=['releaseAt','mainLoadFrom','mainLoadUntil','directKm','thresholdKm','directDriveMin','directRestMin','drivingBudgetMin','capacityKg','driverAdr','source'];
    const plan=Object.fromEntries(fields.map(k=>[k,form.get(k)||'']));
    Object.assign(plan,{mainVerified:form.has('mainVerified'),timesVerified:form.has('timesVerified'),compositionVerified:form.has('compositionVerified'),
      priceFilter:{currency:form.get('currency'),minTotal:form.get('minTotal'),minPerKm:form.get('minPerKm')}});
    return mutate((data,ctx)=>P.saveReturnPlan(data,ctx,activeCourse(),plan),'Маршрутът и условията са записани.');
  }
  function saveV21Route(form,excluded=false) {
    const id=details.id,orderId=details.extra;
    return mutate((data,ctx)=>{
      const op=ctx.byId.get(id),plan=P.returnPlan(op,ctx);
      if (!plan||data.intermediates?.[id]) return 'Първо освободи предестинацията или възстанови основния товар.';
      const route={};
      if (excluded) {
        route.excluded=String(form.get('reason')||'').trim();
        if (!route.excluded) return 'Напиши причина за изключването.';
      } else {
        for (const name of ['toLoadKm','toLoadMin','loadedKm','loadedMin','toMainKm','toMainMin','restBeforeLoadMin','restBeforeLoadedMin','restBeforeMainMin']) {
          const value=form.get(name); if (!PREDESTINATION.numeric(value)) return 'Невалидни километри или минути.';
          route[name]=Number(value);
        }
        route.source=String(form.get('source')||'').trim(); if (!route.source) return 'Посочи източника на маршрута.';
      }
      plan.routes||={};plan.routes[orderId]={...route,at:new Date().toISOString()};
      P.event(data,excluded?'candidate-excluded':'intermediate-route',id,{orderId,reason:route.excluded||route.source});
      return '';
    },'Междинният маршрут е проверен.',{kind:'open',id});
  }
  function saveV21Order(form) {
    const id=details.id,spot=details.extra==='spot';
    return mutate((data,ctx)=>{
      const op=ctx.byId.get(id),order={id:'intermediate-'+(crypto.randomUUID?.()||String(Date.now())),internal:true,spot,demo:Boolean(op.scenario),loaded:false};
      for (const k of ['client','ref','origin','destination','when','loadUntil','unloadFrom','unloadUntil']) {order[k]=String(form.get(k)||'').trim();if (!order[k]) return 'Попълни клиента, референцията, адресите и двата часови прозореца.';}
      order.country=M.addressCountry(order.origin);order.destinationCountry=M.addressCountry(order.destination);
      if (order.country!==op.country||order.destinationCountry!==op.country) return 'Междинният курс трябва да е вътрешен за '+op.country+'.';
      for (const k of ['when','loadUntil','unloadFrom','unloadUntil']) if (!Number.isFinite(PREDESTINATION.stamp(order[k]))) return 'Провери датите и часовете.';
      if (order.when>order.loadUntil||order.unloadFrom>order.unloadUntil||order.when>order.unloadUntil) return 'Невалидна последователност на часовите прозорци.';
      for (const k of ['loadServiceMin','unloadServiceMin','weightKg']) {if (!PREDESTINATION.numeric(form.get(k))) return 'Провери теглото и минутите за обслужване.';order[k]=Number(form.get(k));}
      order.adr=form.has('adr');order.notification=form.has('notification');
      if ([...ctx.stock.values()].some(o=>Boolean(o.demo)===order.demo&&String(o.ref||'').toLowerCase()===order.ref.toLowerCase())) return 'Тази референция вече съществува.';
      if (spot) {
        if (!P.intermediateOptions(op,ctx).canSearch) return 'Първо провери подходящите вътрешни поръчки.';
        for (const k of ['price','currency','sourceName','externalId','expiresAt']) {order[k]=String(form.get(k)||'').trim();if (!order[k]) return 'Попълни цената, източника и валидността на офертата.';}
        if (!PREDESTINATION.numeric(order.price)||!Number.isFinite(PREDESTINATION.stamp(order.expiresAt))) return 'Провери цената и срока на валидност.';
        if ([...ctx.stock.values()].some(o=>o.spot&&o.sourceName===order.sourceName&&o.externalId===order.externalId)) return 'Офертата вече е въведена.';
      }
      data.manualOrders[order.id]=order;P.event(data,spot?'spot-offer':'internal-order',id,{orderId:order.id});
      return '';
    },'Свободната поръчка е добавена. Въведи маршрут за проверка.',{kind:'open',id});
  }
  function prepareSpot(id) {
    return mutate((data,ctx)=>{
      const op=ctx.byId.get(id),plan=P.returnPlan(op,ctx);
      if (!plan||!P.intermediateOptions(op,ctx).canSearch) return 'Има подходяща или непроверена вътрешна поръчка.';
      plan.lastRequest={id:'SPOT-'+(crypto.randomUUID?.()||String(Date.now())),version:1,status:'prepared-not-sent',opId:id,returnOrderId:ctx.assigned.get(id).order.id,
        origin:op.address,mainLoadingAddress:ctx.assigned.get(id).order.origin,releaseAt:plan.releaseAt,mainLoadFrom:plan.mainLoadFrom,mainLoadUntil:plan.mainLoadUntil,
        thresholdKm:plan.thresholdKm,priceFilter:plan.priceFilter,capacityKg:plan.capacityKg,driverAdr:plan.driverAdr,composition:{tractor:op.tractor,trailer:op.trailer,driver:op.driver},
        timeZone:'Europe/Sofia',createdAt:new Date().toISOString()};
      P.event(data,'spot-search-prepared',id,{orderId:plan.orderId}); return '';
    },'Заявката е подготвена. Няма свързана товарна борса.');
  }
  function v21Command(cmd,value) {
    if (cmd==='intermediate-demo') open('open','demo-predestination:u');
    else if (cmd==='spot-demo') open('open','demo-spot:u');
    else if (cmd==='technical') open('technical');
    else if (cmd==='intermediate-route') {const [id,orderId]=value.split('|');open('intermediate-route',id,orderId);}
    else if (cmd==='intermediate-new'||cmd==='spot-new') open('intermediate-new',value,cmd==='spot-new'?'spot':'internal');
    else if (cmd==='intermediate-select') {const [id,orderId]=value.split('|');mutate((data,ctx)=>P.reserveIntermediate(data,ctx,id,orderId),'Предестинацията е зачислена.',{kind:'open',id});}
    else if (cmd==='spot-request') prepareSpot(value);
    else if (cmd==='spot-export') {
      const request=P.returnPlan(planning.byId.get(value),planning)?.lastRequest;if (!request) return true;
      const url=URL.createObjectURL(new Blob([JSON.stringify(request,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='CEE_spot_request.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } else return false;
    return true;
  }
  function v21Submit(id,form) {
    if (id==='v21-plan-form') saveV21Plan(form);
    else if (id==='v21-route-form'||id==='v21-exclude-form') saveV21Route(form,id==='v21-exclude-form');
    else if (id==='v21-order-form') saveV21Order(form);
    else if (id==='v21-cancel-form') mutate((data,ctx)=>P.cancelIntermediate(data,ctx,activeCourse(),String(form.get('reason')||'')),'Предестинацията е освободена.');
    else if (id==='v21-handover-form') mutate((data,ctx)=>P.saveHandover(data,ctx,activeCourse(),{accepted:form.has('accepted'),released:form.has('released'),closed:form.has('closed'),source:String(form.get('source')||'')}),'Потвържденията от пункта са записани.');
    else return false;
    return true;
  }

  function chooseCountry(country) {
    if (!Object.hasOwn(countries,country)) return;
    opts.country = country;
    $('reg-country').value = country;
    $('sheet').querySelectorAll('[data-reg="country"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.value===country)));
    refresh();
    url();
  }

  function chooseDay(value) {
    if (value && (!M.validDate(value)||value<opts.from||value>opts.to)) return;
    if (opts.layout==='day'&&!value) return;
    if (opts.layout==='day'&&value===opts.day) return;
    opts.day = opts.layout==='week'&&value===opts.day ? '' : value;
    includeUnavailable = false;
    live = opts.day ? displayReturnTitle()+' и ресурси за '+activeLabel()+'.' : displayReturnTitle()+' и ресурси за целия период.';
    refresh();
    url();
  }

  function activeCourse() {
    return planning.byId.get(details?.id)?.linkedCourse||details?.id;
  }

  function command(cmd,value) {
    if(cmd==='registry-new'){ordersUI.go();ordersUI.open('order-form');return;}
    if(cmd==='registered-order'){ordersUI.go(value);return;}
    if (v21Command(cmd,value)) return;
    if (cmd==='country') chooseCountry(value);
    else if (cmd==='day'||cmd==='clear-day') chooseDay(cmd==='day'?value:'');
    else if (cmd==='layout'&&['week','day'].includes(value)&&opts.layout!==value) {
      opts.layout = value;
      ensureActiveDay();
      if (value==='day') returnPanelOpen = true;
      render();
      url();
    } else if (cmd==='return-country'&&Object.hasOwn(countries,value)) {
      returnCountry = value;
      $('reg-body').querySelector('.reg-order-grid')?.scrollTo(0,0);
      refresh();
    } else if (cmd==='general-resource'&&area()==='general'&&resourceTypes.includes(value)) {
      const selected=opts.resourcePanels;
      if (!opts.multipleResources) opts.resourcePanels=[value];
      else if (!selected.includes(value)) opts.resourcePanels=resourceTypes.filter(type=>selected.includes(type)||type===value);
      else if (selected.length>1) opts.resourcePanels=selected.filter(type=>type!==value);
      if (!opts.resourcePanels.includes(opts.compactResource)) opts.compactResource=opts.resourcePanels[0];
      refresh();
      url();
    } else if (cmd==='general-columns'&&area()==='general') {
      opts.multipleResources=!opts.multipleResources;
      opts.resourcePanels=opts.multipleResources?[...resourceTypes]:[opts.compactResource];
      refresh();
      url();
    } else if (cmd==='period') {
      opts.period = value;
      opts.custom = value==='custom';
      if (value==='month') { opts.from='2026-11-01'; opts.to=periods.month; }
      if (['1','2','3'].includes(value)) { opts.from=M.START; opts.to=periods[value]; }
      ensureActiveDay();
      render();
      url();
    } else if (cmd==='empty') {
      opts.empty = !opts.empty;
      render();
      url();
    } else if (cmd==='side' || cmd==='resourceType') {
      if (cmd==='side') sideTab = value;
      else resourceType = value;
      resourceFilter = '';
      refresh();
    } else if (cmd==='resource-unavailable') {
      includeUnavailable = !includeUnavailable;
      refresh();
    } else if (cmd==='resource') open('resource',value);
    else if (cmd==='open' || cmd==='order' || cmd==='scenarios') open(cmd,value);
    else if (cmd==='scenario') {
      const op = planning.byId.get(value+':u') || planning.byId.get(value+':e');
      if (op) open('open',op.id);
    } else if (cmd==='close') $('reg-dialog').close();
    else if (cmd==='confirm') setConfirmation(value,true);
    else if (cmd==='unconfirm') open('cancel-ready',value);
    else if (cmd==='step' || cmd==='reset') demoStep(cmd,value);
    else if (cmd==='manual-order') open('manual',value);
    else if (cmd==='accept') assign(activeCourse(),value);
    else if (cmd==='choose-offer') assign(value,details.id);
    else if (['unassign','loaded','unload-return'].includes(cmd)) changeAssignment(cmd,value);
  }

  document.addEventListener('click',event=>{
    if (event.target.closest('.regional-sheet [data-reg-jump]')) {
      event.preventDefault();
      const panel = $('reg-return-panel');
      panel.open = returnPanelOpen = true;
      panel.querySelector('summary').focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
      return;
    }
    const button = event.target.closest('.regional-sheet button');
    if (!button) return;
    if (button.dataset.regPage) show(Number(button.dataset.regPage));
    else if (button.dataset.regMode && Number(button.dataset.regMode)!==current) show(Number(button.dataset.regMode));
    else if (button.dataset.regRecord) show(5,button.dataset.regRecord);
    else if (button.dataset.reg) command(button.dataset.reg,button.dataset.value);
  });
  document.addEventListener('change',event=>{
    const {id,value} = event.target;
    if (id==='reg-country') chooseCountry(value);
    if (id==='reg-role') { opts.role = value; refresh(); url(); }
    if (id==='reg-direction') { opts.direction = value; refresh(); url(); }
    if (id==='reg-active-date') {
      if (event.target.validity.valid&&value) chooseDay(value);
      else event.target.value = opts.day;
    }
    if (id==='reg-resource-filter') { resourceFilter = value; refresh(); }
    if (event.target.name==='status' && event.target.form?.id==='reg-arrival-form') {
      setArrivalFields(event.target.form);
    }
  });
  document.addEventListener('input',event=>{
    if (event.target.id==='reg-search') { opts.search = event.target.value; refresh(); }
  });
  document.addEventListener('toggle',event=>{
    if (!event.target.isConnected) return;
    if (event.target.id==='reg-return-panel') returnPanelOpen = event.target.open;
    if (event.target.matches?.('.reg-undated')) renderUndated(event.target);
  },true);
  document.addEventListener('submit',event=>{
    const form = event.target;
    if (!form.closest('.regional-sheet')) return;
    const data = new FormData(form);
    event.preventDefault();
    if (v21Submit(form.id,data)) return;
    if (form.id==='v21-unconfirm-form') {setConfirmation(details.id,false,String(data.get('reason')||''));return;}
    if (form.id==='reg-dates') {
      const from = data.get('from'), to = data.get('to');
      if (!M.validDate(from)||!M.validDate(to)||from>to||to>M.addDays(from,41)) {
        $('reg-date-error').textContent = 'Избери период от най-много 42 дни.';
        return;
      }
      Object.assign(opts,{from,to,custom:false,period:'custom'});
      ensureActiveDay();
      render();
      url();
    } else if (form.id==='reg-arrival-form') saveArrival(data);
    else if (form.id==='reg-assign-form' && data.get('orderId')) assign(activeCourse(),data.get('orderId'));
    else if (form.id==='reg-select-op-form' && data.get('opId')) assign(data.get('opId'),details.id);
    else if (form.id==='reg-manual-order-form') saveManualOrder(data);
    else if (form.id==='reg-resource-form') saveResource(data);
  });
  window.addEventListener('storage',event=>{
    if (event.key!==P.key || !isCalendar(view)) return;
    refresh();
  });

  function setArrivalFields(form) {
    const status = form.elements.status.value;
    form.elements.hub.required = status!=='unknown';
    for (const name of ['km','eta']) {
      form.elements[name].disabled = status!=='incoming';
      form.elements[name].closest('label').hidden = status!=='incoming';
    }
  }

  function isCalendar(n) { return Boolean(areaOf(n)); }
  return {go,cleanup,isCalendar};
})();





/* Offline Excel/CSV import plus an optional local PDF/OCR/mail adapter. */
const ORDER_IO = (() => {
  const O=ORDERS;
  const apiRoot=()=>/^https?:$/.test(location.protocol)?location.origin:'';
  async function api(path,options={}) {
    if(!apiRoot())throw Error('За PDF, снимки, VAT и поща стартирай приложения локален помощник и отвори неговия адрес.');
    const response=await fetch(apiRoot()+path,{...options,headers:options.body instanceof FormData?options.headers:{'Content-Type':'application/json',...options.headers}});
    const data=await response.json().catch(()=>({error:'Няма отговор от помощника.'}));
    if(!response.ok||data.error)throw Error(data.error||data.detail||'Грешка при обработката.');return data;
  }
  function csv(text) {
    const first=text.replace(/^\uFEFF/,'').split(/\r?\n/)[0]||'';
    const delimiter=['\t',';',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
    const rows=[];let row=[],cell='',quoted=false;
    text=text.replace(/^\uFEFF/,'');
    for(let i=0;i<text.length;i++){
      const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
      else if(c===delimiter&&!quoted){row.push(cell);cell='';}
      else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}
      else cell+=c;
    }
    if(cell||row.length){row.push(cell);if(row.some(x=>x.trim()))rows.push(row);}
    if(quoted)throw Error('Незатворени кавички в CSV файла.');return rows;
  }
  const xml=text=>{const d=new DOMParser().parseFromString(text,'application/xml');if(d.getElementsByTagName('parsererror').length)throw Error('Невалиден Excel XML.');return d;};
  const tag=(e,name)=>[...e.getElementsByTagNameNS('*',name)];
  async function xlsx(file) {
    const zip=await JSZip.loadAsync(await file.arrayBuffer());
    const workbook=zip.file('xl/workbook.xml'),relations=zip.file('xl/_rels/workbook.xml.rels');
    if(!workbook||!relations)throw Error('Липсва Excel workbook. Използвай XLSX или CSV.');
    const book=xml(await workbook.async('text')),rels=xml(await relations.async('text'));
    const paths=Object.fromEntries(tag(rels,'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
    const shared=zip.file('xl/sharedStrings.xml');const strings=shared?tag(xml(await shared.async('text')),'si').map(si=>tag(si,'t').map(t=>t.textContent).join('')):[];
    const stylesFile=zip.file('xl/styles.xml'),dateStyle=new Set();
    if(stylesFile){const d=xml(await stylesFile.async('text')),formats=Object.fromEntries(tag(d,'numFmt').map(e=>[Number(e.getAttribute('numFmtId')),e.getAttribute('formatCode')]));
      const xfs=tag(d,'cellXfs')[0];if(xfs)tag(xfs,'xf').forEach((e,i)=>{const id=Number(e.getAttribute('numFmtId')),fmt=formats[id]||'';if(id>=14&&id<=22||/[yd]/i.test(fmt.replace(/"[^"]*"/g,'')))dateStyle.add(i);});}
    const is1904=tag(book,'workbookPr')[0]?.getAttribute('date1904')==='1';
    const base=Date.UTC(is1904?1904:1899,is1904?0:11,is1904?1:30);
    const sheets=[];
    for(const sh of tag(book,'sheet')){
      const rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
      let target=paths[rid];if(!target)continue;
      target=target.startsWith('/')?target.slice(1):'xl/'+target;
      const parts=[];for(const p of target.split('/')){if(p==='..')parts.pop();else if(p!=='.')parts.push(p);}target=parts.join('/');
      const entry=zip.file(target);if(!entry)continue;
      const grid=[];
      for(const row of tag(xml(await entry.async('text')),'row')){
        const values=[];
        for(const cell of tag(row,'c')){
          const ref=cell.getAttribute('r')||'A';let col=0;for(const c of ref.replace(/\d/g,''))col=col*26+c.charCodeAt(0)-64;col--;
          const typ=cell.getAttribute('t'),v=tag(cell,'v')[0]?.textContent||'';
          let value=typ==='s'?strings[Number(v)]||'':typ==='inlineStr'?tag(cell,'t').map(t=>t.textContent).join(''):v;
          if(dateStyle.has(Number(cell.getAttribute('s')||0))&&v!==''&&Number.isFinite(Number(v))){const t=new Date(base+Math.round(Number(v)*86400000));value=t.toISOString().slice(0,Number(v)%1?16:10);}
          values[col]=value;
        }
        if(values.some(v=>String(v||'').trim()))grid.push(Array.from({length:values.length},(_,i)=>values[i]??''));
        if(grid.length>5001)throw Error('Импортът е ограничен до 5000 реда на партида.');
      }
      sheets.push({name:sh.getAttribute('name'),grid});
    }
    if(!sheets.length)throw Error('Няма достъпен лист в Excel файла.');return sheets;
  }
  function mapped(grid,kind,mapping=null,headerRow=0) {
    const headers=grid[headerRow]||[],map=mapping||O.mapHeaders(headers,kind);
    const rows=grid.slice(headerRow+1).filter(row=>row.some(v=>String(v||'').trim())).map(row=>Object.fromEntries(Object.entries(map).filter(([,v])=>v).map(([i,key])=>[key,row[Number(i)]??''])));
    return {headers,mapping:map,rows};
  }
  async function read(file,kind) {
    if(file.size>20*1024*1024)throw Error('Максимален размер: 20 MB на файл.');
    const ext=file.name.toLowerCase().split('.').at(-1);
    const digest=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join(''):'';
    if(['csv','tsv','txt'].includes(ext))return {sheets:[{name:file.name,grid:csv(await file.text())}],sourceType:'excel',confidence:1,digest};
    if(ext==='xlsx')return {sheets:await xlsx(file),sourceType:'excel',confidence:1,digest};
    if(ext==='json'){
      const data=JSON.parse(await file.text()),rows=Array.isArray(data)?data:data.rows;
      if(!Array.isArray(rows)||rows.length>5000)throw Error('JSON трябва да съдържа масив rows до 5000 реда.');
      return {rows,sourceType:'file',confidence:.9,digest};
    }
    if(!['pdf','png','jpg','jpeg','webp','tif','tiff','xls'].includes(ext))throw Error('Използвай XLSX, XLS, CSV, PDF или снимка.');
    const form=new FormData();form.append('file',file);form.append('kind',kind);
    const result=await api('/api/ingest',{method:'POST',body:form});return {...result,digest:result.digest||digest};
  }
  function template(kind) {
    const text=kind==='clients'?'name;vat;country;address;email;contact;phone;regular\nПримерен клиент;BG000000000;BG;София, примерен адрес;office@example.test;Лице за контакт;+359 000 000 000;да\n':
      'name;vat;number;reference;cargo;pallets;weightKg;loadAddress;loadAt;unloadAddress;unloadAt;adr;commercialType\nПримерен клиент;BG000000000;DEMO-001;REF-001;Пакетирани стоки;24;18000;GR Солун;2026-11-20T08:00;DE Берлин;2026-11-22T12:00;не;spot\n';
    download('\uFEFF'+text,'CEE_'+kind+'_template.csv','text/csv;charset=utf-8');
  }
  function download(value,name,type='application/json') {const a=document.createElement('a'),url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  return {api,csv,xlsx,mapped,read,template,download};
})();

const ordersUI = (() => {
  const O=ORDERS,P=regionalPlan,I=ORDER_IO,M=REGIONAL,esc=E;
  const labels={in:'Внос',out:'Износ',internal:'Вътрешен',regional:'BG / GR / RO',unknown:'За уточняване',regular:'Регулярна',spot:'Спот',ad_hoc:'Еднократна',free:'Свободна',planned:'Планирана',loaded:'Натоварена',completed:'Изпълнена',draft:'Чернова',review:'За проверка',cancelled:'Отменена'};
  let tab='orders',filter='all',search='',page=0,clientPage=0,dialog=null,draft=null,batch=null,message='',busy=false,mailStatus=null;
  const state=()=>P.read(),module=()=>O.ensure(state());
  const date=s=>M.datePart(s)?M.displayDate(s):'—';
  const stamp=s=>s?new Intl.DateTimeFormat('bg-BG',{timeZone:'Europe/Sofia',dateStyle:'short',timeStyle:'short'}).format(new Date(s)):'Няма данни';
  const badge=(text,cls='')=>'<span class="ord-badge '+cls+'">'+esc(text)+'</span>';
  const btn=(label,action,value='',cls='')=>'<button type="button" class="reg-btn '+cls+'" data-order-action="'+action+'" data-value="'+esc(value)+'">'+label+'</button>';
  const input=(label,name,value='',type='text',attrs='')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value??'')+'" '+attrs+'></label>';
  const select=(label,name,items,value)=>'<label>'+esc(label)+'<select name="'+name+'">'+items.map(([id,name])=>'<option value="'+esc(id)+'" '+(String(id)===String(value)?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
  const checkbox=(label,name,value=false)=>'<label class="ord-check"><input type="checkbox" name="'+name+'" '+(value?'checked':'')+'>'+esc(label)+'</label>';
  const noRows=text=>'<div class="ord-empty">'+esc(text)+'</div>';
  function classification(o) {const c=o.classification;return badge(labels[c.direction],c.direction)+badge(labels[c.commercial],c.commercial)+(c.predestination?badge('Предестинация','predestination'):'')+(o.adr==='yes'?badge('◇ ADR','adr'):'')+(o.notification?badge('▣ Нотификация','notification'):'');}
  function sourceMark(o) {return o.demo?badge('≈ Демо','demo'):badge(o.sourceLabel||o.sourceType||'Импорт','source');}
  function shownOrders() {
    return O.all(state()).filter(o=>filter==='all'||filter==='predestination'&&o.classification.predestination||filter==='regular'&&o.classification.commercial==='regular'||filter==='spot-in'&&o.classification.commercial==='spot'&&o.classification.direction==='in'||filter==='spot-out'&&o.classification.commercial==='spot'&&o.classification.direction==='out'||filter===o.classification.direction)
      .filter(o=>!search||O.norm([o.customerName,o.number,o.reference,o.loadAddress,o.unloadAddress,o.createdBy?.name,o.updatedBy?.name].join(' ')).includes(O.norm(search)))
      .sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))||String(b.loadAt||'').localeCompare(String(a.loadAt||''))||a.id.localeCompare(b.id));
  }
  function pager(total,index,action) {const pages=Math.max(1,Math.ceil(total/40));return '<div class="ord-pager">'+btn('←',action,String(index-1),'')+'<span>Страница '+(index+1)+' / '+pages+' · '+total+' записа</span>'+btn('→',action,String(index+1),'')+'</div>';}
  function register() {
    const all=shownOrders(),max=Math.max(0,Math.ceil(all.length/40)-1);page=Math.min(page,max);
    const filters=[['all','Всички'],['out','Износ'],['in','Внос'],['predestination','Предестинация'],['spot-out','Спот · Износ'],['spot-in','Спот · Внос'],['regular','Регулярни']];
    return '<section class="ord-panel"><div class="ord-panel-head"><div><h2>Всички поръчки</h2><p>Един запис за регистъра, свободните товари и календарите.</p></div>'+btn('+ Нова поръчка','new-order','','chosen')+'</div>'+
      '<div class="ord-filters">'+filters.map(([k,t])=>btn(t,'filter',k,filter===k?'chosen':'')).join('')+'<input id="ord-search" type="search" aria-label="Търси поръчки" placeholder="Клиент, номер, адрес или автор" value="'+esc(search)+'"></div>'+
      '<div class="ord-table-scroll"><table class="ord-table"><thead><tr><th>Клиент / поръчка</th><th>Товарене</th><th>Разтоварване</th><th>Направление и вид</th><th>Автор / последна версия</th><th>Статус</th><th></th></tr></thead><tbody>'+
      all.slice(page*40,page*40+40).map(o=>'<tr class="'+(o.version>1?'ord-revised':'')+'"><td><b>'+esc(o.customerName)+'</b><span>'+esc(o.number)+' · '+esc(o.reference||'без референция')+'</span></td>'+
        '<td><b>'+esc(date(o.loadAt))+'</b><span>'+esc(o.loadAddress||'Адрес за уточняване')+'</span></td><td><b>'+esc(date(o.unloadAt))+'</b><span>'+esc(o.unloadAddress||'Адрес за уточняване')+'</span></td>'+
        '<td><div class="ord-badges">'+classification(o)+'</div></td><td><b>'+esc(o.createdBy?.name||'Няма данни')+'</b><span>'+esc(o.updatedAt?stamp(o.updatedAt):'Изходен импорт')+'</span>'+
        (o.version>1?badge('Изменена · v'+o.version,'changed'):badge('v'+o.version))+'</td><td>'+badge(labels[o.status]||o.status,o.status)+sourceMark(o)+'</td><td>'+btn('Отвори','view-order',o.id)+'</td></tr>').join('')+'</tbody></table></div>'+(all.length?'':noRows('Няма поръчки за този филтър.'))+pager(all.length,page,'page')+'</section>';
  }
  function clients() {
    const all=[...O.customers(state()).values()].filter(c=>!search||O.norm([c.name,c.vat,c.email,c.phone].join(' ')).includes(O.norm(search))).sort((a,b)=>a.name.localeCompare(b.name,'bg'));
    clientPage=Math.min(clientPage,Math.max(0,Math.ceil(all.length/40)-1));
    return '<section class="ord-panel"><div class="ord-panel-head"><div><h2>Клиенти</h2><p>Обща номенклатура с VAT, адрес и контакти.</p></div><div>'+btn('Импорт на клиенти','import-clients')+btn('+ Нов клиент','new-client','','chosen')+'</div></div>'+
      '<div class="ord-filters"><input id="ord-search" type="search" aria-label="Търси клиент" placeholder="Име, VAT, имейл или телефон" value="'+esc(search)+'"></div>'+
      '<div class="ord-table-scroll"><table class="ord-table"><thead><tr><th>Клиент</th><th>VAT / държава</th><th>Адрес</th><th>Контакти</th><th>Регулярен</th><th></th></tr></thead><tbody>'+
      all.slice(clientPage*40,clientPage*40+40).map(c=>'<tr><td><b>'+esc(c.name)+'</b><span>'+esc(c.source||'Ръчно')+'</span></td><td>'+esc(c.vat||'Няма VAT')+'<span>'+esc(c.country||'—')+'</span></td><td>'+esc(c.address||'За попълване')+'</td><td><b>'+esc(c.contact||'—')+'</b><span>'+esc(c.email||'—')+'</span><span>'+esc(c.phone||'—')+'</span></td><td>'+badge(c.regular===true?'Да':c.regular===false?'Не':'За уточняване',c.regular?'regular':'')+'</td><td>'+btn('Редакция','edit-client',c.id)+'</td></tr>').join('')+'</tbody></table></div>'+pager(all.length,clientPage,'client-page')+'</section>';
  }
  function dropZone(kind) {
    return '<label class="ord-drop" data-order-drop="'+kind+'"><input type="file" multiple accept=".xlsx,.xls,.csv,.tsv,.pdf,.png,.jpg,.jpeg,.webp,.tif,.tiff,.json" data-order-files="'+kind+'"><b>＋ Пусни '+(kind==='clients'?'файл с клиенти':'поръчка')+' тук</b><span>Excel, CSV, PDF или снимка · до 20 MB</span><small>Избери файл или го довлечи в тази зона</small></label>';
  }
  function importPanel() {
    const kind=batch?.kind||'orders';
    return '<section class="ord-panel"><div class="ord-panel-head"><div><h2>Входящи файлове</h2><p>Разчитане → съпоставяне → проверка → запис в регистъра и календарите.</p></div>'+btn('CSV шаблон','template',kind)+'</div>'+
      '<div class="ord-filters">'+btn('Поръчки','import-kind','orders',kind==='orders'?'chosen':'')+btn('Клиенти · масов импорт','import-kind','clients',kind==='clients'?'chosen':'')+'</div>'+dropZone(kind)+
      (busy?'<div class="ord-info" role="status">Разчитане на файла…</div>':'')+
      (batch?batchPreview():noRows('След добавяне ще видиш разпознатите полета. Записът се прави след преглед.'))+'</section>';
  }
  function batchPreview() {
    if(!batch.items?.length)return batch.error?'<p class="ord-alert">'+esc(batch.error)+'</p>':'';
    const kind=batch.kind,cols=kind==='clients'?['name','vat','country','address','email','contact','phone','regular']:['name','vat','number','reference','cargo','loadAddress','loadAt','unloadAddress','unloadAt','weightKg','pallets','adr'];
    const names={name:'Клиент',vat:'VAT',country:'Държава',address:'Адрес',email:'Имейл',contact:'Контакт',phone:'Телефон',regular:'Регулярен',...O.labels};
    return '<div class="ord-import-head"><b>'+esc(batch.fileName||'Входящ документ')+'</b>'+badge(batch.sourceType==='ocr'?'Разпозната снимка':'Импорт')+'<span>'+batch.items.length+' реда</span></div>'+(batch.error?'<p class="ord-alert">'+esc(batch.error)+'</p>':'')+
      (batch.warnings?.length?'<p class="ord-alert">'+esc(batch.warnings.join(' '))+'</p>':'')+
      (batch.sheets?.length?'<div class="ord-mapping">'+select('Лист','import-sheet',batch.sheets.map((s,i)=>[i,s.name]),batch.sheet||0)+
        Object.entries(batch.mapping||{}).map(([i,key])=>'<label>'+esc(batch.headers[i]||'Колона '+(Number(i)+1))+'<select data-order-map="'+i+'"><option value="">Пропусни</option>'+
        Object.keys(kind==='clients'?{name:1,vat:1,country:1,address:1,email:1,contact:1,phone:1,regular:1}:{name:1,vat:1,...Object.fromEntries(O.fields.map(x=>[x,1]))}).map(f=>'<option value="'+f+'" '+(key===f?'selected':'')+'>'+esc(names[f]||f)+'</option>').join('')+'</select></label>').join('')+'</div>':'')+
      '<p class="ord-note">Провери редовете и избери тези за запис. Празно поле при изменение запазва предишната стойност.</p>'+
      '<div class="ord-table-scroll"><table class="ord-table ord-import-table"><thead><tr><th>Избор / резултат</th>'+cols.map(k=>'<th>'+esc(names[k]||k)+'</th>').join('')+'</tr></thead><tbody>'+batch.items.slice(0,100).map((item,i)=>'<tr><td><label><input type="checkbox" data-import-selected="'+i+'" '+(item.selected?'checked':'')+'> '+(item.targetId?'Изменение v'+(item.expected+1):'Нов запис')+'</label><small>'+esc(item.issues.join(' · '))+'</small></td>'+cols.map(k=>'<td><input aria-label="'+esc(names[k]||k)+' · ред '+(i+1)+'" data-import-row="'+i+'" data-import-field="'+k+'" value="'+esc(item.row[k]===true?'да':item.row[k]===false?'не':item.row[k]??'')+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
      (batch.items.length>100?'<p class="ord-note">Показани са първите 100 реда. Останалите валидни редове се включват при „Всички валидни“; отчетът пази номера на всеки ред.</p>':'')+
      '<div class="ord-filters">'+btn('Всички валидни','select-valid')+btn('Изчисти избора','select-none')+'</div>'+checkbox('Проверих избраните полета и измененията','import-confirmed')+
      '<div class="ord-filters">'+btn('Запиши избраните редове','commit-import','','chosen')+btn('Затвори партидата','clear-import')+'</div>'+
      (batch.text?'<details><summary>Разчетен текст</summary><pre class="ord-raw">'+esc(batch.text.slice(0,30000))+'</pre></details>':'');
  }
  function mailPanel() {
    const s=module(),messages=Object.values(s.messages).sort((a,b)=>String(b.receivedAt).localeCompare(String(a.receivedAt)));
    return '<section class="ord-panel"><div class="ord-panel-head"><div><h2>Поща и агент за поръчки</h2><p>Нови поръчки и изменения с проследим източник.</p></div><div>'+btn('Свържи Outlook','connect-mail','outlook')+btn('Свържи Gmail','connect-mail','gmail')+'</div></div>'+
      '<div class="ord-mail-status">'+badge(mailStatus?.outlook?'Outlook · свързана':'Outlook · не е свързана',mailStatus?.outlook?'free':'')+badge(mailStatus?.gmail?'Gmail · свързана':'Gmail · не е свързана',mailStatus?.gmail?'free':'')+'</div>'+
      '<div class="ord-filters">'+btn('Провери пощата','fetch-mail')+btn(s.agent.enabled?'Пауза на агента':'Автоматичен прием','toggle-agent','',s.agent.enabled?'chosen':'')+btn('Обработи чакащите','run-agent')+btn('≈ Примерни писма','demo-mail')+(s.messages['demo-mail22-new']?.orderIds?.length?btn('≈ Изменение на поръчката','demo-mail-change'):'')+'</div>'+
      '<p class="ord-note">Автоматично се записват само еднозначни и пълни свободни поръчки от разпознат клиент. Изменения на планиран или натоварен курс се показват за преглед. В локалното демо агентът работи, докато файлът е отворен.</p>'+
      '<div class="ord-mail-list">'+messages.map(m=>'<article class="ord-mail"><div><b>'+esc(m.subject)+'</b><span>'+esc(m.sender||'—')+' · '+esc(stamp(m.receivedAt))+'</span></div>'+badge(m.status==='processed'?'Обработено':m.status==='review'?'За проверка':'Получено',m.status==='processed'?'free':'review')+(m.demo?badge('≈ Демо','demo'):'')+'<p>'+esc((m.text||'').slice(0,280))+'</p>'+btn('Прочети / разчети','read-mail',m.id)+(m.orderIds?.[0]?btn('Поръчка','view-order',m.orderIds[0]):'')+'</article>').join('')+'</div>'+(messages.length?'':noRows('След свързване тук се появяват писмата от избраната поща.'))+'</section>';
  }
  function watchPanel() {
    const data=state(),ctx=P.context(data),watch=O.returning(data,ctx.ops);
    return '<section class="ord-panel"><div class="ord-panel-head"><div><h2>Прибиращи се влекачи и композиции</h2><p>Следенето се включва при запис на поръчка. Логиката за предложение ще бъде добавена с твоето допълнение.</p></div>'+badge(watch.orders.length+' наблюдавани поръчки','free')+'</div>'+
      '<div class="ord-watch-grid"><div><h3>Поръчки за наблюдение</h3>'+watch.orders.map(o=>'<article class="ord-watch"><b>'+esc(O.customers(data).get(o.customerId)?.name||o.customerName||o.number)+'</b><span>'+esc(o.number)+' · v'+o.version+'</span><p>'+esc(o.loadAddress)+' → '+esc(o.unloadAddress)+'</p><span>Товарене '+esc(date(o.loadAt))+' · Разтоварване '+esc(date(o.unloadAt))+'</span>'+btn('Отвори','view-order',o.id)+'</article>').join('')+(watch.orders.length?'':noRows('Новозаписаните поръчки ще се покажат тук.'))+'</div>'+
      '<div><h3>План за прибиране</h3>'+watch.units.slice(0,60).map(u=>'<article class="ord-watch"><b>▰ '+esc(u.trailer||'Без ремарке')+' · '+esc(u.tractor)+'</b><span>'+esc(u.driver||'Без водач')+'</span><p>'+esc(u.location)+'</p><span>По план '+esc(date(u.expectedAt))+' · '+esc(u.status)+'</span><small>Планов адрес, без потвърдена GPS позиция</small></article>').join('')+'</div></div></section>';
  }
  function content(){return tab==='clients'?clients():tab==='import'?importPanel():tab==='mail'?mailPanel():tab==='watch'?watchPanel():register();}
  function render() {
    if(view!==15)return;
    const data=state(),all=O.all(data),s=O.ensure(data),place=$('sheet');
    $('wrap').classList.add('regional');$('spacer').classList.add('regional-spacer');place.classList.add('regional-sheet');$('spacer').style.width='100%';$('spacer').style.height='auto';place.style.width='100%';place.style.height='auto';place.style.transform='none';
    document.title='CEE v1.22 · Поръчки';
    const saved=dialog&&$('ord-dialog')?.open;
    place.innerHTML='<div class="reg-root ord-root"><header class="reg-banner"><div class="reg-top"><span>ТРАНСПРЕС / ОПЕРАТИВНО ПЛАНИРАНЕ CEE</span>'+badge('v1.22')+'</div><h1>Поръчки и клиенти</h1></header>'+
      '<nav class="reg-nav"><b>CEE Планер</b>'+btn('Общ график','page-link','1')+btn('Движения BG / GR / RO','page-link','2')+btn('Движения Европа','page-link','3')+'<span class="reg-current">Поръчки</span>'+btn('Техническо задание','technical')+'</nav>'+
      '<div class="ord-summary">'+[['Всички',all.length],['Свободни',all.filter(o=>o.status==='free').length],['Спот',all.filter(o=>o.classification.commercial==='spot').length],['Изменени',all.filter(o=>o.version>1).length],['Клиенти',O.customers(data).size]].map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+v+'</b></div>').join('')+
      '<label class="ord-author">Автор в демото<input id="ord-author" value="'+esc(s.profile.name)+'" maxlength="100"></label></div>'+
      '<div class="ord-tabs">'+[['orders','Всички поръчки'],['clients','Клиенти'],['import','Входящи файлове'],['mail','Поща и агент'],['watch','Прибиращи се']].map(([k,t])=>btn(t,'tab',k,tab===k?'chosen':'')).join('')+'</div>'+
      '<p id="ord-notice" class="ord-notice" role="status" '+(!message?'hidden':'')+'>'+esc(message)+'</p><main id="ord-content">'+content()+'</main><footer class="reg-foot"><span>Поръчка → календар → следене на прибиране · ≈ локално демо</span><span>CEE v1.22</span></footer></div><dialog id="ord-dialog" class="reg-dialog ord-dialog" aria-labelledby="ord-title"></dialog>';
    if(saved)open(dialog.kind,dialog.id,dialog.extra);
  }
  function go(record='',push=true) {view=15;regionalUI.cleanup();if(push)history.pushState({n:15},'','#p15');render();if(record)open('order',record);}
  function title(text) {return '<div class="reg-dhead"><h2 id="ord-title">'+esc(text)+'</h2>'+btn('✕','close')+'</div><p id="ord-error" class="ord-alert" role="alert" hidden></p>';}
  function dates(prefix,label,value) {return '<div class="ord-date-pair">'+input(label,prefix+'Date',M.datePart(value),'date','required')+input('Час · ако е уговорен',prefix+'Time',M.time(value),'time')+'</div>';}
  function orderForm(id='') {
    const data=state(),old=id?O.getOrder(data,id):null,o=draft||old||{status:'free',sourceType:'manual',commercialType:'auto',purpose:'main',adr:'unknown'};
    const cs=[...O.customers(data).values()].sort((a,b)=>a.name.localeCompare(b.name,'bg'));
    return title(old?'Редакция · '+old.number:'Нова поръчка')+'<form id="ord-order-form" class="ord-form"><div class="ord-form-grid">'+
      '<div class="ord-client-pick">'+select('Клиент','customerId',[['','Избери от номенклатурата'],...cs.map(c=>[c.id,c.name+(c.vat?' · '+c.vat:'')])],o.customerId)+btn('+ Нов клиент','client-in-order')+'</div>'+
      input('Номер на поръчката','number',o.number,'text','required maxlength="100"')+input('Референция','reference',o.reference,'text','maxlength="100"')+input('Вид стока','cargo',o.cargo,'text','required maxlength="180"')+
      input('Брой палети','pallets',o.pallets,'number','min="0" step="1"')+input('Тегло на пале · кг','palletWeightKg',o.palletWeightKg,'number','min="0" step="0.1"')+input('Размер на пале','palletSize',o.palletSize)+input('Общо тегло · кг','weightKg',o.weightKg,'number','min="0" step="0.1"')+
      input('Товарен адрес · включи държава','loadAddress',o.loadAddress,'text','required maxlength="250"')+dates('load','Дата товарене',o.loadAt)+
      input('Разтоварен адрес · включи държава','unloadAddress',o.unloadAddress,'text','required maxlength="250"')+dates('unload','Дата разтоварване',o.unloadAt)+
      select('ADR товар','adr',[['unknown','За уточняване'],['no','Не'],['yes','Да']],o.adr)+
      select('Вид превоз','commercialType',[['auto','Автоматично · по клиент/източник'],['regular','Регулярен'],['ad_hoc','Еднократен'],['spot','Спот']],o.commercialType)+
      select('Роля','purpose',[['main','Основна поръчка'],['predestination','Предестинация']],o.purpose)+
      select('Основна поръчка · при предестинация','mainOrderId',[['','Няма'],...O.all(data).filter(x=>x.id!==id&&x.status!=='cancelled').map(x=>[x.id,x.number+' · '+x.customerName])],o.mainOrderId)+
      select('Статус','status',[['free','Свободна · видима в календара'],['draft','Чернова'],['review','За проверка'],...(old?[['planned','Планирана'],['loaded','Натоварена'],['completed','Изпълнена'],['cancelled','Отменена']]:[])],o.status)+
      input('Бележки','notes',o.notes)+'</div>'+checkbox('Нотификация · конкретен маршрут и запазен състав','notification',o.notification)+
      '<p class="ord-note">Посоката се определя по адресите. Видът „Спот“ се запазва от източника или избора. При запис датите се нанасят в приложимите календари.</p>'+
      '<button type="submit" class="reg-btn chosen">'+(old?'Запиши нова версия':'Създай и нанеси в календарите')+'</button></form>';
  }
  function clientForm(id='') {
    const c=O.customers(state()).get(id)||{};
    return title(id?'Клиент · '+c.name:'Нов клиент')+'<form id="ord-client-form" class="ord-form"><div class="ord-vat-row">'+input('ДДС / VAT номер с държава','vat',c.vat,'text','maxlength="24" placeholder="BG… / EL… / DE…"')+btn('Попълни по VAT','vat-lookup')+'</div><p id="ord-vat-result" class="ord-note"></p><div class="ord-form-grid">'+
      input('Име на фирмата','name',c.name,'text','required maxlength="160"')+input('Държава','country',c.country)+input('Адрес','address',c.address,'text','maxlength="250"')+input('Имейл','email',c.email,'email')+input('Лице за контакт','contact',c.contact)+input('Телефон','phone',c.phone,'tel')+
      select('Регулярен клиент','regular',[['unknown','За уточняване'],['yes','Да'],['no','Не']],c.regular===true?'yes':c.regular===false?'no':'unknown')+'</div><p class="ord-note">VAT справката попълва предоставените от регистъра данни. Имейл, телефон и лице за контакт се допълват от клиента, документ или ръчно.</p><button type="submit" class="reg-btn chosen">Запази клиент</button></form>';
  }
  function orderDetails(id) {
    const data=state(),raw=O.getOrder(data,id);if(!raw)return title('Поръчката не е намерена');const o=O.all(data).find(x=>x.id===id),revisions=O.ensure(data).revisions[id]||[];
    return title(o.customerName+' · '+o.number)+'<div class="ord-badges">'+classification(o)+badge('v'+o.version,o.version>1?'changed':'')+badge(labels[o.status]||o.status,o.status)+'</div>'+
      '<div class="ord-detail-route"><div><small>ТОВАРЕНЕ</small><b>'+esc(o.loadAddress||'—')+'</b><span>'+esc(date(o.loadAt))+'</span></div><span>→</span><div><small>РАЗТОВАРВАНЕ</small><b>'+esc(o.unloadAddress||'—')+'</b><span>'+esc(date(o.unloadAt))+'</span></div></div>'+
      '<dl class="reg-detail"><div><dt>Стока</dt><dd>'+esc(o.cargo||'Няма в източника')+'</dd></div><div><dt>Референция</dt><dd>'+esc(o.reference||'—')+'</dd></div><div><dt>Автор</dt><dd>'+esc(o.createdBy?.name||'Няма данни')+'</dd></div><div><dt>Актуализирана</dt><dd>'+esc(stamp(o.updatedAt))+' · '+esc(o.updatedBy?.name||'—')+'</dd></div><div><dt>Товар</dt><dd>'+esc(o.pallets||'—')+' палета · '+esc(o.weightKg||'—')+' кг</dd></div><div><dt>Източник</dt><dd>'+esc(o.sourceLabel||'Импорт')+'</dd></div></dl>'+
      '<div class="ord-filters">'+btn('Редакция / изменение','edit-order',id)+btn('В календара · разтоварване','calendar-order',id+'|unload')+btn('В календара · товарене','calendar-order',id+'|load')+'</div>'+
      (o.incomplete?'<p class="ord-alert">'+esc(o.incomplete)+'</p>':'')+'<h3>История и разлики</h3>'+
      (revisions.length?revisions.slice().reverse().map(r=>'<details class="ord-revision" '+(r.number===o.version?'open':'')+'><summary>v'+r.number+' · '+esc(stamp(r.at))+' · '+esc(r.actor?.name||'Няма данни')+'</summary><p>'+esc(r.source||'')+(r.reason?' · '+esc(r.reason):'')+'</p>'+
        '<table class="ord-table"><thead><tr><th>Поле</th><th>Предишна стойност</th><th>Нова стойност</th></tr></thead><tbody>'+r.changes.map(c=>'<tr><td>'+esc(c.label)+'</td><td class="ord-before">'+esc(c.before)+'</td><td class="ord-after">'+esc(c.after)+'</td></tr>').join('')+'</tbody></table></details>').join(''):noRows('Няма изменения след изходния запис.'));
  }
  function dialogBody() {
    if(dialog.kind==='order-form')return orderForm(dialog.id);
    if(dialog.kind==='client')return clientForm(dialog.id);
    if(dialog.kind==='mail'){
      const m=module().messages[dialog.id];return title(m?.subject||'Писмо')+'<p>'+esc(m?.sender||'')+'</p><pre class="ord-raw">'+esc(m?.text||'')+'</pre>'+(m?.error?'<p class="ord-alert">'+esc(m.error)+'</p>':'')+btn('Преглед на разчетените полета','mail-preview',dialog.id);
    }
    if(dialog.kind==='technical')return title('Техническо задание · v1.22')+'<div class="v21-spec">'+CEE_SPEC.map(x=>x.type==='table'?'<table><thead><tr>'+x.rows[0].map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+x.rows.slice(1).map(r=>'<tr>'+r.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':x.type==='h1'?'<h2>'+esc(x.text)+'</h2>':x.type==='h2'?'<h3>'+esc(x.text)+'</h3>':'<p>'+esc(x.text)+'</p>').join('')+'</div>';
    return orderDetails(dialog.id);
  }
  function open(kind,id='',extra='') {dialog={kind,id,extra,expected:kind==='order-form'?O.getOrder(state(),id)?.version:kind==='client'?O.customers(state()).get(id)?.version:null};const d=$('ord-dialog');d.innerHTML=dialogBody();if(!d.open)d.showModal();}
  function close(){if($('ord-dialog')?.open)$('ord-dialog').close();dialog=null;draft=null;}
  function error(text) {const n=$('ord-error');if(n){n.hidden=false;n.textContent=text;}else{message=text;render();}}
  async function update(fn,text,next=null,{background=false}={}) {
    if(busy)return;busy=true;
    try{const issue=await P.update(data=>{O.ensure(data);const result=fn(data);return result?.error||typeof result==='string'&&result||'';});if(issue){if(!background)error(issue);return;}message=text;if(background&&dialog&&['order-form','client'].includes(dialog.kind)){const n=$('ord-notice');if(n){n.hidden=false;n.textContent=text;}}else{dialog=null;draft=null;render();if(next)open(next.kind,next.id,next.extra);}}
    catch(e){error(e.message||'Промяната не е записана.');}finally{busy=false;}
  }
  function collectOrder(form) {
    const f=new FormData(form),o={};for(const key of O.fields)if(f.has(key))o[key]=f.get(key);
    o.loadAt=(f.get('loadDate')||'')+(f.get('loadTime')?'T'+f.get('loadTime'):'');o.unloadAt=(f.get('unloadDate')||'')+(f.get('unloadTime')?'T'+f.get('unloadTime'):'');o.notification=f.has('notification');
    // An address change invalidates the previously recognised country.
    o.loadCountry=M.addressCountry(o.loadAddress);o.unloadCountry=M.addressCountry(o.unloadAddress);return o;
  }
  async function saveOrderForm(form) {
    const id=dialog.id,expected=dialog.expected,input=collectOrder(form);let result;
    await update(data=>{result=O.saveOrder(data,{...input,id:id||undefined},{expected:expected||null});return result;},'Поръчката е записана и календарите са обновени.');if(result&&!result.error)open('order',result.id);
  }
  async function saveClientForm(form) {
    const f=new FormData(form),id=dialog.id,expected=dialog.expected,back=dialog.extra==='order',savedDraft=draft;let result;
    await update(data=>{result=O.saveClient(data,{id:id||undefined,...Object.fromEntries(['name','vat','country','address','email','contact','phone'].map(k=>[k,f.get(k)||''])),regular:f.get('regular')==='yes'?true:f.get('regular')==='no'?false:null},expected||null);return result;},'Клиентът е записан.');
    if(result&&!result.error&&back){draft={...savedDraft,customerId:result.id};open('order-form',savedDraft?.id||'');}
  }
  async function lookupVat() {
    const form=$('ord-client-form'),vat=O.VAT(form.elements.vat.value),out=$('ord-vat-result');if(!vat){out.textContent='Попълни VAT с код на държава.';return;}
    const same=[...O.customers(state()).values()].find(c=>O.VAT(c.vat)===vat&&c.vat);
    if(same){for(const k of ['name','country','address','email','contact','phone'])if(!form.elements[k].value)form.elements[k].value=same[k]||'';out.textContent='Има съществуващ клиент: '+same.name+'. Използвай неговия запис, за да няма дубликат.';return;}
    out.textContent='Проверка на VAT…';
    try{const r=await I.api('/api/vat?number='+encodeURIComponent(vat));out.textContent=r.status==='valid'?'VAT е потвърден. Попълнени са наличните данни.':r.message||'Няма потвърдени данни.';for(const k of ['name','address','country'])if(r[k]&&!form.elements[k].value)form.elements[k].value=r[k];}
    catch(e){out.textContent=e.message;}
  }
  function remap() {
    if(!batch?.sheets)return;const grid=batch.sheets[batch.sheet||0].grid,parsed=I.mapped(grid,batch.kind,batch.mapping);
    batch.headers=parsed.headers;batch.mapping=parsed.mapping;batch.items=O.preview(state(),parsed.rows,batch.kind,{fileName:batch.fileName,sourceType:batch.sourceType,sourceKey:batch.digest,confidence:batch.confidence});
    const values=Object.values(parsed.mapping).filter(Boolean);batch.error=values.length!==new Set(values).size?'Едно поле е избрано за две колони. Поправи съпоставянето.':'';
  }
  async function ingest(files,kind) {
    if(busy)return;busy=true;message='';tab='import';batch={kind};render();
    try{
      const all=[];for(const file of [...files]){
        const read=await I.read(file,kind);const info={kind,...read,fileName:file.name,sheet:0};
        if(read.sheets){const parsed=I.mapped(read.sheets[0].grid,kind);Object.assign(info,parsed);}
        info.items=O.preview(state(),info.rows||[],kind,{fileName:file.name,sourceType:info.sourceType,sourceKey:info.digest,confidence:info.confidence});all.push(info);
      }
      batch=all.length===1?all[0]:{kind,fileName:all.length+' файла',items:all.flatMap(x=>x.items),warnings:all.flatMap(x=>x.warnings||[]),sourceType:'file'};
      if(!batch.items.length)batch.error='Няма разчетени редове. Провери съпоставянето на колоните или въведи поръчката ръчно.';
    }catch(e){batch={kind,error:e.message};message=e.message;}finally{busy=false;render();}
  }
  async function commitImport() {
    if(!batch?.items?.length)return;const confirmed=document.querySelector('[name="import-confirmed"]')?.checked;
    if(batch.error){message=batch.error;render();return;}
    const items=batch.items.map(item=>{const updated=O.preview(state(),[item.row],batch.kind,{fileName:item.source,sourceType:item.sourceType,sourceKey:item.sourceKey,confidence:item.confidence})[0];return {...updated,expected:updated.targetId===item.targetId?item.expected:updated.expected,selected:item.selected};});let result;
    await update(data=>{result=O.applyPreview(data,items,{confirmed});return result;},'Избраните редове са записани. Поръчките са нанесени в календарите.');
    if(result&&!result.error){batch=null;tab='orders';render();}
  }
  async function seedMail() {
    await update(data=>{
      const s=O.ensure(data);const rows=[{name:'≈ Демо · клиент за поръчки',vat:'BG000000022',number:'DEMO-MAIL-22',reference:'DEMO-REF-22',cargo:'Пакетирани стоки',pallets:'24',weightKg:'18000',loadAddress:'GR Солун, примерен склад',loadAt:'2026-11-20T08:00',unloadAddress:'DE Берлин, примерен склад',unloadAt:'2026-11-22T12:00',adr:'не',commercialType:'regular'}];
      if(![...O.customers(data).values()].some(c=>c.vat==='BG000000022'))O.saveClient(data,{name:rows[0].name,vat:'BG000000022',country:'BG',address:'≈ Примерен адрес',email:'orders@example.test',regular:true});
      s.messages['demo-mail22-new']={id:'demo-mail22-new',mailboxId:'demo',revision:'1',subject:'≈ Демо · нова поръчка DEMO-MAIL-22',sender:'orders@example.test',receivedAt:'2026-11-19T12:00:00Z',text:'≈ Примерна заявка: товарене в Солун на 20.11, разтоварване в Берлин на 22.11.',rows,confidence:1,demo:true,status:'received'};
      return '';
    },'Заредено е примерното писмо. „Обработи чакащите“ създава поръчката.');
  }
  async function seedMailChange() {
    await update(data=>{const s=O.ensure(data),first=s.messages['demo-mail22-new'];if(!first?.orderIds?.length)return {error:'Първо обработи примерната първа поръчка.'};
      s.messages['demo-mail22-change']={...first,id:'demo-mail22-change',revision:'2',subject:'≈ Демо · изменение на DEMO-MAIL-22',receivedAt:'2026-11-19T13:00:00Z',text:'≈ Изменение: разтоварване на 22.11 в 16:00, вместо в 12:00.',rows:first.rows.map(r=>({...r,unloadAt:'2026-11-22T16:00'})),status:'received',orderIds:[]};return '';},'Получено е примерното изменение.');
  }
  async function runAgent(background=false) {
    let count=0;await update(data=>{const ids=Object.keys(O.ensure(data).messages);for(const id of ids){const msg=O.ensure(data).messages[id];if(msg.status==='received'){const r=O.processMessage(data,msg,{auto:true});if(r.done)count++;}}return '';},'Агентът приключи обработката. Провери новите версии и редовете за преглед.',null,{background});return count;
  }
  async function fetchMail(background=false) {
    try{const r=await I.api('/api/mail/messages');await update(data=>{const s=O.ensure(data),cs=O.customers(data);for(const m of r.messages||[]){const client=[...cs.values()].filter(c=>c.email&&O.norm(c.email)===O.norm(m.sender));
      if(client.length===1){m.rows=(m.rows||[]).map(row=>({...row,name:row.name||client[0].name,vat:row.vat||client[0].vat}));m.trusted=true;}
      if(!s.messages[m.id]||s.messages[m.id].revision!==m.revision)s.messages[m.id]={...m,status:'received'};}return '';},'Пощата е проверена.',null,{background});if(module().agent.enabled)await runAgent(background);}
    catch(e){message=e.message;if(!background)render();}
  }
  async function connectMail(provider) {
    try{const r=await I.api('/api/mail/connect/'+provider,{method:'POST',body:'{}'});if(r.url)window.open(r.url,'cee-mail-connect','noopener,noreferrer');message=r.message||'Завърши достъпа в прозореца на пощата, след това провери връзката.';render();}
    catch(e){message=e.message;render();}
  }
  async function command(action,value) {
    if(action==='tab'){tab=value;search='';page=clientPage=0;message='';render();if(tab==='mail')try{mailStatus=await I.api('/api/mail/status');render();}catch{}}
    else if(action==='page-link'){close();show(Number(value));}
    else if(action==='filter'){filter=value;page=0;render();}
    else if(action==='page'||action==='client-page'){const size=action==='page'?shownOrders().length:O.customers(state()).size,v=Number(value);if(v>=0&&v<Math.max(1,Math.ceil(size/40))){if(action==='page')page=v;else clientPage=v;render();}}
    else if(action==='new-order'){draft=null;open('order-form');}
    else if(action==='edit-order'){draft=null;open('order-form',value);}
    else if(action==='view-order')open('order',value);
    else if(action==='new-client'||action==='edit-client')open('client',action==='edit-client'?value:'');
    else if(action==='client-in-order'){draft={...collectOrder($('ord-order-form')),id:dialog.id};open('client','','order');}
    else if(action==='close')close();
    else if(action==='vat-lookup')lookupVat();
    else if(action==='technical')open('technical');
    else if(action==='import-clients'){tab='import';batch={kind:'clients'};render();}
    else if(action==='import-kind'){batch={kind:value};render();}
    else if(action==='template')I.template(value);
    else if(action==='clear-import'){batch=null;render();}
    else if(action==='select-valid'||action==='select-none'){batch.items.forEach(x=>x.selected=action==='select-valid'&&!x.issues.length);render();}
    else if(action==='commit-import')commitImport();
    else if(action==='connect-mail')connectMail(value);
    else if(action==='fetch-mail')fetchMail();
    else if(action==='demo-mail')seedMail();
    else if(action==='demo-mail-change')seedMailChange();
    else if(action==='run-agent')runAgent();
    else if(action==='toggle-agent')update(data=>{const s=O.ensure(data);s.agent.enabled=!s.agent.enabled;return '';},'Режимът на агента е променен.');
    else if(action==='read-mail')open('mail',value);
    else if(action==='mail-preview'){const m=module().messages[value];const items=O.preview(state(),m.rows||[],'orders',{fileName:'Имейл · '+m.subject,sourceType:'email',sourceKey:m.id+'|'+m.revision,confidence:m.confidence||.6});batch={kind:'orders',fileName:m.subject,items,text:m.text};close();tab='import';render();}
    else if(action==='calendar-order'){
      const [id,mode]=value.split('|'),o=O.getOrder(state(),id),when=mode==='load'?o?.loadAt:o?.unloadAt;
      if(!when){error('За тази операция още няма дата.');return;}
      close();show(mode==='load'?16:1,'',true,{from:M.monday(M.datePart(when)),to:M.addDays(M.monday(M.datePart(when)),13),day:M.datePart(when),period:'custom'});
    }
  }
  document.addEventListener('click',e=>{const button=e.target.closest('[data-order-action]');if(button){e.preventDefault();command(button.dataset.orderAction,button.dataset.value||'');}});
  document.addEventListener('submit',e=>{if(e.target.id==='ord-order-form'){e.preventDefault();saveOrderForm(e.target);}else if(e.target.id==='ord-client-form'){e.preventDefault();saveClientForm(e.target);}});
  document.addEventListener('input',e=>{
    if(e.target.id==='ord-search'){const start=e.target.selectionStart;search=e.target.value;page=clientPage=0;render();$('ord-search')?.focus();$('ord-search')?.setSelectionRange(start,start);}
    if(e.target.dataset.importField!==undefined){const item=batch?.items[Number(e.target.dataset.importRow)];if(item)item.row[e.target.dataset.importField]=e.target.value;}
  });
  document.addEventListener('change',e=>{
    if(e.target.dataset.orderFiles)ingest(e.target.files,e.target.dataset.orderFiles);
    if(e.target.dataset.importSelected!==undefined)batch.items[Number(e.target.dataset.importSelected)].selected=e.target.checked;
    if(e.target.dataset.orderMap!==undefined){batch.mapping[e.target.dataset.orderMap]=e.target.value;remap();render();}
    if(e.target.name==='import-sheet'){batch.sheet=Number(e.target.value);batch.mapping=null;remap();render();}
    if(e.target.id==='ord-author'){const name=e.target.value.trim();if(name)P.update(data=>{O.ensure(data).profile.name=name;return '';});}
  });
  document.addEventListener('dragover',e=>{if(e.target.closest('[data-order-drop]')){e.preventDefault();e.target.closest('[data-order-drop]').classList.add('dragover');}});
  document.addEventListener('dragleave',e=>{e.target.closest('[data-order-drop]')?.classList.remove('dragover');});
  document.addEventListener('drop',e=>{const zone=e.target.closest('[data-order-drop]');if(zone){e.preventDefault();zone.classList.remove('dragover');ingest(e.dataTransfer.files,zone.dataset.orderDrop);}});
  window.addEventListener('storage',e=>{if(e.key===P.key&&view===15)render();});
  let polling=false;
  setInterval(async()=>{if(polling||!module().agent.enabled)return;polling=true;try{if(/^https?:$/.test(location.protocol))await fetchMail(true);else await runAgent(true);}finally{polling=false;}},30000);
  return {go,render,open,command};
})();

function loadHash(){
  const [h,raw]=location.hash.split('?'), m=h.match(/^#p(\d+)(?:-(.+))?$/);
  show(m&&(D.pages[m[1]]||[15,16].includes(Number(m[1])))?Number(m[1]):1,m?.[2]||'',false,null,raw||'');
}
loadHash();
if(window.CEE_BOOT)window.CEE_BOOT.ready();
