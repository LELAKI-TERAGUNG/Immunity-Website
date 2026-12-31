// A single player prevents two explanations from playing at once.
const player = document.getElementById("player");
const statusText = document.getElementById("status");
const controls = document.querySelectorAll("[data-track]");
const names = { 1: "First", 2: "Second", 3: "Third" };
let active = "1";

function updateAudioState() {
  const playing = !player.paused && !player.ended;
  controls.forEach(button => {
    button.setAttribute("aria-pressed", String(playing && button.dataset.track === active));
  });
  const state = player.error ? "Unable to play" :
    player.ended ? "Finished" : playing ? "Playing" : "Paused";
  statusText.textContent = state + " — " + names[active] + " line of defence";
}

controls.forEach(button => {
  button.addEventListener("click", () => {
    const track = button.dataset.track;
    if (track === active && !player.paused) {
      player.pause();
      return;
    }
    if (track !== active) {
      player.pause();
      active = track;
      player.src = "assets/sound" + track + ".mp3";
      player.setAttribute("aria-label", names[track] + " line of defence");
    }
    if (player.ended) player.currentTime = 0;
    player.play().catch(error => {
      if (error.name !== "AbortError" && active === track) {
        statusText.textContent = "Audio could not start. Try the player’s play button.";
      }
    });
  });
});

["play", "pause", "ended", "error"].forEach(event => {
  player.addEventListener(event, updateAudioState);
});
window.addEventListener("pagehide", () => player.pause());

// Enlarge the image and keep the clickable columns attached while scrolling.
const zoom = document.getElementById("zoom");
const diagram = document.getElementById("diagram");
zoom.addEventListener("click", () => {
  const enlarged = diagram.classList.toggle("enlarged");
  zoom.setAttribute("aria-pressed", String(enlarged));
  zoom.textContent = enlarged ? "Fit image" : "Enlarge image";
  diagram.scrollLeft = 0;
});
