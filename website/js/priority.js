/* Priority rules (simple and explainable, computed in the browser).
   score = 0.5 * damage + 0.4 * need + 0.1 * useful
   Inputs that are missing are dropped and the remaining weights are rescaled.
   High >= 0.65, Medium >= 0.35, otherwise Low. This only SUGGESTS; a person decides. */
(function () {
  var W = { damage: 0.5, need: 0.4, info: 0.1 };
  var DAMAGE_VAL = { little_or_no_damage: 0, mild_damage: 0.5, severe_damage: 1 };
  var NEED_VAL = { people_affected: 1, infrastructure_damage: 0.7, rescue_donation: 0.5, other_relevant: 0.3, not_humanitarian: 0 };
  var HIGH = 0.65, MEDIUM = 0.35, SURE = 0.55;

  function top(obj) {
    var k, best = null, p = -1;
    for (k in obj) if (obj[k] > p) { p = obj[k]; best = k; }
    return { key: best, p: p };
  }

  function compute(res) {
    var parts = [], low = false, d = null, c = null;
    if (res.damage) { d = top(res.damage); parts.push({ key: "damage", w: W.damage, v: DAMAGE_VAL[d.key], cls: d.key }); if (d.p < SURE) low = true; }
    if (res.category) { c = top(res.category); parts.push({ key: "need", w: W.need, v: NEED_VAL[c.key], cls: c.key }); if (c.p < SURE) low = true; }
    if (res.informative != null) parts.push({ key: "info", w: W.info, v: res.informative, cls: res.informative >= 0.5 ? "yes" : "no" });
    var wsum = 0, s = 0, i;
    for (i = 0; i < parts.length; i++) wsum += parts[i].w;
    for (i = 0; i < parts.length; i++) s += (parts[i].w / wsum) * parts[i].v;
    var level = s >= HIGH ? "high" : s >= MEDIUM ? "medium" : "low";
    return { level: level, score: Math.round(s * 100) / 100, low: low };
  }

  window.CR_PRIORITY = { compute: compute, top: top, SURE: SURE };
})();
