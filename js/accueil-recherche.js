(function () {
    var DATA_URL = "/data/services-catalogue.json?v=cat-dept10-1444";
    var form = document.querySelector("[data-accueil-recherche]");
    if (!form) return;

    var qEl = form.querySelector("[data-accueil-q]");
    var deptEl = form.querySelector("[data-accueil-dept]");
    var familyEl = form.querySelector("[data-accueil-famille]");
    var welcomeEl = document.querySelector("[data-accueil-welcome]");
    var preview = document.querySelector("[data-accueil-preview]");
    var resultsEl = document.querySelector("[data-accueil-results]");
    var countEl = document.querySelector("[data-accueil-count]");
    var emptyEl = document.querySelector("[data-accueil-empty]");
    var voirTousEl = document.querySelector("[data-accueil-voir-tous]");

    var catalogue = null;
    var loadPromise = null;
    var debounceTimer = null;

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function criteria() {
        return {
            q: qEl ? String(qEl.value || "").trim() : "",
            dept: deptEl ? String(deptEl.value || "").trim() : "",
            family: familyEl ? String(familyEl.value || "").trim() : ""
        };
    }

    function hasCriteria(c) {
        return !!(c.q || c.dept || c.family);
    }

    function buildServicesUrl(extra) {
        var c = criteria();
        var params = new URLSearchParams();
        if (c.q) params.set("q", c.q);
        if (c.dept) params.set("departement", c.dept);
        if (c.family) params.set("sousFamille", c.family);
        if (extra && extra.service) params.set("service", extra.service);
        var qs = params.toString();
        var target = form.getAttribute("action") || "/services/";
        return qs ? target + (target.indexOf("?") >= 0 ? "&" : "?") + qs : target;
    }

    function ensureCatalogue() {
        if (catalogue) return Promise.resolve(catalogue);
        if (loadPromise) return loadPromise;
        loadPromise = fetch(DATA_URL, { credentials: "same-origin" })
            .then(function (r) {
                if (!r.ok) throw new Error("catalogue " + r.status);
                return r.json();
            })
            .then(function (payload) {
                catalogue = payload;
                return catalogue;
            })
            .catch(function () {
                loadPromise = null;
                catalogue = null;
                return null;
            });
        return loadPromise;
    }

    function fillFamilies() {
        if (!familyEl) return;
        var dept = deptEl ? String(deptEl.value || "") : "";
        var current = familyEl.value;
        familyEl.innerHTML = '<option value="">Sous-famille</option>';
        if (!dept || !catalogue) {
            familyEl.disabled = true;
            familyEl.value = "";
            return;
        }
        familyEl.disabled = false;
        ((catalogue.sousFamilles || [])).forEach(function (family) {
            if (family.category !== dept) return;
            var opt = document.createElement("option");
            opt.value = family.nom;
            opt.textContent = family.nom;
            familyEl.appendChild(opt);
        });
        if (current) familyEl.value = current;
        if (familyEl.value !== current) familyEl.value = "";
    }

    function showWelcome() {
        if (welcomeEl) welcomeEl.hidden = false;
        if (preview) preview.hidden = true;
        if (resultsEl) resultsEl.innerHTML = "";
        if (countEl) {
            countEl.hidden = true;
            countEl.textContent = "";
        }
        if (emptyEl) emptyEl.hidden = true;
        if (voirTousEl) voirTousEl.hidden = true;
    }

    function serviceHref(service) {
        var params = new URLSearchParams();
        if (service.title) params.set("q", service.title);
        if (service.category) params.set("departement", service.category);
        if (service.sousFamille) params.set("sousFamille", service.sousFamille);
        if (service.codeProduit) params.set("service", service.codeProduit);
        return "/services/?" + params.toString();
    }

    function renderPreview(matches) {
        if (!preview || !resultsEl) return;
        if (welcomeEl) welcomeEl.hidden = true;
        preview.hidden = false;

        var total = matches.length;
        if (!total) {
            resultsEl.innerHTML = "";
            if (countEl) countEl.hidden = true;
            if (emptyEl) emptyEl.hidden = false;
            if (voirTousEl) {
                voirTousEl.hidden = false;
                voirTousEl.setAttribute("href", buildServicesUrl());
                voirTousEl.textContent = "Voir le catalogue";
            }
            return;
        }

        if (emptyEl) emptyEl.hidden = true;
        if (countEl) {
            countEl.hidden = false;
            countEl.textContent = total === 1
                ? "1 service correspondant"
                : total + " services correspondants";
        }

        resultsEl.innerHTML = matches.slice(0, 3).map(function (item) {
            var service = item.service || item;
            var title = service.title || service.codeProduit || "Service";
            return '<li><a class="accueil-recherche__result" href="' +
                escapeHtml(serviceHref(service)) + '">' +
                escapeHtml(title) +
                "</a></li>";
        }).join("");

        if (voirTousEl) {
            voirTousEl.hidden = false;
            voirTousEl.setAttribute("href", buildServicesUrl());
            voirTousEl.textContent = total > 3
                ? "Voir tous les résultats (" + total + ")"
                : "Voir tous les résultats";
        }
    }

    function runPreview() {
        var c = criteria();
        if (!hasCriteria(c)) {
            showWelcome();
            return;
        }
        ensureCatalogue().then(function (data) {
            if (!data || !window.AFM_CATALOGUE_SEARCH) {
                showWelcome();
                return;
            }
            fillFamilies();
            var matches = window.AFM_CATALOGUE_SEARCH.search(data, c.q, {
                category: c.dept,
                sousFamille: c.family
            });
            renderPreview(matches);
        });
    }

    function schedulePreview() {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(runPreview, 180);
    }

    form.addEventListener("submit", function (e) {
        e.preventDefault();
        window.location.href = buildServicesUrl();
    });

    if (qEl) {
        qEl.addEventListener("input", schedulePreview);
        qEl.addEventListener("focus", function () {
            ensureCatalogue().then(function () {
                fillFamilies();
            });
        });
    }

    if (deptEl) {
        deptEl.addEventListener("change", function () {
            ensureCatalogue().then(function () {
                fillFamilies();
                schedulePreview();
            });
        });
    }

    if (familyEl) {
        familyEl.addEventListener("change", schedulePreview);
        familyEl.addEventListener("focus", function () {
            ensureCatalogue().then(function () {
                fillFamilies();
            });
        });
    }

    showWelcome();
})();
