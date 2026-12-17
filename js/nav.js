(function () {
    var PAGE_ORDER = [
        { id: "atelier", file: "index.html", label: "L'Atelier", scripts: ["js/catalogue-recherche.js?v=mobile-1", "js/services-catalogue.js?v=retour-footer-1", "js/accueil-audio.js?v=audio-persist-3", "js/promotions-config.js?v=promo-40-1", "js/accueil-offre-config.js?v=promo-vedette-1", "js/accueil-offre.js?v=promo-vedette-1", "js/prototype-atelier.js?v=approche-teaser-1"] },
        { id: "catalogue", file: "services/departements/index.html", label: "Catalogue", scripts: ["js/services-catalogue.js?v=retour-footer-1"] },
        { id: "projet", file: "evaluation/index.html", label: "Évaluation", scripts: ["js/soumission-config.js?v=worker-1", "js/soumission-mail-html.js?v=mail-restructure-1", "js/soumission.js?v=confirm-msg-1"] },
        { id: "realisations", file: "realisations/index.html", label: "Réalisations", scripts: ["js/realisations-data.js", "js/realisations.js?v=seo-content-1"] },
        { id: "apropos", file: "a-propos/index.html", label: "À propos", scripts: [] },
        { id: "contact", file: "contact/index.html", label: "Contact", scripts: [] }
    ];

    var CHEV_PREV =
        '<svg class="site-page-arrow__svg" viewBox="0 0 20 32" aria-hidden="true" focusable="false">' +
        '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M13 4 L5 16 L13 28"/>' +
        "</svg>";
    var CHEV_NEXT =
        '<svg class="site-page-arrow__svg" viewBox="0 0 20 32" aria-hidden="true" focusable="false">' +
        '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7 4 L15 16 L7 28"/>' +
        "</svg>";

    var nav = document.getElementById("site-nav");
    var root = "";
    var active = "";
    var pageIndex = -1;
    var navigating = false;
    var softNavBound = false;
    var chromeBound = false;

    window.AFM_CLEANUPS = window.AFM_CLEANUPS || [];

    function runCleanups() {
        var list = window.AFM_CLEANUPS.splice(0, window.AFM_CLEANUPS.length);
        for (var i = 0; i < list.length; i++) {
            try {
                list[i]();
            } catch (e) {
                /* ignore */
            }
        }
    }

    function normalizePath(pathname) {
        var p = (pathname || "/").replace(/\\/g, "/");
        if (!p.startsWith("/")) p = "/" + p;
        if (p.length > 1 && p.endsWith("/")) {
            /* keep trailing slash folders as-is for matching */
        }
        p = p.replace(/\/index\.html$/i, "/");
        if (p === "/index.html") p = "/";
        return p;
    }

    function pathToPageId(pathname) {
        var p = normalizePath(pathname);
        if (p === "/" || p === "") return "atelier";
        /* Match exact page folders only — éviter /realisations/services/ → realisations */
        /* Hub catalogue uniquement — les pages /services/departements/<slug>/ restent en navigation pleine. */
        if (p === "/services/departements" || p === "/services/departements/") return "catalogue";
        var folders = [
            ["realisations", "realisations"],
            ["evaluation", "projet"],
            ["soumission", "projet"],
            ["a-propos", "apropos"],
            ["contact", "contact"]
        ];
        for (var i = 0; i < folders.length; i++) {
            var folder = "/" + folders[i][0];
            if (p === folder || p === folder + "/") return folders[i][1];
        }
        return null;
    }

    function pageById(id) {
        for (var i = 0; i < PAGE_ORDER.length; i++) {
            if (PAGE_ORDER[i].id === id) return PAGE_ORDER[i];
        }
        return null;
    }

    function pageHref(item) {
        if (item.id === "atelier") return "/";
        return "/" + item.file.replace(/index\.html$/, "").replace(/\/$/, "") + "/";
    }

    function rootForPath(pathname) {
        var id = pathToPageId(pathname);
        return id === "atelier" ? "" : "../";
    }

    function rebuildNav(activeId, pathname) {
        nav = document.getElementById("site-nav");
        if (!nav) return;
        active = activeId || nav.getAttribute("data-active") || "";
        root = rootForPath(pathname || location.pathname);
        nav.setAttribute("data-root", root);
        nav.setAttribute("data-active", active);
        /* Toujours des URLs absolues : les relatives se cassent après soft-nav */
        nav.innerHTML = PAGE_ORDER.map(function (item) {
            var current = item.id === active ? ' aria-current="page"' : "";
            return '<a href="' + pageHref(item) + '"' + current + ">" + item.label + "</a>";
        }).join("");
        /* Index soft-nav = chemin réel seulement (pas data-active des pages département) */
        pageIndex = -1;
        var pathId = pathToPageId(pathname || location.pathname);
        if (pathId) {
            for (var i = 0; i < PAGE_ORDER.length; i++) {
                if (PAGE_ORDER[i].id === pathId) {
                    pageIndex = i;
                    break;
                }
            }
        }
        var brand = document.querySelector(".site-header .brand");
        if (brand) brand.setAttribute("href", "/");
        bindNavToggle();
        if (window.AFM_AUDIO && typeof window.AFM_AUDIO.syncMiniButton === "function") {
            window.AFM_AUDIO.syncMiniButton();
        }
    }

    function bindNavToggle() {
        var toggle = document.querySelector(".nav-toggle");
        nav = document.getElementById("site-nav");
        if (!toggle || !nav) return;
        toggle.onclick = function () {
            var open = nav.classList.toggle("is-open");
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
        };
    }

    function ensureStyles(doc) {
        var existing = {};
        var links = document.querySelectorAll('link[rel="stylesheet"]');
        for (var i = 0; i < links.length; i++) {
            try {
                existing[new URL(links[i].href, location.href).pathname] = links[i];
            } catch (e) {
                /* ignore */
            }
        }
        var incoming = doc.querySelectorAll('link[rel="stylesheet"]');
        for (var j = 0; j < incoming.length; j++) {
            var raw = incoming[j].getAttribute("href") || "";
            if (!raw || raw.indexOf("css/") < 0) continue;
            var q = raw.indexOf("?") >= 0 ? raw.slice(raw.indexOf("?")) : "";
            var name = raw.replace(/\?.*$/, "").split("/").pop();
            var path = "/css/" + name;
            var nextHref = path + q;
            if (existing[path]) {
                /* Soft-nav : mettre à jour ?v= sinon l’ancienne feuille reste en tête */
                try {
                    var cur = new URL(existing[path].href, location.href);
                    if (cur.search !== q) existing[path].href = nextHref;
                } catch (e2) {
                    existing[path].href = nextHref;
                }
                continue;
            }
            existing[path] = true;
            var link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = nextHref;
            document.head.appendChild(link);
        }
    }

    function syncMeta(doc) {
        var titleEl = doc.querySelector("title");
        if (titleEl) document.title = titleEl.textContent;

        function copyMeta(selector, attr) {
            var src = doc.querySelector(selector);
            if (!src) return;
            var val = src.getAttribute(attr);
            if (val == null) return;
            var dest = document.querySelector(selector);
            if (!dest && selector.indexOf("meta[") === 0) {
                dest = document.createElement("meta");
                var m = selector.match(/meta\[(name|property)="([^"]+)"\]/);
                if (m) {
                    dest.setAttribute(m[1], m[2]);
                    document.head.appendChild(dest);
                }
            }
            if (dest) dest.setAttribute(attr, val);
        }

        copyMeta('meta[name="description"]', "content");
        copyMeta('meta[property="og:title"]', "content");
        copyMeta('meta[property="og:description"]', "content");
        copyMeta('meta[property="og:url"]', "content");
        copyMeta('meta[name="twitter:title"]', "content");
        copyMeta('meta[name="twitter:description"]', "content");

        var canonSrc = doc.querySelector('link[rel="canonical"]');
        var canonDest = document.querySelector('link[rel="canonical"]');
        if (canonSrc && canonDest) {
            canonDest.setAttribute("href", canonSrc.getAttribute("href"));
        }
    }

    function loadScripts(scriptPaths) {
        return scriptPaths.reduce(function (chain, src) {
            return chain.then(function () {
                return new Promise(function (resolve) {
                    var abs = src.charAt(0) === "/" ? src : "/" + src;
                    var s = document.createElement("script");
                    var sep = abs.indexOf("?") >= 0 ? "&" : "?";
                    s.src = abs + sep + "soft=" + Date.now();
                    s.onload = function () {
                        resolve();
                    };
                    s.onerror = function () {
                        resolve();
                    };
                    document.body.appendChild(s);
                });
            });
        }, Promise.resolve());
    }

    function remountChrome() {
        var old = document.getElementById("site-page-chrome");
        if (old) old.remove();
        /* Ne pas re-binder wheel/touch/clavier : déjà actifs pour la session */
        mountPageChrome();
    }

    function applyPageDom(doc, url, push) {
        if (window.AFM_AUDIO && typeof window.AFM_AUDIO.beginSoftNav === "function") {
            window.AFM_AUDIO.beginSoftNav();
        } else if (window.AFM_AUDIO && typeof window.AFM_AUDIO.ensureHost === "function") {
            window.AFM_AUDIO.ensureHost();
        }

        runCleanups();

        var newBody = doc.body;
        var newHeader = doc.querySelector(".site-header");
        var newMain = doc.querySelector("main#contenu");
        var newFooter = doc.querySelector(".site-footer");
        var curHeader = document.querySelector(".site-header");
        var curMain = document.querySelector("main#contenu");
        var curFooter = document.querySelector(".site-footer");

        if (!newHeader || !newMain || !curHeader || !curMain) {
            throw new Error("soft-nav: structure manquante");
        }

        /* Garder l'hôte audio hors des zones remplacées */
        var audioHost = document.getElementById("afm-audio-host");
        if (audioHost && audioHost.parentNode !== document.body) {
            document.body.appendChild(audioHost);
        }

        document.body.className = newBody.className || "";
        ensureStyles(doc);
        syncMeta(doc);

        curHeader.replaceWith(document.importNode(newHeader, true));
        curMain.replaceWith(document.importNode(newMain, true));
        if (newFooter && curFooter) {
            curFooter.replaceWith(document.importNode(newFooter, true));
        } else if (newFooter && !curFooter) {
            document.body.appendChild(document.importNode(newFooter, true));
        }

        if (audioHost) {
            document.body.appendChild(audioHost);
        }

        var pageId = pathToPageId(url.pathname) || "";
        /* pushState avant rebuild : sinon les liens relatifs partaient de l'ancienne URL */
        if (push) {
            history.pushState({ afmSoft: true }, "", url.pathname + url.search + url.hash);
        }
        rebuildNav(pageId, url.pathname);
        remountChrome();

        window.scrollTo(0, 0);
        if (url.hash) {
            var target = document.querySelector(url.hash);
            if (target) {
                window.setTimeout(function () {
                    target.scrollIntoView();
                }, 40);
            }
        }

        var page = pageById(pageId);
        var scripts = page && page.scripts ? page.scripts.slice() : [];
        return loadScripts(scripts).then(function () {
            if (window.AFM_AUDIO && typeof window.AFM_AUDIO.endSoftNav === "function") {
                window.AFM_AUDIO.endSoftNav();
            } else if (window.AFM_AUDIO) {
                if (typeof window.AFM_AUDIO.bindFullPlayer === "function") {
                    window.AFM_AUDIO.bindFullPlayer();
                }
                if (typeof window.AFM_AUDIO.syncUI === "function") {
                    window.AFM_AUDIO.syncUI();
                }
            }
        });
    }

    function softNavigate(href, push) {
        if (navigating) return Promise.resolve();
        var url;
        try {
            url = new URL(href, location.href);
        } catch (e) {
            location.href = href;
            return Promise.resolve();
        }
        if (url.origin !== location.origin) {
            location.href = href;
            return Promise.resolve();
        }
        var pageId = pathToPageId(url.pathname);
        if (!pageId) {
            location.href = href;
            return Promise.resolve();
        }

        /* même page, ancre seulement */
        if (
            normalizePath(url.pathname) === normalizePath(location.pathname) &&
            url.search === location.search &&
            url.hash &&
            push !== false
        ) {
            location.hash = url.hash;
            return Promise.resolve();
        }

        navigating = true;

        var fetchUrl = url.pathname + url.search;
        return fetch(fetchUrl, { credentials: "same-origin", headers: { Accept: "text/html" } })
            .then(function (res) {
                if (!res.ok) throw new Error("HTTP " + res.status);
                return res.text();
            })
            .then(function (html) {
                var doc = new DOMParser().parseFromString(html, "text/html");
                return applyPageDom(doc, url, push !== false);
            })
            .catch(function (err) {
                try {
                    sessionStorage.setItem(
                        "afm-softnav-error",
                        String((err && err.message) || err) + " | " + fetchUrl
                    );
                } catch (e) {
                    /* ignore */
                }
                /* Fallback sur le pathname absolu, jamais un relatif ambigu */
                location.href = url.pathname + url.search + url.hash;
            })
            .finally(function () {
                navigating = false;
            });
    }

    function goToIndex(index) {
        if (navigating || index < 0 || index >= PAGE_ORDER.length || index === pageIndex) return;
        var item = PAGE_ORDER[index];
        softNavigate(pageHref(item), true);
    }

    function goPrev() {
        goToIndex(pageIndex - 1);
    }

    function goNext() {
        goToIndex(pageIndex + 1);
    }

    function isBlockedTarget(target) {
        if (!target || !target.closest) return false;
        return !!target.closest(
            "input, textarea, select, option, button, [contenteditable='true'], " +
                ".real-carrousel, .real-lightbox, .site-nav, .nav-toggle, .afm-nav-audio, " +
                ".catalogue-more, .catalogue-pager, .catalogue-card__add, .catalogue-cart, " +
                ".site-page-chrome, .site-page-dock, .site-page-dots"
        );
    }

    function isSoftNavLink(anchor) {
        if (!anchor || anchor.tagName !== "A") return false;
        if (anchor.target && anchor.target !== "_self") return false;
        if (anchor.hasAttribute("download")) return false;
        var href = anchor.getAttribute("href");
        if (!href || href.charAt(0) === "#" || href.indexOf("mailto:") === 0 || href.indexOf("tel:") === 0) {
            return false;
        }
        try {
            var url = new URL(anchor.href, location.href);
            if (url.origin !== location.origin) return false;
            return !!pathToPageId(url.pathname);
        } catch (e) {
            return false;
        }
    }

    function bindSoftNav() {
        if (softNavBound) return;
        softNavBound = true;

        document.addEventListener(
            "click",
            function (e) {
                if (e.defaultPrevented) return;
                if (e.button !== 0) return;
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                var anchor = e.target && e.target.closest ? e.target.closest("a[href]") : null;
                if (!isSoftNavLink(anchor)) return;
                e.preventDefault();
                softNavigate(anchor.href, true);
            },
            true
        );

        window.addEventListener("popstate", function () {
            if (!pathToPageId(location.pathname)) return;
            softNavigate(location.href, false);
        });
    }

    function mountPageChrome() {
        if (pageIndex < 0) return;
        if (document.getElementById("site-page-chrome")) return;

        var prev = pageIndex > 0 ? PAGE_ORDER[pageIndex - 1] : null;
        var next = pageIndex < PAGE_ORDER.length - 1 ? PAGE_ORDER[pageIndex + 1] : null;

        var dotsHtml = PAGE_ORDER.map(function (item, i) {
            var activeDot = i === pageIndex;
            return (
                '<button type="button" class="site-page-dot' +
                (activeDot ? " is-active" : "") +
                '" data-page-index="' +
                i +
                '" aria-label="' +
                item.label +
                '"' +
                (activeDot ? ' aria-current="page"' : "") +
                "></button>"
            );
        }).join("");

        var prevHtml = prev
            ? '<a class="site-page-arrow site-page-arrow--prev" href="' +
              pageHref(prev) +
              '" aria-label="Page précédente : ' +
              prev.label +
              '" title="' +
              prev.label +
              '">' +
              CHEV_PREV +
              "</a>"
            : '<span class="site-page-arrow site-page-arrow--prev is-disabled" aria-hidden="true">' +
              CHEV_PREV +
              "</span>";

        var nextHtml = next
            ? '<a class="site-page-arrow site-page-arrow--next" href="' +
              pageHref(next) +
              '" aria-label="Page suivante : ' +
              next.label +
              '" title="' +
              next.label +
              '">' +
              CHEV_NEXT +
              "</a>"
            : '<span class="site-page-arrow site-page-arrow--next is-disabled" aria-hidden="true">' +
              CHEV_NEXT +
              "</span>";

        var chrome = document.createElement("div");
        chrome.id = "site-page-chrome";
        chrome.className = "site-page-chrome";
        chrome.innerHTML =
            '<nav class="site-page-dock" aria-label="Navigation entre les pages">' +
            prevHtml +
            '<div class="site-page-dots" role="group" aria-label="Pages">' +
            dotsHtml +
            "</div>" +
            nextHtml +
            "</nav>" +
            '<button type="button" class="site-back-top" id="site-back-top" aria-label="Remonter en haut" hidden>↑</button>';

        document.body.appendChild(chrome);

        var dots = chrome.querySelectorAll(".site-page-dot[data-page-index]");
        for (var d = 0; d < dots.length; d++) {
            dots[d].addEventListener("click", function (e) {
                var idx = parseInt(e.currentTarget.getAttribute("data-page-index"), 10);
                if (isNaN(idx)) return;
                goToIndex(idx);
            });
        }

        var backTop = document.getElementById("site-back-top");
        var showAfter = 280;

        function syncBackTop() {
            if (!backTop) return;
            if (window.scrollY > showAfter) {
                backTop.removeAttribute("hidden");
            } else {
                backTop.setAttribute("hidden", "");
            }
        }

        backTop.addEventListener("click", function () {
            var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        });

        window.addEventListener("scroll", syncBackTop, { passive: true });
        if (window.AFM_CLEANUPS) {
            window.AFM_CLEANUPS.push(function () {
                window.removeEventListener("scroll", syncBackTop);
            });
        }
        syncBackTop();
        if (!chromeBound) {
            chromeBound = true;
            bindHorizontalNav();
        }
    }

    function bindHorizontalNav() {
        var wheelAcc = 0;
        var wheelReset = null;
        var touch = null;

        window.addEventListener(
            "wheel",
            function (e) {
                if (isBlockedTarget(e.target)) return;
                var dx = e.deltaX;
                var dy = e.deltaY;
                if (e.shiftKey && Math.abs(dy) > Math.abs(dx)) {
                    dx = dy;
                }
                if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) {
                    wheelAcc = 0;
                    return;
                }
                wheelAcc += dx;
                if (wheelReset) window.clearTimeout(wheelReset);
                wheelReset = window.setTimeout(function () {
                    wheelAcc = 0;
                }, 180);
                if (Math.abs(wheelAcc) < 70) return;
                var dir = wheelAcc;
                wheelAcc = 0;
                if (dir > 0) goNext();
                else goPrev();
            },
            { passive: true }
        );

        window.addEventListener(
            "touchstart",
            function (e) {
                if (isBlockedTarget(e.target) || e.touches.length !== 1) {
                    touch = null;
                    return;
                }
                touch = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                    t: Date.now(),
                    lock: null
                };
            },
            { passive: true }
        );

        window.addEventListener(
            "touchmove",
            function (e) {
                if (!touch || e.touches.length !== 1) return;
                var dx = e.touches[0].clientX - touch.x;
                var dy = e.touches[0].clientY - touch.y;
                if (!touch.lock) {
                    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
                    touch.lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? "h" : "v";
                }
            },
            { passive: true }
        );

        window.addEventListener(
            "touchend",
            function (e) {
                if (!touch) return;
                var end = e.changedTouches[0];
                var dx = end.clientX - touch.x;
                var dy = end.clientY - touch.y;
                var elapsed = Date.now() - touch.t;
                var lock = touch.lock;
                touch = null;
                if (lock === "v") return;
                if (Math.abs(dx) < Math.abs(dy) * 1.15) return;
                var distanceOk = Math.abs(dx) >= 70;
                var flickOk = Math.abs(dx) >= 42 && Math.abs(dx) / Math.max(elapsed, 1) >= 0.35;
                if (!distanceOk && !flickOk) return;
                if (dx < 0) goNext();
                else goPrev();
            },
            { passive: true }
        );

        window.addEventListener("keydown", function (e) {
            if (isBlockedTarget(e.target)) return;
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                goPrev();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                goNext();
            }
        });
    }

    /* boot */
    if (nav) {
        root = nav.getAttribute("data-root") || "";
        active = nav.getAttribute("data-active") || pathToPageId(location.pathname) || "";
        rebuildNav(active, location.pathname);
    } else {
        active = pathToPageId(location.pathname) || "";
        pageIndex = -1;
        if (active) {
            for (var i = 0; i < PAGE_ORDER.length; i++) {
                if (PAGE_ORDER[i].id === active) {
                    pageIndex = i;
                    break;
                }
            }
        }
    }

    bindSoftNav();

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountPageChrome);
    } else {
        mountPageChrome();
    }

    window.AFM_NAV = {
        softNavigate: softNavigate,
        rebuildNav: rebuildNav,
        pageOrder: PAGE_ORDER
    };
})();
