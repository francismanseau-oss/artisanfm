(function () {
    function currentOffer() {
        if (window.AFM_PROMOTIONS && typeof window.AFM_PROMOTIONS.publicOffer === "function") {
            return window.AFM_PROMOTIONS.publicOffer(new Date());
        }
        return window.AFM_ACCUEIL_OFFRE;
    }

    function destination(offre) {
        if (offre.buttonHref) return offre.buttonHref;
        var params = new URLSearchParams();
        params.set("from", "offre");
        if (offre.orientation) params.set("orientation", offre.orientation);
        return "/soumission/?" + params.toString() + "#soumissionForm";
    }

    function render() {
        var mount = document.getElementById("accueil-offre");
        if (!mount) return;
        var offre = currentOffer();
        var currentId = mount.getAttribute("data-promotion-id") || "";
        var nextId = offre && offre.enabled === true ? String(offre.promotionId || "") : "";
        if (currentId === nextId && (nextId || mount.childNodes.length === 0)) return;
        mount.replaceChildren();
        mount.setAttribute("data-promotion-id", nextId);
        window.AFM_ACCUEIL_OFFRE = offre;
        if (!offre || offre.enabled !== true) return;

        var section = document.createElement("section");
        section.className = "accueil-offre";
        section.setAttribute("aria-labelledby", "accueil-offre-titre");

        var label = document.createElement("p");
        label.className = "accueil-offre__label";
        label.textContent = offre.title || "Offre en vedette";
        section.appendChild(label);

        var heading = document.createElement("h2");
        heading.id = "accueil-offre-titre";
        heading.className = "accueil-offre__titre";
        heading.textContent = offre.service || offre.title || "Offre en vedette";
        section.appendChild(heading);

        if (offre.discount) {
            var discount = document.createElement("p");
            discount.className = "accueil-offre__rabais";
            discount.textContent = offre.discount + " de rabais";
            section.appendChild(discount);
        }

        if (offre.leadQuestion) {
            var question = document.createElement("p");
            question.className = "accueil-offre__question";
            appendRichText(question, offre.leadQuestion);
            section.appendChild(question);
        }

        if (offre.statText) {
            var stat = document.createElement("p");
            stat.className = "accueil-offre__stat";
            appendRichText(stat, offre.statText, "accueil-offre__stat-emphase");
            section.appendChild(stat);
        }

        if (offre.bodyText) {
            String(offre.bodyText).split(/\n\n+/).forEach(function (paragraph) {
                var trimmed = paragraph.trim();
                if (!trimmed) return;
                var body = document.createElement("p");
                body.className = "accueil-offre__texte";
                appendRichText(body, trimmed);
                section.appendChild(body);
            });
        }

        if (offre.closingText) {
            var closing = document.createElement("p");
            closing.className = "accueil-offre__punch";
            var closingStrong = document.createElement("strong");
            closingStrong.textContent = offre.closingText;
            closing.appendChild(closingStrong);
            section.appendChild(closing);
        }

        if (offre.sourceLabel && offre.sourceUrl) {
            var source = document.createElement("p");
            source.className = "accueil-offre__source";
            source.appendChild(document.createTextNode("Source : "));
            var sourceLink = document.createElement("a");
            sourceLink.href = offre.sourceUrl;
            sourceLink.target = "_blank";
            sourceLink.rel = "noopener noreferrer";
            sourceLink.textContent = offre.sourceLabel;
            source.appendChild(sourceLink);
            source.appendChild(document.createTextNode("."));
            section.appendChild(source);
        }

        if (offre.text) {
            var text = document.createElement("p");
            text.className = "accueil-offre__texte accueil-offre__exclusif";
            text.textContent = offre.text;
            section.appendChild(text);
        }

        appendValidity(section, offre);

        /* Paragraphe administratif retiré de l’affichage ; règles d’admissibilité inchangées. */

        var link = document.createElement("a");
        link.className = "btn btn-primary";
        link.href = destination(offre);
        link.textContent = offre.buttonLabel || "Faire évaluer mon site";
        section.appendChild(link);
        mount.appendChild(section);
        watchPromotion(section, link, offre);
    }

    function appendRichText(el, text, strongClass) {
        String(text || "").split(/(\*\*[^*]+\*\*)/g).forEach(function (part) {
            if (!part) return;
            if (/^\*\*[^*]+\*\*$/.test(part)) {
                var strong = document.createElement("strong");
                if (strongClass) strong.className = strongClass;
                strong.textContent = part.slice(2, -2);
                el.appendChild(strong);
                return;
            }
            el.appendChild(document.createTextNode(part));
        });
    }

    function appendValidity(section, offre) {
        var label = offre && offre.endDateLabel ? String(offre.endDateLabel) : "";
        var text = offre && offre.validityText ? String(offre.validityText) : "";
        if (!text && !label) return;
        var validity = document.createElement("p");
        validity.className = "accueil-offre__date";
        if (!text) {
            validity.appendChild(markEndDate(label));
            section.appendChild(validity);
            return;
        }
        var index = label ? text.indexOf(label) : -1;
        if (index < 0) {
            validity.textContent = text;
            section.appendChild(validity);
            return;
        }
        var end = index + label.length;
        var inclusive = text.slice(end).match(/^\s+inclusivement/);
        if (inclusive) end += inclusive[0].length;
        if (index > 0) validity.appendChild(document.createTextNode(text.slice(0, index)));
        validity.appendChild(markEndDate(text.slice(index, end)));
        if (end < text.length) validity.appendChild(document.createTextNode(text.slice(end)));
        section.appendChild(validity);
    }

    function markEndDate(value) {
        var mark = document.createElement("strong");
        mark.className = "accueil-offre__echeance";
        mark.textContent = value;
        return mark;
    }

    function promotionParams(offre) {
        var id = offre.promotionId || "offre-accueil";
        var name = offre.title || "Offre en vedette";
        var service = offre.service || "";
        return {
            promotion_id: id,
            promotion_name: name,
            creative_name: service,
            items: [
                {
                    item_id: id,
                    item_name: service || name,
                    promotion_id: id,
                    promotion_name: name
                }
            ]
        };
    }

    function trackPromotion(name, offre) {
        if (!window.AFM_ANALYTICS || typeof window.AFM_ANALYTICS.track !== "function") return;
        window.AFM_ANALYTICS.track(name, promotionParams(offre));
    }

    function watchPromotion(section, link, offre) {
        var sent = false;
        function maybeView() {
            if (sent || !section.isConnected) return;
            if (!window.AFM_ANALYTICS || typeof window.AFM_ANALYTICS.allowed !== "function") return;
            if (!window.AFM_ANALYTICS.allowed()) return;
            var rect = section.getBoundingClientRect();
            var visible = Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
            if (rect.height <= 0 || visible / rect.height < 0.5) return;
            sent = true;
            trackPromotion("view_promotion", offre);
        }
        if (typeof IntersectionObserver === "function") {
            var observer = new IntersectionObserver(function () {
                maybeView();
            }, { threshold: [0.5, 0.75, 1] });
            observer.observe(section);
        }
        window.addEventListener("scroll", maybeView, { passive: true });
        document.addEventListener("click", function (event) {
            var btn = event.target.closest("[data-afm-consent='accept']");
            if (!btn) return;
            window.setTimeout(maybeView, 0);
        });
        maybeView();
        window.setTimeout(maybeView, 400);
        window.setTimeout(maybeView, 1200);
        link.addEventListener("click", function () {
            if (link.getAttribute("data-promo-selected") === "1") return;
            link.setAttribute("data-promo-selected", "1");
            trackPromotion("select_promotion", offre);
        });
    }

    function scheduleRefresh() {
        window.setTimeout(function () {
            render();
            scheduleRefresh();
        }, 60000);
    }

    render();
    scheduleRefresh();
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible") render();
    });
    window.AFM_ACCUEIL_OFFRE_RENDER = render;
})();
