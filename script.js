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

const NOTE = {
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G3: 196.0,
  C4: 261.63,
  A3: 220.0,
  F3: 174.61,
};

// "Noche de paz" (Silent Night), melodía de dominio público.
const CAROL = [
  ["G4", 1.5], ["A4", 0.5], ["G4", 1], ["E4", 3],
  ["G4", 1.5], ["A4", 0.5], ["G4", 1], ["E4", 3],
  ["D5", 2], ["D5", 1], ["B4", 3],
  ["C5", 2], ["C5", 1], ["G4", 3],
  ["A4", 2], ["A4", 1], ["C5", 1.5], ["B4", 0.5], ["A4", 1],
  ["G4", 1.5], ["A4", 0.5], ["G4", 1], ["E4", 3],
  ["A4", 2], ["A4", 1], ["C5", 1.5], ["B4", 0.5], ["A4", 1],
  ["G4", 1.5], ["A4", 0.5], ["G4", 1], ["E4", 3],
  ["D5", 2], ["D5", 1], ["F5", 1.5], ["D5", 0.5], ["B4", 1],
  ["C5", 3], ["E5", 3],
  ["C5", 1.5], ["G4", 0.5], ["E4", 1], ["G4", 1.5], ["F4", 0.5], ["D4", 1],
  ["C4", 4],
];

const HARMONY = [
  ["C4", 6], ["C4", 6],
  ["G3", 6], ["C4", 6],
  ["F3", 6], ["C4", 6],
  ["F3", 6], ["C4", 6],
  ["G3", 6], ["C4", 6],
  ["G3", 6], ["C4", 4],
];

const BEAT = 0.42;
const musicBtn = document.getElementById("music-btn");
const musicLabel = musicBtn.querySelector(".music-label");
const musicHint = document.getElementById("music-hint");

let audioCtx = null;
let masterGain = null;
let playing = false;
let loopTimer = 0;
let voices = [];
let waitingForTap = false;

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.16;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

function playTone(freq, start, duration, type, volume) {
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + duration + 0.02);
  voices.push(osc);
}

function scheduleSong(startAt) {
  let t = startAt;
  CAROL.forEach(([name, beats]) => {
    const duration = beats * BEAT;
    playTone(NOTE[name], t, duration * 0.92, "triangle", 0.55);
    playTone(NOTE[name] * 2, t, duration * 0.55, "sine", 0.12);
    t += duration;
  });

  let h = startAt;
  HARMONY.forEach(([name, beats]) => {
    const duration = beats * BEAT;
    playTone(NOTE[name], h, duration * 0.95, "sine", 0.18);
    h += duration;
  });

  return t - startAt;
}

function stopVoices() {
  voices.forEach((osc) => {
    try {
      osc.stop();
    } catch (error) {
      // The note may already have ended.
    }
  });
  voices = [];
}

function setPlayingState(isPlaying) {
  playing = isPlaying;
  musicBtn.setAttribute("aria-pressed", String(isPlaying));
  musicBtn.setAttribute("aria-label", isPlaying ? "Pausar música navideña" : "Tocar música navideña");
  musicLabel.textContent = isPlaying ? "Pausar música" : "Tocar música";
}

function setHintVisible(visible) {
  musicHint.hidden = !visible;
}

async function startMusic() {
  const ctx = ensureAudio();
  if (ctx.state === "suspended") {
    await ctx.resume();
  }
  if (ctx.state !== "running") {
    throw new Error("audio-blocked");
  }
  window.clearTimeout(loopTimer);
  stopVoices();
  const length = scheduleSong(ctx.currentTime + 0.05);
  setPlayingState(true);
  waitingForTap = false;
  setHintVisible(false);
  loopTimer = window.setTimeout(() => {
    if (playing) {
      startMusic().catch(() => {});
    }
  }, (length + 0.8) * 1000);
}

function pauseMusic() {
  window.clearTimeout(loopTimer);
  stopVoices();
  setPlayingState(false);
}

async function tryAutoplay() {
  try {
    await startMusic();
  } catch (error) {
    pauseMusic();
    waitingForTap = true;
    setHintVisible(true);
  }
}

function unlockMusic(event) {
  if (!waitingForTap || playing) {
    return;
  }
  if (event.target.closest("#music-btn")) {
    return;
  }
  startMusic().catch(() => {
    waitingForTap = true;
    setHintVisible(true);
  });
}

musicBtn.addEventListener("click", () => {
  if (playing) {
    pauseMusic();
  } else {
    startMusic().catch(() => {
      waitingForTap = true;
      setHintVisible(true);
    });
  }
});

["pointerdown", "touchstart", "keydown"].forEach((eventName) => {
  document.addEventListener(eventName, unlockMusic, { passive: true });
});

window.addEventListener("load", () => {
  tryAutoplay();
});
