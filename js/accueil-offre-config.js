/* Offre en vedette — adaptation de la configuration centralisée.
   regularRate et promoRate restent dans la configuration et ne s’affichent pas dans l’encadré.
   Les valeurs commerciales ne sont pas transmises comme décision d’admissibilité. */
window.AFM_ACCUEIL_OFFRE = window.AFM_PROMOTIONS
    ? window.AFM_PROMOTIONS.publicOffer(new Date())
    : { enabled: false };
