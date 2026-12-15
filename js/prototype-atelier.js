/**
 * Prototype L'Atelier — chrome local (ratios, hauteur, sync recherche mobile).
 * N'altère pas le moteur catalogue : réutilise data-catalogue-*.
 */
(function () {
    var body = document.body;
    if (!body || !body.classList.contains("page-prototype-atelier")) return;

    var root = document.documentElement;

    body.setAttribute("data-atelier-ratio", "70");
    /* Défilement unique de la fenêtre (plus de lock dual-scroll) */
    root.classList.remove("atelier-proto-lock");
    root.classList.add("page-prototype-atelier-scroll");

    /* Mobile / tablette : formulaire « Explorez » → mêmes champs que le catalogue */
    var exploreForm = document.querySelector("[data-atelier-explore]");
    var catalogueRoot = document.getElementById("services-catalogue");
    if (!exploreForm || !catalogueRoot) return;

    var exploreQ = exploreForm.querySelector("[data-atelier-q]");
    var exploreDept = exploreForm.querySelector("[data-atelier-dept]");
    var exploreFamily = exploreForm.querySelector("[data-atelier-famille]");
    var catSearch = catalogueRoot.querySelector("[data-catalogue-search]");
    var catFilter = catalogueRoot.querySelector("[data-catalogue-filter]");
    var catFamily = catalogueRoot.querySelector("[data-catalogue-family]");

    function syncFamilyOptions() {
        if (!exploreFamily || !catFamily) return;
        var previous = exploreFamily.value;
        exploreFamily.innerHTML = "";
        Array.prototype.forEach.call(catFamily.options, function (opt) {
            var clone = document.createElement("option");
            clone.value = opt.value;
            clone.textContent = opt.value ? opt.textContent : "Sous-familles";
            exploreFamily.appendChild(clone);
        });
        exploreFamily.disabled = catFamily.disabled;
        if (previous && Array.prototype.some.call(exploreFamily.options, function (o) { return o.value === previous; })) {
            exploreFamily.value = previous;
        } else {
            exploreFamily.value = catFamily.value || "";
        }
    }

    function pushToCatalogue() {
        if (catSearch && exploreQ && catSearch.value !== exploreQ.value) {
            catSearch.value = exploreQ.value;
            catSearch.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (catFilter && exploreDept && catFilter.value !== exploreDept.value) {
            catFilter.value = exploreDept.value;
            catFilter.dispatchEvent(new Event("change", { bubbles: true }));
        }
        syncFamilyOptions();
        if (catFamily && exploreFamily && !catFamily.disabled && catFamily.value !== exploreFamily.value) {
            catFamily.value = exploreFamily.value;
            catFamily.dispatchEvent(new Event("change", { bubbles: true }));
        }
    }

    if (exploreQ) {
        exploreQ.addEventListener("input", pushToCatalogue);
    }
    if (exploreDept) {
        exploreDept.addEventListener("change", function () {
            pushToCatalogue();
            window.setTimeout(syncFamilyOptions, 50);
        });
    }
    if (exploreFamily) {
        exploreFamily.addEventListener("change", pushToCatalogue);
    }
    if (exploreForm) {
        exploreForm.addEventListener("submit", function (event) {
            event.preventDefault();
            pushToCatalogue();
            if (catSearch) catSearch.focus();
        });
    }

    /* Remplir départements depuis le catalogue une fois chargé */
    var tries = 0;
    function waitCatalogueOptions() {
        tries += 1;
        if (catFilter && catFilter.options.length > 1) {
            if (exploreDept) {
                var keep = exploreDept.value;
                exploreDept.innerHTML = "";
                Array.prototype.forEach.call(catFilter.options, function (opt) {
                    var clone = document.createElement("option");
                    clone.value = opt.value;
                    clone.textContent = opt.value ? opt.textContent : "Départements";
                    exploreDept.appendChild(clone);
                });
                exploreDept.value = keep || "";
            }
            syncFamilyOptions();
            return;
        }
        if (tries < 40) window.setTimeout(waitCatalogueOptions, 150);
    }
    waitCatalogueOptions();

    /* Mobile : stores présentation fermés par défaut ; ordinateur : toujours ouverts */
    var storeMq = null;
    try {
        storeMq = window.matchMedia("(max-width: 980px)");
    } catch (e) {
        storeMq = null;
    }
    var stores = Array.prototype.slice.call(document.querySelectorAll("[data-atelier-store]"));
    var storeWasMobile = storeMq ? storeMq.matches : false;

    function syncAsideStores() {
        var mobile = storeMq ? storeMq.matches : false;
        stores.forEach(function (el) {
            if (!mobile) {
                el.open = true;
                return;
            }
            if (!storeWasMobile && mobile) {
                el.open = false;
                el.removeAttribute("data-user-toggled");
                return;
            }
            if (!el.hasAttribute("data-user-toggled")) {
                el.open = false;
            }
        });
        storeWasMobile = mobile;
    }

    stores.forEach(function (el) {
        el.addEventListener("toggle", function () {
            if (storeMq && storeMq.matches) {
                el.setAttribute("data-user-toggled", "1");
            }
        });
    });

    syncAsideStores();
    if (storeMq) {
        if (typeof storeMq.addEventListener === "function") {
            storeMq.addEventListener("change", syncAsideStores);
        } else if (typeof storeMq.addListener === "function") {
            storeMq.addListener(syncAsideStores);
        }
    }

    /* Carte « Une approche… » : teaser + voir la suite / Voir moins */
    (function initApprocheTeaser() {
        var root = document.querySelector("[data-approche-teaser]");
        if (!root) return;
        var suite = root.querySelector("#approche-suite");
        var btn = root.querySelector(".accueil-approche__toggle");
        if (!suite || !btn) return;

        function setOpen(open) {
            root.classList.toggle("is-expanded", open);
            btn.setAttribute("aria-expanded", open ? "true" : "false");
            btn.textContent = open ? "Voir moins" : "… voir la suite";
            if (open) {
                suite.hidden = false;
                /* force reflow puis ouverture douce */
                void suite.offsetHeight;
                suite.classList.add("is-open");
            } else {
                suite.classList.remove("is-open");
                var done = function () {
                    suite.hidden = true;
                    suite.removeEventListener("transitionend", done);
                };
                suite.addEventListener("transitionend", done);
                window.setTimeout(function () {
                    if (!root.classList.contains("is-expanded")) {
                        suite.hidden = true;
                    }
                }, 320);
            }
        }

        btn.addEventListener("click", function () {
            setOpen(!root.classList.contains("is-expanded"));
        });
    })();

})();
