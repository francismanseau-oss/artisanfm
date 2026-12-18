(function () {
    var STORAGE_KEY = "afm-audio-state-v1";
    var LISTEN_KEY = "afm-music-listen-v1";
    var TRACK_TITLE = "L'art de trouver des solutions";
    var userPlayIntent = false;
    var userPauseIntent = false;
    var lastProgress = 0;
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

    function readListen() {
        try {
            return JSON.parse(sessionStorage.getItem(LISTEN_KEY) || "{}") || {};
        } catch (e) {
            return {};
        }
    }

    function writeListen(state) {
        try {
            sessionStorage.setItem(LISTEN_KEY, JSON.stringify(state));
        } catch (e) {
            /* ignore */
        }
    }

    function listenState() {
        var state = readListen();
        if (!state.thresholds || typeof state.thresholds !== "object") state.thresholds = {};
        return state;
    }

    function musicParams() {
        var duration = audio && isFinite(audio.duration) ? audio.duration : 0;
        var position = audio && isFinite(audio.currentTime) ? audio.currentTime : 0;
        var percent = duration > 0 ? Math.round((position / duration) * 100) : 0;
        if (percent < 0) percent = 0;
        if (percent > 100) percent = 100;
        return {
            track_title: TRACK_TITLE,
            music_position: Math.round(position * 10) / 10,
            music_duration: Math.round(duration * 10) / 10,
            progress_percent: percent
        };
    }

    function trackMusic(name) {
        if (!window.AFM_ANALYTICS || typeof window.AFM_ANALYTICS.track !== "function") return;
        window.AFM_ANALYTICS.track(name, musicParams());
    }

    function resetListen() {
        writeListen({ thresholds: {}, completed: false, active: true });
        lastProgress = 0;
    }

    function markSkippedThresholds(percent) {
        var state = listenState();
        [25, 50, 75].forEach(function (seuil) {
            if (percent >= seuil) state.thresholds[seuil] = true;
        });
        writeListen(state);
    }

    function trackProgress() {
        if (!audio || !isFinite(audio.duration) || audio.duration <= 0) return;
        var percent = (audio.currentTime / audio.duration) * 100;
        var state = listenState();
        if (seeking) {
            if (percent + 1 < lastProgress) {
                lastProgress = percent;
                return;
            }
            markSkippedThresholds(percent);
            lastProgress = percent;
            return;
        }
        [25, 50, 75].forEach(function (seuil) {
            if (lastProgress < seuil && percent >= seuil && !state.thresholds[seuil]) {
                state.thresholds[seuil] = true;
                writeListen(state);
                trackMusic("music_progress");
            }
        });
        lastProgress = percent;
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
            var navLabel = links[i].querySelector(".site-nav__label");
            var navText = ((navLabel && navLabel.textContent) || links[i].textContent || "").trim();
            if (navText === "Contact") {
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
            userPlayIntent = true;
            audio.play()
                .then(function () {
                    markStarted();
                    persistNow();
                    syncUI();
                })
                .catch(function () {
                    userPlayIntent = false;
                    syncUI();
                });
        } else {
            userPauseIntent = true;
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
            var state = listenState();
            if (userPlayIntent) {
                if (state.completed || audio.currentTime < 0.35) resetListen();
                trackMusic("music_play");
            }
            userPlayIntent = false;
            markStarted();
            syncUI();
            schedulePersist();
        });
        audio.addEventListener("pause", function () {
            if (softNavGuard) {
                resumeAfterSoftNav = true;
                userPauseIntent = false;
                return;
            }
            if (userPauseIntent && !audio.ended) {
                trackMusic("music_pause");
            }
            userPauseIntent = false;
            syncUI();
            persistNow();
        });
        audio.addEventListener("ended", function () {
            var state = listenState();
            state.completed = true;
            writeListen(state);
            trackMusic("music_complete");
            userPauseIntent = false;
            syncUI();
            persistNow();
        });
        audio.addEventListener("timeupdate", function () {
            if (!seeking) syncFullPlayerUI();
            trackProgress();
            schedulePersist();
        });
        audio.addEventListener("seeked", function () {
            if (!audio || !isFinite(audio.duration) || audio.duration <= 0) return;
            markSkippedThresholds((audio.currentTime / audio.duration) * 100);
            lastProgress = (audio.currentTime / audio.duration) * 100;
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
