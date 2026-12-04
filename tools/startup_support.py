"""Visible startup and download guidance; preserves planner data and layout."""
import re

BOOT_JS = r'''(function () {
  "use strict";
  var done = false;
  var panel = document.getElementById("cee-boot");
  var title = document.getElementById("cee-boot-title");
  var detail = document.getElementById("cee-boot-detail");
  function fail(message) {
    if (done || !panel) return;
    title.textContent = "Планерът не успя да стартира";
    detail.textContent = String(message || "JavaScript не е изпълнен. Свалете HTML файла и го отворете в браузър.");
    panel.setAttribute("data-state", "error");
  }
  window.CEE_BOOT = {
    ready: function () { done = true; if (panel) panel.hidden = true; },
    fail: fail
  };
  if (typeof window.structuredClone !== "function") {
    window.structuredClone = function (value) { return JSON.parse(JSON.stringify(value)); };
  }
  if (typeof Object.hasOwn !== "function") {
    Object.hasOwn = function (object, key) { return Object.prototype.hasOwnProperty.call(object, key); };
  }
  window.addEventListener("error", function (event) { if (event.message) fail(event.message); });
  window.addEventListener("unhandledrejection", function (event) {
    fail(event.reason && event.reason.message || event.reason);
  });
  window.setTimeout(function () {
    if (!done) fail("Не е завършено първоначалното зареждане. Отворете сваления HTML файл в актуален Edge, Chrome или Firefox. Ако проблемът остане, изпратете снимка на този екран.");
  }, 15000);
})();'''

BOOT_CSS = '''/* CEE startup */
#cee-boot{position:fixed;inset:0;z-index:9999;overflow:auto;background:#f4f8fa;color:#142942;font:16px/1.6 "Segoe UI",Arial,sans-serif;padding:clamp(24px,8vw,100px)}
#cee-boot[hidden]{display:none}
#cee-boot>section{max-width:760px;margin:auto;padding:28px;background:#fff;border:1px solid #d5e1eb;border-radius:12px;box-shadow:0 10px 40px #17354f12}
#cee-boot h1{font-size:27px;margin:0 0 16px}#cee-boot p{margin:10px 0}
#cee-boot-detail{white-space:pre-wrap;overflow-wrap:anywhere;color:#536a7c}
#cee-boot[data-state="error"] #cee-boot-title{color:#a52c2c}
/* End CEE startup */'''

BOOT_HTML = '''<aside id="cee-boot" role="status" aria-live="polite"><section>
<h1 id="cee-boot-title">Зареждане на планера…</h1>
<p id="cee-boot-detail">Подготвят се календарите и поръчките.</p>
<p><b>Ако този екран остане:</b> свалете HTML файла и го отворете от папка „Изтегляния“ в Edge, Chrome или Firefox.</p>
<p>Прегледът на кода в GitHub или на прикачен файл в поща не стартира програмата. От ZIP първо изберете „Извлечи всички“, след това отворете START.html.</p>
<noscript><p><b>JavaScript е изключен в този преглед.</b> Отворете изтегления HTML в браузър.</p></noscript>
</section></aside>'''

READY = 'if(window.CEE_BOOT)window.CEE_BOOT.ready();'

def install(source):
    if 'id="cee-boot"' not in source:
        source = source.replace('<body>', '<body>\n' + BOOT_HTML, 1)
    if 'id="cee-startup"' not in source:
        source = source.replace('<script type="application/json" id="payload">', '<script id="cee-startup">' + BOOT_JS + '</script>\n<script type="application/json" id="payload">', 1)
    if '/* CEE startup */' not in source:
        source = source.replace('</head>', '<style>' + BOOT_CSS + '</style></head>', 1)
    source = source.replace('ДЕМО · Транспортен планер CEE · v1.20 · КС 46–47', 'Транспортен планер CEE · v1.22 · КС 46–47')
    if READY not in source:
        source = source.replace('\nloadHash();', '\nloadHash();\n' + READY, 1)
    return source

if __name__ == '__main__':
    import sys
    from pathlib import Path
    for arg in sys.argv[1:]:
        path=Path(arg)
        path.write_text(install(path.read_text()))
