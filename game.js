const arena = document.getElementById("arena");
const target = document.getElementById("target");
const scoreText = document.getElementById("score");
const bestText = document.getElementById("best");
const speed = document.getElementById("speed");
const startButton = document.getElementById("start");

let score = 0;
let best = Number(localStorage.getItem("taprushBest")) || 0;
let gameRunning = false;
let moveTimer;

bestText.textContent = best;

function moveTarget() {
  const maxX = arena.clientWidth - target.offsetWidth;
  const maxY = arena.clientHeight - target.offsetHeight;

  const x = Math.random() * maxX;
  const y = Math.random() * maxY;

  target.style.left = x + "px";
  target.style.top = y + "px";
}

function startGame() {
  score = 0;
  scoreText.textContent = score;
  gameRunning = true;

  target.style.display = "block";

  clearInterval(moveTimer);

  let delay = 1000;

  if (speed.value === "slow") {
    delay = 1600;
  } else if (speed.value === "fast") {
    delay = 450;
  }

  moveTarget();
  moveTimer = setInterval(moveTarget, delay);
}

target.addEventListener("click", function() {
  if (!gameRunning) return;

  score++;
  scoreText.textContent = score;

  if (score > best) {
    best = score;
    bestText.textContent = best;
    localStorage.setItem("taprushBest", best);
  }

  moveTarget();
});

arena.addEventListener("click", function(event) {
  if (event.target !== target && gameRunning) {
    document.body.style.backgroundColor = "#512b42";

    setTimeout(function() {
      document.body.style.backgroundColor = "";
    }, 200);
  }
});

startButton.addEventListener("click", startGame);
