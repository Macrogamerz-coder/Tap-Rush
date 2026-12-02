"use strict";

const $ = (id) => document.getElementById(id);

// Screens
const homeScreen = $("homeScreen");
const settingsScreen = $("settingsScreen");
const gameScreen = $("gameScreen");
const gameOverScreen = $("gameOverScreen");

// Buttons
const startGameBtn = $("startGameBtn");
const settingsBtn = $("settingsBtn");
const backHomeBtn = $("backHomeBtn");
const pauseBtn = $("pauseBtn");
const exitGameBtn = $("exitGameBtn");
const restartBtn = $("restartBtn");
const gameOverHomeBtn = $("gameOverHomeBtn");

// Game elements
const arena = $("arena");
const birdTarget = $("birdTarget");
const launcher = $("launcher");
const aimLine = $("aimLine");
const scoreText = $("score");
const bestText = $("best");
const finalScore = $("finalScore");

// Settings
const birdImage = $("birdImage");
const birdSound = $("birdSound");
const missSound = $("missSound");
const laserSound = $("laserSound");
const birdPreview = $("birdPreview");
const gameSpeed = $("gameSpeed");

// Game state
let score = 0;
let best = Number(localStorage.getItem("taprushBest")) || 0;

let running = false;
let paused = false;

let timeLeft = 30;
let gameClock = null;
let animationFrame = null;
let respawnTimer = null;

let birdX = 0;
let birdDirection = 1;
let birdSpeed = 180;
let lastFrameTime = 0;

let pointerActive = false;
let pointerId = null;

let birdUrl = null;
let birdAudioUrl = null;
let missAudioUrl = null;
let laserAudioUrl = null;

bestText.textContent = best;

// Hide the old line and replace the rocket
launcher.textContent = "✨";
launcher.style.position = "absolute";
launcher.style.bottom = "auto";
launcher.style.pointerEvents = "none";
launcher.style.zIndex = "5";

aimLine.style.display = "none";

// Sound helper
function playSound(file) {
  if (!file) return;

  const audio = new Audio(file);
  audio.play().catch(() => {});
}

// Screen navigation
function showScreen(screen) {
  document.querySelectorAll(".screen").forEach(item => {
    item.classList.remove("active");
  });

  screen.classList.add("active");
}

settingsBtn.addEventListener("click", () => {
  showScreen(settingsScreen);
});

backHomeBtn.addEventListener("click", () => {
  showScreen(homeScreen);
});

// Bird image selection
birdImage.addEventListener("change", () => {
  const file = birdImage.files[0];
  if (!file) return;

  if (birdUrl) URL.revokeObjectURL(birdUrl);

  birdUrl = URL.createObjectURL(file);

  birdPreview.innerHTML = "";

  const previewImg = document.createElement("img");
  previewImg.src = birdUrl;
  previewImg.alt = "Selected bird";

  birdPreview.appendChild(previewImg);

  const gameImg = document.createElement("img");
  gameImg.src = birdUrl;
  gameImg.alt = "Bird";

  birdTarget.innerHTML = "";
  birdTarget.appendChild(gameImg);
});

// Sound settings
birdSound.addEventListener("change", () => {
  const file = birdSound.files[0];
  if (!file) return;

  if (birdAudioUrl) URL.revokeObjectURL(birdAudioUrl);
  birdAudioUrl = URL.createObjectURL(file);
});

missSound.addEventListener("change", () => {
  const file = missSound.files[0];
  if (!file) return;

  if (missAudioUrl) URL.revokeObjectURL(missAudioUrl);
  missAudioUrl = URL.createObjectURL(file);
});

laserSound.addEventListener("change", () => {
  const file = laserSound.files[0];
  if (!file) return;

  if (laserAudioUrl) URL.revokeObjectURL(laserAudioUrl);
  laserAudioUrl = URL.createObjectURL(file);
});

// Game speed
function getBirdSpeed() {
  if (gameSpeed.value === "slow") return 100;
  if (gameSpeed.value === "fast") return 280;
  return 180;
}

// Smooth bird movement
function animateBird(timestamp) {
  if (!running || paused) {
    animationFrame = null;
    return;
  }

  if (!lastFrameTime) lastFrameTime = timestamp;

  const delta = Math.min(
    (timestamp - lastFrameTime) / 1000,
    0.05
  );

  lastFrameTime = timestamp;

  const maxX = Math.max(
    0,
    arena.clientWidth - birdTarget.offsetWidth
  );

  birdX += birdDirection * birdSpeed * delta;

  if (birdX >= maxX) {
    birdX = maxX;
    birdDirection = -1;
  }

  if (birdX <= 0) {
    birdX = 0;
    birdDirection = 1;
  }

  birdTarget.style.left = birdX + "px";

  animationFrame = requestAnimationFrame(animateBird);
}

function startBirdMovement() {
  cancelAnimationFrame(animationFrame);

  lastFrameTime = 0;
  animationFrame = requestAnimationFrame(animateBird);
}

// Start game
function startGame() {
  clearInterval(gameClock);
  clearTimeout(respawnTimer);
  cancelAnimationFrame(animationFrame);

  score = 0;
  timeLeft = 30;

  running = true;
  paused = false;

  scoreText.textContent = "0";
  pauseBtn.textContent = "PAUSE";

  birdSpeed = getBirdSpeed();
  birdX = 0;
  birdDirection = 1;

  pointerActive = false;
  pointerId = null;

  showScreen(gameScreen);

  birdTarget.style.display = "block";
  birdTarget.style.left = "0px";
  birdTarget.style.top = "40px";

  launcher.textContent = "✨";
  launcher.style.left = "50%";
  launcher.style.top = "auto";
  launcher.style.bottom = "10px";
  launcher.style.transform = "translate(-50%, 0)";

  aimLine.style.display = "none";

  startBirdMovement();

  gameClock = setInterval(() => {
    if (!running || paused) return;

    timeLeft--;

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

startGameBtn.addEventListener("click", startGame);

// Convert screen position to arena position
function pointPosition(event) {
  const rect = arena.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

// Move the glowing pointer with the finger
function moveLightPointer(position) {
  const halfWidth = (launcher.offsetWidth || 40) / 2;
  const halfHeight = (launcher.offsetHeight || 40) / 2;

  const x = Math.max(
    halfWidth,
    Math.min(position.x, arena.clientWidth - halfWidth)
  );

  const y = Math.max(
    halfHeight,
    Math.min(position.y, arena.clientHeight - halfHeight)
  );

  launcher.style.left = x + "px";
  launcher.style.top = y + "px";
  launcher.style.bottom = "auto";
  launcher.style.transform = "translate(-50%, -50%)";
}

// Finger down
arena.addEventListener("pointerdown", event => {
  if (!running || paused) return;

  event.preventDefault();

  // Tapping the bird earns a point
  if (
    event.target === birdTarget ||
    birdTarget.contains(event.target)
  ) {
    hitBird();
    return;
  }

  pointerActive = true;
  pointerId = event.pointerId;

  arena.setPointerCapture(event.pointerId);

  moveLightPointer(pointPosition(event));
});

// Finger movement
arena.addEventListener("pointermove", event => {
  if (!pointerActive || event.pointerId !== pointerId) return;
  if (!running || paused) return;

  event.preventDefault();

  moveLightPointer(pointPosition(event));
});

// Finger release
arena.addEventListener("pointerup", event => {
  if (!pointerActive || event.pointerId !== pointerId) return;

  pointerActive = false;
  pointerId = null;
});

// Cancel pointer
arena.addEventListener("pointercancel", () => {
  pointerActive = false;
  pointerId = null;
});

// Bird hit
function hitBird() {
  if (!running || paused) return;
  if (birdTarget.style.display === "none") return;

  score++;
  scoreText.textContent = score;

  playSound(birdAudioUrl);

  if (score > best) {
    best = score;
    bestText.textContent = best;

    localStorage.setItem("taprushBest", best);
  }

  // Hide bird briefly; do not teleport it
  birdTarget.style.display = "none";

  clearTimeout(respawnTimer);

  respawnTimer = setTimeout(() => {
    if (running && !paused) {
      birdTarget.style.display = "block";
    }
  }, 700);
}

// Pause and resume
pauseBtn.addEventListener("click", () => {
  if (!running) return;

  paused = !paused;

  pauseBtn.textContent = paused ? "RESUME" : "PAUSE";

  if (paused) {
    cancelAnimationFrame(animationFrame);

    pointerActive = false;
    pointerId = null;
  } else {
    startBirdMovement();
  }
});

// End game
function endGame() {
  running = false;
  paused = false;

  clearInterval(gameClock);
  clearTimeout(respawnTimer);
  cancelAnimationFrame(animationFrame);

  pointerActive = false;
  pointerId = null;

  birdTarget.style.display = "none";

  finalScore.textContent = score;

  showScreen(gameOverScreen);
}

// Stop game
function stopGame() {
  running = false;
  paused = false;

  clearInterval(gameClock);
  clearTimeout(respawnTimer);
  cancelAnimationFrame(animationFrame);

  pointerActive = false;
  pointerId = null;

  birdTarget.style.display = "none";
}

// Home button
exitGameBtn.addEventListener("click", () => {
  stopGame();
  showScreen(homeScreen);
});

// Restart
restartBtn.addEventListener("click", startGame);

gameOverHomeBtn.addEventListener("click", () => {
  stopGame();
  showScreen(homeScreen);
});

// Initial screen
showScreen(homeScreen);
birdTarget.style.display = "none";
  
