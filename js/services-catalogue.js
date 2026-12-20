(function () {
    var DATA_URL = "/data/services-catalogue.json?v=cat-neo-finale-2026-12-14";
    var PAGE_SIZE_DESKTOP = 20;
    var PAGE_SIZE_MOBILE = 3;
    var PAGE_SIZE_MQ = "(max-width: 980px)";
    var GENERIC_CONDITION =
        "Les conditions du mandat sont précisées après l’évaluation de la demande. La faisabilité, les droits d’accès et l’environnement disponible sont confirmés avant engagement.";
    var CART_KEY = "afm.catalogueCart";
    var VIEW_KEY = "afm.catalogueView";
    var AUTRE_KEY = "afm.demandeAutre";
    var root = document.getElementById("services-catalogue");
    if (!root) return;
    var cartHostOnly = root.hasAttribute("data-catalogue-cart-host");

    function getPageSize() {
        try {
            if (window.matchMedia && window.matchMedia(PAGE_SIZE_MQ).matches) {
                return PAGE_SIZE_MOBILE;
            }
        } catch (e) {}
        return PAGE_SIZE_DESKTOP;
    }

    var pageSize = getPageSize();
    var pageSizeMq = null;
    try {
        pageSizeMq = window.matchMedia(PAGE_SIZE_MQ);
    } catch (e) {
        pageSizeMq = null;
    }

    var CART_BTN_SVG =
        '<svg class="catalogue-cart-btn__icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.2 6l.4 2h12.7l-1.2 6H8.1L6.2 6Zm-.9-2H3v2h1.6l2.7 12.1A2 2 0 0 0 9.3 20h9.2v-2H9.3l-.2-1h9.5a1 1 0 0 0 1-.8l1.5-7.5A1 1 0 0 0 20.1 6H7.4l-.3-1.4A1 1 0 0 0 6.1 4H5.3Z"/>' +
        "</svg>";

    function ensureCatalogueCartChrome() {
        if (!cartHostOnly) return;
        var slot = root.querySelector("[data-catalogue-cart-chrome]");
        if (!slot) return;
        if (!slot.querySelector("[data-catalogue-cart-open]")) {
            var openBtn = document.createElement("button");
            openBtn.type = "button";
            openBtn.className = "catalogue-cart-btn";
            openBtn.setAttribute("data-catalogue-cart-open", "");
            openBtn.setAttribute("aria-expanded", "false");
            openBtn.setAttribute("aria-controls", "catalogue-cart");
            openBtn.setAttribute("aria-label", "Ouvrir le panier de services");
            openBtn.innerHTML =
                CART_BTN_SVG +
                '<span class="catalogue-cart-btn__label">Panier</span>' +
                '<span class="catalogue-cart-btn__count" data-catalogue-cart-count hidden>0</span>';
            slot.appendChild(openBtn);
        }
        if (!root.querySelector("[data-catalogue-cart]")) {
            var panel = document.createElement("aside");
            panel.className = "catalogue-cart";
            panel.id = "catalogue-cart";
            panel.setAttribute("data-catalogue-cart", "");
            panel.hidden = true;
            panel.setAttribute("aria-label", "Panier de services");
            panel.innerHTML =
                '<div class="catalogue-cart__head">' +
                '<h2 class="catalogue-cart__title">Panier de services</h2>' +
                '<button type="button" class="catalogue-cart__close" data-catalogue-cart-close aria-label="Fermer le panier">Fermer</button>' +
                "</div>" +
                '<p class="catalogue-cart__hint">Préparez votre demande d’évaluation — aucun paiement en ligne.</p>' +
                '<ul class="catalogue-cart__list" data-catalogue-cart-list></ul>' +
                '<p class="catalogue-cart__empty" data-catalogue-cart-empty>Aucun service sélectionné.</p>' +
                '<div class="catalogue-cart__actions">' +
                '<a class="btn btn-primary catalogue-cart__submit" data-catalogue-cart-submit href="/evaluation/#soumissionForm" hidden>Demander une évaluation</a>' +
                "</div>";
            if (slot.nextSibling) root.insertBefore(panel, slot.nextSibling);
            else root.appendChild(panel);
        }
    }

    ensureCatalogueCartChrome();

    /** Mobile : largeur du Retour bas = largeur mesurée du Retour haut (même page). */
    function syncCatalogueBackFooterWidth() {
        var topBtn = root.querySelector(".catalogue-back--in-head .catalogue-back__btn");
        var footWrap = root.querySelector(".catalogue-back--footer");
        if (!topBtn || !footWrap) return;
        var mobile = false;
        try {
            mobile = !!(window.matchMedia && window.matchMedia(PAGE_SIZE_MQ).matches);
        } catch (e) {
            mobile = false;
        }
        if (!mobile) {
            footWrap.style.removeProperty("--catalogue-back-btn-width");
            return;
        }
        var w = topBtn.getBoundingClientRect().width;
        if (w > 0) {
            footWrap.style.setProperty("--catalogue-back-btn-width", w.toFixed(2) + "px");
        }
    }

    function scheduleSyncCatalogueBackFooterWidth() {
        syncCatalogueBackFooterWidth();
        window.requestAnimationFrame(syncCatalogueBackFooterWidth);
    }

    scheduleSyncCatalogueBackFooterWidth();
    window.addEventListener("resize", scheduleSyncCatalogueBackFooterWidth);

    /*
     * RÈGLE PERMANENTE DU CATALOGUE — affichage des boutons de retour
     * (pages de départements et de sous-familles, ordinateur, tablette et mobile)
     *
     * 1. Le bouton de retour supérieur (.catalogue-back--in-head) reste toujours présent.
     * 2. Tant que le bouton supérieur est visible à l'écran, le bouton inférieur
     *    (.catalogue-back--footer) est masqué.
     * 3. Dès que le bouton supérieur sort entièrement de la zone visible, le bouton
     *    inférieur devient disponible à son emplacement habituel, en bas de page.
     * 4. Quand le bouton supérieur redevient visible, le bouton inférieur est masqué.
     * 5. Pages courtes : si, au moment où le bouton supérieur quitte la zone visible,
     *    l'emplacement du bouton inférieur se trouve dans l'écran ou dans la marge
     *    de sécurité de 24 px située sous la zone visible, son apparition serait
     *    visible ou déplacerait le contenu proche du bas de l'écran. Sur ces pages,
     *    le bouton inférieur reste masqué : seuls le bouton supérieur et la flèche
     *    « Remonter en haut » sont conservés.
     *    Pages longues : le comportement dynamique des points 2 à 4 s'applique.
     *
     * Marge de sécurité : 24 px sous le bas de l'écran (SAFETY_MARGIN). Une page est
     * courte lorsque le haut de l'emplacement du bouton inférieur, mesuré sans ce
     * bouton, est situé au-dessus de : défilement de sortie du bouton supérieur
     * + hauteur de l'écran + 24 px. Cette marge s'applique à toutes les pages du
     * catalogue, sans exception propre à une page.
     *
     * Le classement page courte / page longue dépend des dimensions réelles de la
     * page et de l'écran, jamais du nombre de services. Il est recalculé au
     * chargement, au changement de taille ou d'orientation, et quand la hauteur du
     * contenu change. La mesure utilise la hauteur de la page sans le bouton
     * inférieur, pour que le classement ne change pas selon son affichage.
     *
     * La visibilité est détectée avec IntersectionObserver. La zone visible commence
     * sous l'en-tête fixe (position: sticky), pour qu'un bouton caché derrière
     * l'en-tête compte comme sorti de l'écran.
     * Le bouton inférieur est masqué par display: none. Il n'apparaît que lorsqu'il est
     * encore hors de l'écran (le bouton supérieur vient de sortir par le haut), donc
     * sans déplacer le contenu affiché.
     * Sans JavaScript, la classe afm-catalogue-js est absente et le bouton inférieur
     * reste visible.
     * Cette règle remplace toute condition fondée sur le nombre de services.
     *
     * La flèche « Remonter en haut » (#site-back-top) est présente sur toutes les pages
     * du catalogue ; elle apparaît après 280 px de défilement.
     */
    (function initCatalogueBackVisibility() {
        var topWrap = root.querySelector(".catalogue-back--in-head");
        var topBtn = topWrap && (topWrap.querySelector(".catalogue-back__btn") || topWrap);
        var footWrap = root.querySelector(".catalogue-back--footer");
        if (!topBtn || !footWrap || typeof window.IntersectionObserver !== "function") return;

        var header = document.querySelector(".site-header");
        var observer = null;
        var AVAILABLE = "is-available";

        function headerOffset() {
            if (!header) return 0;
            var pos = window.getComputedStyle(header).position;
            if (pos !== "sticky" && pos !== "fixed") return 0;
            return Math.max(0, Math.round(header.getBoundingClientRect().height));
        }

        var shortPage = false;
        var topVisibleNow = true;

        function topExitScroll() {
            var rect = topBtn.getBoundingClientRect();
            return rect.bottom + window.scrollY - headerOffset();
        }

        var SAFETY_MARGIN = 24;

        /* Haut de l'emplacement où le bouton inférieur apparaîtrait, sans tenir compte de son affichage. */
        function bottomButtonTopWithoutButton() {
            if (footWrap.classList.contains(AVAILABLE) && window.getComputedStyle(footWrap).display !== "none") {
                return footWrap.getBoundingClientRect().top + window.scrollY;
            }
            var marginTop = parseFloat(window.getComputedStyle(footWrap).marginTop) || 0;
            var prev = footWrap.previousElementSibling;
            while (prev && window.getComputedStyle(prev).display === "none") prev = prev.previousElementSibling;
            if (prev) {
                var prevBottom = prev.getBoundingClientRect().bottom + window.scrollY;
                var prevMargin = Math.max(0, parseFloat(window.getComputedStyle(prev).marginBottom) || 0);
                return prevBottom + Math.max(prevMargin, marginTop);
            }
            var parent = footWrap.parentElement;
            var pcs = window.getComputedStyle(parent);
            return parent.getBoundingClientRect().top + window.scrollY +
                (parseFloat(pcs.paddingTop) || 0) + (parseFloat(pcs.borderTopWidth) || 0) + marginTop;
        }

        function classify() {
            var exit = Math.max(0, topExitScroll());
            shortPage = bottomButtonTopWithoutButton() < exit + window.innerHeight + SAFETY_MARGIN;
            footWrap.classList.toggle("is-short-page", shortPage);
        }

        function setFooter(topVisible) {
            topVisibleNow = topVisible;
            if (topVisible || shortPage) {
                footWrap.classList.remove(AVAILABLE);
                footWrap.setAttribute("aria-hidden", "true");
            } else {
                footWrap.classList.add(AVAILABLE);
                footWrap.removeAttribute("aria-hidden");
            }
        }

        function observe() {
            if (observer) observer.disconnect();
            observer = new IntersectionObserver(
                function (entries) {
                    var entry = entries[entries.length - 1];
                    classify();
                    setFooter(entry.isIntersecting);
                },
                { root: null, rootMargin: "-" + headerOffset() + "px 0px 0px 0px", threshold: 0 }
            );
            observer.observe(topBtn);
        }

        document.documentElement.classList.add("afm-catalogue-js");
        classify();
        setFooter(true);
        observe();

        var offsetNow = headerOffset();
        function currentTopVisible() {
            var rect = topBtn.getBoundingClientRect();
            return rect.bottom > offsetNow && rect.top < window.innerHeight && rect.width > 0;
        }
        function refresh() {
            var next = headerOffset();
            if (next !== offsetNow) {
                offsetNow = next;
                observe();
            }
            classify();
            setFooter(currentTopVisible());
        }
        var refreshFrame = 0;
        function scheduleRefresh() {
            if (refreshFrame) return;
            refreshFrame = window.requestAnimationFrame(function () {
                refreshFrame = 0;
                refresh();
            });
        }
        window.addEventListener("resize", scheduleRefresh);
        window.addEventListener("orientationchange", scheduleRefresh);
        window.addEventListener("load", scheduleRefresh);
        if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
            document.fonts.ready.then(scheduleRefresh);
        }
        var sizeObserver = null;
        if (typeof window.ResizeObserver === "function") {
            sizeObserver = new ResizeObserver(scheduleRefresh);
            sizeObserver.observe(document.body);
            var main = document.getElementById("contenu");
            if (main) sizeObserver.observe(main);
        }

        window.AFM_CLEANUPS = window.AFM_CLEANUPS || [];
        window.AFM_CLEANUPS.push(function () {
            if (observer) observer.disconnect();
            if (sizeObserver) sizeObserver.disconnect();
            window.removeEventListener("resize", scheduleRefresh);
            window.removeEventListener("orientationchange", scheduleRefresh);
            window.removeEventListener("load", scheduleRefresh);
        });
    })();

    /* Flèche « Remonter en haut » des pages du catalogue qui ne sont pas gérées par la navigation principale. */
    (function initCatalogueBackTop() {
        if (!document.body.classList.contains("page-catalogue-dept") &&
            !document.body.classList.contains("page-catalogue-hub")) return;
        if (document.body.classList.contains("page-catalogue-subfam")) return;
        var backTop = document.getElementById("site-back-top");
        if (!backTop || document.getElementById("site-page-chrome")) return;
        var showAfter = 280;
        function syncBackTop() {
            if (window.scrollY > showAfter) backTop.removeAttribute("hidden");
            else backTop.setAttribute("hidden", "");
        }
        backTop.addEventListener("click", function () {
            var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        });
        window.addEventListener("scroll", syncBackTop, { passive: true });
        syncBackTop();
        window.AFM_CLEANUPS = window.AFM_CLEANUPS || [];
        window.AFM_CLEANUPS.push(function () {
            window.removeEventListener("scroll", syncBackTop);
        });
    })();
    window.addEventListener("orientationchange", scheduleSyncCatalogueBackFooterWidth);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === "function") {
        document.fonts.ready.then(scheduleSyncCatalogueBackFooterWidth);
    }
    window.AFM_CLEANUPS = window.AFM_CLEANUPS || [];
    window.AFM_CLEANUPS.push(function () {
        window.removeEventListener("resize", scheduleSyncCatalogueBackFooterWidth);
        window.removeEventListener("orientationchange", scheduleSyncCatalogueBackFooterWidth);
    });

    var searchInput = root.querySelector("[data-catalogue-search]");
    var clearBtn = root.querySelector("[data-catalogue-clear]");
    var filterSelect = root.querySelector("[data-catalogue-filter]");
    var familySelect = root.querySelector("[data-catalogue-family]");
    var countEl = root.querySelector("[data-catalogue-count]");
    var resultsEl = root.querySelector("[data-catalogue-results]");
    var emptyEl = root.querySelector("[data-catalogue-empty]");
    var pagerEl = root.querySelector("[data-catalogue-pager]");
    var prevBtn = root.querySelector("[data-catalogue-prev]");
    var nextBtn = root.querySelector("[data-catalogue-next]");
    var rangeEl = root.querySelector("[data-catalogue-range]");
    var pageEl = root.querySelector("[data-catalogue-page]");
    var statusEl = root.querySelector("[data-catalogue-status]");
    var backBtn = root.querySelector("[data-catalogue-back]");
    var autreBox = root.querySelector("[data-catalogue-autre]");
    var autreText = root.querySelector("[data-catalogue-autre-text]");
    var autreLink = root.querySelector("[data-catalogue-autre-link]");
    var cartPanel = root.querySelector("[data-catalogue-cart]");
    var cartOpenBtns = root.querySelectorAll("[data-catalogue-cart-open]");
    var cartOpenBtn = cartOpenBtns.length ? cartOpenBtns[0] : null;
    var cartCloseBtn = root.querySelector("[data-catalogue-cart-close]");
    var cartCountEls = root.querySelectorAll("[data-catalogue-cart-count]");
    var cartCountEl = cartCountEls.length ? cartCountEls[0] : null;
    var cartListEl = root.querySelector("[data-catalogue-cart-list]");
    var cartEmptyEl = root.querySelector("[data-catalogue-cart-empty]");
    var cartSubmitEl = root.querySelector("[data-catalogue-cart-submit]");

    var data = null;
    var filtered = [];
    var page = 1;
    var searchTrackTimer = null;
    var lastSearchSignature = "";
    var cart = [];
    var byId = {};
    var lastDepartmentTracked = null;
    var lastFamilyTracked = null;
    var seenServiceViews = {};
    var pickerDocBound = false;

    function familyNameCounts() {
        var counts = {};
        ((data && data.sousFamilles) || []).forEach(function (family) {
            counts[family.nom] = (counts[family.nom] || 0) + 1;
        });
        return counts;
    }

    function departmentLabels() {
        var labels = {};
        ((data && data.categories) || []).forEach(function (category) {
            labels[category.id] = category.label;
        });
        return labels;
    }

    function closePickers(except) {
        root.querySelectorAll(".catalogue-picker").forEach(function (picker) {
            if (except && picker === except) return;
            var button = picker.querySelector(".catalogue-picker__button");
            var list = picker.querySelector(".catalogue-picker__list");
            if (button) button.setAttribute("aria-expanded", "false");
            if (list) list.hidden = true;
        });
    }

    function syncPicker(select) {
        if (!select) return;
        var wrap = select.closest(".catalogue-filter-wrap");
        if (!wrap) return;
        var picker = wrap.querySelector(".catalogue-picker");
        if (!picker) {
            picker = document.createElement("div");
            picker.className = "catalogue-picker";
            picker.innerHTML =
                '<button type="button" class="catalogue-picker__button" aria-haspopup="listbox" aria-expanded="false"></button>' +
                '<ul class="catalogue-picker__list" role="listbox" hidden></ul>';
            wrap.appendChild(picker);
            var button = picker.querySelector(".catalogue-picker__button");
            var list = picker.querySelector(".catalogue-picker__list");
            button.id = select.id + "-picker";
            list.id = select.id + "-list";
            button.setAttribute("aria-controls", list.id);
            var label = wrap.querySelector(".catalogue-filter__label");
            if (label) {
                if (!label.id) label.id = select.id + "-label";
                button.setAttribute("aria-labelledby", label.id);
                label.addEventListener("click", function (event) {
                    if (!window.matchMedia("(max-width: 640px)").matches) return;
                    event.preventDefault();
                    button.focus();
                });
            }
            button.addEventListener("click", function () {
                var open = button.getAttribute("aria-expanded") === "true";
                closePickers();
                if (!open) {
                    button.setAttribute("aria-expanded", "true");
                    list.hidden = false;
                    var selected = list.querySelector('[aria-selected="true"]') || list.querySelector(".catalogue-picker__option");
                    if (selected) selected.focus();
                }
            });
            button.addEventListener("keydown", function (event) {
                if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    button.click();
                }
            });
            list.addEventListener("keydown", function (event) {
                var options = Array.prototype.slice.call(list.querySelectorAll(".catalogue-picker__option"));
                var index = options.indexOf(document.activeElement);
                if (event.key === "Escape") {
                    event.preventDefault();
                    closePickers();
                    button.focus();
                } else if (event.key === "ArrowDown") {
                    event.preventDefault();
                    (options[Math.min(options.length - 1, index + 1)] || options[0]).focus();
                } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    (options[Math.max(0, index - 1)] || options[0]).focus();
                } else if (event.key === "Home") {
                    event.preventDefault();
                    if (options[0]) options[0].focus();
                } else if (event.key === "End") {
                    event.preventDefault();
                    if (options.length) options[options.length - 1].focus();
                } else if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (document.activeElement && document.activeElement.classList.contains("catalogue-picker__option")) {
                        document.activeElement.click();
                    }
                }
            });
        }
        var button = picker.querySelector(".catalogue-picker__button");
        var list = picker.querySelector(".catalogue-picker__list");
        var selected = select.options[select.selectedIndex];
        button.textContent = selected ? selected.textContent : "";
        list.innerHTML = "";
        Array.prototype.forEach.call(select.options, function (option, index) {
            var item = document.createElement("li");
            item.setAttribute("role", "none");
            var choice = document.createElement("button");
            choice.type = "button";
            choice.className = "catalogue-picker__option";
            choice.setAttribute("role", "option");
            choice.setAttribute("aria-selected", index === select.selectedIndex ? "true" : "false");
            choice.textContent = option.textContent;
            choice.addEventListener("click", function () {
                select.selectedIndex = index;
                select.dispatchEvent(new Event("change", { bubbles: true }));
                closePickers();
                button.focus();
            });
            item.appendChild(choice);
            list.appendChild(item);
        });
    }

    function syncPickerAccess() {
        var mobile = window.matchMedia("(max-width: 640px)").matches;
        [filterSelect, familySelect].forEach(function (select) {
            if (!select) return;
            if (mobile) {
                select.setAttribute("aria-hidden", "true");
                select.setAttribute("tabindex", "-1");
            } else {
                select.removeAttribute("aria-hidden");
                select.removeAttribute("tabindex");
            }
        });
    }

    function syncPickers() {
        syncPicker(filterSelect);
        syncPicker(familySelect);
        syncPickerAccess();
        if (!pickerDocBound) {
            pickerDocBound = true;
            document.addEventListener("click", function (event) {
                if (!event.target.closest || !event.target.closest(".catalogue-picker")) closePickers();
            });
            document.addEventListener("keydown", function (event) {
                if (event.key === "Escape") closePickers();
            });
        }
    }

    function trackCatalogue(name, params) {
        if (!window.AFM_ANALYTICS || typeof window.AFM_ANALYTICS.track !== "function") return;
        var payload = params && typeof params === "object" ? params : {};
        var safe = {};
        Object.keys(payload).forEach(function (key) {
            if (key === "search_term" || key === "demande" || key === "texte" || key === "query") return;
            safe[key] = payload[key];
        });
        window.AFM_ANALYTICS.track(name, safe);
    }

    function scheduleSearchTrack() {
        if (searchTrackTimer) window.clearTimeout(searchTrackTimer);
        searchTrackTimer = window.setTimeout(trackSearchResults, 900);
    }

    function trackSearchResults() {
        if (!searchInput) return;
        var raw = String(searchInput.value || "").trim();
        if (raw.length < 2) return;
        var count = filtered.length;
        var signature = raw.length + "|" + count + "|" + (filterSelect ? filterSelect.value : "");
        if (signature === lastSearchSignature) return;
        lastSearchSignature = signature;
        var params = {
            results_count: count,
            department_code: filterSelect ? filterSelect.value : "",
            product_code: filtered[0] ? filtered[0].codeProduit : ""
        };
        trackCatalogue("view_search_results", params);
        if (count === 0) trackCatalogue("catalogue_search_empty", { results_count: 0 });
    }

    function indexServices() {
        byId = {};
        (data.services || []).forEach(function (service) {
            byId[service.id] = service;
            byId[service.codeProduit] = service;
        });
    }

    function resolveCartId(id) {
        var value = String(id || "").trim();
        if (!value || !data) return value;
        if (byId[value]) return byId[value].id;
        var mapped = data.correspondances && data.correspondances[value];
        if (mapped && mapped.type === "service") return mapped.id;
        return value;
    }

    function loadCart() {
        try {
            var raw = localStorage.getItem(CART_KEY);
            var parsed = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(parsed)) return [];
            var seen = {};
            var out = [];
            parsed.forEach(function (item) {
                if (!item || !item.id || !item.title) return;
                var id = resolveCartId(item.id);
                if (seen[id]) return;
                seen[id] = true;
                var service = byId[id];
                out.push({
                    id: String(id),
                    title: String(item.title),
                    codeProduit: service ? service.codeProduit : String(item.codeProduit || ""),
                    displayRef: service
                        ? displayReference(service)
                        : String(item.displayRef || item.codeProduit || ""),
                    identifiantTechnique: service ? service.identifiantTechnique : String(item.identifiantTechnique || id)
                });
            });
            return out;
        } catch (e) {
            return [];
        }
    }

    function saveCart() {
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch (e) {}
    }

    function cartIndex(id) {
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].id === id) return i;
        }
        return -1;
    }

    function isInCart(id) {
        return cartIndex(id) !== -1;
    }

    function addToCart(id, title) {
        if (!id || isInCart(id)) return;
        var service = byId[id];
        cart.push({
            id: String(id),
            title: String(title || id),
            codeProduit: service ? service.codeProduit : "",
            displayRef: service ? displayReference(service) : "",
            identifiantTechnique: service ? service.identifiantTechnique : String(id)
        });
        saveCart();
        syncCartUi();
        trackCatalogue("catalogue_cart_add", {
            item_id: id,
            product_code: service ? service.codeProduit : "",
            department_code: service ? service.departementCode : ""
        });
    }

    function removeFromCart(id) {
        var idx = cartIndex(id);
        if (idx === -1) return;
        var service = byId[id];
        cart.splice(idx, 1);
        saveCart();
        syncCartUi();
        trackCatalogue("catalogue_cart_remove", {
            item_id: id,
            product_code: service ? service.codeProduit : ""
        });
    }

    function toggleCartItem(id, title) {
        if (isInCart(id)) removeFromCart(id);
        else {
            addToCart(id, title);
            var service = byId[id];
            trackCatalogue("catalogue_service_select", {
                item_id: id,
                product_code: service ? service.codeProduit : "",
                department_code: service ? service.departementCode : ""
            });
        }
    }

    function cartSoumissionUrl() {
        var params = new URLSearchParams();
        params.set("services", cart.map(function (item) { return item.id; }).join(","));
        params.set("serviceNames", cart.map(function (item) { return item.title; }).join("||"));
        params.set("productCodes", cart.map(function (item) { return item.codeProduit || ""; }).join(","));
        params.set("serviceRefs", cart.map(function (item) { return item.displayRef || item.codeProduit || ""; }).join(","));
        params.set("technicalIds", cart.map(function (item) { return item.identifiantTechnique || item.id; }).join(","));
        params.set("from", "catalogue");
        return "/evaluation/?" + params.toString() + "#soumissionForm";
    }

    function rowAddLabel(title, added) {
        var name = title || "ce service";
        return added ? "Retirer « " + name + " » du panier" : "Ajouter « " + name + " » au panier";
    }

    function syncCardButtons() {
        var scope = resultsEl || root;
        var buttons = scope.querySelectorAll("[data-cart-toggle]");
        for (var i = 0; i < buttons.length; i++) {
            var btn = buttons[i];
            var id = btn.getAttribute("data-cart-toggle");
            var title = btn.getAttribute("data-cart-title") || "";
            var added = isInCart(id);
            var label = rowAddLabel(title, added);
            btn.classList.toggle("is-added", added);
            btn.setAttribute("aria-pressed", added ? "true" : "false");
            btn.setAttribute("aria-label", label);
            btn.setAttribute("title", label);
            btn.innerHTML = added ? '<span aria-hidden="true">✓</span>' : '<span aria-hidden="true">+</span>';
        }
    }

    function syncCartUi() {
        var n = cart.length;
        for (var c = 0; c < cartCountEls.length; c++) {
            cartCountEls[c].textContent = String(n);
            cartCountEls[c].hidden = n === 0;
        }
        for (var o = 0; o < cartOpenBtns.length; o++) {
            cartOpenBtns[o].setAttribute(
                "aria-label",
                n ? "Ouvrir le panier de services (" + n + ")" : "Ouvrir le panier de services"
            );
            cartOpenBtns[o].classList.toggle("has-items", n > 0);
        }
        if (cartListEl) {
            cartListEl.innerHTML = !n ? "" : cart.map(function (item) {
                return (
                    '<li class="catalogue-cart__item">' +
                    '<span class="catalogue-cart__item-title">' + escapeHtml(item.title) + "</span>" +
                    '<button type="button" class="catalogue-cart__remove" data-cart-remove="' + escapeHtml(item.id) +
                    '" title="Retirer ce service du panier" aria-label="Retirer ce service du panier">' +
                    '<span class="catalogue-cart__remove-icon" aria-hidden="true">×</span></button></li>'
                );
            }).join("");
        }
        if (cartEmptyEl) cartEmptyEl.hidden = n > 0;
        if (cartSubmitEl) {
            cartSubmitEl.hidden = n === 0;
            cartSubmitEl.setAttribute("href", n ? cartSoumissionUrl() : "/evaluation/#soumissionForm");
            cartSubmitEl.textContent = n <= 1 ? "Demander une évaluation" : "Demander une évaluation (" + n + ")";
        }
        syncCardButtons();
    }

    function setCartOpen(open) {
        if (!cartPanel) return;
        cartPanel.hidden = !open;
        for (var i = 0; i < cartOpenBtns.length; i++) {
            cartOpenBtns[i].setAttribute("aria-expanded", open ? "true" : "false");
        }
        if (open && cartCloseBtn) cartCloseBtn.focus();
    }

    function reloadCartFromStorage() {
        cart = loadCart();
        syncCartUi();
    }

    var restoredPage = null;

    function saveView() {
        try {
            sessionStorage.setItem(VIEW_KEY, JSON.stringify({
                category: filterSelect ? filterSelect.value : "",
                sousFamille: familySelect ? familySelect.value : "",
                q: searchInput ? searchInput.value : "",
                page: page
            }));
        } catch (e) {}
    }

    function restoreView() {
        try {
            var raw = sessionStorage.getItem(VIEW_KEY);
            if (!raw) return;
            var hash = (window.location.hash || "").replace(/^#/, "");
            var params = new URLSearchParams(window.location.search);
            if (hash || params.get("q") || params.get("search") || params.get("service") || params.get("cat") || params.get("category")) return;
            var view = JSON.parse(raw);
            if (view.category && filterSelect && !filterSelect.value) filterSelect.value = view.category;
            fillFamilies();
            if (view.sousFamille && familySelect) familySelect.value = view.sousFamille;
            if (view.q && searchInput && !searchInput.value) searchInput.value = view.q;
            if (view.page && view.page > 1) restoredPage = view.page;
        } catch (e) {}
    }

    function onPageSizeChange() {
        var nextSize = getPageSize();
        if (nextSize === pageSize) return;
        var firstIndex = (page - 1) * pageSize;
        pageSize = nextSize;
        page = Math.floor(firstIndex / pageSize) + 1;
        if (filtered && filtered.length) {
            render();
            saveView();
        }
    }

    function fillFamilies() {
        if (!familySelect || !data) return;
        var current = familySelect.value;
        var currentText = familySelect.options[familySelect.selectedIndex]
            ? familySelect.options[familySelect.selectedIndex].textContent
            : "";
        var category = filterSelect ? filterSelect.value : "";
        var counts = familyNameCounts();
        var labels = departmentLabels();
        familySelect.innerHTML = '<option value="">Sous-familles</option>';
        (data.sousFamilles || []).forEach(function (family) {
            if (category && family.category !== category) return;
            var opt = document.createElement("option");
            opt.value = family.nom;
            /* Suffixe département seulement si aucun département n’est choisi :
               un filtre département actif rend déjà le contexte explicite. */
            opt.textContent = (!category && counts[family.nom] > 1)
                ? family.nom + " — " + (labels[family.category] || family.category)
                : family.nom;
            familySelect.appendChild(opt);
        });
        if (current) familySelect.value = current;
        if (current && currentText) {
            for (var fi = 0; fi < familySelect.options.length; fi++) {
                if (familySelect.options[fi].textContent === currentText) {
                    familySelect.selectedIndex = fi;
                    break;
                }
            }
        }
        familySelect.hidden = false;
        syncPickers();
    }

    function fillFilters() {
        if (!filterSelect || !data) return;
        var current = filterSelect.value;
        filterSelect.innerHTML = '<option value="">Départements</option>';
        data.categories.forEach(function (c) {
            var opt = document.createElement("option");
            opt.value = c.id;
            opt.textContent = c.label;
            filterSelect.appendChild(opt);
        });
        var autre = document.createElement("option");
        autre.value = "autre";
        autre.textContent = "Autre";
        filterSelect.appendChild(autre);
        if (current) filterSelect.value = current;
        fillFamilies();
        syncPickers();
    }

    function formatCount(value) {
        return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    }

    function hidePager() {
        if (pagerEl) pagerEl.hidden = true;
    }

    function updatePager(total, start, end, pages) {
        if (!pagerEl) return;
        if (!total) {
            hidePager();
            return;
        }
        pagerEl.hidden = false;
        if (rangeEl) rangeEl.textContent = formatCount(start + 1) + "–" + formatCount(end) + " sur " + formatCount(total);
        if (pageEl) pageEl.textContent = "Page " + formatCount(page) + " sur " + formatCount(pages);
        if (prevBtn) prevBtn.disabled = page <= 1;
        if (nextBtn) nextBtn.disabled = page >= pages;
    }

    function updateAutre(show) {
        if (!autreBox) return;
        autreBox.hidden = !show;
        if (autreText && searchInput && String(searchInput.value || "").trim()) autreText.value = searchInput.value;
        syncAutreLink();
    }

    function syncAutreLink() {
        if (!autreLink) return;
        var text = autreText ? autreText.value : "";
        try { sessionStorage.setItem(AUTRE_KEY, text); } catch (e) {}
        autreLink.setAttribute("href", "/evaluation/?from=autre&categorie=autre#soumissionForm");
    }

    function applyFilters() {
        if (!data) return;
        var cat = filterSelect ? filterSelect.value : "";
        var family = familySelect ? familySelect.value : "";
        var q = searchInput ? searchInput.value : "";
        if (cat === "autre") {
            filtered = [];
            page = 1;
            if (resultsEl) resultsEl.innerHTML = "";
            if (countEl) countEl.textContent = "Catégorie Autre";
            if (statusEl) statusEl.textContent = "Catégorie Autre";
            if (emptyEl) emptyEl.hidden = true;
            hidePager();
            updateAutre(true);
            if (backBtn) backBtn.hidden = false;
            saveView();
            return;
        }
        var engine = window.AFM_CATALOGUE_SEARCH;
        var matches = engine.search(data, q, { category: cat, sousFamille: family });
        filtered = matches.map(function (item) { return item.service; });
        if (restoredPage && restoredPage > 1) {
            page = restoredPage;
            restoredPage = null;
        } else {
            page = 1;
        }
        render();
        updateAutre(!filtered.length || !q ? !filtered.length && String(q || "").trim().length > 0 : false);
        if (backBtn) backBtn.hidden = !(cat || family || String(q || "").trim());
        saveView();
        if (cat && cat !== lastDepartmentTracked) {
            lastDepartmentTracked = cat;
            trackCatalogue("catalogue_department_view", { department_code: cat });
        }
        if (!cat) lastDepartmentTracked = "";
        var familyKey = cat + "|" + family;
        if (family && familyKey !== lastFamilyTracked) {
            lastFamilyTracked = familyKey;
            trackCatalogue("catalogue_subfamily_view", { department_code: cat, subfamily: family });
        }
        if (!family) lastFamilyTracked = "";
        syncPickers();
    }

    function displayReference(service) {
        var families = (data && data.sousFamilles) || [];
        var familyNumber = "";
        for (var i = 0; i < families.length; i++) {
            if (families[i].category === service.category && families[i].nom === service.sousFamille) {
                familyNumber = String(families[i].id || "").split("-")[1] || "";
                break;
            }
        }
        var department = String(service.departementCode || "");
        var serviceNumber = String(service.codeProduit || "").split("-").pop() || "";
        if (!department || !familyNumber || !serviceNumber) return "";
        return department + "-" + familyNumber + "-" + serviceNumber;
    }

    function normalizeDisplayText(value) {
        return String(value || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/['’]/g, "'")
            .replace(/[^a-z0-9]+/g, " ")
            .trim();
    }

    function splitDisplaySentences(text) {
        return String(text || "")
            .split(/(?<=\.)\s+/)
            .map(function (part) { return part.trim(); })
            .filter(Boolean);
    }

    /** Conditions particulières seulement : pas le générique, pas l’écho du titre, pas le doublon de description. */
    function visiblePublicConditions(service, options) {
        var opts = options || {};
        var titleKey = normalizeDisplayText(service.title);
        var genericKey = normalizeDisplayText(GENERIC_CONDITION);
        var descKeys = {};
        splitDisplaySentences(service.description).forEach(function (part) {
            descKeys[normalizeDisplayText(part)] = true;
        });
        return splitDisplaySentences(service.conditionsPubliques)
            .filter(function (part) {
                var key = normalizeDisplayText(part);
                if (!key || key === genericKey || key === titleKey) return false;
                if (descKeys[key]) return false;
                // Évite le doublon avec la note courte de faisabilité déjà affichée.
                if (opts.hideFaisabilite && /faisabilit/i.test(part) && /confirmation|confirmer|retenue/i.test(part)) {
                    return false;
                }
                return true;
            })
            .join(" ");
    }

    function cardHtml(service) {
        // Note générique de faisabilité retirée : couverte par la notice commune sous les filtres.
        // Seule restriction départementale particulière (accès code source) reste affichable ici.
        var particularNote = "";
        if (service.category === "modifications-code") {
            particularNote =
                '<p class="catalogue-row__note">Accès au code source généralement requis.</p>';
        }
        var conditionText = visiblePublicConditions(service, { hideFaisabilite: true });
        var conditions = conditionText
            ? '<p class="catalogue-row__note">' + escapeHtml(conditionText) + "</p>"
            : "";
        var added = isInCart(service.id);
        var label = rowAddLabel(service.title, added);
        var reference = displayReference(service);
        return (
            '<article class="catalogue-row" data-service-id="' + escapeHtml(service.id) +
            '" data-product-code="' + escapeHtml(service.codeProduit) +
            '" data-display-ref="' + escapeHtml(reference) + '">' +
            '<h3 class="catalogue-row__title">' +
            (reference ? '<span class="catalogue-row__ref" aria-hidden="true">' + escapeHtml(reference) + "</span>" : "") +
            '<span class="visually-hidden">' + escapeHtml(service.departement + ", " + service.sousFamille) + ". </span>" +
            escapeHtml(service.title) + "</h3>" +
            '<div class="catalogue-row__body">' +
            '<p class="catalogue-row__desc">' + escapeHtml(service.description) + "</p>" +
            conditions + particularNote +
            "</div>" +
            '<button type="button" class="catalogue-row__add' + (added ? " is-added" : "") +
            '" data-cart-toggle="' + escapeHtml(service.id) +
            '" data-cart-title="' + escapeHtml(service.title) +
            '" aria-pressed="' + (added ? "true" : "false") +
            '" aria-label="' + escapeHtml(label) +
            '" title="' + escapeHtml(label) + '">' +
            (added ? '<span aria-hidden="true">✓</span>' : '<span aria-hidden="true">+</span>') +
            "</button></article>"
        );
    }

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function goToPage(nextPage) {
        var pages = Math.max(1, Math.ceil(filtered.length / pageSize));
        if (nextPage < 1 || nextPage > pages || nextPage === page) return;
        page = nextPage;
        render();
        saveView();
        if (resultsEl && typeof resultsEl.scrollIntoView === "function") {
            resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    function render() {
        var total = filtered.length;
        pageSize = getPageSize();
        if (countEl) {
            countEl.textContent = total === 0 ? "Aucun résultat" : total === 1 ? "1 résultat" : formatCount(total) + " résultats";
        }
        if (!total) {
            resultsEl.innerHTML = "";
            page = 1;
            hidePager();
            if (emptyEl) emptyEl.hidden = false;
            if (statusEl) statusEl.textContent = "Aucun service ne correspond à votre recherche.";
            return;
        }
        if (emptyEl) emptyEl.hidden = true;
        var pages = Math.max(1, Math.ceil(total / pageSize));
        if (page > pages) page = pages;
        if (page < 1) page = 1;
        var start = (page - 1) * pageSize;
        var end = Math.min(start + pageSize, total);
        var html = "";
        for (var i = start; i < end; i++) html += cardHtml(filtered[i]);
        resultsEl.innerHTML = html;
        updatePager(total, start, end, pages);
        if (statusEl) statusEl.textContent = formatCount(start + 1) + "–" + formatCount(end) + " sur " + formatCount(total) + " interventions.";
        filtered.slice(start, end).forEach(function (service) {
            var viewKey = [
                service.id,
                page,
                pageSize,
                filterSelect ? filterSelect.value : "",
                familySelect ? familySelect.value : "",
                searchInput ? String(searchInput.value || "").trim() : ""
            ].join("|");
            if (seenServiceViews[viewKey]) return;
            seenServiceViews[viewKey] = true;
            trackCatalogue("catalogue_service_view", {
                item_id: service.id,
                product_code: service.codeProduit,
                department_code: service.departementCode
            });
        });
        syncCardButtons();
    }

    function categoryFromHash(hash) {
        if (!hash || !data) return "";
        for (var i = 0; i < data.categories.length; i++) {
            var cat = data.categories[i];
            if (cat.id === hash || cat.code === hash || (cat.aliases || []).indexOf(hash) !== -1) return cat.id;
        }
        if (hash === "autre") return "autre";
        return "";
    }

    var pendingFamilyFromUrl = "";

    function readQueryParams() {
        try {
            var params = new URLSearchParams(window.location.search);
            var q = params.get("q") || params.get("search");
            var cat = params.get("cat") || params.get("category") || params.get("departement");
            var service = params.get("service") || params.get("id") || params.get("code");
            var family = params.get("sousFamille") || params.get("famille") || params.get("family");
            var hash = (window.location.hash || "").replace(/^#/, "");
            pendingFamilyFromUrl = family || "";
            if (q && searchInput) searchInput.value = q;
            if (!cat && hash) cat = categoryFromHash(hash);
            if (cat && filterSelect) {
                var mapped = categoryFromHash(cat) || cat;
                filterSelect.value = mapped;
            }
            if (service && searchInput) {
                var resolved = data.correspondances && data.correspondances[service];
                if (resolved && resolved.type === "multiple") {
                    searchInput.value = service;
                } else if (resolved && resolved.type === "service") {
                    searchInput.value = resolved.codeProduit || service;
                } else {
                    searchInput.value = service;
                }
            }
        } catch (e) {}
    }

    function onRootClick(e) {
        var prev = e.target.closest("[data-catalogue-prev]");
        if (prev && root.contains(prev)) {
            e.preventDefault();
            goToPage(page - 1);
            return;
        }
        var next = e.target.closest("[data-catalogue-next]");
        if (next && root.contains(next)) {
            e.preventDefault();
            goToPage(page + 1);
        }
    }

    function onResultsClick(e) {
        var toggle = e.target.closest("[data-cart-toggle]");
        if (!toggle) return;
        e.preventDefault();
        var serviceId = toggle.getAttribute("data-cart-toggle");
        var serviceTitle = toggle.getAttribute("data-cart-title");
        var wasInCart = isInCart(serviceId);
        toggleCartItem(serviceId, serviceTitle);
        if (!wasInCart) {
            var service = byId[serviceId];
            trackCatalogue("search_select", {
                item_id: serviceId,
                product_code: service ? service.codeProduit : "",
                results_count: filtered.length
            });
        }
    }

    function onCartClick(e) {
        var remove = e.target.closest("[data-cart-remove]");
        if (remove) {
            e.preventDefault();
            removeFromCart(remove.getAttribute("data-cart-remove"));
        }
    }

    function syncClearButton() {
        if (!clearBtn || !searchInput) return;
        var hasText = String(searchInput.value || "").length > 0;
        clearBtn.hidden = !hasText;
        clearBtn.disabled = !hasText;
    }

    function clearSearchOnly() {
        if (!searchInput) return;
        searchInput.value = "";
        syncClearButton();
        applyFilters();
        searchInput.focus();
    }

    function goBack() {
        if (searchInput) searchInput.value = "";
        if (familySelect) familySelect.value = "";
        if (filterSelect) filterSelect.value = "";
        fillFamilies();
        syncClearButton();
        applyFilters();
        try { sessionStorage.removeItem(VIEW_KEY); } catch (e) {}
    }

    function bind() {
        if (searchInput) {
            searchInput.addEventListener("input", function () {
                syncClearButton();
                applyFilters();
                scheduleSearchTrack();
            });
            searchInput.addEventListener("keydown", function (e) {
                if (e.key === "Escape" && searchInput.value) {
                    e.preventDefault();
                    clearSearchOnly();
                }
            });
        }
        if (clearBtn) clearBtn.addEventListener("click", clearSearchOnly);
        if (filterSelect) {
            filterSelect.addEventListener("change", function () {
                if (familySelect) familySelect.value = "";
                fillFamilies();
                applyFilters();
            });
        }
        if (familySelect) familySelect.addEventListener("change", function () {
            applyFilters();
        });
        syncPickers();
        if (backBtn) backBtn.addEventListener("click", goBack);
        if (autreText) autreText.addEventListener("input", syncAutreLink);
        if (autreLink) {
            autreLink.addEventListener("click", function () {
                syncAutreLink();
                trackCatalogue("catalogue_autre_request", { department_code: "autre", reserved_department: "99" });
            });
        }
        if (cartSubmitEl) {
            cartSubmitEl.addEventListener("click", function () {
                trackCatalogue("catalogue_evaluation_start", {
                    item_count: cart.length,
                    product_code: cart.map(function (item) { return item.codeProduit; }).filter(Boolean).join(",")
                });
            });
        }
        root.addEventListener("click", onRootClick);
        if (resultsEl) resultsEl.addEventListener("click", onResultsClick);
        if (cartPanel) cartPanel.addEventListener("click", onCartClick);
        for (var i = 0; i < cartOpenBtns.length; i++) {
            cartOpenBtns[i].addEventListener("click", function () {
                setCartOpen(cartPanel ? cartPanel.hidden : true);
            });
        }
        if (cartCloseBtn) {
            cartCloseBtn.addEventListener("click", function () {
                setCartOpen(false);
                if (cartOpenBtn) cartOpenBtn.focus();
            });
        }
        document.addEventListener("keydown", onDocKey);
        window.addEventListener("pageshow", reloadCartFromStorage);
    }

    function bindCartHost() {
        if (resultsEl) resultsEl.addEventListener("click", onResultsClick);
        else root.addEventListener("click", onResultsClick);
        if (cartPanel) cartPanel.addEventListener("click", onCartClick);
        for (var i = 0; i < cartOpenBtns.length; i++) {
            cartOpenBtns[i].addEventListener("click", function () {
                setCartOpen(cartPanel ? cartPanel.hidden : true);
            });
        }
        if (cartCloseBtn) {
            cartCloseBtn.addEventListener("click", function () {
                setCartOpen(false);
                if (cartOpenBtn) cartOpenBtn.focus();
            });
        }
        if (cartSubmitEl) {
            cartSubmitEl.addEventListener("click", function () {
                trackCatalogue("catalogue_evaluation_start", {
                    item_count: cart.length,
                    product_code: cart.map(function (item) { return item.codeProduit; }).filter(Boolean).join(",")
                });
            });
        }
        document.addEventListener("keydown", onDocKey);
        window.addEventListener("pageshow", reloadCartFromStorage);
    }

    function onDocKey(e) {
        if (e.key === "Escape" && cartPanel && !cartPanel.hidden) setCartOpen(false);
    }

    function init(payload) {
        data = payload;
        indexServices();
        cart = loadCart();
        saveCart();
        if (cartHostOnly) {
            bindCartHost();
            syncCartUi();
            return;
        }
        fillFilters();
        restoreView();
        readQueryParams();
        fillFamilies();
        if (pendingFamilyFromUrl && familySelect) {
            familySelect.value = pendingFamilyFromUrl;
            pendingFamilyFromUrl = "";
        }
        bind();
        syncClearButton();
        syncCartUi();
        applyFilters();
        if (pageSizeMq) {
            if (typeof pageSizeMq.addEventListener === "function") {
                pageSizeMq.addEventListener("change", onPageSizeChange);
            } else if (typeof pageSizeMq.addListener === "function") {
                pageSizeMq.addListener(onPageSizeChange);
            }
        }
        window.addEventListener("orientationchange", onPageSizeChange);
        if (searchInput && String(searchInput.value || "").trim().length >= 2) scheduleSearchTrack();
    }

    fetch(DATA_URL, { credentials: "same-origin" })
        .then(function (r) {
            if (!r.ok) throw new Error("catalogue " + r.status);
            return r.json();
        })
        .then(init)
        .catch(function () {
            if (statusEl) statusEl.textContent = "Impossible de charger le catalogue pour le moment.";
            if (emptyEl) {
                emptyEl.hidden = false;
                emptyEl.textContent = "Le catalogue n’a pas pu être chargé. Réessayez dans un instant.";
            }
        });

    if (window.AFM_CLEANUPS) {
        window.AFM_CLEANUPS.push(function () {
            document.removeEventListener("keydown", onDocKey);
            window.removeEventListener("pageshow", reloadCartFromStorage);
            root.removeEventListener("click", onRootClick);
            if (cartHostOnly && !resultsEl) root.removeEventListener("click", onResultsClick);
            window.removeEventListener("orientationchange", onPageSizeChange);
            if (pageSizeMq) {
                if (typeof pageSizeMq.removeEventListener === "function") {
                    pageSizeMq.removeEventListener("change", onPageSizeChange);
                } else if (typeof pageSizeMq.removeListener === "function") {
                    pageSizeMq.removeListener(onPageSizeChange);
                }
            }
            data = null;
            filtered = [];
            cart = [];
        });
    }
})();
