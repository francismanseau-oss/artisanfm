/**
 * Artisan FM — consentement statistiques + GA4 (G-KTXKF9XQJD)
 * La balise gtag n’est chargée qu’après acceptation explicite.
 * Aucune donnée de formulaire n’est envoyée à Google.
 * Lien « Gérer mes choix » : réouverture + retrait effectif possible.
 */
(function () {
  "use strict";

  var GA_ID = "G-KTXKF9XQJD";
  var STORAGE_KEY = "afm_stats_consent";
  var ACCEPTED = "accepted";
  var REFUSED = "refused";

  function getChoice() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function isLocalTrial() {
    try {
      var host = String(location.hostname || "")
        .toLowerCase()
        .replace(/^\[|\]$/g, "");
      if (
        host === "127.0.0.1" ||
        host === "localhost" ||
        host === "::1" ||
        host === "0.0.0.0"
      ) {
        return true;
      }
      if (host.slice(-6) === ".local" || host.slice(-10) === ".localhost") {
        return true;
      }
      if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
      if (host.indexOf(":") !== -1) {
        if (
          host === "::1" ||
          host.indexOf("fe80:") === 0 ||
          host.indexOf("fc") === 0 ||
          host.indexOf("fd") === 0
        ) {
          return true;
        }
      }
      return false;
    } catch (e) {
      return true;
    }
  }

  function isAnalyticsTrialVisit() {
    try {
      var params = new URLSearchParams(location.search);
      if (params.get("afm_essai") === "1") {
        sessionStorage.setItem("afm_essai", "1");
        return true;
      }
      return sessionStorage.getItem("afm_essai") === "1";
    } catch (e) {
      return false;
    }
  }

  function withTrialParams(payload) {
    var next = {};
    var source = payload && typeof payload === "object" ? payload : {};
    Object.keys(source).forEach(function (key) {
      next[key] = source[key];
    });
    if (isAnalyticsTrialVisit()) {
      next.traffic_type = "afm_essai";
      next.debug_mode = true;
    }
    return next;
  }

  function analyticsAllowed() {
    if (getChoice() !== ACCEPTED) return false;
    if (window.__AFM_GA_DISABLED) return false;
    return true;
  }

  function trackEvent(name, params) {
    if (!name || !analyticsAllowed()) return false;
    var payload = withTrialParams(params && typeof params === "object" ? params : {});
    if (payloadHasFormFields(payload) || payloadHasPersonalData(payload)) return false;
    if (isLocalTrial()) {
      window.__AFM_ANALYTICS_LOCAL = window.__AFM_ANALYTICS_LOCAL || [];
      var localEvent = {
        name: String(name),
        params: payload,
        sent: false
      };
      window.__AFM_ANALYTICS_LOCAL.push(localEvent);
      try {
        var stored = JSON.parse(sessionStorage.getItem("afm_analytics_local") || "[]");
        if (!Array.isArray(stored)) stored = [];
        stored.push(localEvent);
        sessionStorage.setItem("afm_analytics_local", JSON.stringify(stored));
      } catch (e) {
        /* ignore */
      }
      return false;
    }
    if (typeof window.gtag !== "function") return false;
    try {
      window.gtag("event", String(name), payload);
      return true;
    } catch (e) {
      return false;
    }
  }

  window.AFM_ANALYTICS = {
    track: trackEvent,
    allowed: analyticsAllowed,
    localTrial: isLocalTrial,
    trialVisit: isAnalyticsTrialVisit
  };

  function setChoice(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (e) {
      /* ignore */
    }
  }

  function isGenerateLeadEvent(name) {
    return String(name || "").toLowerCase() === "generate_lead";
  }

  function isFormRelatedEvent(name) {
    if (!name || isGenerateLeadEvent(name)) return false;
    var n = String(name).toLowerCase();
    return (
      n.indexOf("form_") === 0 ||
      n === "form_start" ||
      n === "form_submit" ||
      n === "submit" ||
      (n.indexOf("form") !== -1 &&
        (n.indexOf("submit") !== -1 || n.indexOf("start") !== -1))
    );
  }

  /* generate_lead seul. Aucun champ de formulaire ni renseignement personnel. */
  function leadParamsAllowed(params) {
    if (params == null) return true;
    if (typeof params !== "object") return false;
    var allowed = { currency: true, value: true };
    var keys = Object.keys(params);
    var i;
    for (i = 0; i < keys.length; i++) {
      if (!allowed[keys[i]]) return false;
      if (keys[i] === "value" && typeof params.value !== "number") return false;
      if (keys[i] === "currency" && typeof params.currency !== "string")
        return false;
    }
    return true;
  }

  function payloadHasPersonalData(payload) {
    if (!payload || typeof payload !== "object") return false;
    var blocked = {
      clientName: 1,
      clientEmail: 1,
      clientPhone: 1,
      clientCompany: 1,
      clientSignal: 1,
      clientPoste: 1,
      email: 1,
      phone: 1,
      telephone: 1,
      needDescription: 1,
      demandeOriginale: 1,
      search_term: 1,
      demande: 1,
      texte: 1,
      query: 1
    };
    var keys = Object.keys(payload);
    var i;
    for (i = 0; i < keys.length; i++) {
      if (blocked[keys[i]]) return true;
      var value = payload[keys[i]];
      if (typeof value === "string" && value.indexOf("@") !== -1) return true;
    }
    return false;
  }

  function payloadHasFormFields(payload) {
    return (
      payload.form_id != null ||
      payload.form_name != null ||
      payload.form_destination != null ||
      payload.form_fields != null ||
      payload.field_name != null ||
      payload.field_value != null
    );
  }

  function installGtagGuard() {
    if (typeof window.gtag !== "function" || window.__AFM_GTAG_GUARDED) return;
    window.__AFM_GTAG_GUARDED = true;
    var original = window.gtag;
    window.gtag = function () {
      if (window.__AFM_GA_DISABLED) return;
      var cmd = arguments[0];
      var name = arguments[1];
      if (cmd === "event" && isGenerateLeadEvent(name)) {
        if (!leadParamsAllowed(arguments[2])) return;
        return original.apply(this, arguments);
      }
      if (cmd === "event" && isFormRelatedEvent(name)) {
        return;
      }
      if (cmd === "event" && arguments[2] && typeof arguments[2] === "object") {
        if (payloadHasFormFields(arguments[2])) return;
      }
      return original.apply(this, arguments);
    };
  }

  function isSoumissionPath() {
    try {
      var p = String(location.pathname || ""); return p.indexOf("/evaluation") === 0 || p.indexOf("/soumission") === 0;
    } catch (e) {
      return false;
    }
  }

  function analyticsPageLocation() {
    try {
      if (isSoumissionPath()) {
        return location.origin + location.pathname;
      }
      return location.origin + location.pathname + location.search;
    } catch (e) {
      /* ignore */
    }
    return location.origin + location.pathname;
  }

  function stripUrlQuery(value) {
    try {
      var parsed = new URL(value, location.origin);
      return parsed.origin + parsed.pathname;
    } catch (e) {
      return "";
    }
  }

  function analyticsPageReferrer() {
    try {
      if (!document.referrer) return "";
      if (isSoumissionPath()) return stripUrlQuery(document.referrer);
      return document.referrer;
    } catch (e) {
      return "";
    }
  }

  function isGaCollectUrl(url) {
    return /(?:google-analytics\.com|analytics\.google\.com).*(?:\/g\/collect|\/collect)|\/g\/collect/.test(
      String(url || "")
    );
  }

  function sanitizeGaCollectUrl(url) {
    if (!isSoumissionPath() || !isGaCollectUrl(url)) return url;
    try {
      var parsed = new URL(String(url), location.href);
      if (parsed.searchParams.has("dl")) {
        parsed.searchParams.set("dl", analyticsPageLocation());
      }
      if (parsed.searchParams.has("dr")) {
        var referrer = parsed.searchParams.get("dr");
        parsed.searchParams.set("dr", referrer ? stripUrlQuery(referrer) : "");
      }
      return parsed.toString();
    } catch (e) {
      return url;
    }
  }

  function sanitizeGaCollectBody(body) {
    if (!isSoumissionPath() || typeof body !== "string" || !body) return body;
    return body.replace(
      /(^|[&\r\n])(dl|dr)=([^&\r\n]*)/g,
      function (match, sep, key, raw) {
        var clean = analyticsPageLocation();
        if (key === "dr") {
          try {
            clean = raw ? stripUrlQuery(decodeURIComponent(raw)) : "";
          } catch (e) {
            clean = "";
          }
        }
        return sep + key + "=" + encodeURIComponent(clean);
      }
    );
  }

  function installAnalyticsUrlGuard() {
    if (window.__AFM_GA_URL_GUARD) return;
    window.__AFM_GA_URL_GUARD = true;

    if (navigator && typeof navigator.sendBeacon === "function") {
      var beacon = navigator.sendBeacon.bind(navigator);
      navigator.sendBeacon = function (url, data) {
        var nextUrl = sanitizeGaCollectUrl(
          typeof url === "string" ? url : String(url)
        );
        var nextData =
          typeof data === "string" ? sanitizeGaCollectBody(data) : data;
        return beacon(nextUrl, nextData);
      };
    }

    if (typeof window.fetch === "function") {
      var originalFetch = window.fetch.bind(window);
      window.fetch = function (input, init) {
        var url =
          typeof input === "string"
            ? input
            : input && typeof input.url === "string"
              ? input.url
              : "";
        if (url && isGaCollectUrl(url)) {
          var nextInit = init ? Object.assign({}, init) : {};
          if (typeof nextInit.body === "string") {
            nextInit.body = sanitizeGaCollectBody(nextInit.body);
          }
          return originalFetch(sanitizeGaCollectUrl(url), nextInit);
        }
        return originalFetch(input, init);
      };
    }

    var srcDesc = Object.getOwnPropertyDescriptor(
      HTMLImageElement.prototype,
      "src"
    );
    if (srcDesc && srcDesc.set) {
      Object.defineProperty(HTMLImageElement.prototype, "src", {
        configurable: true,
        enumerable: srcDesc.enumerable,
        get: srcDesc.get,
        set: function (value) {
          srcDesc.set.call(this, sanitizeGaCollectUrl(value));
        },
      });
    }

    var open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url) {
      var args = Array.prototype.slice.call(arguments);
      this.__afmGaCollect = typeof url === "string" && isGaCollectUrl(url);
      if (typeof url === "string") args[1] = sanitizeGaCollectUrl(url);
      return open.apply(this, args);
    };
    var send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.send = function (body) {
      if (this.__afmGaCollect && typeof body === "string") {
        body = sanitizeGaCollectBody(body);
      }
      return send.call(this, body);
    };
  }

  function loadAnalytics() {
    window.__AFM_GA_DISABLED = false;
    if (isLocalTrial()) return;
    installAnalyticsUrlGuard();
    if (window.__AFM_GA_LOADED) {
      if (typeof window.gtag === "function") {
        try {
          window.gtag("consent", "update", { analytics_storage: "granted" });
          var again = {
            send_page_view: true,
            page_location: analyticsPageLocation(),
            page_path: location.pathname,
            page_referrer: analyticsPageReferrer()
          };
          if (isAnalyticsTrialVisit()) {
            again.traffic_type = "afm_essai";
            again.debug_mode = true;
          }
          window.gtag("config", GA_ID, again);
        } catch (e) {
          /* ignore */
        }
      }
      return;
    }
    window.__AFM_GA_LOADED = true;

    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;
    installGtagGuard();

    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag("js", new Date());
    var gaConfig = {
      anonymize_ip: true,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      send_page_view: true,
      page_location: analyticsPageLocation(),
      page_path: location.pathname,
      page_referrer: analyticsPageReferrer()
    };
    if (isAnalyticsTrialVisit()) {
      gaConfig.traffic_type = "afm_essai";
      gaConfig.debug_mode = true;
    }
    gtag("config", GA_ID, gaConfig);

    var script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-afm-ga", "1");
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" +
      encodeURIComponent(GA_ID);
    document.head.appendChild(script);
  }

  /** Supprime les témoins statistiques 1re partie (_ga / _gid) lorsque possible. */
  function clearAnalyticsCookies() {
    var raw = document.cookie ? document.cookie.split(";") : [];
    var host = location.hostname || "";
    var domains = ["", host, "." + host];
    if (host.indexOf(".") !== -1) {
      var parts = host.split(".");
      if (parts.length >= 2) {
        domains.push("." + parts.slice(-2).join("."));
      }
    }
    var i;
    var j;
    for (i = 0; i < raw.length; i++) {
      var pair = raw[i].trim();
      if (!pair) continue;
      var eq = pair.indexOf("=");
      var name = eq >= 0 ? pair.slice(0, eq) : pair;
      if (
        name !== "_ga" &&
        name !== "_gid" &&
        name.indexOf("_ga_") !== 0 &&
        name.indexOf("_gat") !== 0
      ) {
        continue;
      }
      for (j = 0; j < domains.length; j++) {
        var domainPart = domains[j] ? "; domain=" + domains[j] : "";
        document.cookie =
          name +
          "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" +
          domainPart;
      }
    }
  }

  function stopAnalytics() {
    window.__AFM_GA_DISABLED = true;
    if (typeof window.gtag === "function") {
      try {
        window.gtag("consent", "update", {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
      } catch (e) {
        /* ignore */
      }
    }
    clearAnalyticsCookies();
  }

  function hideBanner(banner) {
    if (!banner) return;
    banner.setAttribute("hidden", "");
    banner.setAttribute("aria-hidden", "true");
  }

  function showBanner(force) {
    var existing = document.getElementById("afm-consent-banner");
    if (existing) {
      if (force) {
        existing.removeAttribute("hidden");
        existing.setAttribute("aria-hidden", "false");
        try {
          existing.querySelector("[data-afm-consent='accept']").focus();
        } catch (e) {
          /* ignore */
        }
      }
      return;
    }

    var banner = document.createElement("div");
    banner.id = "afm-consent-banner";
    banner.className = "afm-consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-labelledby", "afm-consent-title");
    banner.setAttribute("aria-describedby", "afm-consent-desc");
    var fromKey = "atelier";
    try {
      var path = String(location.pathname || "").toLowerCase();
      if (path.indexOf("/evaluation") === 0 || path.indexOf("/soumission") === 0) fromKey = "evaluation";
      else if (path.indexOf("/services") === 0) fromKey = "atelier";
      else if (path.indexOf("/realisations") === 0) fromKey = "realisations";
      else if (path.indexOf("/contact") === 0) fromKey = "contact";
      else if (path.indexOf("/a-propos") === 0) fromKey = "a-propos";
      else if (path.indexOf("/approche") === 0) fromKey = "approche";
      else if (path.indexOf("/savoir-faire") === 0) fromKey = "savoir-faire";
      else if (path.indexOf("/politique-confidentialite") === 0) fromKey = "atelier";
    } catch (e) {
      fromKey = "atelier";
    }

    banner.innerHTML =
      '<div class="afm-consent__panel">' +
      '<p id="afm-consent-title" class="afm-consent__title">Statistiques de fréquentation</p>' +
      '<p id="afm-consent-desc" class="afm-consent__text">' +
      "Avec votre accord, Google Analytics utilise des témoins pour reconnaître votre navigateur et mesurer l’utilisation du site. " +
      "Google peut traiter ces données hors Québec. Choisissez Accepter pour activer les statistiques ou Refuser pour continuer sans elles. " +
      "Vous pourrez changer d’avis au bas de chaque page. " +
      '<a href="/politique-confidentialite/?from=' +
      encodeURIComponent(fromKey) +
      '" data-afm-privacy-open>Consultez ma politique de confidentialité</a>.' +
      "</p>" +
      '<div class="afm-consent__actions">' +
      '<button type="button" class="afm-consent__btn afm-consent__btn--accept" data-afm-consent="accept">Accepter</button>' +
      '<button type="button" class="afm-consent__btn afm-consent__btn--refuse" data-afm-consent="refuse">Refuser</button>' +
      "</div>" +
      "</div>";

    banner.addEventListener("click", function (event) {
      var btn = event.target.closest("[data-afm-consent]");
      if (!btn) return;
      var action = btn.getAttribute("data-afm-consent");
      if (action === "accept") {
        setChoice(ACCEPTED);
        hideBanner(banner);
        loadAnalytics();
      } else if (action === "refuse") {
        setChoice(REFUSED);
        try {
          sessionStorage.removeItem("afm_essai");
        } catch (eClear) {
          /* ignore */
        }
        stopAnalytics();
        hideBanner(banner);
      }
    });

    document.body.appendChild(banner);
  }

  function privacyLinkLocation(link) {
    if (!link) return "autre";
    if (link.closest && link.closest(".site-footer")) return "pied-de-page";
    if (link.closest && link.closest("#afm-consent-banner")) return "banniere";
    if (link.closest && link.closest(".afm-collect-notice, .afm-secure-note, form")) return "formulaire";
    return "autre";
  }

  function bindPrivacyAnalytics() {
    document.addEventListener("click", function (event) {
      var openLink = event.target.closest("[data-afm-privacy-open]");
      var policyLink = event.target.closest('a[href*="politique-confidentialite"]');
      var link = openLink || policyLink;
      if (!link) return;
      if (link.hasAttribute("data-afm-privacy-choices")) return;
      trackEvent("privacy_policy_click", {
        link_location: privacyLinkLocation(link)
      });
    });
  }

  function openPrivacyChoices(event) {
    if (event) {
      event.preventDefault();
    }
    trackEvent("privacy_preferences_open", {
      link_location: "gestionnaire"
    });
    showBanner(true);
  }

  function bindPrivacyChoiceLinks() {
    document.addEventListener("click", function (event) {
      var link = event.target.closest("[data-afm-privacy-choices]");
      if (!link) return;
      openPrivacyChoices(event);
    });
  }

  function syncFromStorage(event) {
    if (event && event.key && event.key !== STORAGE_KEY) return;
    var choice = getChoice();
    if (choice === ACCEPTED) {
      loadAnalytics();
      hideBanner(document.getElementById("afm-consent-banner"));
      return;
    }
    if (choice === REFUSED) {
      stopAnalytics();
      hideBanner(document.getElementById("afm-consent-banner"));
    }
  }

  function init() {
    bindPrivacyChoiceLinks();
    bindPrivacyAnalytics();
    window.addEventListener("storage", syncFromStorage);
    window.AFM_PRIVACY = {
      openChoices: openPrivacyChoices,
      getChoice: getChoice,
      stopAnalytics: stopAnalytics,
    };

    var choice = getChoice();
    if (choice === ACCEPTED) {
      loadAnalytics();
      return;
    }
    if (choice === REFUSED) {
      stopAnalytics();
      return;
    }
    showBanner(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
