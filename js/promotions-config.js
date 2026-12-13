/* Configuration publique des promotions.
   Les tarifs restent dans cette configuration et ne s’affichent pas dans l’encadré.
   L’affichage suit America/Toronto. L’admissibilité commerciale se décide à la réception.
   Les codes numériques définitifs ne sont pas encore attribués. */
(function () {
    var ELIGIBLE = [
        "mod-responsive-global",
        "mod-responsive-page",
        "mod-overflow",
        "dep-menu-mobile"
    ];

    var promotions = [
        {
            id: "lancement-adaptation-mobile-2026",
            enabled: true,
            conditionsValidated: true,
            mode: "exceptionnel",
            priority: 100,
            publicTitle: "OFFRE EN VEDETTE",
            serviceLabel: "Adaptation mobile de sites Web",
            discountPercent: 40,
            regularRate: "95 $/h",
            promoRate: "57 $/h",
            eligibleServiceIds: ELIGIBLE.slice(),
            start: "2026-12-10T00:00:00",
            endInclusive: "2027-03-31T23:59:59",
            leadQuestion: "Votre site Web vous fait-il perdre des clients sans que vous le sachiez ?",
            statText: "Au Canada, **plus d’une visite Web sur deux** provient d’un mobile ou d’une tablette.",
            bodyText: "Si vos visiteurs doivent agrandir l’écran pour lire vos textes ou éprouvent des difficultés à naviguer sur votre site, ils risquent de se tourner vers un concurrent.\n\nOffrez une expérience agréable à l’ensemble de votre clientèle, peu importe l’appareil utilisé.",
            closingText: "Ne laissez pas votre site Web devenir un obstacle à vos ventes.",
            sourceLabel: "Statcounter — Canada, novembre 2026",
            sourceUrl: "https://gs.statcounter.com/platform-market-share/desktop-mobile-tablet/canada/2026-11",
            exclusiveText: "Le rabais s’applique exclusivement aux travaux d’adaptation mobile, et non à une refonte complète du site.",
            validityText: "Offre valide jusqu’au 31 mars inclusivement.",
            /* Conservé pour les règles d’admissibilité — non affiché dans l’encadré public. */
            retentionText: "Toute demande d’évaluation ou de soumission reçue avant la fin de cette période bénéficie du rabais sur les travaux admissibles, même si ceux-ci sont réalisés après cette date.",
            buttonLabel: "Faire évaluer mon site",
            orientation: "adaptation-mobile"
        },
        {
            id: "adaptation-mobile-t1",
            enabled: true,
            conditionsValidated: true,
            mode: "recurrent",
            priority: 10,
            publicTitle: "OFFRE EN VEDETTE",
            serviceLabel: "Adaptation mobile de sites Web",
            discountPercent: 40,
            regularRate: "95 $/h",
            promoRate: "57 $/h",
            eligibleServiceIds: ELIGIBLE.slice(),
            monthDayStart: "01-01T00:00:00",
            monthDayEnd: "03-31T23:59:59",
            leadQuestion: "Votre site Web vous fait-il perdre des clients sans que vous le sachiez ?",
            statText: "Au Canada, **plus d’une visite Web sur deux** provient d’un mobile ou d’une tablette.",
            bodyText: "Si vos visiteurs doivent agrandir l’écran pour lire vos textes ou éprouvent des difficultés à naviguer sur votre site, ils risquent de se tourner vers un concurrent.\n\nOffrez une expérience agréable à l’ensemble de votre clientèle, peu importe l’appareil utilisé.",
            closingText: "Ne laissez pas votre site Web devenir un obstacle à vos ventes.",
            sourceLabel: "Statcounter — Canada, novembre 2026",
            sourceUrl: "https://gs.statcounter.com/platform-market-share/desktop-mobile-tablet/canada/2026-11",
            exclusiveText: "Le rabais s’applique exclusivement aux travaux d’adaptation mobile, et non à une refonte complète du site.",
            validityText: "Offre valide jusqu’au 31 mars inclusivement.",
            /* Conservé pour les règles d’admissibilité — non affiché dans l’encadré public. */
            retentionText: "Toute demande d’évaluation ou de soumission reçue avant la fin de cette période bénéficie du rabais sur les travaux admissibles, même si ceux-ci sont réalisés après cette date.",
            buttonLabel: "Faire évaluer mon site",
            orientation: "adaptation-mobile"
        },
        {
            id: "interconnexion-automatisation-t2",
            enabled: false,
            conditionsValidated: false,
            mode: "recurrent",
            priority: 10,
            monthDayStart: "04-01T00:00:00",
            monthDayEnd: "06-30T23:59:59"
        },
        {
            id: "modernisation-sites-t3",
            enabled: false,
            conditionsValidated: false,
            mode: "recurrent",
            priority: 10,
            monthDayStart: "07-01T00:00:00",
            monthDayEnd: "09-30T23:59:59"
        },
        {
            id: "maintenance-optimisation-t4",
            enabled: false,
            conditionsValidated: false,
            mode: "recurrent",
            priority: 10,
            monthDayStart: "10-01T00:00:00",
            monthDayEnd: "12-31T23:59:59"
        }
    ];

    function torontoParts(date) {
        var parts = {};
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Toronto",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hourCycle: "h23"
        }).formatToParts(date).forEach(function (part) {
            parts[part.type] = part.value;
        });
        var hour = parts.hour === "24" ? "00" : parts.hour;
        return {
            dateTime: parts.year + "-" + parts.month + "-" + parts.day + "T" + hour + ":" + parts.minute + ":" + parts.second,
            monthDayTime: parts.month + "-" + parts.day + "T" + hour + ":" + parts.minute + ":" + parts.second
        };
    }

    function inWindow(promotion, parts) {
        if (promotion.start && promotion.endInclusive) {
            return parts.dateTime >= promotion.start && parts.dateTime <= promotion.endInclusive;
        }
        if (promotion.monthDayStart && promotion.monthDayEnd) {
            return parts.monthDayTime >= promotion.monthDayStart && parts.monthDayTime <= promotion.monthDayEnd;
        }
        return false;
    }

    function resolve(now) {
        var parts = torontoParts(now || new Date());
        var active = promotions.filter(function (promotion) {
            return promotion.enabled === true && promotion.conditionsValidated === true && inWindow(promotion, parts);
        }).sort(function (a, b) {
            return Number(b.priority || 0) - Number(a.priority || 0);
        });
        return active[0] || null;
    }

    var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

    function endDateLabel(promotion) {
        var raw = String((promotion && (promotion.endInclusive || promotion.monthDayEnd)) || "");
        var match = raw.match(/(?:(\d{4})-)?(\d{2})-(\d{2})/);
        if (!match) return "";
        var month = Number(match[2]);
        var day = Number(match[3]);
        if (!day || !MOIS[month - 1]) return "";
        return String(day) + " " + MOIS[month - 1];
    }

    function publicOffer(now) {
        var promotion = resolve(now);
        if (!promotion) return { enabled: false };
        return {
            enabled: true,
            title: promotion.publicTitle,
            service: promotion.serviceLabel,
            serviceId: "",
            promotionId: promotion.id,
            discount: promotion.discountPercent + " %",
            regularRate: promotion.regularRate,
            promoRate: promotion.promoRate,
            leadQuestion: promotion.leadQuestion || "",
            statText: promotion.statText || "",
            bodyText: promotion.bodyText || "",
            closingText: promotion.closingText || "",
            sourceLabel: promotion.sourceLabel || "",
            sourceUrl: promotion.sourceUrl || "",
            text: promotion.exclusiveText,
            validityText: promotion.validityText,
            endDateLabel: endDateLabel(promotion),
            /* Non affiché publiquement ; conservé pour l’admissibilité programmée. */
            retentionText: promotion.retentionText,
            showRetention: false,
            buttonLabel: promotion.buttonLabel,
            buttonHref: "",
            orientation: promotion.orientation || ""
        };
    }

    window.AFM_PROMOTIONS = {
        list: promotions,
        resolve: resolve,
        publicOffer: publicOffer,
        torontoParts: torontoParts
    };
})();
