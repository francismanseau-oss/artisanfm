(function () {
    var scene = document.getElementById("assemble-scene");
    if (!scene) return;

    var visual = document.querySelector(".hero-assemble__col--gauche") || document.querySelector(".hero-assemble__visual");
    /* Colonne en display:contents (grille desktop) → largeur via un vrai item de colonne. */
    var widthSource = document.querySelector(".accueil-services") || visual;
    var ASPECT = 1024 / 682;
    var mqMobile = window.matchMedia("(max-width: 980px)");

    function fitScene() {
        if (mqMobile.matches) {
            scene.style.height = "";
            scene.style.width = "";
            return;
        }

        var availWidth = widthSource
            ? widthSource.getBoundingClientRect().width
            : 0;
        if (!availWidth && visual) {
            availWidth = visual.getBoundingClientRect().width;
        }
        if (!availWidth) return;

        // Largeur de la colonne visuelle, hauteur selon le ratio image.
        // Plafond viewport pour éviter qu'illustration + noyau dominent la page.
        var maxHeight = Math.min(window.innerHeight * 0.58, 440);
        var width = availWidth;
        var height = width / ASPECT;

        if (height > maxHeight) {
            height = maxHeight;
            width = height * ASPECT;
        }

        scene.style.height = Math.round(height * 100) / 100 + "px";
        scene.style.width = Math.round(width * 100) / 100 + "px";
    }

    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
        scene.classList.add("is-ready", "is-assembled", "is-linked", "is-wireless", "is-alive");
    } else {
        requestAnimationFrame(function () {
            scene.classList.add("is-ready");
        });

        window.setTimeout(function () {
            scene.classList.add("is-assembled");
        }, 1200);

        window.setTimeout(function () {
            scene.classList.add("is-linked");
        }, 1600);

        window.setTimeout(function () {
            scene.classList.add("is-wireless");
        }, 2600);

        window.setTimeout(function () {
            scene.classList.add("is-alive");
        }, 3000);
    }

    fitScene();
    window.addEventListener("resize", fitScene);
    var ro = null;
    if (typeof ResizeObserver !== "undefined" && widthSource) {
        ro = new ResizeObserver(fitScene);
        ro.observe(widthSource);
    }
    if (typeof mqMobile.addEventListener === "function") {
        mqMobile.addEventListener("change", fitScene);
    } else if (typeof mqMobile.addListener === "function") {
        mqMobile.addListener(fitScene);
    }

    if (window.AFM_CLEANUPS) {
        window.AFM_CLEANUPS.push(function () {
            window.removeEventListener("resize", fitScene);
            if (ro) ro.disconnect();
            if (typeof mqMobile.removeEventListener === "function") {
                mqMobile.removeEventListener("change", fitScene);
            } else if (typeof mqMobile.removeListener === "function") {
                mqMobile.removeListener(fitScene);
            }
        });
    }
})();
