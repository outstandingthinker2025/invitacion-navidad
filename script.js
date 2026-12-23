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
const openGate = document.getElementById("open-gate");
const openInvite = document.getElementById("open-invite");
const carolAudio = document.getElementById("carol-audio");

const likelyMobile = window.matchMedia("(pointer: coarse)").matches
  || /Android|iPhone|iPad|iPod|Mobile|WhatsApp/i.test(navigator.userAgent);

let playing = false;
let audioReady = false;
let pendingPlay = false;

function songSeconds() {
  return CAROL.reduce((total, [, beats]) => total + beats, 0) * BEAT + 0.6;
}

function playTone(ctx, dest, freq, start, duration, type, volume) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function scheduleSong(ctx, dest) {
  let t = 0.05;
  CAROL.forEach(([name, beats]) => {
    const duration = beats * BEAT;
    playTone(ctx, dest, NOTE[name], t, duration * 0.92, "triangle", 0.7);
    playTone(ctx, dest, NOTE[name] * 2, t, duration * 0.55, "sine", 0.16);
    t += duration;
  });

  let h = 0.05;
  HARMONY.forEach(([name, beats]) => {
    const duration = beats * BEAT;
    playTone(ctx, dest, NOTE[name], h, duration * 0.95, "sine", 0.22);
    h += duration;
  });
}

function bufferToWav(buffer) {
  const samples = buffer.getChannelData(0);
  const dataLength = samples.length * 2;
  const wav = new ArrayBuffer(44 + dataLength);
  const view = new DataView(wav);

  function writeString(offset, text) {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  }

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([wav], { type: "audio/wav" });
}

async function renderCarol() {
  const sampleRate = 22050;
  const frames = Math.ceil(songSeconds() * sampleRate);
  const offline = new OfflineAudioContext(1, frames, sampleRate);
  const master = offline.createGain();
  master.gain.value = 0.9;
  master.connect(offline.destination);
  scheduleSong(offline, master);
  const buffer = await offline.startRendering();
  return bufferToWav(buffer);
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
    carolAudio.volume = 1;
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
  const wav = await renderCarol();
  carolAudio.src = URL.createObjectURL(wav);
  carolAudio.loop = true;
  carolAudio.setAttribute("playsinline", "true");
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
