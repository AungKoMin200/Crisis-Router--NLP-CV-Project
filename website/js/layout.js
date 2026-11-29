/* Draws the shared header and footer so every page stays identical. */
(function () {
  var page = document.body.getAttribute("data-page");
  var pages = [["home", "index.html", "nav.home"], ["history", "history.html", "nav.history"], ["how", "how.html", "nav.how"], ["about", "about.html", "nav.about"]];
  var LOGO = '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#D93625"/><path d="M8 10l8 6-8 6" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 16h9" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var NAMES = { en: "EN", hi: "हिन्दी", my: "မြန်မာ" };

  var nav = pages.map(function (p) {
    return '<a href="' + p[1] + '"' + (p[0] === page ? ' aria-current="page"' : "") + ' data-i18n="' + p[2] + '"></a>';
  }).join("");

  var langs = "";
  if (!window.CR_I18N.fixed) {
    langs = '<div class="langs" role="group" data-i18n-aria="lang.label">' +
      window.CR_I18N.LANGS.map(function (l) {
        return '<button type="button" data-lang="' + l + '" lang="' + l + '">' + NAMES[l] + "</button>";
      }).join("") + "</div>";
  }

  var h = document.getElementById("site-header");
  if (h) h.innerHTML =
    '<a class="skip" href="#main" data-i18n="skip"></a>' +
    '<header class="site-header"><div class="wrap bar">' +
    '<a class="brand" href="index.html">' + LOGO + '<span data-i18n="brand"></span></a>' +
    '<div class="bar-right"><nav data-i18n-aria="nav.main">' + nav + "</nav>" + langs + "</div></div></header>";

  var f = document.getElementById("site-footer");
  if (f) f.innerHTML =
    '<footer class="site-footer"><div class="wrap foot">' +
    '<p data-i18n="foot.emergency"></p>' +
    '<a href="results.html" lang="en" data-i18n="foot.results"></a></div></footer>';

  function mark() {
    var b = document.querySelectorAll(".langs button"), i;
    for (i = 0; i < b.length; i++) b[i].setAttribute("aria-pressed", b[i].getAttribute("data-lang") === window.CR_I18N.lang ? "true" : "false");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".langs button");
    if (b) { window.CR_I18N.setLang(b.getAttribute("data-lang")); mark(); }
  });
  document.addEventListener("cr:lang", mark);
  window.CR_I18N.apply();
  mark();
})();
