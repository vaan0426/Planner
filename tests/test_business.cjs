const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),raw=fs.readFileSync(path.join(root,'CEE_Planer_Demo_v1_22_KS46-47_2026.html'),'utf8'),payload=raw.match(/<script[^>]*id="payload"[^>]*>([\s\S]*?)<\/script>/)[1],js=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
const storage={};const box={D:JSON.parse(payload),structuredClone,crypto:crypto.webcrypto,Intl,Date,console,navigator:{},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>{storage[k]=v}}};
vm.runInNewContext(js.slice(js.indexOf('const REGIONAL ='),js.indexOf('const CEE_SPEC ='))+'\nglobalThis.TEST={O:ORDERS,P:regionalPlan,M:REGIONAL};',box,{timeout:20000});
const {O,P,M}=box.TEST;let tests=[];
const test=(name,fn)=>{fn();tests.push(name);console.log('PASS',name)};
const fresh=()=>structuredClone(P.read());
function client(data,extra={}){const r=O.saveClient(data,{name:'Тест Клиент',vat:'GR 012345678',country:'GR',address:'GR Солун',email:'orders@example.test',phone:'+3591234567',contact:'Тест контакт',regular:true,...extra});assert.ok(!r.error,r.error);return r.id;}
function order(id,extra={}){return {customerId:id,number:'TEST-22',reference:'REF-22',cargo:'Пакетирани стоки',pallets:'20',weightKg:'15000',loadAddress:'GR Солун',loadAt:'2026-11-20T08:00',unloadAddress:'DE Берлин',unloadAt:'2026-11-22T12:00',adr:'no',notification:false,commercialType:'auto',purpose:'main',status:'free',sourceType:'manual',...extra};}
test('O22-01 · VAT нормализация, контакти и клиент без дубликат',()=>{
 const d=fresh(),id=client(d),c=O.customers(d).get(id);assert.equal(c.vat,'EL012345678');assert.equal(c.email,'orders@example.test');
 assert.match(O.saveClient(d,{name:'Друга фирма',vat:'EL012345678'}).error,/вече/);
 assert.ok(O.saveClient(d,{name:'',vat:'BG123456789'}).error);
 const r=O.saveClient(d,{...c,phone:'+35999999'},c.version);assert.equal(r.client.version,2);assert.equal(r.client.fieldSources.phone.source,'Ръчно');
});
test('O22-02 · направление и вид са независими, спот и регулярен клиент',()=>{
 const d=fresh(),id=client(d),c=O.customers(d).get(id);
 const out=O.classify({...order(id),loadCountry:'GR',unloadCountry:'DE'},c);assert.equal(out.direction,'out');assert.equal(out.commercial,'regular');
 const spot=O.classify({...order(id),loadCountry:'DE',unloadCountry:'GR',sourceType:'spot'},c);assert.equal(spot.direction,'in');assert.equal(spot.commercial,'spot');assert.equal(spot.regularClient,true);
 assert.equal(O.classify({...order(id),loadCountry:'DE',unloadCountry:'DE',purpose:'predestination'},c).predestination,true);
 assert.equal(O.classify({...order(id),loadCountry:'UNKNOWN',unloadCountry:'UNKNOWN'},c).direction,'unknown');
});
test('O22-03 · нова поръчка автоматично в Общ/Европа/регионален календар',()=>{
 const d=fresh(),id=client(d),r=O.saveOrder(d,order(id));assert.ok(!r.error,r.error);
 const ctx=P.context(d),u=ctx.byId.get(r.id+':u'),l=ctx.byId.get(r.id+':l');assert.equal(u.tractor,'');assert.equal(u.trailer,'');assert.equal(u.driver,'');
 assert.equal(P.boardOperations(1,ctx).filter(x=>x.orderId===r.id).length,1);
 assert.ok(P.boardOperations(16,ctx).some(x=>x.id===l.id));assert.ok(P.boardOperations(12,ctx).some(x=>x.id===u.id));
 assert.ok(P.boardOperations(2,ctx).some(x=>x.id===l.id&&x.country==='GR'));
 const board=M.board(P.boardOperations(1,ctx),'ALL','operation','2026-11-16','2026-11-29',{allCountries:true});assert.equal(board.weeks[0].days[6].items.filter(x=>x.id===u.id).length,1);
 assert.ok(ctx.open.some(x=>x.id===r.id));assert.ok(O.ensure(d).watch[r.id]);
});
test('O22-04 · изменение премества същия запис и пази неизменна предишна версия',()=>{
 const d=fresh(),id=client(d),r=O.saveOrder(d,order(id));const old=structuredClone(O.getOrder(d,r.id));
 const changed=O.saveOrder(d,{...old,unloadAt:'2026-11-23T16:00'},{expected:1,source:'Имейл'});assert.ok(!changed.error,changed.error);assert.equal(changed.order.version,2);
 const history=O.ensure(d).revisions[r.id];assert.equal(history[0].snapshot.unloadAt,'2026-11-22T12:00');assert.equal(history[1].changes.find(x=>x.field==='unloadAt').before,'2026-11-22T12:00');
 const ctx=P.context(d),ops=P.boardOperations(1,ctx).filter(x=>x.orderId===r.id);assert.equal(ops.length,1);assert.equal(ops[0].when,'2026-11-23T16:00');assert.equal(ops[0].orderVersion,2);
 assert.equal(O.saveOrder(d,{...changed.order},{expected:2}).unchanged,true);assert.equal(history.length,2);
 assert.ok(O.saveOrder(d,{...old,unloadAt:'2026-11-24'},{expected:1}).error);
});
test('O22-05 · проверки за минимум, невалидни дати и точност само ден',()=>{
 const d=fresh(),id=client(d);assert.ok(O.saveOrder(d,order(id,{cargo:''})).error);assert.ok(O.saveOrder(d,order(id,{loadAt:'2026-02-30'})).error);
 const r=O.saveOrder(d,order(id,{loadAt:'2026-11-20',unloadAt:'2026-11-22'}));assert.ok(!r.error,r.error);assert.equal(O.getOrder(d,r.id).loadAt,'2026-11-20');
 assert.ok(O.saveOrder(d,order(id,{number:'NEG',weightKg:'-10'})).error);
 assert.ok(O.saveOrder(d,order(id)).error);
});
test('O22-06 · масов импорт клиенти/поръчки и повторен файл без дубликат',()=>{
 const d=fresh();let preview=O.preview(d,[{name:'Bulk клиент',vat:'BG123456722',email:'bulk@example.test',phone:'123',address:'BG София'}],'clients');assert.ok(preview[0].selected);
 let result=O.applyPreview(d,preview,{confirmed:true});assert.ok(!result.error,result.error);
 preview=O.preview(d,[{name:'Bulk клиент',vat:'BG123456722',number:'BULK22',cargo:'Стока',loadAddress:'DE Берлин',loadAt:'20.11.2026 08:00',unloadAddress:'GR Солун',unloadAt:'22.11.2026 12:00'}],'orders');
 result=O.applyPreview(d,preview,{confirmed:true});assert.ok(!result.error,result.error);const id=result.done[0].id;
 preview=O.preview(d,[{name:'Bulk клиент',vat:'BG123456722',number:'BULK22',cargo:'Стока',loadAddress:'DE Берлин',loadAt:'20.11.2026 08:00',unloadAddress:'GR Солун',unloadAt:'22.11.2026 12:00'}],'orders');assert.equal(preview[0].targetId,id);
 result=O.applyPreview(d,preview,{confirmed:true});assert.equal(result.done[0].unchanged,true);assert.equal(O.getOrder(d,id).version,1);
 assert.equal(O.customers(d).get(O.getOrder(d,id).customerId).email,'bulk@example.test');
});
test('O22-07 · OCR изисква преглед и партидата е атомарна',()=>{
 const d=fresh(),id=client(d),input={name:'Тест Клиент',number:'OCR22',cargo:'Стока',loadAddress:'GR Солун',loadAt:'2026-11-20',unloadAddress:'DE Берлин',unloadAt:'2026-11-22'};
 let preview=O.preview(d,[input],'orders',{confidence:.75,sourceType:'ocr'});assert.equal(preview[0].selected,false);assert.ok(O.applyPreview(d,preview,{confirmed:false}).error);
 preview[0].selected=true;assert.ok(!O.applyPreview(d,preview,{confirmed:true}).error);
 const before=JSON.stringify(d);preview=O.preview(d,[{...input,number:'GOOD'},{...input,number:'BAD',unloadAt:'2020-01-01'}],'orders');preview.forEach(x=>x.selected=true);
 assert.ok(O.applyPreview(d,preview,{confirmed:true}).error);assert.equal(JSON.stringify(d),before);
});
test('O22-08 · имейл агент: нова, изменение, автор, повторен факт',()=>{
 const d=fresh(),id=client(d),row={name:'Тест Клиент',number:'MAIL22',cargo:'Стока',loadAddress:'GR Солун',loadAt:'2026-11-20T08:00',unloadAddress:'DE Берлин',unloadAt:'2026-11-22T12:00'};
 const mail={id:'m1',mailboxId:'box',revision:'1',subject:'New',rows:[row],trusted:true,confidence:1};let r=O.processMessage(d,mail,{auto:true});assert.ok(r.done,r.error);const orderId=r.done[0].id;assert.equal(O.getOrder(d,orderId).createdBy.name,'Агент Поръчки');
 assert.equal(O.processMessage(d,mail,{auto:true}).unchanged,true);
 r=O.processMessage(d,{...mail,id:'m2',revision:'2',rows:[{...row,unloadAt:'2026-11-23T12:00'}]},{auto:true});assert.ok(r.done,r.error);assert.equal(r.done[0].id,orderId);assert.equal(O.getOrder(d,orderId).version,2);assert.equal(O.ensure(d).messages.m2.status,'processed');
});
test('O22-09 · планиран курс и неясен имейл се оставят за преглед',()=>{
 const d=fresh(),id=client(d),r=O.saveOrder(d,order(id,{status:'planned'}));
 const msg={id:'planned-change',revision:'1',trusted:true,confidence:1,subject:'change',rows:[{name:'Тест Клиент',number:'TEST-22',cargo:'Пакетирани стоки',loadAddress:'GR Солун',loadAt:'2026-11-20T08:00',unloadAddress:'DE Берлин',unloadAt:'2026-11-23T12:00'}]};
 assert.equal(O.processMessage(d,msg,{auto:true}).review,true);assert.equal(O.getOrder(d,r.id).version,1);
 assert.equal(O.processMessage(d,{...msg,id:'bad',rows:[]},{auto:true}).review,true);
});
test('O22-10 · само следене на прибиране, без измислена препоръка',()=>{
 const d=fresh(),id=client(d),r=O.saveOrder(d,order(id)),watch=O.returning(d,P.context(d).ops);assert.ok(watch.orders.some(x=>x.id===r.id));assert.equal(watch.matchingEnabled,false);
});
test('O22-11 · корекция на съществуващ Excel ред и отмяна',()=>{
 const d=fresh(),o=O.all(d).find(x=>x.sourceRecordId&&x.loadAt&&x.unloadAt&&x.customerId),copy={...o,cargo:'Потвърдена стока',unloadAt:'2026-11-25T12:00',status:'free'};
 const r=O.saveOrder(d,copy,{expected:1});assert.ok(!r.error,r.error);const op=P.context(d).byId.get(o.id+':u');assert.equal(op.when,'2026-11-25T12:00');
 assert.ok(!O.saveOrder(d,{...r.order,status:'cancelled'},{expected:2}).error);assert.ok(!P.boardOperations(1,P.context(d)).some(x=>x.recordId===o.id));
});
test('O22-12 · канонични и български колони за Excel шаблони',()=>{
 assert.equal(O.mapHeaders(['name','loadAddress','loadAt','unloadAt','vat'],'orders')[1],'loadAddress');
 assert.equal(O.mapHeaders(['Клиент','Дата товарене','Разтоварен адрес'],'orders')[1],'loadAt');
});
fs.writeFileSync(path.join(root,'tests/business_result.json'),JSON.stringify({version:'1.22',checks:tests.length,passed:tests},null,2));console.log('TOTAL',tests.length);
