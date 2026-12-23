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
