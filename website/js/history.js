/* History page: list, priority filter, search, clear. */
(function () {
  var T = window.CR_I18N.t;
  var box = document.getElementById("list"), search = document.getElementById("hs"), filt = "all", items = null, failed = false;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function load() {
    try { items = window.CR_STORE.list(); failed = false; } catch (e) { failed = true; items = []; }
  }

  function render() {
    var fb = document.querySelectorAll("#filter button"), i;
    for (i = 0; i < fb.length; i++) fb[i].setAttribute("aria-pressed", fb[i].getAttribute("data-f") === filt ? "true" : "false");
    if (failed) { box.innerHTML = '<p class="empty-box" role="alert">' + esc(T("hist.error")) + "</p>"; return; }
    if (!items.length) {
      box.innerHTML = '<div class="empty-box"><div class="empty-h">' + esc(T("hist.empty")) + "</div><p>" + esc(T("hist.empty.d")) + '</p><a class="btn btn-red" href="index.html">' + esc(T("hist.assess")) + "</a></div>";
      document.getElementById("clear").hidden = true; return;
    }
    document.getElementById("clear").hidden = false;
    var qs = search.value.trim().toLowerCase();
    var shown = items.filter(function (r) {
      if (filt !== "all" && r.level !== filt) return false;
      if (!qs) return true;
      return ((r.text || "") + " " + (r.places || []).join(" ")).toLowerCase().indexOf(qs) >= 0;
    });
    if (!shown.length) { box.innerHTML = '<p class="empty-box">' + esc(T("hist.nomatch")) + "</p>"; return; }
    var loc = window.CR_I18N.lang === "en" ? "en-GB" : window.CR_I18N.lang;
    box.innerHTML = '<ul class="hist">' + shown.map(function (r) {
      var title = r.text ? (r.text.length > 70 ? r.text.slice(0, 70).trim() + "…" : r.text) : T("hist.photoonly");
      var when; try { when = new Date(r.time).toLocaleString(loc, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch (e) { when = new Date(r.time).toLocaleString(); }
      var place = r.places && r.places.length ? r.places[0] : T("res.noloc");
      var th = r.image ? '<img class="thumb" src="' + r.image + '" alt="' + esc(T("hist.thumb")) + '">' : '<div class="thumb thumb-none" role="img" aria-label="' + esc(T("hist.textonly")) + '"><span>' + esc(T("hist.textonly")) + "</span></div>";
      return "<li>" + th + '<div class="h-main"><div class="h-title">' + esc(title) + '</div><div class="h-meta">' + esc(when) + " · " + esc(place) + "</div></div>" +
        '<span class="pill pill-' + r.level + '"><span class="dot dot-' + r.level + '" aria-hidden="true"></span>' + esc(T("pri." + r.level)) + "</span>" +
        '<a class="link-bold" href="result.html?id=' + encodeURIComponent(r.id) + '">' + esc(T("hist.view")) + "</a></li>";
    }).join("") + "</ul>";
  }

  document.getElementById("filter").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; filt = b.getAttribute("data-f"); render();
  });
  search.addEventListener("input", render);
  document.getElementById("clear").addEventListener("click", function () {
    if (window.confirm(T("hist.confirm"))) { window.CR_STORE.clear(); load(); render(); }
  });
  document.addEventListener("cr:lang", render);

  box.innerHTML = '<p class="muted">' + esc(T("hist.loading")) + "</p>";
  setTimeout(function () { load(); render(); }, 0);
})();
