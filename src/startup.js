(function () {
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
})();
