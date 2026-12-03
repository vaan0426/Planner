"""CEE v1.22 local adapter: XLS/PDF/OCR, VAT lookup and delegated mail.
Runs on 127.0.0.1. Credentials stay in server memory/environment, never HTML.
Order approval, versions and calendar projections live in the demo's common store.
"""
from __future__ import annotations
import asyncio,base64,hashlib,html,io,json,os,re,secrets,shutil,sqlite3,subprocess,tempfile,time
from pathlib import Path
from urllib.parse import urlencode
from xml.etree import ElementTree as ET
from html.parser import HTMLParser
from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI,UploadFile,File,Form,HTTPException,Request
from fastapi.responses import FileResponse,HTMLResponse,RedirectResponse

ROOT=Path(__file__).resolve().parents[1]
for line in (Path(__file__).with_name('config.env').read_text().splitlines() if Path(__file__).with_name('config.env').exists() else []):
    if line.strip() and not line.lstrip().startswith('#') and '=' in line:
        key,value=line.split('=',1)
        if re.fullmatch(r'[A-Z_][A-Z0-9_]*',key.strip()):os.environ.setdefault(key.strip(),value.strip().strip('"').strip("'"))
DATA=Path(os.environ.get('CEE_DATA_DIR',str(ROOT/'app_data')))
MAX_BYTES=20*1024*1024
TOKENS={}
OAUTH_STATES={}
CURSORS={}
ALIASES={
 'name':['client','customer','company','name','клиент','фирма','име'],
 'vat':['vat','vat number','vat no','ддс','еик','булстат'],
 'country':['country','държава'],'address':['address','адрес'],
 'email':['email','e-mail','имейл','мейл'],'phone':['phone','telephone','tel','телефон'],
 'contact':['contact','contact person','лице за контакт'],
 'number':['order','order no','order number','номер поръчка','номер на поръчка','поръчка'],
 'reference':['reference','ref','референция'],'cargo':['cargo','goods','стока','вид стока'],
 'pallets':['pallets','палети','брой палети'],'weightKg':['weight','weight kg','тегло','тегло кг'],
 'loadAddress':['loading address','load address','pickup address','товарен адрес','адрес товарене'],
 'unloadAddress':['unloading address','unload address','delivery address','разтоварен адрес','адрес разтоварване'],
 'loadAt':['loading date','load date','pickup date','дата товарене','товарене'],
 'unloadAt':['unloading date','unload date','delivery date','дата разтоварване','разтоварване'],
 'adr':['adr','адр'],'notification':['notification','нотификация'],'commercialType':['commercial type','вид превоз'],
}

def db():
    DATA.mkdir(parents=True,exist_ok=True)
    conn=sqlite3.connect(DATA/'inbox.sqlite3')
    conn.execute('CREATE TABLE IF NOT EXISTS messages(id TEXT PRIMARY KEY, provider TEXT, revision TEXT, payload TEXT, received REAL)')
    return conn

def extract_fields(text:str,kind:str):
    row={}
    for line in text.splitlines():
        match=re.match(r'^\s*([^:：]{1,55})\s*[:：]\s*(.*?)\s*$',line)
        if not match:continue
        key,value=match.groups();key=key.strip().lower().rstrip('.')
        for field,names in ALIASES.items():
            if key in names and value and field not in row:row[field]=value
    if 'email' not in row:
        found=re.search(r'\b[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}\b',text,re.I)
        if found:row['email']=found.group(0)
    if 'vat' not in row:
        found=re.search(r'\b(?:BG|EL|GR|RO|DE|AT|PL|CZ|NL|BE|FR|IT|ES)[\s\-]?[A-Z0-9]{6,13}\b',text)
        if found:row['vat']=re.sub(r'[\s\-]','',found.group(0))
    if kind=='clients':row={k:v for k,v in row.items() if k in ['name','vat','country','address','email','phone','contact']}
    return [row] if row else []

def structured_score(rows):
    required=['number','cargo','loadAddress','loadAt','unloadAddress','unloadAt']
    return .98 if len(rows)==1 and all(rows[0].get(k) for k in required) else .6

def ocr_image(content:bytes):
    from PIL import Image,ImageOps
    if not shutil.which('tesseract'):raise ValueError('За снимки е нужен Tesseract OCR с езиците bul и eng. Виж README.')
    image=Image.open(io.BytesIO(content))
    if image.width*image.height>40_000_000:raise ValueError('Снимката е твърде голяма.')
    image=ImageOps.exif_transpose(image).convert('RGB')
    language=os.environ.get('CEE_OCR_LANG','bul+eng')
    installed=subprocess.run(['tesseract','--list-langs'],capture_output=True,text=True,timeout=10).stdout
    requested=language.split('+');available=[lang for lang in requested if lang in installed.splitlines()]
    if not available:raise ValueError('Няма инсталиран език за OCR.')
    warnings=[] if len(available)==len(requested) else ['Липсва език за OCR: '+', '.join(x for x in requested if x not in available)+'. Провери разпознатите полета.']
    with tempfile.TemporaryDirectory(prefix='cee-ocr-') as td:
        path=Path(td)/'input.png';image.save(path)
        r=subprocess.run(['tesseract',str(path),'stdout','-l','+'.join(available),'--psm','6'],capture_output=True,text=True,timeout=45)
        if r.returncode:raise ValueError('OCR не успя да прочете изображението.')
    return r.stdout,warnings

def extract_document(content:bytes,name:str,kind:str):
    ext=Path(name).suffix.lower();digest=hashlib.sha256(content).hexdigest();warnings=[]
    if len(content)>MAX_BYTES:raise ValueError('Максимален размер: 20 MB.')
    if ext in ['.xlsx','.xls']:
        sheets=[]
        if ext=='.xlsx':
            from openpyxl import load_workbook
            book=load_workbook(io.BytesIO(content),read_only=True,data_only=True,keep_links=False)
            for sheet in book:
                if sheet.max_row>5001:raise ValueError('Листът има над 5000 реда.')
                sheets.append({'name':sheet.title,'grid':[[v.isoformat(timespec='minutes') if hasattr(v,'hour') else v.isoformat() if hasattr(v,'isoformat') else '' if v is None else str(v) for v in row] for row in sheet.iter_rows(values_only=True)]})
            book.close()
        else:
            import xlrd
            book=xlrd.open_workbook(file_contents=content)
            for sheet in book.sheets():
                if sheet.nrows>5001:raise ValueError('Листът има над 5000 реда.')
                grid=[]
                for ri in range(sheet.nrows):
                    row=[]
                    for ci in range(sheet.ncols):
                        cell=sheet.cell(ri,ci)
                        if cell.ctype==xlrd.XL_CELL_DATE:value=xlrd.xldate.xldate_as_datetime(cell.value,book.datemode).isoformat(timespec='minutes')
                        else:value=str(cell.value) if cell.value is not None else ''
                        row.append(value)
                    grid.append(row)
                sheets.append({'name':sheet.name,'grid':grid})
        return {'sheets':sheets,'sourceType':'excel','confidence':1,'digest':digest,'warnings':warnings}
    if ext=='.pdf':
        from pypdf import PdfReader
        reader=PdfReader(io.BytesIO(content));text=''
        if reader.is_encrypted:raise ValueError('Защитен PDF. Подай отключено копие.')
        if len(reader.pages)>30:raise ValueError('Максимум 30 страници на документ.')
        for page in reader.pages:text+=(page.extract_text() or '')+'\n'
        source='pdf'
        if len(text.strip())<30:
            import fitz
            scanned=fitz.open(stream=content,filetype='pdf');texts=[]
            if len(scanned)>10:raise ValueError('Сканиран PDF: максимум 10 страници на партида.')
            for page in scanned:
                pix=page.get_pixmap(matrix=fitz.Matrix(2,2));parsed,warn=ocr_image(pix.tobytes('png'));texts.append(parsed);warnings+=warn
            text='\n'.join(texts);source='ocr'
    elif ext in ['.png','.jpg','.jpeg','.webp','.tiff','.tif']:
        text,warnings=ocr_image(content);source='ocr'
    else:raise ValueError('Неподдържан формат. Използвай Excel, PDF или снимка.')
    return {'rows':extract_fields(text,kind),'text':text[:200000],'sourceType':source,'confidence':.75 if source=='ocr' else .9,'digest':digest,'warnings':list(dict.fromkeys(warnings))}

class PlainText(HTMLParser):
    def __init__(self):super().__init__();self.parts=[];self.skip=0
    def handle_starttag(self,tag,attrs):
        if tag in ['script','style']:self.skip+=1
        if tag in ['p','div','br','tr','li']:self.parts.append('\n')
    def handle_endtag(self,tag):
        if tag in ['script','style'] and self.skip:self.skip-=1
    def handle_data(self,data):
        if not self.skip:self.parts.append(data)
def plain(body):
    parser=PlainText();parser.feed(body);return html.unescape(''.join(parser.parts))

def config(provider):
    port=os.environ.get('CEE_PORT','8765');redirect=f'http://127.0.0.1:{port}/api/mail/callback/{provider}'
    if provider=='outlook':
        tenant=os.environ.get('MS_TENANT_ID','common')
        if not re.fullmatch(r'[A-Za-z0-9.\-]+',tenant):raise ValueError('Невалиден Microsoft tenant.')
        return {'id':os.environ.get('MS_CLIENT_ID'),'secret':os.environ.get('MS_CLIENT_SECRET',''),'redirect':redirect,'authorize':f'https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize','token':f'https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token','scope':'openid offline_access https://graph.microsoft.com/Mail.Read'}
    if provider=='gmail':return {'id':os.environ.get('GOOGLE_CLIENT_ID'),'secret':os.environ.get('GOOGLE_CLIENT_SECRET',''),'redirect':redirect,'authorize':'https://accounts.google.com/o/oauth2/v2/auth','token':'https://oauth2.googleapis.com/token','scope':'https://www.googleapis.com/auth/gmail.readonly'}
    raise ValueError('Неподдържана поща.')

async def access_token(provider):
    item=TOKENS.get(provider)
    if not item:raise ValueError('Пощата не е свързана.')
    if item.get('expires_at',0)>time.time()+60:return item['access_token']
    if not item.get('refresh_token'):raise ValueError('Достъпът е изтекъл. Свържи пощата отново.')
    cfg=config(provider);payload={'grant_type':'refresh_token','refresh_token':item['refresh_token'],'client_id':cfg['id']}
    if cfg['secret']:payload['client_secret']=cfg['secret']
    async with httpx.AsyncClient(timeout=20) as client:
        r=await client.post(cfg['token'],data=payload);r.raise_for_status();new=r.json()
    TOKENS[provider]={**item,**new,'expires_at':time.time()+new.get('expires_in',3600)}
    return TOKENS[provider]['access_token']

def gmail_text(payload):
    parts=payload.get('parts') or [payload];texts=[]
    for part in parts:
        if part.get('parts'):texts.append(gmail_text(part));continue
        encoded=part.get('body',{}).get('data','')
        if encoded and part.get('mimeType') in ['text/plain','text/html']:
            t=base64.urlsafe_b64decode(encoded+'='*(-len(encoded)%4)).decode('utf-8',errors='replace');texts.append(plain(t) if part['mimeType']=='text/html' else t)
    return '\n'.join(texts)

async def sync_mail(provider):
    token=await access_token(provider);messages=[]
    async with httpx.AsyncClient(timeout=25,headers={'Authorization':'Bearer '+token}) as client:
        if provider=='outlook':
            url=CURSORS.get(provider) or 'https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages/delta?$select=id,subject,from,body,receivedDateTime,internetMessageId,conversationId,changeKey&$top=25'
            for _ in range(8):
                # Follow only authoritative Graph pagination, never a URL from a mail body.
                if not url.startswith('https://graph.microsoft.com/'):raise ValueError('Невалиден курсор на пощата.')
                r=await client.get(url,headers={'Prefer':'IdType="ImmutableId"'});r.raise_for_status();result=r.json()
                for m in result.get('value',[]):
                    if '@removed' in m:continue
                    text=plain(m.get('body',{}).get('content',''));sender=m.get('from',{}).get('emailAddress',{}).get('address','')
                    messages.append({'id':'outlook:'+m['id'],'mailboxId':'outlook','subject':m.get('subject',''),'sender':sender,'text':text,'receivedAt':m.get('receivedDateTime'),
                      'revision':hashlib.sha256((m.get('subject','')+'\n'+text).encode()).hexdigest(),'rows':extract_fields(text,'orders'),'confidence':structured_score(extract_fields(text,'orders')),'sourceMessageId':m.get('internetMessageId','')})
                url=result.get('@odata.nextLink')
                if url:CURSORS[provider]=url
                if not url:
                    CURSORS[provider]=result.get('@odata.deltaLink');break
        else:
            r=await client.get('https://gmail.googleapis.com/gmail/v1/users/me/messages',params={'maxResults':25,'q':'newer_than:14d'});r.raise_for_status()
            for m in r.json().get('messages',[]):
                r=await client.get('https://gmail.googleapis.com/gmail/v1/users/me/messages/'+m['id'],params={'format':'full'});r.raise_for_status();item=r.json();payload=item.get('payload',{})
                headers={x['name'].lower():x['value'] for x in payload.get('headers',[])};text=gmail_text(payload);sender=headers.get('from','');found=re.search(r'<([^>]+)>',sender)
                if found:sender=found.group(1)
                messages.append({'id':'gmail:'+item['id'],'mailboxId':'gmail','subject':headers.get('subject',''),'sender':sender,'text':text,
                  'receivedAt':__import__('datetime').datetime.fromtimestamp(int(item['internalDate'])/1000,__import__('datetime').timezone.utc).isoformat(),
                  'revision':hashlib.sha256((headers.get('subject','')+'\n'+text).encode()).hexdigest(),'rows':extract_fields(text,'orders'),'confidence':structured_score(extract_fields(text,'orders')),'sourceMessageId':headers.get('message-id','')})
    with db() as conn:
        for m in messages:conn.execute('INSERT OR REPLACE INTO messages VALUES(?,?,?,?,?)',(m['id'],provider,m['revision'],json.dumps(m),time.time()))
    return messages

async def poll_mail():
    while True:
        for provider in list(TOKENS):
            try:await sync_mail(provider)
            except Exception:pass  # Status remains visible; no credential or mail body is logged.
        await asyncio.sleep(60)

@asynccontextmanager
async def lifespan(app):
    with db():pass
    task=asyncio.create_task(poll_mail())
    yield
    task.cancel()

app=FastAPI(title='CEE v1.22 local adapter',lifespan=lifespan)

@app.middleware('http')
async def local_only(request:Request,call_next):
    host=request.headers.get('host','').split(':')[0]
    if host not in ['127.0.0.1','localhost','testserver']:return HTMLResponse('Локален достъп.',status_code=403)
    if request.method=='POST':
        origin=request.headers.get('origin')
        if origin and origin not in [f'http://127.0.0.1:{os.environ.get("CEE_PORT","8765")}',f'http://localhost:{os.environ.get("CEE_PORT","8765")}']:return HTMLResponse('Непозволен origin.',status_code=403)
    return await call_next(request)

@app.get('/')
def index():return FileResponse(ROOT/'CEE_Planer_Demo_v1_22_KS46-47_2026.html',media_type='text/html')

@app.post('/api/ingest')
async def ingest(file:UploadFile=File(...),kind:str=Form('orders')):
    if kind not in ['orders','clients']:raise HTTPException(400,'Невалиден вид импорт.')
    content=await file.read(MAX_BYTES+1)
    if len(content)>MAX_BYTES:raise HTTPException(413,'Файлът е над 20 MB.')
    try:result=await asyncio.to_thread(extract_document,content,file.filename or 'document',kind)
    except Exception as e:raise HTTPException(422,str(e))
    folder=DATA/'documents';folder.mkdir(parents=True,exist_ok=True);ext=Path(file.filename or '').suffix.lower()
    document_id=result['digest'];(folder/(document_id+ext)).write_bytes(content);result['documentId']=document_id
    return result

@app.get('/api/vat')
async def vat(number:str):
    value=re.sub(r'[\s.\-]','',number.upper()).replace('GR','EL',1)
    if not re.fullmatch(r'[A-Z]{2}[A-Z0-9]{2,14}',value):raise HTTPException(400,'VAT трябва да включва държава и номер.')
    country,num=value[:2],value[2:]
    if country not in {'AT','BE','BG','HR','CY','CZ','DK','EE','EL','ES','FI','FR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK','XI'}:raise HTTPException(400,'Държавата не се поддържа от VIES справката.')
    request=f'''<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:v="urn:ec.europa.eu:taxud:vies:services:checkVat:types"><soap:Body><v:checkVat><v:countryCode>{country}</v:countryCode><v:vatNumber>{num}</v:vatNumber></v:checkVat></soap:Body></soap:Envelope>'''
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r=await client.post('https://ec.europa.eu/taxation_customs/vies/services/checkVatService',content=request,headers={'Content-Type':'text/xml; charset=utf-8','SOAPAction':'""'});r.raise_for_status()
        parsed=ET.fromstring(r.content);values={e.tag.rsplit('}',1)[-1]:(e.text or '').strip() for e in parsed.iter()}
        if 'valid' not in values:return {'status':'unavailable','message':'Регистърът не върна потвърждение. Опитай отново.','country':country}
        return {'status':'valid' if values['valid']=='true' else 'invalid','country':'GR' if country=='EL' else country,
          'name':'' if values.get('name') in ['---','None'] else values.get('name',''),'address':'' if values.get('address') in ['---','None'] else values.get('address',''),
          'checkedAt':values.get('requestDate'),'source':'VIES','message':'Контактите се допълват от клиента.'}
    except Exception:return {'status':'unavailable','message':'VAT регистърът не е достъпен. Няма автоматично потвърждение.'}

@app.get('/api/mail/status')
def mail_status():return {p:p in TOKENS for p in ['outlook','gmail']}

@app.post('/api/mail/connect/{provider}')
def connect(provider:str):
    try:cfg=config(provider)
    except ValueError as e:raise HTTPException(400,str(e))
    if not cfg['id']:raise HTTPException(409,'Не е настроено приложение за '+provider+'. Попълни конфигурацията на локалния помощник според техническото задание.')
    state=secrets.token_urlsafe(32);verifier=secrets.token_urlsafe(64);challenge=base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b'=').decode()
    OAUTH_STATES[state]={'provider':provider,'verifier':verifier,'expires':time.time()+600}
    params={'client_id':cfg['id'],'redirect_uri':cfg['redirect'],'response_type':'code','scope':cfg['scope'],'state':state,'code_challenge':challenge,'code_challenge_method':'S256'}
    if provider=='gmail':params.update({'access_type':'offline','prompt':'consent'})
    return {'url':cfg['authorize']+'?'+urlencode(params)}

@app.get('/api/mail/callback/{provider}')
async def callback(provider:str,state:str='',code:str='',error:str=''):
    saved=OAUTH_STATES.pop(state,None)
    if not saved or saved['provider']!=provider or saved['expires']<time.time():raise HTTPException(400,'Невалидна или изтекла сесия.')
    if error or not code:return HTMLResponse('Достъпът до пощата не е предоставен.',status_code=400)
    cfg=config(provider);payload={'client_id':cfg['id'],'redirect_uri':cfg['redirect'],'grant_type':'authorization_code','code':code,'code_verifier':saved['verifier']}
    if cfg['secret']:payload['client_secret']=cfg['secret']
    async with httpx.AsyncClient(timeout=20) as client:
        r=await client.post(cfg['token'],data=payload)
    if not r.is_success:return HTMLResponse('Неуспешно свързване. Провери конфигурацията и разрешението.',status_code=400)
    token=r.json();TOKENS[provider]={**token,'expires_at':time.time()+token.get('expires_in',3600)}
    return HTMLResponse('<html lang="bg"><meta charset="utf-8"><h2>Пощата е свързана.</h2><p>Върни се в планера и избери „Провери пощата“.</p></html>')

@app.get('/api/mail/messages')
async def messages():
    if not TOKENS:raise HTTPException(409,'Първо свържи поща чрез Outlook или Gmail.')
    errors=[]
    for provider in list(TOKENS):
        try:await sync_mail(provider)
        except Exception:errors.append(provider+' · синхронизацията изисква проверка')
    with db() as conn:items=[json.loads(row[0]) for row in conn.execute('SELECT payload FROM messages ORDER BY received DESC LIMIT 200')]
    return {'messages':items,'warnings':errors}

if __name__=='__main__':
    import uvicorn
    uvicorn.run(app,host='127.0.0.1',port=int(os.environ.get('CEE_PORT','8765')))
