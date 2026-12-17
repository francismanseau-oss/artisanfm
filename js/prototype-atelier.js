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

    /* Menu custom Départements — évite le picker natif Android */
    var deptSelectUi = null;

    function closeDeptSelect() {
        if (!deptSelectUi) return;
        deptSelectUi.trigger.setAttribute("aria-expanded", "false");
        deptSelectUi.list.hidden = true;
        deptSelectUi.wrap.classList.remove("is-open", "is-drop-up");
    }

    function positionDeptList() {
        if (!deptSelectUi || deptSelectUi.list.hidden) return;
        var trigger = deptSelectUi.trigger;
        var list = deptSelectUi.list;
        var wrap = deptSelectUi.wrap;
        var rect = trigger.getBoundingClientRect();
        var gap = 8;
        var spaceBelow = Math.max(0, window.innerHeight - rect.bottom - gap);
        var spaceAbove = Math.max(0, rect.top - gap);
        var preferUp = spaceAbove > spaceBelow && spaceBelow < 160;
        var available = preferUp ? spaceAbove : spaceBelow;
        var maxHeight = Math.max(120, Math.min(280, available));
        list.style.maxHeight = maxHeight + "px";
        wrap.classList.toggle("is-drop-up", preferUp);
    }

    function syncDeptSelect() {
        if (!deptSelectUi || !exploreDept) return;
        var trigger = deptSelectUi.trigger;
        var list = deptSelectUi.list;
        var selected = exploreDept.options[exploreDept.selectedIndex];
        var label = selected ? String(selected.textContent || "").trim() : "";
        var empty = !exploreDept.value;
        trigger.textContent = label || "Départements";
        trigger.setAttribute("data-placeholder", empty ? "true" : "false");
        list.innerHTML = "";
        Array.prototype.forEach.call(exploreDept.options, function (option, index) {
            var item = document.createElement("li");
            item.setAttribute("role", "none");
            var choice = document.createElement("button");
            choice.type = "button";
            choice.className = "accueil-recherche__afm-option";
            choice.setAttribute("role", "option");
            choice.setAttribute("aria-selected", index === exploreDept.selectedIndex ? "true" : "false");
            choice.id = exploreDept.id + "-opt-" + index;
            choice.textContent = option.textContent;
            choice.addEventListener("click", function () {
                exploreDept.selectedIndex = index;
                exploreDept.dispatchEvent(new Event("change", { bubbles: true }));
                closeDeptSelect();
                trigger.focus();
            });
            item.appendChild(choice);
            list.appendChild(item);
        });
        var selectedOpt = list.querySelector('[aria-selected="true"]');
        if (selectedOpt) trigger.setAttribute("aria-activedescendant", selectedOpt.id);
        else trigger.removeAttribute("aria-activedescendant");
    }

    function initDeptSelect() {
        if (!exploreDept || exploreDept.dataset.afmSelectReady === "1") return;
        var wrap = exploreDept.closest(".accueil-recherche__afm-select");
        if (!wrap) return;
        exploreDept.dataset.afmSelectReady = "1";
        exploreDept.setAttribute("tabindex", "-1");
        exploreDept.setAttribute("aria-hidden", "true");

        var trigger = document.createElement("button");
        trigger.type = "button";
        trigger.className = "accueil-recherche__afm-trigger";
        trigger.id = exploreDept.id + "-trigger";
        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-label", "Départements");

        var list = document.createElement("ul");
        list.className = "accueil-recherche__afm-list";
        list.id = exploreDept.id + "-list";
        list.setAttribute("role", "listbox");
        list.setAttribute("aria-label", "Départements");
        list.hidden = true;

        trigger.setAttribute("aria-controls", list.id);
        var labelEl = document.querySelector('label[for="' + exploreDept.id + '"]');
        if (labelEl) {
            if (!labelEl.id) labelEl.id = exploreDept.id + "-label";
            trigger.setAttribute("aria-labelledby", labelEl.id);
        }

        wrap.appendChild(trigger);
        wrap.appendChild(list);
        deptSelectUi = { wrap: wrap, trigger: trigger, list: list };

        trigger.addEventListener("click", function () {
            var open = trigger.getAttribute("aria-expanded") === "true";
            closeDeptSelect();
            if (!open) {
                trigger.setAttribute("aria-expanded", "true");
                list.hidden = false;
                wrap.classList.add("is-open");
                positionDeptList();
                var selected =
                    list.querySelector('[aria-selected="true"]') ||
                    list.querySelector(".accueil-recherche__afm-option");
                if (selected) selected.focus();
            }
        });

        trigger.addEventListener("keydown", function (event) {
            if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                trigger.click();
            }
        });

        list.addEventListener("keydown", function (event) {
            var options = Array.prototype.slice.call(
                list.querySelectorAll(".accueil-recherche__afm-option")
            );
            var index = options.indexOf(document.activeElement);
            if (event.key === "Escape") {
                event.preventDefault();
                closeDeptSelect();
                trigger.focus();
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
                if (
                    document.activeElement &&
                    document.activeElement.classList.contains("accueil-recherche__afm-option")
                ) {
                    document.activeElement.click();
                }
            }
        });

        exploreDept.addEventListener("change", syncDeptSelect);
        document.addEventListener("click", function (event) {
            if (!event.target.closest || !event.target.closest(".accueil-recherche__afm-select")) {
                closeDeptSelect();
            }
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeDeptSelect();
        });
        window.addEventListener("resize", function () {
            if (trigger.getAttribute("aria-expanded") === "true") positionDeptList();
        });
        window.addEventListener("scroll", function () {
            if (trigger.getAttribute("aria-expanded") === "true") positionDeptList();
        }, true);

        syncDeptSelect();
    }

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

    initDeptSelect();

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
                syncDeptSelect();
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
