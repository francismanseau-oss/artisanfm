/**
 * Configuration commerciale centralisée des promotions.
 * Les tarifs, pourcentages et dates de cette configuration font foi côté serveur.
 * Les codes numériques définitifs ne sont pas encore attribués.
 */

export const PROMOTION_TIME_ZONE = "America/Toronto";

export const ELIGIBLE_MOBILE_SERVICE_IDS = [
  "mod-responsive-global",
  "mod-responsive-page",
  "mod-overflow",
  "dep-menu-mobile",
];

export const PROMOTIONS = [
  {
    id: "lancement-adaptation-mobile-2026",
    enabled: true,
    conditionsValidated: true,
    mode: "exceptionnel",
    once: true,
    priority: 100,
    publicTitle: "Offre en vedette",
    serviceLabel: "Adaptation mobile de sites Web",
    discountPercent: 40,
    regularRate: "95 $/h",
    promoRate: "57 $/h",
    billing: {
      admissibleFactor: 0.6,
      regularFactor: 1,
      splitHours: false,
    },
    eligibleServiceIds: ELIGIBLE_MOBILE_SERVICE_IDS.slice(),
    start: "2026-12-10T00:00:00",
    endInclusive: "2027-03-31T23:59:59",
    exclusiveText:
      "Le rabais s’applique exclusivement aux travaux d’adaptation mobile, et non à une refonte complète du site.",
    validityText: "Offre valide jusqu’au 31 mars inclusivement.",
    retentionText:
      "Toute demande d’évaluation reçue avant la fin de cette période bénéficie du rabais sur les travaux admissibles, même si ceux-ci sont réalisés après cette date.",
    buttonLabel: "Faire évaluer mon site",
    orientation: "adaptation-mobile",
    destination: "/soumission/",
  },
  {
    id: "adaptation-mobile-t1",
    enabled: true,
    conditionsValidated: true,
    mode: "recurrent",
    once: false,
    priority: 10,
    publicTitle: "Offre en vedette",
    serviceLabel: "Adaptation mobile de sites Web",
    discountPercent: 40,
    regularRate: "95 $/h",
    promoRate: "57 $/h",
    billing: {
      admissibleFactor: 0.6,
      regularFactor: 1,
      splitHours: false,
    },
    eligibleServiceIds: ELIGIBLE_MOBILE_SERVICE_IDS.slice(),
    monthDayStart: "01-01T00:00:00",
    monthDayEnd: "03-31T23:59:59",
    exclusiveText:
      "Le rabais s’applique exclusivement aux travaux d’adaptation mobile, et non à une refonte complète du site.",
    validityText: "Offre valide jusqu’au 31 mars inclusivement.",
    retentionText:
      "Toute demande d’évaluation reçue avant la fin de cette période bénéficie du rabais sur les travaux admissibles, même si ceux-ci sont réalisés après cette date.",
    buttonLabel: "Faire évaluer mon site",
    orientation: "adaptation-mobile",
    destination: "/soumission/",
  },
  {
    id: "interconnexion-automatisation-t2",
    enabled: false,
    conditionsValidated: false,
    mode: "recurrent",
    once: false,
    priority: 10,
    publicTitle: "Offre en vedette",
    serviceLabel: "Interconnexion et automatisation des outils",
    discountPercent: null,
    eligibleServiceIds: [],
    monthDayStart: "04-01T00:00:00",
    monthDayEnd: "06-30T23:59:59",
    buttonLabel: "",
    destination: "/soumission/",
  },
  {
    id: "modernisation-sites-t3",
    enabled: false,
    conditionsValidated: false,
    mode: "recurrent",
    once: false,
    priority: 10,
    publicTitle: "Offre en vedette",
    serviceLabel: "Modernisation de sites Web",
    discountPercent: null,
    eligibleServiceIds: [],
    monthDayStart: "07-01T00:00:00",
    monthDayEnd: "09-30T23:59:59",
    buttonLabel: "",
    destination: "/soumission/",
  },
  {
    id: "maintenance-optimisation-t4",
    enabled: false,
    conditionsValidated: false,
    mode: "recurrent",
    once: false,
    priority: 10,
    publicTitle: "Offre en vedette",
    serviceLabel: "Maintenance et optimisation numérique",
    discountPercent: null,
    eligibleServiceIds: [],
    monthDayStart: "10-01T00:00:00",
    monthDayEnd: "12-31T23:59:59",
    buttonLabel: "",
    destination: "/soumission/",
  },
];
