/* Results page (English only, for examiners): draws panels from data/results-data.js. */
(function () {
  var R = window.CR_RESULTS || {}, el = document.getElementById("panels");
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var h = "";
  if (R.placeholder) h += '<p class="sample-banner" role="note"><b>PLACEHOLDER NUMBERS.</b> These are not real results. Replace them in data/results-data.js after training.</p>';

  if (R.tiles) h += '<section><h2>Headline scores</h2><div class="tiles">' + R.tiles.map(function (t) {
    return '<div class="tile"><div class="tile-v">' + t.value.toFixed(2) + '</div><div>' + esc(t.label) + '</div><div class="muted">' + esc(t.note) + "</div></div>";
  }).join("") + "</div></section>";

  if (R.fusion) h += "<section><h2>Does using both photo and text help?</h2><p class=\"muted\">" + esc(R.fusion.task) + '</p><div class="bars">' + R.fusion.bars.map(function (b) {
    return '<div class="bar-row"><span>' + esc(b.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round(b.f1 * 100) + '%"></span></span><b>' + b.f1.toFixed(2) + "</b></div>";
  }).join("") + "</div></section>";

  if (R.recall) h += "<section><h2>Recall for each class</h2>" + R.recall.map(function (g) {
    return "<h3>" + esc(g.task) + '</h3><div class="bars">' + g.classes.map(function (c) {
      return '<div class="bar-row"><span>' + esc(c.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round(c.recall * 100) + '%"></span></span><b>' + c.recall.toFixed(2) + "</b></div>";
    }).join("") + "</div>";
  }).join("") + "</section>";

  if (R.confusion) {
    var m = R.confusion, mx = 0; m.matrix.forEach(function (r) { r.forEach(function (v) { if (v > mx) mx = v; }); });
    h += "<section><h2>Confusion matrix</h2><p class=\"muted\">" + esc(m.task) + ". Rows are the true class, columns are what the model predicted.</p>" +
      '<div class="table-wrap"><table class="cm"><caption class="sr">Confusion matrix</caption><thead><tr><th></th>' + m.labels.map(function (l) { return '<th scope="col">' + esc(l) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      m.matrix.map(function (r, i) { return '<tr><th scope="row">' + esc(m.labels[i]) + "</th>" + r.map(function (v) { return '<td style="background:rgba(217,54,37,' + (0.08 + 0.5 * v / mx).toFixed(2) + ')">' + v + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div></section>";
  }

  if (R.errors) h += "<section><h2>Where it goes wrong</h2><ul class=\"errs\">" + R.errors.map(function (e) {
    return "<li><q>" + esc(e.text) + "</q><br>Predicted <b>" + esc(e.predicted) + "</b>, actually <b>" + esc(e.actual) + "</b>. " + esc(e.why) + "</li>";
  }).join("") + "</ul></section>";

  el.innerHTML = h;
})();
