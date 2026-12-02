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
let birdUrl = null;

let birdAudioUrl = null;
let missAudioUrl = null;
let laserAudioUrl = null;

let animationFrame = null;
let lastFrameTime = 0;
let birdX = 0;
let birdDirection = 1;
let birdSpeed = 180;

let pointerActive = false;
let pointerId = null;
let pointerPosition = null;

bestText.textContent = best;

// Sound helper
function playSound(file) {
  if (!file) return;

  const audio = new Audio(file);
  audio.play().catch(() => {});
}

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

// Bird speed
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

  const delta = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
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
  cancelAnimationFrame(animationFrame);

  score = 0;
  timeLeft = 30;

  running = true;
  paused = false;

  scoreText.textContent = score;
  pauseBtn.textContent = "PAUSE";

  birdSpeed = getBirdSpeed();

  birdX = 0;
  birdDirection = 1;

  birdTarget.style.display = "block";
  birdTarget.style.left = "0px";
  birdTarget.style.top = "40px";

  launcher.style.left = "50%";
  launcher.style.transform = "translateX(-50%)";

  aimLine.style.display = "none";

  pointerActive = false;
  pointerPosition = null;

  showScreen(gameScreen);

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

// Pointer position
function pointPosition(event) {
  const rect = arena.getBoundingClientRect();

  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

// Update cannon and laser beam
function updateAim(position) {
  const cannonWidth = launcher.offsetWidth || 60;

  const minX = cannonWidth / 2;
  const maxX = arena.clientWidth - cannonWidth / 2;

  const cannonX = Math.max(
    minX,
    Math.min(position.x, maxX)
  );

  const cannonY = arena.clientHeight -
    (launcher.offsetHeight / 2 || 35);

  // Smooth cannon horizontal movement
  launcher.style.left = cannonX + "px";

  const dx = position.x - cannonX;
  const dy = position.y - cannonY;

  const angle = Math.atan2(dy, dx);

  // Rotate existing laser cannon
  launcher.style.transform =
    `translateX(-50%) rotate(${angle + Math.PI / 2}rad)`;

  // Laser beam follows finger
  aimLine.style.left = cannonX + "px";
  aimLine.style.top = cannonY + "px";

  aimLine.style.width = Math.hypot(dx, dy) + "px";

  aimLine.style.transform = `rotate(${angle}rad)`;
  aimLine.style.display = "block";

  pointerPosition = position;
}

// Finger down
arena.addEventListener("pointerdown", event => {
  if (!running || paused) return;

  if (event.target === birdTarget ||
      birdTarget.contains(event.target)) {
    return;
  }

  pointerActive = true;
  pointerId = event.pointerId;

  arena.setPointerCapture(event.pointerId);

  updateAim(pointPosition(event));
});

// Finger movement
arena.addEventListener("pointermove", event => {
  if (!pointerActive || event.pointerId !== pointerId) return;
  if (!running || paused) return;

  updateAim(pointPosition(event));
});

// Fire laser
function fireLaser(position) {
  if (!running || paused) return;

  playSound(laserAudioUrl);

  const birdRect = birdTarget.getBoundingClientRect();
  const arenaRect = arena.getBoundingClientRect();

  const bx = birdRect.left - arenaRect.left +
    birdRect.width / 2;

  const by = birdRect.top - arenaRect.top +
    birdRect.height / 2;

  const distance = Math.hypot(
    position.x - bx,
    position.y - by
  );

  if (
    birdTarget.style.display !== "none" &&
    distance < Math.max(
      birdRect.width,
      birdRect.height
    ) / 2 + 25
  ) {
    hitBird();
  } else {
    playSound(missAudioUrl);
  }
}

// Finger release
function finishAim(event) {
  if (!pointerActive || event.pointerId !== pointerId) return;

  const end = pointPosition(event);

  pointerActive = false;
  pointerId = null;

  aimLine.style.display = "none";

  if (running && !paused) {
    fireLaser(end);
  }
}

arena.addEventListener("pointerup", finishAim);

arena.addEventListener("pointercancel", () => {
  pointerActive = false;
  pointerId = null;
  aimLine.style.display = "none";
});

// Bird hit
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
      birdX = Math.random() * Math.max(
        0,
        arena.clientWidth - birdTarget.offsetWidth
      );

      birdTarget.style.left = birdX + "px";
      birdTarget.style.display = "block";
    }
  }, 800);
}

// Pause
pauseBtn.addEventListener("click", () => {
  if (!running) return;

  paused = !paused;

  pauseBtn.textContent = paused ? "RESUME" : "PAUSE";

  if (paused) {
    cancelAnimationFrame(animationFrame);

    pointerActive = false;
    pointerId = null;

    aimLine.style.display = "none";
  } else {
    startBirdMovement();
  }
});

// End game
function endGame() {
  running = false;
  paused = false;

  clearInterval(gameClock);
  cancelAnimationFrame(animationFrame);

  aimLine.style.display = "none";
  birdTarget.style.display = "none";

  finalScore.textContent = score;

  showScreen(gameOverScreen);
}

// Stop game
function stopGame() {
  running = false;
  paused = false;

  clearInterval(gameClock);
  cancelAnimationFrame(animationFrame);

  pointerActive = false;
  pointerId = null;

  aimLine.style.display = "none";
  birdTarget.style.display = "none";
}

// Exit game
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

// Initial state
showScreen(homeScreen);
birdTarget.style.display = "none";
