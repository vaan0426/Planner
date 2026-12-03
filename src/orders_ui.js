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
