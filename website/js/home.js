/* Home page: photo + text form, model status, sending the report. */
(function () {
  var C = window.CR_CONFIG, T = window.CR_I18N.t;
  var file = null, previewUrl = null, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  var input = $("file"), drop = $("drop"), prev = $("preview"), prevImg = $("preview-img"),
      text = $("text"), count = $("count"), btn = $("assess"), err = $("err"), stat = $("status"), statTxt = $("status-text");
  var errKey = null;

  function showErr(key) { errKey = key; err.textContent = key ? T(key) : ""; err.hidden = !key; }
  function refresh() {
    count.textContent = text.value.length + " / " + C.MAX_TEXT_CHARS;
    btn.disabled = busy || !(file || text.value.trim());
  }

  function setFile(f) {
    if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
    file = f;
    drop.hidden = !!f; prev.hidden = !f;
    if (f) { previewUrl = URL.createObjectURL(f); prevImg.src = previewUrl; }
    refresh();
  }
  function choose(f) {
    if (!f) return;
    if (!/^image\/(jpeg|png)$/.test(f.type)) { showErr("err.type"); return; }
    if (f.size > C.MAX_IMAGE_MB * 1024 * 1024) { showErr("err.size"); return; }
    showErr(null); setFile(f);
  }

  input.addEventListener("change", function () { choose(input.files[0]); input.value = ""; });
  $("remove").addEventListener("click", function () { setFile(null); showErr(null); });
  ["dragenter", "dragover"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (n) { drop.addEventListener(n, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
  drop.addEventListener("drop", function (e) { choose(e.dataTransfer.files[0]); });
  text.addEventListener("input", function () { showErr(null); refresh(); });
  text.setAttribute("maxlength", C.MAX_TEXT_CHARS);

  /* model status line */
  var statKey = "status.off";
  function setStatus(key, cls) { statKey = key; stat.className = "status " + cls; statTxt.textContent = T(key); }
  if (!C.API_URL) setStatus("status.off", "off");
  else if (!C.HEALTH_URL) setStatus("status.on", "on");
  else {
    setStatus("status.down", "off");
    var ctl = new AbortController(), to = setTimeout(function () { ctl.abort(); }, 5000);
    fetch(C.HEALTH_URL, { signal: ctl.signal }).then(function (r) { clearTimeout(to); if (r.ok) setStatus("status.on", "on"); }).catch(function () {});
  }
  document.addEventListener("cr:lang", function () { statTxt.textContent = T(statKey); if (errKey) err.textContent = T(errKey); if (busy) btn.textContent = T("home.assessing"); });

  /* small jpeg copy of the photo to keep in History */
  function thumb(f) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(f), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        try { resolve(c.toDataURL("image/jpeg", 0.8)); } catch (e) { resolve(null); }
      };
      im.onerror = function () { URL.revokeObjectURL(url); resolve(null); };
      im.src = url;
    });
  }

  function setBusy(b) { busy = b; btn.textContent = T(b ? "home.assessing" : "home.assess"); btn.setAttribute("aria-busy", b ? "true" : "false"); refresh(); }

  $("report-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var msg = text.value.trim();
    if (!file && !msg) { showErr("home.need"); return; }
    if (!C.API_URL) { showErr("err.notconn"); return; }   // never invent a result
    showErr(null); setBusy(true);

    var fd = new FormData();
    if (file) fd.append("image", file);
    if (msg) fd.append("text", msg);
    var ctl = new AbortController(), timedOut = false;
    var to = setTimeout(function () { timedOut = true; ctl.abort(); }, C.REQUEST_TIMEOUT_MS);

    fetch(C.API_URL, { method: "POST", body: fd, signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw { key: "err.server" }; return r.json().catch(function () { throw { key: "err.bad" }; }); })
      .then(function (raw) {
        clearTimeout(to);
        var res;
        try { res = window.CR_ADAPT.adapt(raw); } catch (x) { throw { key: "err.bad" }; }
        var pr = window.CR_PRIORITY.compute(res);
        return (file ? thumb(file) : Promise.resolve(null)).then(function (img) {
          var id = window.CR_STORE.add({ text: msg, places: res.places, level: pr.level, score: pr.score, low: pr.low,
            damage: res.damage, informative: res.informative, category: res.category, image: img });
          location.href = "result.html?id=" + encodeURIComponent(id);
        });
      })
      .catch(function (x) {
        clearTimeout(to); setBusy(false);
        showErr(x && x.key ? x.key : timedOut ? "err.timeout" : "err.network");
      });
  });

  refresh();
})();
