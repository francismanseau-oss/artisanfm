(function () {
  var root = document.querySelector("[data-afm-audio]");
  if (!root) return;

  var audio = root.querySelector("audio");
  var playBtn = root.querySelector("[data-audio-play]");
  var seek = root.querySelector("[data-audio-seek]");
  var vol = root.querySelector("[data-audio-volume]");
  var curEl = root.querySelector("[data-audio-current]");
  var durEl = root.querySelector("[data-audio-duration]");
  if (!audio || !playBtn || !seek) return;

  var seeking = false;

  function fmt(sec) {
    if (!isFinite(sec) || sec < 0) return "0:00";
    var s = Math.floor(sec % 60);
    var m = Math.floor(sec / 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function setPlaying(on) {
    playBtn.classList.toggle("is-playing", on);
    playBtn.setAttribute("aria-label", on ? "Pause" : "Lecture");
  }

  function syncSeek() {
    if (seeking || !isFinite(audio.duration) || audio.duration <= 0) return;
    var ratio = audio.currentTime / audio.duration;
    var v = Math.round(ratio * 1000);
    seek.value = String(v);
    seek.setAttribute("aria-valuenow", String(v));
    if (curEl) curEl.textContent = fmt(audio.currentTime);
  }

  playBtn.addEventListener("click", function () {
    if (audio.paused) {
      audio.play().catch(function () {
        setPlaying(false);
      });
    } else {
      audio.pause();
    }
  });

  audio.addEventListener("play", function () {
    setPlaying(true);
  });
  audio.addEventListener("pause", function () {
    setPlaying(false);
  });
  audio.addEventListener("ended", function () {
    setPlaying(false);
    seek.value = "0";
    seek.setAttribute("aria-valuenow", "0");
    if (curEl) curEl.textContent = "0:00";
  });
  audio.addEventListener("timeupdate", syncSeek);
  audio.addEventListener("loadedmetadata", function () {
    if (durEl) durEl.textContent = fmt(audio.duration);
    syncSeek();
  });

  seek.addEventListener("pointerdown", function () {
    seeking = true;
  });
  seek.addEventListener("pointerup", function () {
    seeking = false;
  });
  seek.addEventListener("input", function () {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    var ratio = Number(seek.value) / 1000;
    audio.currentTime = ratio * audio.duration;
    if (curEl) curEl.textContent = fmt(audio.currentTime);
    seek.setAttribute("aria-valuenow", seek.value);
  });

  if (vol) {
    audio.volume = Number(vol.value) / 100;
    vol.addEventListener("input", function () {
      audio.volume = Number(vol.value) / 100;
    });
  }
})();
