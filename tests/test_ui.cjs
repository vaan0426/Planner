/* Execute the complete delivered script with a minimal DOM harness.
   This checks event wiring and rendered markup, not browser layout. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),raw=fs.readFileSync(path.join(root,'CEE_Planer_Demo_v1_22_KS46-47_2026.html'),'utf8');
const payload=raw.match(/<script[^>]*id="payload"[^>]*>([\s\S]*?)<\/script>/)[1];
let script=fs.readFileSync(path.join(root,'src/app.js'),'utf8');
script=script.replace('return {go,cleanup,isCalendar};','globalThis.UI={go,open,command,body,opts:()=>opts,context:()=>planning,saveV21Plan,saveV21Route,saveV21Order,assign,changeAssignment,setConfirmation,refresh,dialogMarkup}; return {go,cleanup,isCalendar};');
const nodes={},events={},saved={};
function node(id){
 if(nodes[id])return nodes[id];
 const classes=new Set();
 const n={id,style:{},dataset:{},isConnected:true,open:false,hidden:false,textContent:id==='payload'?payload:'',innerHTML:'',
 classList:{add(...xs){xs.forEach(x=>classes.add(x))},remove(...xs){xs.forEach(x=>classes.delete(x))},contains:x=>classes.has(x),toggle(x,on){if(on===undefined)on=!classes.has(x);on?classes.add(x):classes.delete(x);return on;}},
 querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},focus(){},scrollTo(){},showModal(){this.open=true},close(){this.open=false},matches(){return false},closest(){return null}};
 return nodes[id]=n;
}
const document={activeElement:null,documentElement:{clientWidth:1920},getElementById:node,contains:()=>true,addEventListener:(k,f)=>(events[k]||=[]).push(f),createElement:()=>({click(){}})};
const location={hash:'#p1',protocol:'file:',origin:'null'},history={pushState(s,_,h){this.state=s;location.hash=h},replaceState(s,_,h){this.state=s;location.hash=h}};
const sandbox={document,window:{scrollTo(){},addEventListener(){}},location,history,URLSearchParams,structuredClone,crypto:crypto.webcrypto,console,navigator:{},Intl,Date,setTimeout,setInterval:()=>0,Blob,URL,
 localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>{saved[k]=v}}};
vm.runInNewContext(script,sandbox,{timeout:20000});
const {UI}=sandbox;vm.runInNewContext('globalThis.OR={O:ORDERS,P:regionalPlan,UI:ordersUI};',sandbox);const OR=sandbox.OR;const checks=[];
const check=(name,fn)=>{fn();checks.push(name);console.log('PASS',name)};
check('UI21-01 · трите екрана с 14 дневни колони',()=>{
 for(const n of [1,2,3,10,11,12,13]){
  UI.go(n,false);const markup=UI.body();assert.equal((markup.match(/class="[^"]*\breg-dayhead\b/g)||[]).length,14,'page '+n);
  assert.ok(!markup.includes('undefined'));assert.ok(!markup.includes('NaN'));
 }
});
check('UI21-02 · ден, седмица и налични ресурси',()=>{
 UI.go(1,false);UI.command('general-resource','driver');assert.deepEqual([...UI.opts().resourcePanels],['driver']);
 UI.command('general-columns','');assert.equal(UI.opts().resourcePanels.length,3);
 UI.command('day','2026-11-17');assert.equal(UI.opts().day,'2026-11-17');
 UI.command('layout','day');assert.match(UI.body(),/reg-layout-day/);
 UI.command('layout','week');assert.match(UI.body(),/reg-layout-week/);
});
check('UI21-03 · маршрут и предестинация се отварят',()=>{
 UI.go(12,false);UI.command('intermediate-demo','');let m=nodes['reg-dialog'].innerHTML;
 assert.match(m,/Предестинация преди обратния товар/);assert.match(m,/230 км/);assert.match(m,/50 км/);assert.match(m,/v21-plan-form/);
 assert.ok(!m.includes('NaN'));assert.ok(!m.includes('undefined'));
 UI.command('intermediate-route','demo-predestination:u|demo-internal-17');assert.match(nodes['reg-dialog'].innerHTML,/v21-route-form/);
 UI.open('open','demo-predestination:u');
});
check('UI21-04 · спот вариант и филтри по цена',()=>{
 UI.command('spot-demo','');const m=nodes['reg-dialog'].innerHTML;
 assert.match(m,/Няма подходяща предестинация/);assert.match(m,/Няма свързана борса/);assert.match(m,/ниска цена/);assert.match(m,/минималната обща цена/);
 UI.command('spot-new','demo-spot:u');assert.match(nodes['reg-dialog'].innerHTML,/Външен номер на офертата/);
});
check('UI21-05 · вграденото техническо задание',()=>{
 UI.command('technical','');assert.match(nodes['reg-dialog'].innerHTML,/Техническо задание/);assert.ok(nodes['reg-dialog'].classList.contains('v21-wide'));
});
async function run(){
 UI.open('open','demo-predestination:u');
 UI.command('intermediate-select','demo-predestination:u|demo-internal-17');
 await new Promise(r=>setImmediate(r));
 const ctx=UI.context();assert.equal(ctx.data.intermediates['demo-predestination:u'].orderId,'demo-internal-17');
 assert.match(nodes['reg-dialog'].innerHTML,/Зачислена предестинация/);
 assert.match(UI.body(),/50 км празни/);
 assert.ok(!ctx.open.some(o=>o.id==='demo-internal-17'));
 assert.ok(ctx.ops.some(o=>o.intermediate&&o.parentId==='demo-predestination:u'));
 checks.push('UI21-06 · изборът обновява карта, поръчки и свързана операция');
 console.log('PASS',checks.at(-1));
 fs.writeFileSync(path.join(root,'tests/ui_result.json'),JSON.stringify({checks:checks.length,passed:checks,method:'Full script execution in Node VM with minimal DOM; does not validate browser layout.'},null,2));
 
OR.UI.go();assert.match(nodes.sheet.innerHTML,/Поръчки и клиенти/);assert.match(nodes.sheet.innerHTML,/Входящи файлове/);checks.push('UI22-01 · отделен модул и свързана навигация');
await OR.UI.command('new-order','');assert.match(nodes['ord-dialog'].innerHTML,/ord-order-form/);assert.match(nodes['ord-dialog'].innerHTML,/Нотификация/);checks.push('UI22-02 · ръчно въвеждане на поръчка');
await OR.UI.command('close','');await OR.UI.command('new-client','');assert.match(nodes['ord-dialog'].innerHTML,/Попълни по VAT/);assert.match(nodes['ord-dialog'].innerHTML,/Лице за контакт/);checks.push('UI22-03 · клиентска форма и VAT');
await OR.UI.command('close','');await OR.UI.command('tab','import');assert.match(nodes.sheet.innerHTML,/data-order-drop=/);checks.push('UI22-04 · drag and drop зона');
await OR.UI.command('tab','mail');await OR.UI.command('demo-mail','');await new Promise(r=>setImmediate(r));await OR.UI.command('run-agent','');await new Promise(r=>setImmediate(r));
let order=OR.O.all(OR.P.read()).find(o=>o.number==='DEMO-MAIL-22');assert.ok(order);assert.equal(order.version,1);assert.equal(order.createdBy.name,'Агент Поръчки');
await OR.UI.command('demo-mail-change','');await new Promise(r=>setImmediate(r));await OR.UI.command('run-agent','');await new Promise(r=>setImmediate(r));
order=OR.O.all(OR.P.read()).find(o=>o.number==='DEMO-MAIL-22');assert.equal(order.version,2);assert.equal(order.unloadAt,'2026-11-22T16:00');checks.push('UI22-05 · писмо, автоматичен запис и изменение v2');
const orderContext=OR.P.context(OR.P.read());assert.equal(orderContext.byId.get(order.id+':u').when,'2026-11-22T16:00');checks.push('UI22-06 · новата версия обновява календарната карта');
console.log('TOTAL',checks.length);
fs.writeFileSync(path.join(root,'tests/ui_result.json'),JSON.stringify({checks:checks.length,passed:checks,method:'Node VM with a minimal DOM; browser layout not tested.'},null,2));

}
run().catch(e=>{console.error(e);process.exitCode=1});
