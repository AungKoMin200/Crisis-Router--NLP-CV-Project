/* Result page: shows one assessment from History, or a clearly labelled sample. */
(function () {
  var T = window.CR_I18N.t, P = window.CR_PRIORITY;
  var q = new URLSearchParams(location.search), root = document.getElementById("result");
  var rec = null, sample = false;

  if (q.get("sample")) {
    sample = true;
    rec = { damage: { little_or_no_damage: 0.05, mild_damage: 0.15, severe_damage: 0.8 }, informative: 0.86,
      category: { not_humanitarian: 0.02, other_relevant: 0.08, rescue_donation: 0.1, infrastructure_damage: 0.7, people_affected: 0.1 },
      places: ["Mandalay"], image: null };
    var pr = P.compute(rec); rec.level = pr.level; rec.low = pr.low;
  } else if (q.get("id")) rec = window.CR_STORE.get(q.get("id"));

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var ICON_WARN = '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true"><path d="M22 6l17 30H5L22 6z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 17v10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="22" cy="31.5" r="1.7" fill="currentColor"/></svg>';
  var ICON_PIN = '<svg width="20" height="20" viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 27s9-7.5 9-14a9 9 0 10-18 0c0 6.5 9 14 9 14z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="15" cy="13" r="3.2" stroke="currentColor" stroke-width="2.2"/></svg>';
  var ICON_INFO = '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true"><circle cx="13" cy="13" r="11" stroke="currentColor" stroke-width="1.8"/><path d="M13 7.5v7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="18.5" r="1.3" fill="currentColor"/></svg>';
  var PH = '<svg viewBox="0 0 460 380" role="img" aria-label="' + "" + '"><rect width="460" height="380" fill="#E9D2C2"/><polygon points="30,380 30,150 110,150 110,190 170,190 170,110 240,110 240,160 250,160 250,380" fill="#B49C8E"/><polygon points="250,380 250,230 330,200 370,240 440,220 440,380" fill="#9C8578"/><polygon points="0,380 0,330 80,312 160,344 260,320 360,350 460,322 460,380" fill="#6A584E"/></svg>';

  function topProb(obj, topObj) {
    if (topObj && typeof topObj.prob === "number" && isFinite(topObj.prob)) return topObj.prob;
    if (topObj && typeof topObj.score === "number" && isFinite(topObj.score)) return topObj.score;
    if (topObj && typeof topObj.val === "number" && isFinite(topObj.val)) return topObj.val;
    if (topObj && topObj.key && obj && typeof obj[topObj.key] === "number" && isFinite(obj[topObj.key])) {
      return obj[topObj.key];
    }
    return null;
  }

  function pct(val) {
    return typeof val === "number" && isFinite(val) ? " (" + Math.round(val * 100) + "%)" : "";
  }

  function render() {
    if (!rec) {
      root.innerHTML = '<p class="empty-box">' + esc(T("res.missing")) + '</p><p><a class="btn btn-navy" href="index.html">' + esc(T("res.home")) + "</a></p>";
      return;
    }
    var lv = rec.level;
    var dTop = rec.damage ? P.top(rec.damage) : null;
    var cTop = rec.category ? P.top(rec.category) : null;
    var d = dTop ? dTop.key : null, c = cTop ? cTop.key : null;
    var dProb = topProb(rec.damage, dTop);
    var cProb = topProb(rec.category, cTop);
    var place = rec.places && rec.places.length ? rec.places.slice(0, 3).join(", ") : null;

    var photo = rec.image ? '<img src="' + rec.image + '" alt="' + esc(T("res.photo")) + '">'
      : '<div class="ph" role="img" aria-label="' + esc(sample ? T("res.samplephoto") : T("res.nophoto")) + '">' + PH + "</div>";
    var cap = rec.image ? T("res.photo") : sample ? T("res.samplephoto") : T("res.nophoto");

    var rows = [];
    rows.push('<div class="row"><dt>' + esc(T("res.damage")) + '</dt><dd>' + (d ? '<span class="dot dot-' + (d === "severe_damage" ? "high" : d === "mild_damage" ? "medium" : "low") + '" aria-hidden="true"></span>' + esc(T("dmg." + d)) + esc(pct(dProb)) : esc(T("res.na"))) + "</dd></div>");
    if (d) rows.push('<div class="row-note">' + esc(T("dmg." + d + ".d")) + "</div>");
    rows.push('<div class="row"><dt>' + esc(T("res.type")) + "</dt><dd>" + (c ? esc(T("cat." + c)) + esc(pct(cProb)) : esc(T("res.na").replace(" (no photo)", ""))) + "</dd></div>");
    var infoProb = rec.informative == null ? null : (rec.informative >= 0.5 ? rec.informative : 1 - rec.informative);
    rows.push('<div class="row"><dt>' + esc(T("res.useful")) + "</dt><dd>" + (rec.informative == null ? "–" : esc(T(rec.informative >= 0.5 ? "res.yes" : "res.no")) + esc(pct(infoProb))) + "</dd></div>");
    rows.push('<div class="row"><dt>' + esc(T("res.loc")) + '</dt><dd class="loc">' + (place ? ICON_PIN + esc(place) : '<span class="muted">' + esc(T("res.noloc")) + "</span>") + "</dd></div>");

    /* why: rows in order of weight */
    var why = [];
    why.push(d ? { w: "w.photo", s: "why.damage." + d } : { w: "w.photo", s: "why.skip.damage", skip: 1 });
    why.push(c ? { w: "w.message", s: "why.need." + c } : { w: "w.message", s: "why.skip.need", skip: 1 });
    if (rec.informative != null) why.push({ w: "w.useful", s: "why.info." + (rec.informative >= 0.5 ? "yes" : "no") });
    var whyHtml = why.map(function (x, i) {
      return '<li><span class="num">' + (i + 1) + '</span><span class="why-t"><b>' + esc(T(x.w)) + "</b> " + esc(T(x.s)) + '</span><span class="chip chip-' + (i + 1) + '">' + esc(T("chip." + (i + 1))) + "</span></li>";
    }).join("");

    root.innerHTML =
      (sample ? '<p class="sample-banner" role="note"><b>' + esc(T("res.sample")) + "</b></p>" : "") +
      '<div class="res-top"><figure class="res-photo">' + photo + "<figcaption>" + esc(cap) + "</figcaption></figure>" +
      '<div class="res-main"><div class="banner banner-' + lv + '">' + ICON_WARN + "<div><div class=\"banner-h\">" + esc(T("res.prio." + lv)) + "</div><div>" + esc(T("res.prio." + lv + ".d")) + "</div></div></div>" +
      (rec.low ? '<p class="lowconf" role="note">' + esc(T("res.lowconf")) + "</p>" : "") +
      '<dl class="card">' + rows.join("") + "</dl></div></div>" +
      '<section class="why"><h2>' + esc(T("res.why")) + "</h2><p class=\"lead-sm\">" + esc(T("res.whylead")) + '</p><ol class="card why-list">' + whyHtml + "</ol></section>" +
      '<div class="notice">' + ICON_INFO + "<span>" + esc(T("res.human")) + "</span></div>" +
      '<div class="actions"><a class="btn btn-navy" href="index.html">' + esc(T("res.home")) + '</a><a class="link-bold" href="history.html">' + esc(T("res.hist")) + "</a>" +
      (sample ? "" : '<span class="muted">' + esc(T("res.saved")) + "</span>") + "</div>";
  }

  render();
  document.addEventListener("cr:lang", render);
})();