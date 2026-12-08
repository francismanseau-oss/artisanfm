(function () {
    var STORAGE_KEY = "afm-audio-state-v1";
    var AUDIO_SRC = "/assets/audio/l-art-de-trouver-des-solutions-remix.mp3";
    var DEFAULT_VOLUME = 0.4;
    var host;
    var audio;
    var fullBound = false;
    var seeking = false;
    var saveTimer = null;
    var softNavGuard = false;
    var resumeAfterSoftNav = false;

    function readState() {
        try {
            return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "{}") || {};
        } catch (e) {
            return {};
        }
    }

    function writeState(patch) {
        var state = readState();
        Object.keys(patch).forEach(function (k) {
            state[k] = patch[k];
        });
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
            /* ignore quota */
        }
    }

    function ensureHost() {
        host = document.getElementById("afm-audio-host");
        if (!host) {
            host = document.createElement("div");
            host.id = "afm-audio-host";
            /* Pas d'attribut hidden : certains navigateurs mettent en pause
               les médias dans un sous-arbre hidden lors des mutations DOM. */
            host.setAttribute("aria-hidden", "true");
            document.body.appendChild(host);
        } else {
            host.removeAttribute("hidden");
        }
        audio = document.getElementById("afm-chanson-persistent");
        if (!audio) {
            var existing = document.getElementById("afm-chanson");
            if (existing && existing.tagName === "AUDIO") {
                audio = existing;
                audio.id = "afm-chanson-persistent";
            } else {
                audio = document.createElement("audio");
                audio.id = "afm-chanson-persistent";
                audio.setAttribute("playsinline", "");
                audio.setAttribute("preload", "metadata");
                audio.src = AUDIO_SRC;
            }
            host.appendChild(audio);
        } else if (audio.parentNode !== host) {
            host.appendChild(audio);
        }
        if (!audio.getAttribute("src") && !audio.src) {
            audio.src = AUDIO_SRC;
        }
        return audio;
    }

    function fmt(sec) {
        if (!isFinite(sec) || sec < 0) return "0:00";
        var total = Math.round(sec);
        var s = total % 60;
        var m = Math.floor(total / 60);
        return m + ":" + (s < 10 ? "0" : "") + s;
    }

    function hasStarted() {
        return !!readState().started;
    }

    function markStarted() {
        writeState({ started: true });
        syncMiniButton();
    }

    function persistNow() {
        if (!audio) return;
        writeState({
            started: hasStarted() || !audio.paused || audio.currentTime > 0.25,
            currentTime: audio.currentTime || 0,
            volume: audio.volume,
            paused: !!audio.paused
        });
    }

    function schedulePersist() {
        if (saveTimer) return;
        saveTimer = window.setTimeout(function () {
            saveTimer = null;
            persistNow();
        }, 400);
    }

    function restoreIfNeeded() {
        var state = readState();
        if (!state.started || !audio) return;
        if (isFinite(state.currentTime) && state.currentTime > 0.5) {
            var applyTime = function () {
                if (isFinite(audio.duration) && audio.duration > 0 && state.currentTime >= audio.duration - 1) {
                    return; /* trop près de la fin : ne pas restaurer */
                }
                try {
                    audio.currentTime = state.currentTime;
                } catch (err) {
                    /* ignore */
                }
            };
            if (audio.readyState >= 1) applyTime();
            else audio.addEventListener("loadedmetadata", applyTime, { once: true });
        }
        if (typeof state.volume === "number") {
            audio.volume = state.volume;
        } else {
            audio.volume = DEFAULT_VOLUME;
        }
        if (state.paused === false && audio.paused) {
            audio.play().catch(function () {
                /* autoplay blocked after hard reload — OK */
            });
        }
    }

    function syncFullPlayerUI() {
        var root = document.querySelector("[data-afm-audio]");
        if (!root || !audio) return;
        var playBtn = root.querySelector("[data-audio-play]");
        var seek = root.querySelector("[data-audio-seek]");
        var vol = root.querySelector("[data-audio-volume]");
        var curEl = root.querySelector("[data-audio-current]");
        var durEl = root.querySelector("[data-audio-duration]");

        if (playBtn) {
            var playing = !audio.paused;
            playBtn.classList.toggle("is-playing", playing);
            playBtn.setAttribute("aria-label", playing ? "Pause" : "Lecture");
        }
        if (seek && !seeking && isFinite(audio.duration) && audio.duration > 0) {
            var v = Math.round((audio.currentTime / audio.duration) * 1000);
            seek.value = String(v);
            seek.setAttribute("aria-valuenow", String(v));
        }
        if (curEl) curEl.textContent = fmt(audio.currentTime);
        if (durEl && isFinite(audio.duration) && audio.duration > 0) {
            durEl.textContent = fmt(audio.duration);
        }
        if (vol) {
            vol.value = String(Math.round(audio.volume * 100));
        }
    }

    function isCompactHeader() {
        return window.matchMedia("(max-width: 820px)").matches;
    }

    function placeMiniButton(btn) {
        var nav = document.getElementById("site-nav");
        var header = document.querySelector(".site-header");
        var toggle = document.querySelector(".nav-toggle");

        if (isCompactHeader() && header && toggle) {
            /* Cellulaire / tablette menu replié : à gauche du bouton Menu, hors du panneau */
            if (btn.parentNode !== header || btn.nextElementSibling !== toggle) {
                header.insertBefore(btn, toggle);
            }
            btn.classList.add("afm-nav-audio--header");
            btn.classList.remove("afm-nav-audio--nav");
            return;
        }

        if (!nav) return;
        var contact = null;
        var links = nav.querySelectorAll("a");
        for (var i = 0; i < links.length; i++) {
            if ((links[i].textContent || "").trim() === "Contact") {
                contact = links[i];
            }
        }
        if (contact && contact.parentNode === nav) {
            if (btn.parentNode !== nav || btn.previousElementSibling !== contact) {
                if (contact.nextSibling) {
                    nav.insertBefore(btn, contact.nextSibling);
                } else {
                    nav.appendChild(btn);
                }
            }
        } else if (btn.parentNode !== nav) {
            nav.appendChild(btn);
        }
        btn.classList.add("afm-nav-audio--nav");
        btn.classList.remove("afm-nav-audio--header");
    }

    function syncMiniButton() {
        var btn = document.getElementById("afm-nav-audio-btn");
        /* Un seul mini-bouton, après 1re lecture volontaire */
        if (!hasStarted()) {
            if (btn) btn.remove();
            return;
        }

        if (!btn) {
            btn = document.createElement("button");
            btn.type = "button";
            btn.id = "afm-nav-audio-btn";
            btn.className = "afm-nav-audio";
            btn.innerHTML = '<span class="afm-nav-audio__icon" aria-hidden="true"></span>';
            btn.addEventListener("click", function (e) {
                e.preventDefault();
                e.stopPropagation();
                toggle();
            });
        }
        if (!btn.querySelector(".afm-nav-audio__icon")) {
            btn.textContent = "";
            btn.innerHTML = '<span class="afm-nav-audio__icon" aria-hidden="true"></span>';
        }

        placeMiniButton(btn);

        var playing = audio && !audio.paused;
        btn.classList.toggle("is-playing", playing);
        btn.setAttribute("aria-label", playing ? "Pause la musique" : "Lecture de la musique");
        btn.setAttribute("title", playing ? "Pause" : "Lecture");
    }

    function bindMiniButtonLayout() {
        if (window._afmAudioLayoutBound) return;
        window._afmAudioLayoutBound = true;
        var mq = window.matchMedia("(max-width: 820px)");
        var onChange = function () {
            if (hasStarted()) syncMiniButton();
        };
        if (typeof mq.addEventListener === "function") {
            mq.addEventListener("change", onChange);
        } else if (typeof mq.addListener === "function") {
            mq.addListener(onChange);
        }
        window.addEventListener("resize", onChange);
    }

    function toggle() {
        ensureHost();
        if (!audio) return;
        if (audio.paused) {
            audio.play()
                .then(function () {
                    markStarted();
                    persistNow();
                    syncUI();
                })
                .catch(function () {
                    syncUI();
                });
        } else {
            audio.pause();
            persistNow();
            syncUI();
        }
    }

    function bindFullPlayer() {
        var root = document.querySelector("[data-afm-audio]");
        ensureHost();
        if (!root || !audio) return;

        /* Déplacer l'audio hors du main pour survivre aux soft-nav */
        if (audio.parentNode !== host) {
            host.appendChild(audio);
        }
        /* Retirer d'éventuels <audio> dupliqués injectés par soft-nav */
        var orphans = root.querySelectorAll("audio");
        for (var oi = 0; oi < orphans.length; oi++) {
            if (orphans[oi] !== audio) orphans[oi].remove();
        }

        var playBtn = root.querySelector("[data-audio-play]");
        var seek = root.querySelector("[data-audio-seek]");
        var vol = root.querySelector("[data-audio-volume]");
        if (!playBtn || !seek) return;

        if (root._afmBound) {
            syncFullPlayerUI();
            return;
        }
        root._afmBound = true;

        playBtn.addEventListener("click", function () {
            toggle();
        });

        seek.addEventListener("pointerdown", function () {
            seeking = true;
        });
        seek.addEventListener("pointerup", function () {
            seeking = false;
        });
        seek.addEventListener("input", function () {
            if (!isFinite(audio.duration) || audio.duration <= 0) return;
            audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
            syncFullPlayerUI();
            schedulePersist();
        });

        if (vol) {
            if (!hasStarted()) {
                audio.volume = Number(vol.value) / 100;
            }
            vol.addEventListener("input", function () {
                audio.volume = Number(vol.value) / 100;
                schedulePersist();
            });
        }

        syncFullPlayerUI();
    }

    function syncUI() {
        syncFullPlayerUI();
        syncMiniButton();
    }

    function onAudioEvents() {
        if (!audio || audio._afmEvents) return;
        audio._afmEvents = true;
        audio.addEventListener("play", function () {
            markStarted();
            syncUI();
            schedulePersist();
        });
        audio.addEventListener("pause", function () {
            if (softNavGuard) {
                resumeAfterSoftNav = true;
                return;
            }
            syncUI();
            persistNow();
        });
        audio.addEventListener("ended", function () {
            syncUI();
            persistNow();
        });
        audio.addEventListener("timeupdate", function () {
            if (!seeking) syncFullPlayerUI();
            schedulePersist();
        });
        audio.addEventListener("loadedmetadata", syncFullPlayerUI);
        audio.addEventListener("durationchange", syncFullPlayerUI);
        audio.addEventListener("volumechange", schedulePersist);
    }

    function init() {
        ensureHost();
        var state = readState();
        if (typeof state.volume === "number") {
            audio.volume = state.volume;
        } else {
            audio.volume = DEFAULT_VOLUME;
        }
        onAudioEvents();
        restoreIfNeeded();
        bindFullPlayer();
        bindMiniButtonLayout();
        syncUI();
    }

    function beginSoftNav() {
        ensureHost();
        softNavGuard = true;
        resumeAfterSoftNav = !!(audio && !audio.paused);
        persistNow();
    }

    function endSoftNav() {
        ensureHost();
        var shouldResume = resumeAfterSoftNav || (readState().started && readState().paused === false);
        softNavGuard = false;
        if (shouldResume && audio && audio.paused) {
            audio.play().catch(function () {
                /* gesture / autoplay */
            });
        }
        resumeAfterSoftNav = false;
        bindFullPlayer();
        syncUI();
        persistNow();
    }

    window.AFM_AUDIO = {
        init: init,
        ensureHost: ensureHost,
        getAudio: function () {
            return ensureHost();
        },
        hasStarted: hasStarted,
        markStarted: markStarted,
        bindFullPlayer: bindFullPlayer,
        syncUI: syncUI,
        syncMiniButton: syncMiniButton,
        toggle: toggle,
        persistNow: persistNow,
        beginSoftNav: beginSoftNav,
        endSoftNav: endSoftNav
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
