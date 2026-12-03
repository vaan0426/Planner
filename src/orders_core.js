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
  function customers(data){const map=new Map(sourceClients);for(const o of legacyEntries(data)){const id=clientId(o.client);if(!map.has(id))map.set(id,{id,name:o.client,vat:'',country:'',address:'',email:'',contact:'',phone:'',regular:null,source:o.demo?'≈ Демо · v1.21':'Ръчно · v1.21',version:1});}for(const [id,c]of Object.entries(ensure(data).customers))map.set(id,c);return map;}
  function getOrder(data,id){return ensure(data).orders[id]||sourceOrders.get(id)||legacyOrder(data,id);}
  function legacyOrder(data,id) {
    const o=data.manualOrders?.[id]||(D.demo?V121_DEMO.orders.find(o=>o.id===id):null);if(!o)return null;
    const customerId=clientId(o.client);
    return {id,customerId,customerName:o.client,number:o.ref||id,reference:o.ref||'',cargo:'',loadAddress:o.origin||'',loadCountry:o.country||M.addressCountry(o.origin),loadAt:o.when||'',loadUntil:o.loadUntil||'',unloadAddress:o.destination||'',unloadCountry:o.destinationCountry||M.addressCountry(o.destination),unloadAt:o.unload||o.unloadUntil||'',unloadUntil:o.unloadUntil||'',adr:o.adr?'yes':'no',notification:!!o.notification,commercialType:o.spot?'spot':'auto',purpose:o.internal?'predestination':'main',mainOrderId:'',status:o.loaded?'loaded':'free',version:1,sourceType:o.spot?'spot':'manual',sourceLabel:o.demo?'≈ Демо · v1.21':'Ръчно · v1.21',demo:!!o.demo,weightKg:o.weightKg??'',createdBy:{id:'source:v121',name:'Авторът липсва в източника'}};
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
