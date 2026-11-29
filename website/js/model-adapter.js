/* ============================================================
   MODEL SLOT, file 2 of 2:  model-adapter.js
   ------------------------------------------------------------
   Turns whatever the model sends back into the shape the website
   understands (see docs/model-contract.md). If your model already
   returns that shape, you do not need to change anything here.

   If it returns something different, edit ONLY the function
   `mapRaw` below. Return:
     {
       damage:      { little_or_no_damage, mild_damage, severe_damage } | null,
       informative: number 0..1 | null,
       category:    { not_humanitarian, other_relevant, rescue_donation,
                      infrastructure_damage, people_affected } | null,
       places:      ["Mandalay", ...]
     }
   Use null for anything the model did not produce (for example no photo).
   ============================================================ */
(function () {
  var DAMAGE = ["little_or_no_damage", "mild_damage", "severe_damage"];
  var CATEGORY = ["not_humanitarian", "other_relevant", "rescue_donation", "infrastructure_damage", "people_affected"];

  /* EDIT HERE if your model's output is shaped differently. */
  /* EDIT HERE if your model's output is shaped differently. */
  function mapRaw(raw) {
    return {
      damage: raw.damage ? (raw.damage.probs || raw.damage) : null,
      informative: raw.informative != null
        ? (typeof raw.informative === "number" ? raw.informative : raw.informative.probability)
        : null,
      category: raw.category ? (raw.category.probs || raw.category) : null,
      places: Array.isArray(raw.locations) ? raw.locations : (raw.places || [])
    };
  }

  function probs(v, names) {
    if (v == null) return null;
    var out = {}, i, n;
    if (Array.isArray(v)) {                      // ordered list in label_scheme.json order
      if (v.length !== names.length) throw new Error("wrong number of probabilities");
      for (i = 0; i < names.length; i++) out[names[i]] = num(v[i]);
    } else if (typeof v === "object") {
      for (i = 0; i < names.length; i++) {
        n = names[i];
        if (!(n in v)) throw new Error("missing class " + n);
        out[n] = num(v[n]);
      }
    } else throw new Error("probabilities must be an object or list");
    return out;
  }
  function num(x) {
    x = Number(x);
    if (!isFinite(x) || x < 0 || x > 1.0001) throw new Error("probability out of range");
    return Math.min(1, x);
  }

  function adapt(raw) {
    var r = mapRaw(raw);
    if (!r || typeof r !== "object") throw new Error("empty answer");
    var out = {
      damage: probs(r.damage, DAMAGE),
      informative: r.informative == null ? null : num(r.informative),
      category: probs(r.category, CATEGORY),
      places: Array.isArray(r.places) ? r.places.map(String).filter(Boolean).slice(0, 5) : []
    };
    out.confidence = {
      damage: topFromObj(out.damage),
      category: topFromObj(out.category),
      informative: out.informative == null ? null : {
        label: out.informative >= 0.5 ? "informative" : "not_informative",
        score: out.informative >= 0.5 ? out.informative : (1 - out.informative),
        margin: Math.abs(out.informative - 0.5) * 2
      }
    };
    if (!out.damage && out.informative == null && !out.category) throw new Error("answer has no usable fields");
    return out;
  }
function topFromObj(obj) {
    if (!obj || typeof obj !== "object") return null;
    var entries = Object.entries(obj).map(function (kv) {
      return [kv[0], Number(kv[1])];
    }).filter(function (kv) {
      return isFinite(kv[1]);
    });
    if (!entries.length) return null;
    entries.sort(function (a, b) { return b[1] - a[1]; });
    var topScore = entries[0][1];
    var secondScore = entries.length > 1 ? entries[1][1] : 0;
    return {
      label: entries[0][0],
      score: topScore,
      margin: Math.max(0, topScore - secondScore)
    };
  }
  window.CR_ADAPT = { adapt: adapt, DAMAGE: DAMAGE, CATEGORY: CATEGORY };
})();

