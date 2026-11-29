/* History is kept in this browser only. localStorage, then sessionStorage, then memory. */
(function () {
  var KEY = "cr.history.v1", MAX = 30, mem = [], store = null;

  function pick() {
    var names = ["localStorage", "sessionStorage"], i, s;
    for (i = 0; i < names.length; i++) {
      try { s = window[names[i]]; s.setItem("cr.t", "1"); s.removeItem("cr.t"); return s; } catch (e) {}
    }
    return null;
  }
  store = pick();

  function read() {
    if (!store) return mem.slice();
    try { var v = JSON.parse(store.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function write(list) {
    mem = list.slice();
    if (!store) return true;
    var l = list.slice();
    while (true) {
      try { store.setItem(KEY, JSON.stringify(l)); return true; }
      catch (e) { if (l.length <= 1) return false; l.pop(); }   // list is newest-first: drop the oldest
    }
  }

  window.CR_STORE = {
    list: read,
    get: function (id) { var l = read(), i; for (i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; },
    add: function (rec) {
      rec.id = rec.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
      rec.time = rec.time || Date.now();
      var l = read(); l.unshift(rec);
      write(l.slice(0, MAX));
      return rec.id;
    },
    clear: function () { write([]); },
    persistent: !!store
  };
})();
