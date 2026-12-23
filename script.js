const snow = document.querySelector(".snow");
const flakes = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 36;

for (let i = 0; i < flakes; i += 1) {
  const flake = document.createElement("span");
  flake.className = "flake";
  const size = 2 + Math.random() * 4;
  flake.style.left = `${Math.random() * 100}%`;
  flake.style.width = `${size}px`;
  flake.style.height = `${size}px`;
  flake.style.opacity = `${0.25 + Math.random() * 0.55}`;
  flake.style.animationDuration = `${8 + Math.random() * 10}s`;
  flake.style.animationDelay = `${Math.random() * 8}s`;
  snow.appendChild(flake);
}

const musicBtn = document.getElementById("music-btn");
const musicLabel = musicBtn.querySelector(".music-label");
const musicHint = document.getElementById("music-hint");
const openGate = document.getElementById("open-gate");
const openInvite = document.getElementById("open-invite");
const carolAudio = document.getElementById("carol-audio");

const likelyMobile = window.matchMedia("(pointer: coarse)").matches
  || /Android|iPhone|iPad|iPod|Mobile|WhatsApp/i.test(navigator.userAgent);

let playing = false;
let audioReady = false;
let pendingPlay = false;

function setPlayingState(isPlaying) {
  playing = isPlaying;
  musicBtn.setAttribute("aria-pressed", String(isPlaying));
  musicBtn.setAttribute("aria-label", isPlaying ? "Pausar música navideña" : "Tocar música navideña");
  musicLabel.textContent = isPlaying ? "Pausar música" : "Tocar música";
}

function setHintVisible(visible) {
  musicHint.hidden = !visible;
}

function showGate() {
  openGate.hidden = false;
  setHintVisible(false);
}

function hideGate() {
  openGate.hidden = true;
}

async function playCarol() {
  if (!audioReady) {
    pendingPlay = true;
    return;
  }

  try {
    carolAudio.muted = false;
    carolAudio.volume = 0.86;
    await carolAudio.play();
    setPlayingState(true);
    pendingPlay = false;
    hideGate();
    setHintVisible(false);
  } catch (error) {
    setPlayingState(false);
    showGate();
  }
}

function pauseCarol() {
  carolAudio.pause();
  setPlayingState(false);
}

async function prepareAudio() {
  carolAudio.loop = true;
  carolAudio.setAttribute("playsinline", "true");
  carolAudio.volume = 0.86;

  await new Promise((resolve, reject) => {
    if (carolAudio.readyState >= 2) {
      resolve();
      return;
    }

    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("No se pudo cargar la música"));
    };
    const cleanup = () => {
      carolAudio.removeEventListener("canplay", onReady);
      carolAudio.removeEventListener("error", onError);
    };

    carolAudio.addEventListener("canplay", onReady);
    carolAudio.addEventListener("error", onError);
    carolAudio.load();
  });

  audioReady = true;
  if (pendingPlay) {
    await playCarol();
  }
}

openInvite.addEventListener("click", () => {
  pendingPlay = true;
  playCarol();
});

musicBtn.addEventListener("click", () => {
  if (playing) {
    pauseCarol();
  } else {
    pendingPlay = true;
    playCarol();
  }
});

carolAudio.addEventListener("play", () => setPlayingState(true));
carolAudio.addEventListener("pause", () => {
  if (!carolAudio.ended) {
    setPlayingState(false);
  }
});

prepareAudio()
  .then(() => {
    if (likelyMobile) {
      showGate();
      return;
    }
    return playCarol();
  })
  .catch(() => {
    showGate();
  });
