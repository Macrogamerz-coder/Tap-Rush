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
let moveTimer = null;
let timeLeft = 30;
let gameClock = null;
let birdUrl = null;

bestText.textContent = best;

// Sound helper
function playSound(file) {
  if (!file) return;

  const audio = new Audio(file);
  audio.play().catch(() => {});
}

let birdAudioUrl = null;
let missAudioUrl = null;
let laserAudioUrl = null;

// Screen navigation
function showScreen(screen) {
  document.querySelectorAll(".screen").forEach(s => {
    s.classList.remove("active");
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

  const img = document.createElement("img");
  img.src = birdUrl;
  img.alt = "Selected bird";

  birdPreview.appendChild(img);
  birdTarget.innerHTML = "";
  birdTarget.appendChild(img.cloneNode());
});

// Sound selection
birdSound.addEventListener("change", () => {
  const file = birdSound.files[0];
  if (file) {
    if (birdAudioUrl) URL.revokeObjectURL(birdAudioUrl);
    birdAudioUrl = URL.createObjectURL(file);
  }
});

missSound.addEventListener("change", () => {
  const file = missSound.files[0];
  if (file) {
    if (missAudioUrl) URL.revokeObjectURL(missAudioUrl);
    missAudioUrl = URL.createObjectURL(file);
  }
});

laserSound.addEventListener("change", () => {
  const file = laserSound.files[0];
  if (file) {
    if (laserAudioUrl) URL.revokeObjectURL(laserAudioUrl);
    laserAudioUrl = URL.createObjectURL(file);
  }
});

// Bird movement
function moveBird() {
  if (!running || paused) return;

  const maxX = Math.max(0, arena.clientWidth - birdTarget.offsetWidth);
  const maxY = Math.max(0, arena.clientHeight - 120);

  birdTarget.style.left = Math.random() * maxX + "px";
  birdTarget.style.top = Math.random() * maxY + "px";
}

function getDelay() {
  if (gameSpeed.value === "slow") return 1600;
  if (gameSpeed.value === "fast") return 500;
  return 1000;
}

// Start game
function startGame() {
  clearInterval(moveTimer);
  clearInterval(gameClock);

  score = 0;
  timeLeft = 30;
  running = true;
  paused = false;

  scoreText.textContent = score;
  pauseBtn.textContent = "PAUSE";

  birdTarget.style.display = "block";
  aimLine.style.display = "none";

  showScreen(gameScreen);
  moveBird();

  moveTimer = setInterval(moveBird, getDelay());

  gameClock = setInterval(() => {
    if (!running || paused) return;

    timeLeft--;

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

startGameBtn.addEventListener("click", startGame);

// Aim and fire
let pointerStart = null;

function pointPosition(event) {
  const rect = arena.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

arena.addEventListener("pointerdown", event => {
  if (!running || paused) return;
  if (event.target === birdTarget) return;

  pointerStart = pointPosition(event);

  const launcherX = arena.clientWidth / 2;
  const launcherY = arena.clientHeight - 35;

  const dx = pointerStart.x - launcherX;
  const dy = pointerStart.y - launcherY;

  const angle = Math.atan2(dy, dx) * 180 / Math.PI;

  launcher.style.transform =
    `translateX(-50%) rotate(${angle + 90}deg)`;

  aimLine.style.left = launcherX + "px";
  aimLine.style.top = launcherY + "px";
  aimLine.style.width = Math.hypot(dx, dy) + "px";
  aimLine.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
  aimLine.style.display = "block";
});

arena.addEventListener("pointerup", event => {
  if (!running || paused || !pointerStart) return;

  const end = pointPosition(event);
  pointerStart = null;

  aimLine.style.display = "none";
  playSound(laserAudioUrl);

  // Hit detection: fire only counts if the aim ends on the bird.
  const birdRect = birdTarget.getBoundingClientRect();
  const rect = arena.getBoundingClientRect();

  const bx = birdRect.left - rect.left + birdRect.width / 2;
  const by = birdRect.top - rect.top + birdRect.height / 2;

  const distance = Math.hypot(end.x - bx, end.y - by);

  if (distance < Math.max(birdRect.width, birdRect.height) / 2 + 18) {
    hitBird();
  } else {
    playSound(missAudioUrl);
  }
});

function hitBird() {
  if (!running || paused) return;

  score++;
  scoreText.textContent = score;
  playSound(birdAudioUrl);

  if (score > best) {
    best = score;
    bestText.textContent = best;
    localStorage.setItem("taprushBest", best);
  }

  birdTarget.style.display = "none";

  setTimeout(() => {
    if (running && !paused) {
      birdTarget.style.display = "block";
      moveBird();
    }
  }, 800);
}

// Pause
pauseBtn.addEventListener("click", () => {
  if (!running) return;

  paused = !paused;
  pauseBtn.textContent = paused ? "RESUME" : "PAUSE";

  if (paused) {
    aimLine.style.display = "none";
  }
});

// End game
function endGame() {
  running = false;
  paused = false;

  clearInterval(moveTimer);
  clearInterval(gameClock);

  birdTarget.style.display = "none";
  finalScore.textContent = score;

  showScreen(gameOverScreen);
}

function stopGame() {
  running = false;
  paused = false;

  clearInterval(moveTimer);
  clearInterval(gameClock);

  aimLine.style.display = "none";
  birdTarget.style.display = "block";
}

exitGameBtn.addEventListener("click", () => {
  stopGame();
  showScreen(homeScreen);
});

restartBtn.addEventListener("click", startGame);

gameOverHomeBtn.addEventListener("click", () => {
  stopGame();
  showScreen(homeScreen);
});

// Initial state
showScreen(homeScreen);
birdTarget.style.display = "block";
    
