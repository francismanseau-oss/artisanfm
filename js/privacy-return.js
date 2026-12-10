/**
 * Artisan FM — retour contextuel depuis la politique de confidentialité.
 * Origines internes uniquement (?from=). Accès direct / inconnu → Atelier.
 */
(function () {
  "use strict";

  var ALLOWED = {
    atelier: { href: "/", label: "Retour à l’Atelier" },
    evaluation: { href: "/soumission/", label: "Retour à ma demande" },
    soumission: { href: "/soumission/", label: "Retour à ma demande" },
    services: { href: "/services/", label: "Retour aux Services" },
    realisations: { href: "/realisations/", label: "Retour aux Réalisations" },
    contact: { href: "/contact/", label: "Retour à la page Contact" },
    "a-propos": { href: "/a-propos/", label: "Retour à À propos" },
    approche: { href: "/approche/", label: "Retour à l’Approche" },
    "savoir-faire": { href: "/savoir-faire/", label: "Retour au Savoir-faire" }
  };

  function resolveFromParam() {
    try {
      var params = new URLSearchParams(window.location.search);
      var raw = String(params.get("from") || "")
        .trim()
        .toLowerCase();
      if (!raw || raw.indexOf("://") !== -1 || raw.indexOf("/") !== -1) {
        return null;
      }
      return ALLOWED[raw] || null;
    } catch (e) {
      return null;
    }
  }

  function isLectureVue() {
    try {
      return new URLSearchParams(window.location.search).get("vue") === "lecture";
    } catch (e) {
      return false;
    }
  }

  function applyReturn(target) {
    var links = document.querySelectorAll("[data-afm-privacy-back]");
    var i;
    for (i = 0; i < links.length; i++) {
      links[i].setAttribute("href", target.href);
      links[i].textContent = target.label;
    }
  }

  function initLectureMode() {
    if (!isLectureVue()) return;
    document.documentElement.classList.add("privacy-lecture");
    document.body.classList.add("privacy-lecture");
    var backs = document.querySelectorAll("[data-afm-privacy-back]");
    var i;
    for (i = 0; i < backs.length; i++) {
      backs[i].addEventListener("click", function (event) {
        if (window.parent && window.parent !== window) {
          event.preventDefault();
          try {
            window.parent.postMessage(
              { type: "afm-privacy-close" },
              window.location.origin
            );
          } catch (e) {
            /* ignore */
          }
        }
      });
    }
  }

  function scrollToHash(hash) {
    var raw = String(hash || "").replace(/^#/, "");
    if (!raw) return;
    var id;
    try {
      id = decodeURIComponent(raw);
    } catch (e) {
      id = raw;
    }
    var el = document.getElementById(id);
    if (!el) return;
    var scroller = document.scrollingElement || document.documentElement;
    var rect = el.getBoundingClientRect();
    var margin = 16;
    try {
      var sm = parseFloat(window.getComputedStyle(el).scrollMarginTop);
      if (!isNaN(sm) && sm > 0) margin = sm;
    } catch (eMargin) {
      /* ignore */
    }
    var nextTop = Math.max(0, scroller.scrollTop + rect.top - margin);
    if (typeof scroller.scrollTo === "function") {
      scroller.scrollTo({ top: nextTop, left: 0, behavior: "instant" });
    } else {
      scroller.scrollTop = nextTop;
    }
    if (typeof el.scrollIntoView === "function" && (el.getBoundingClientRect().top < 0 || el.getBoundingClientRect().top > (window.innerHeight || 0) - 8)) {
      el.scrollIntoView({ block: "start", inline: "nearest" });
    }
    if (typeof el.focus === "function") {
      try {
        el.focus({ preventScroll: true });
      } catch (err) {
        try {
          el.focus();
        } catch (err2) {
          /* ignore */
        }
      }
    }
  }

  function initHashScroll() {
    document.addEventListener("click", function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link || link.hasAttribute("data-afm-privacy-back")) return;
      var href = link.getAttribute("href") || "";
      if (href.length < 2) return;
      var id = href.slice(1);
      if (!document.getElementById(id)) return;
      event.preventDefault();
      if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState(null, "", href);
      } else {
        window.location.hash = href;
      }
      scrollToHash(href);
    });
    window.addEventListener("hashchange", function () {
      scrollToHash(window.location.hash);
    });
    if (window.location.hash) {
      scrollToHash(window.location.hash);
    }
  }

  function init() {
    var target = resolveFromParam() || ALLOWED.atelier;
    applyReturn(target);
    initLectureMode();
    initHashScroll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
