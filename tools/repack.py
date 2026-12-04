from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
file=root/'CEE_Planer_Demo_v1_22_KS46-47_2026.html'
text=file.read_text();matches=[m for m in re.finditer(r'<script([^>]*)>([\s\S]*?)</script>',text) if 'id="payload"' not in m[1] and 'cee-xlsx-library' not in m[1] and 'cee-startup' not in m[1]]
assert len(matches)==1
js=(root/'src/app.js').read_text();assert '</script' not in js.lower()
m=matches[0];text=text[:m.start(2)]+js+text[m.end(2):]
text=re.sub(r'<style[^>]*>[\s\S]*?</style>','',text)
text=text.replace('</head>','<style>'+(root/'src/styles.css').read_text()+'</style></head>',1)
file.write_text(text);print('Updated',file.name)
