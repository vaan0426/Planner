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
