(function () {
    if (window.AFM_AUDIO && typeof window.AFM_AUDIO.bindFullPlayer === "function") {
        window.AFM_AUDIO.bindFullPlayer();
        if (typeof window.AFM_AUDIO.syncUI === "function") {
            window.AFM_AUDIO.syncUI();
        }
    }
})();
