(function () {
  var T = window.SITE.text || {};
  window.FIELDS.forEach(function (f) {
    var v = T[f[0]]; if (v === undefined) return;
    var tail = / >text$/.test(f[2]), sel = f[2].replace(/ >text$/, "");
    document.querySelectorAll(sel).forEach(function (el) {
      if (tail) { var n = el.lastChild; while (n && n.nodeType !== 3) n = n.previousSibling; if (n) n.nodeValue = " " + v.replace(/^\s+/, ""); return; }
      if (el.querySelector("button")) { el.firstChild.nodeValue = v; return; }
      el.textContent = v; el.style.whiteSpace = "pre-line";
    });
  });
})();
