import io,os,tempfile,unittest,importlib.util,json,hashlib
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from openpyxl import Workbook
from reportlab.pdfgen import canvas
from PIL import Image,ImageDraw,ImageFont

HERE=Path(__file__).resolve().parent
TMP=tempfile.TemporaryDirectory(prefix='cee-test22-')
os.environ['CEE_DATA_DIR']=TMP.name
spec=importlib.util.spec_from_file_location('cee_local',HERE.parent/'backend/server.py')
server=importlib.util.module_from_spec(spec);spec.loader.exec_module(server)
TEXT='Client: Demo Logistics\nVAT: BG123456722\nOrder number: TEST-DOC22\nCargo: Boxes\nLoading address: GR Thessaloniki\nLoading date: 2026-11-20T08:00\nUnloading address: DE Berlin\nUnloading date: 2026-11-22T12:00\n'

class BackendTests(unittest.TestCase):
    def setUp(self):self.client=TestClient(server.app)
    def test_01_parse_labeled_order(self):
        rows=server.extract_fields(TEXT,'orders');self.assertEqual(rows[0]['number'],'TEST-DOC22');self.assertEqual(rows[0]['loadAddress'],'GR Thessaloniki');self.assertGreater(server.structured_score(rows),.95)
    def test_02_real_xlsx_bytes(self):
        wb=Workbook();ws=wb.active;ws.append(['name','vat','email']);ws.append(['Demo Client','BG123456722','demo@example.test']);stream=io.BytesIO();wb.save(stream)
        r=self.client.post('/api/ingest',data={'kind':'clients'},files={'file':('clients.xlsx',stream.getvalue(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')})
        self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['sheets'][0]['grid'][1][0],'Demo Client');self.assertEqual(r.json()['digest'],hashlib.sha256(stream.getvalue()).hexdigest())
    def test_03_real_pdf_text(self):
        stream=io.BytesIO();pdf=canvas.Canvas(stream);y=800
        for line in TEXT.splitlines():pdf.drawString(40,y,line);y-=20
        pdf.save();r=self.client.post('/api/ingest',data={'kind':'orders'},files={'file':('order.pdf',stream.getvalue(),'application/pdf')})
        self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['rows'][0]['number'],'TEST-DOC22');self.assertLess(r.json()['confidence'],.95)
    def test_04_real_image_ocr(self):
        image=Image.new('RGB',(1400,800),'white');draw=ImageDraw.Draw(image)
        font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',30)
        draw.multiline_text((35,35),TEXT,fill='black',font=font,spacing=15);stream=io.BytesIO();image.save(stream,format='PNG')
        r=self.client.post('/api/ingest',data={'kind':'orders'},files={'file':('order.png',stream.getvalue(),'image/png')})
        self.assertEqual(r.status_code,200,r.text);self.assertEqual(r.json()['sourceType'],'ocr');self.assertIn('TEST-DOC22',r.json()['text']);self.assertLess(r.json()['confidence'],.95)
    def test_05_invalid_file_and_kind(self):
        r=self.client.post('/api/ingest',data={'kind':'clients'},files={'file':('run.exe',b'no','application/octet-stream')});self.assertEqual(r.status_code,422)
        r=self.client.post('/api/ingest',data={'kind':'bad'},files={'file':('x.pdf',b'no','application/pdf')});self.assertEqual(r.status_code,400)
    def test_06_vat_validation_without_network(self):
        self.assertEqual(self.client.get('/api/vat?number=not-a-vat').status_code,400)
    def test_07_mail_requires_actual_authorization(self):
        server.TOKENS.clear();r=self.client.get('/api/mail/status');self.assertEqual(r.json(),{'outlook':False,'gmail':False});self.assertEqual(self.client.get('/api/mail/messages').status_code,409)
        with patch.dict(os.environ,{'MS_CLIENT_ID':'','GOOGLE_CLIENT_ID':''}):self.assertEqual(self.client.post('/api/mail/connect/outlook',json={}).status_code,409)
    def test_08_oauth_state_and_origin(self):
        self.assertEqual(self.client.get('/api/mail/callback/outlook?state=bad&code=x').status_code,400)
        self.assertEqual(self.client.post('/api/mail/connect/outlook',json={},headers={'origin':'https://unrelated.example'}).status_code,403)
    def test_09_mail_html_is_plain_data(self):
        text=server.plain('<p>Order: X</p><script>doBad()</script><img src="https://example.test/x">')
        self.assertIn('Order: X',text);self.assertNotIn('doBad',text)

if __name__=='__main__':
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(BackendTests);result=unittest.TextTestRunner(verbosity=2).run(suite)
    (HERE/'backend_test_results22.json').write_text(json.dumps({'checks':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),'external_accounts_connected':False,'live_vat_service_tested':False},indent=2))
    TMP.cleanup();raise SystemExit(0 if result.wasSuccessful() else 1)
