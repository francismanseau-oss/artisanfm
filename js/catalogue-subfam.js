(function () {
    var searchRoot = document.querySelector("[data-subfam-search]");
    if (!searchRoot) return;

    var input = searchRoot.querySelector(".catalogue-subfam-search__input");
    var results = searchRoot.querySelector("[data-subfam-results]");
    var services = document.querySelectorAll("[data-subfam-services] .catalogue-subfam-service");
    var backTop = document.getElementById("site-back-top");
    var showAfter = 280;

    function normalize(text) {
        return String(text || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function clearResults() {
        if (!results) return;
        results.innerHTML = "";
        results.setAttribute("hidden", "");
    }

    function renderResults(matches) {
        if (!results) return;
        if (!matches.length) {
            results.innerHTML = '<li class="catalogue-subfam-search__empty">Aucun service ne correspond.</li>';
            results.removeAttribute("hidden");
            return;
        }
        var html = "";
        for (var i = 0; i < matches.length; i++) {
            var item = matches[i];
            html +=
                '<li><a class="catalogue-subfam-search__hit" href="#' +
                item.id +
                '">' +
                (item.code
                    ? '<span class="catalogue-subfam-search__code">' + item.code + "</span>"
                    : "") +
                '<span class="catalogue-subfam-search__title">' +
                item.title +
                "</span></a></li>";
        }
        results.innerHTML = html;
        results.removeAttribute("hidden");
    }

    function runSearch() {
        var q = normalize(input.value).trim();
        if (!q) {
            clearResults();
            return;
        }
        var matches = [];
        for (var i = 0; i < services.length; i++) {
            var el = services[i];
            var title = el.getAttribute("data-service-title") || "";
            var desc = el.getAttribute("data-service-desc") || "";
            var code = el.getAttribute("data-service-code") || "";
            var hay = normalize(title + " " + desc + " " + code);
            if (hay.indexOf(q) !== -1) {
                matches.push({ id: el.id, title: title, code: code });
            }
        }
        renderResults(matches);
    }

    if (input) {
        input.addEventListener("input", runSearch);
        input.addEventListener("search", runSearch);
    }

    function markSearchTarget(target) {
        if (!target) return;
        for (var i = 0; i < services.length; i++) {
            services[i].classList.remove("is-search-target");
        }
        target.classList.add("is-search-target");
    }

    if (results) {
        results.addEventListener("click", function (e) {
            var link = e.target.closest("a[href^='#']");
            if (!link) return;
            var id = link.getAttribute("href").slice(1);
            var target = document.getElementById(id);
            if (!target) return;
            e.preventDefault();
            markSearchTarget(target);
            var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
            if (history.replaceState) {
                history.replaceState(null, "", "#" + id);
            }
        });
    }

    if (location.hash) {
        var initial = document.getElementById(location.hash.slice(1));
        if (initial && initial.classList.contains("catalogue-subfam-service")) {
            markSearchTarget(initial);
        }
    }

    function syncBackTop() {
        if (!backTop) return;
        if (window.scrollY > showAfter) {
            backTop.removeAttribute("hidden");
        } else {
            backTop.setAttribute("hidden", "");
        }
    }

    if (backTop) {
        backTop.addEventListener("click", function () {
            var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        });
        window.addEventListener("scroll", syncBackTop, { passive: true });
        syncBackTop();
    }
})();
