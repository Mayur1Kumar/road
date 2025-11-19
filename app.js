// ====== Elements ======
const scoreDisplay = document.querySelector(".score");
const highScore = document.querySelector(".highScore");
const startScreen = document.querySelector(".startScreen");
const gameArea = document.querySelector(".gameArea");
const ClickToStart = document.querySelector(".ClickToStart");
const mcToggle = document.getElementById("mcToggle");
const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const nitroContainer = document.getElementById("nitroBtnDiv");
const nitroDisplay = document.getElementById("nitroBox");
const nitroBalance = document.getElementById("nitroBalance");
const useNitroBtn = document.getElementById("useNitroBtn");


// ====== Sound Effect ======
const crashSound = new Audio("crash.mp3"); // put crash.mp3 in same folder
let soundEnabled = localStorage.getItem('roadRacerNitroSound') !== 'off';

function applySoundState() {
  crashSound.muted = !soundEnabled;
}

function setSoundEnabled(enabled) {
  soundEnabled = !!enabled;
  localStorage.setItem('roadRacerNitroSound', soundEnabled ? 'on' : 'off');
  applySoundState();
}

applySoundState();

window.roadRacerSound = {
  toggle: function() {
    setSoundEnabled(!soundEnabled);
    return soundEnabled;
  },
  isEnabled: function() {
    return soundEnabled;
  },
  set: setSoundEnabled
};

window.roadRacerHighScore = {
  reset: function() {
    try {
      player.highScore = 0;
      localStorage.removeItem('roadRacerNitroHighScore');
      updateHighScoreDisplay();
      console.log("Road Racer: High score reset");
    } catch (e) {
      console.log("Road Racer: Failed to reset high score", e);
    }
  }
};

// ====== State ======
const keys = { ArrowLeft: false, ArrowRight: false };
// Load high score from localStorage on initialization
const savedHighScore = localStorage.getItem('roadRacerNitroHighScore');
const player = {
  isStart: false,
  speed: 5,
  score: 0,
  x: 0,
  y: 0,
  highScore: savedHighScore ? parseInt(savedHighScore, 10) : 0,
  nitros: 0,
  nitroCheckpoints: [],
  resumeStack: [],
  returnedFromRewardedAd: false, // Track if player returned from rewarded ad
};
window._rrn_lastScore = 0;
window._rrn_pendingNavigation = null; // e.g. 'home' when we need to go home after midroll

function updateScoreDisplay(value) {
  if (scoreDisplay) {
    scoreDisplay.innerText = "Score: " + value;
  }
}

function updateHighScoreDisplay(value) {
  if (!highScore) return;
  const displayValue = (typeof value === "number" && !Number.isNaN(value)) ? value : (player.highScore || 0);
  highScore.innerText = "High Score: " + displayValue;
  highScore.style.visibility = displayValue > 0 ? "visible" : "hidden";
}

function updateNitroBalanceDisplay() {
  if (nitroBalance) {
    nitroBalance.innerText = player.nitros;
  }
  if (!nitroDisplay) return;
  if (player.nitros > 0) {
    nitroDisplay.classList.remove("hide");
  } else {
    nitroDisplay.classList.add("hide");
  }
}

function updateNitroOptions() {
  updateNitroBalanceDisplay();
  if (useNitroBtn) {
    if (player.nitros > 0) {
      useNitroBtn.classList.remove("hide");
      useNitroBtn.disabled = false;
    } else {
      useNitroBtn.classList.add("hide");
      useNitroBtn.disabled = true;
    }
  }
  if (nitroContainer && !player.isStart && player.nitros > 0) {
    nitroContainer.classList.remove("hide");
  } else if (nitroContainer) {
    nitroContainer.classList.add("hide");
  }
}

function hideStartScreenOptions() {
  if (nitroContainer) {
    nitroContainer.classList.add("hide");
  }
  if (useNitroBtn) {
    useNitroBtn.disabled = false;
  }
}
updateHighScoreDisplay();
if (player.nitros === 0) {
  if (nitroContainer) nitroContainer.classList.add("hide");
  if (useNitroBtn) useNitroBtn.classList.add("hide");
  nitroDisplay.classList.add("hide");
} else {
  updateNitroBalanceDisplay();
}
scoreDisplay.classList.add("hide");
hideStartScreenOptions();

// ====== Input ======
ClickToStart.addEventListener("click", Start);

if (mcToggle) {
  mcToggle.addEventListener("click", () => {
    if (!player.isStart) {
      Start();
      mcToggle.textContent = "STOP";
    } else {
      pauseGame();
      mcToggle.textContent = "START";
    }
  });
}

// ====== Keyboard Controls ======
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    keys[e.key] = true;
  }
});

document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    keys[e.key] = false;
  }
});

// ====== Touch & Mouse Controls ======
leftBtn.addEventListener("touchstart", (e) => {
  e.preventDefault();
  keys.ArrowLeft = true;
});
leftBtn.addEventListener("touchend", (e) => {
  e.preventDefault();
  keys.ArrowLeft = false;
});
leftBtn.addEventListener("mousedown", () => {
  keys.ArrowLeft = true;
});
leftBtn.addEventListener("mouseup", () => {
  keys.ArrowLeft = false;
});
leftBtn.addEventListener("mouseleave", () => {
  keys.ArrowLeft = false;
});

rightBtn.addEventListener("touchstart", (e) => {
  e.preventDefault();
  keys.ArrowRight = true;
});
rightBtn.addEventListener("touchend", (e) => {
  e.preventDefault();
  keys.ArrowRight = false;
});
rightBtn.addEventListener("mousedown", () => {
  keys.ArrowRight = true;
});
rightBtn.addEventListener("mouseup", () => {
  keys.ArrowRight = false;
});
rightBtn.addEventListener("mouseleave", () => {
  keys.ArrowRight = false;
});

// ====== Game Logic ======
function Start(score = 0, nitros = 0) {
  console.log("Road Racer: Game Started");
  const resumeScore = Number(score) || 0;
  const resumeNitros = Math.max(Number(nitros) || 0, 0);
  const isResume = resumeScore > 0;
  if (!Array.isArray(player.nitroCheckpoints)) {
    player.nitroCheckpoints = [];
  }
  if (!Array.isArray(player.resumeStack)) {
    player.resumeStack = [];
  }
  if (resumeScore === 0 && resumeNitros === 0) {
    player.nitroCheckpoints.length = 0; // fresh run, clear old checkpoints
    player.resumeStack.length = 0;
  }
  hideStartScreenOptions();
  gameArea.innerHTML = "";
  startScreen.classList.add("hide");
  // Hide game over popup if visible
  const gameOverPopup = document.getElementById("gameOverPopup");
  if (gameOverPopup) {
    gameOverPopup.style.display = "none";
  }
  scoreDisplay.classList.remove("hide");
  player.isStart = true;
  player.score = resumeScore;
  player.speed = 5;
  player.nitros = resumeNitros;
  if (!isResume) {
    player.highScore = savedHighScore ? parseInt(savedHighScore, 10) : (player.highScore || 0);
  } else if (Number.isFinite(resumeScore)) {
    player.highScore = Math.max(player.highScore, resumeScore);
  }
  if (player.nitroCheckpoints.length > player.nitros) {
    player.nitroCheckpoints.splice(player.nitros);
  }
  if (player.nitroCheckpoints.length < player.nitros) {
    while (player.nitroCheckpoints.length < player.nitros) {
      player.nitroCheckpoints.push(player.score);
    }
  }
  updateScoreDisplay(player.score);
  updateHighScoreDisplay();
  updateNitroBalanceDisplay();
  window._rrn_lastScore = player.score;

  // Cache ads at game start (mid-roll + rewarded) - direct call like Space Battle/Pacman
  // Reset the returnedFromRewardedAd flag when starting a new game
  if (resumeScore === 0 && resumeNitros === 0) {
    player.returnedFromRewardedAd = false;
  }
  try {
    gameCacheAd();
    console.log("Road Racer Nitro: Ads caching at game start (mid-roll + rewarded)");
  } catch(e) { console.log(e); }


  // Road lines
  for (let i = 0; i < 5; i++) {
    let line = document.createElement("div");
    line.className = "roadLines";
    line.y = i * 140;
    line.style.top = line.y + "px";
    gameArea.appendChild(line);
  }

  // Opponents
  const gameWidth = gameArea.offsetWidth;
  const carWidth = 80;
  for (let i = 0; i < 3; i++) {
    let opp = document.createElement("div");
    opp.className = "Opponents";
    opp.y = i * -300;
    opp.style.top = opp.y + "px";
    opp.style.left =
      Math.floor(Math.random() * (gameWidth - carWidth - 10)) + "px";
    gameArea.appendChild(opp);
  }

  // Player car
  let car = document.createElement("div");
  car.className = "car";
  gameArea.appendChild(car);
  player.x = car.offsetLeft;
  player.y = car.offsetTop;

  window.requestAnimationFrame(Play);
}

function Play() {
  if (!player.isStart) return;

  const car = document.querySelector(".car");
  const road = gameArea.getBoundingClientRect();

  // Move left/right
  if (keys.ArrowLeft && player.x > 0) player.x -= player.speed;
  if (keys.ArrowRight && player.x < road.width - 80) player.x += player.speed;
  car.style.left = player.x + "px";

  // Move game elements and check collisions BEFORE incrementing score
  moveLines();
  moveOpponents(car);  // This can call endGame() if collision
  moveNitro(car);

  // Randomly spawn nitro every ~10 seconds (only if none exists)
  if (Math.random() < 0.002 && !document.querySelector(".nitro")) {
    const nitro = document.createElement("div");
    nitro.className = "nitro";
    nitro.y = -100;
    nitro.style.top = nitro.y + "px";
    nitro.style.left =
      Math.floor(Math.random() * (gameArea.offsetWidth - 60)) + "px";
    gameArea.appendChild(nitro);
  }

  // Only increment score if game is still running (not ended by collision)
  // This prevents score increment after endGame() is called
  if (player.isStart) {
    player.score++;
    player.speed = Math.min(player.speed + 0.005, 10);
    scoreDisplay.innerText = "Score: " + player.score;
    window._rrn_lastScore = player.score;
  }

  window.requestAnimationFrame(Play);
}

function moveLines() {
  const lines = document.querySelectorAll(".roadLines");
  lines.forEach((line) => {
    line.y += player.speed;
    if (line.y >= 700) line.y -= 700;
    line.style.top = line.y + "px";
  });
}

function moveOpponents(car) {
  const opps = document.querySelectorAll(".Opponents");
  const gameWidth = gameArea.offsetWidth;
  const carWidth = 80;

  opps.forEach((o) => {
    o.y += player.speed;
    if (o.y >= 750) {
      o.y = -200;
      o.style.left =
        Math.floor(Math.random() * (gameWidth - carWidth - 1)) + "px";
    }
    o.style.top = o.y + "px";

    if (isCollide(car, o)) {
      crashSound.currentTime = 0;
      crashSound.play();
      endGame();
    }
  });
}
function moveNitro(car) {
  let nitro = document.querySelector(".nitro");
  const gameWidth = gameArea.offsetWidth;

  if (!nitro) return;

  nitro.y += player.speed;
  if (nitro.y >= 750) {
    nitro.remove();
  } else {
    nitro.style.top = nitro.y + "px";
  }

  // Collision detection
  if (isCollide(car, nitro)) {
    nitro.remove();
    player.nitros = (player.nitros || 0) + 1;
    if (!Array.isArray(player.nitroCheckpoints)) {
      player.nitroCheckpoints = [];
    }
    player.nitroCheckpoints.push(player.score);
    updateNitroBalanceDisplay();
    console.log(`Nitro collected! Total: ${player.nitros}`);
  }
}

function isCollide(a, b) {
  const aRect = a.getBoundingClientRect();
  const bRect = b.getBoundingClientRect();
  return !(
    aRect.top > bRect.bottom - 10 ||
    aRect.bottom < bRect.top + 10 ||
    aRect.left > bRect.right - 10 ||
    aRect.right < bRect.left + 10
  );
}

function endGame() {
  if (!player.isStart) return;
  player.isStart = false; // Stop game immediately to prevent score increment
  const finalScore = player.score; // Capture score before any further changes
  window._rrn_lastScore = finalScore;
  if (!Array.isArray(player.resumeStack)) {
    player.resumeStack = [];
  }
  player.resumeStack.push(finalScore);
  updateScoreDisplay(finalScore);
  
  console.log("Road Racer: Game Over - Final Score:", finalScore, "Current High Score:", player.highScore);

  // Update high score - ensure exact match with finalScore
  // Convert to numbers to avoid string comparison issues
  const finalScoreNum = Number(finalScore);
  const currentHighScoreNum = Number(player.highScore);
  
  console.log("Road Racer: Comparing finalScore", finalScoreNum, "(type:", typeof finalScoreNum, ") with highScore", currentHighScoreNum, "(type:", typeof currentHighScoreNum, ")");
  
  if (finalScoreNum > currentHighScoreNum) {
    player.highScore = finalScoreNum;
    localStorage.setItem('roadRacerNitroHighScore', finalScoreNum.toString());
    console.log("Road Racer: High Score UPDATED from", currentHighScoreNum, "to", finalScoreNum);
  } else {
    // Display current high score even if not updated
    console.log("Road Racer: High Score NOT updated - finalScore", finalScoreNum, "<= highScore", currentHighScoreNum);
  }
  updateHighScoreDisplay();
  
  // Also update score display to show final score
  updateScoreDisplay(finalScoreNum);

  updateNitroOptions();

  // Hide startScreen
  startScreen.classList.add("hide");
  
  // Check ad availability
  const rewardedReady = typeof window !== "undefined" && window.isRVReady;
  const midRollReady = typeof window !== "undefined" && window.isAdReady;
  
  // If player returned from rewarded ad, show midroll immediately with post score, then game over
  if (player.returnedFromRewardedAd) {
    player.returnedFromRewardedAd = false; // Reset flag
    try {
      postScore(finalScoreNum);
    } catch(e) { console.log(e); }
    
    if (midRollReady) {
      console.log("Road Racer Nitro: Player returned from rewarded ad, showing midroll ad");
      showAd();
    } else {
      console.log("Road Racer Nitro: Midroll ad not ready, showing game over directly");
      showGameOverPopup(finalScoreNum);
    }
    return;
  }
  
  // If rewarded ad is available, show popup with Yes/No options
  if (rewardedReady) {
    console.log("Road Racer Nitro: Rewarded ad available, showing popup");
    showRewardedVideoPopup(finalScoreNum);
  } else {
    // No rewarded ad available, show midroll ad directly with post score, then game over
    console.log("Road Racer Nitro: No rewarded ad available, showing midroll ad directly");
    try {
      postScore(finalScoreNum);
    } catch(e) { console.log(e); }
    
    if (midRollReady) {
      showAd();
    } else {
      // No midroll ad ready, show game over directly
      showGameOverPopup(finalScoreNum);
    }
  }
}

function showRewardedVideoPopup(finalScore) {
  const rewardedPopup = document.getElementById("rewardedVideoPopup");
  if (rewardedPopup) {
    rewardedPopup.style.display = "flex";
    // Store final score for later use
    window._rrn_pendingScore = finalScore;
  }
}

function showGameOverPopup(finalScore) {
  // Hide rewarded popup if visible
  const rewardedPopup = document.getElementById("rewardedVideoPopup");
  if (rewardedPopup) {
    rewardedPopup.style.display = "none";
  }
  
  const gameOverPopup = document.getElementById("gameOverPopup");
  const gameOverScore = document.getElementById("gameOverScore");
  const gameOverHighScore = document.getElementById("gameOverHighScore");
  const gameOverNitroBtnDiv = document.getElementById("gameOverNitroBtnDiv");
  const gameOverUseNitroBtn = document.getElementById("gameOverUseNitroBtn");
  
  if (gameOverPopup) {
    // Update score and high score in popup
    if (gameOverScore) {
      gameOverScore.textContent = "Score: " + finalScore;
    }
    if (gameOverHighScore) {
      gameOverHighScore.textContent = "High Score: " + player.highScore;
    }
    
    // Show/hide nitro button in popup based on available nitros
    if (gameOverNitroBtnDiv && gameOverUseNitroBtn) {
      if (player.nitros > 0) {
        gameOverNitroBtnDiv.style.display = "block";
        gameOverUseNitroBtn.disabled = false;
      } else {
        gameOverNitroBtnDiv.style.display = "none";
        gameOverUseNitroBtn.disabled = true;
      }
    }
    
    // Show the popup
    gameOverPopup.style.display = "flex";
  }
}

// Expose showGameOverPopup globally for wrapper to call
window.showGameOverPopup = showGameOverPopup;

function pauseGame() {
  player.isStart = false;
}

// ====== Mobile Full-Screen Touch Controls ======
document.addEventListener("touchstart", (e) => {
  if (!player.isStart) return;
  const touchX = e.touches[0].clientX;
  const screenWidth = window.innerWidth;

  if (touchX < screenWidth / 2) {
    keys.ArrowLeft = true;
  } else {
    keys.ArrowRight = true;
  }
});

document.addEventListener("touchend", (e) => {
  keys.ArrowLeft = false;
  keys.ArrowRight = false;
});

// ===== Loader Logic =====
window.addEventListener("load", () => {
  const loaderScreen = document.querySelector(".loader-screen");
  const progress = document.querySelector(".progress");
  const gameContainer = document.querySelector(".game");

  // JioGames SDK Integration - Initialize
  console.log("Road Racer Nitro: Initializing JioGames SDK...");

  // Note: getUserProfile and loadBanner are called from index.html on page load
  // No need to call here to avoid duplicate calls

  let progressWidth = 0;
  const interval = setInterval(() => {
    progressWidth += 3;
    progress.style.width = progressWidth + "%";

    if (progressWidth >= 100) {
      clearInterval(interval);
      setTimeout(() => {
        loaderScreen.classList.add("fade-out");
        setTimeout(() => {
          loaderScreen.remove();
          gameContainer.classList.remove("hide");
        }, 600); // remove after fade animation
      }, 300);
    }
  }, 60);
});

if (useNitroBtn) {
  useNitroBtn.addEventListener("click", () => {
    if (useNitroBtn.disabled || player.nitros <= 0) return;
    let resumeScore = Number(window._rrn_lastScore) || 0;
    if (Array.isArray(player.resumeStack) && player.resumeStack.length > 0) {
      resumeScore = player.resumeStack.pop();
    }
    player.nitros = Math.max(0, player.nitros - 1);
    updateNitroBalanceDisplay();
    Start(resumeScore, player.nitros); // resume from stored checkpoint
  });
}

// Game Over Popup Nitro Button - set up after DOM is ready
function setupGameOverNitroButton() {
  const gameOverUseNitroBtn = document.getElementById("gameOverUseNitroBtn");
  if (gameOverUseNitroBtn) {
    gameOverUseNitroBtn.addEventListener("click", () => {
      if (gameOverUseNitroBtn.disabled || player.nitros <= 0) return;
      let resumeScore = Number(window._rrn_lastScore) || 0;
      if (Array.isArray(player.resumeStack) && player.resumeStack.length > 0) {
        resumeScore = player.resumeStack.pop();
      }
      player.nitros = Math.max(0, player.nitros - 1);
      updateNitroBalanceDisplay();
      // Hide game over popup
      const gameOverPopup = document.getElementById("gameOverPopup");
      if (gameOverPopup) {
        gameOverPopup.style.display = "none";
      }
      Start(resumeScore, player.nitros); // resume from stored checkpoint
    });
  }
}

// Set up game over nitro button when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupGameOverNitroButton);
} else {
  // DOM is already ready
  setupGameOverNitroButton();
}

// Set up rewarded video popup buttons
function setupRewardedVideoButtons() {
  const btnRewardedYes = document.getElementById("btnRewardedYes");
  const btnRewardedNo = document.getElementById("btnRewardedNo");
  
  if (btnRewardedYes) {
    btnRewardedYes.addEventListener("click", () => {
      const rewardedPopup = document.getElementById("rewardedVideoPopup");
      if (rewardedPopup) {
        rewardedPopup.style.display = "none";
      }
      // Show rewarded ad
      try {
        console.log("Road Racer Nitro: User selected YES, showing rewarded ad");
        showAdRewarded();
      } catch(e) {
        console.log("Road Racer Nitro: Failed to show rewarded ad", e);
        // If ad fails, show game over
        const pendingScore = window._rrn_pendingScore || window._rrn_lastScore || 0;
        showGameOverPopup(pendingScore);
      }
    });
  }
  
  if (btnRewardedNo) {
    btnRewardedNo.addEventListener("click", () => {
      const rewardedPopup = document.getElementById("rewardedVideoPopup");
      if (rewardedPopup) {
        rewardedPopup.style.display = "none";
      }
      // Show midroll ad with post score, then game over
      const pendingScore = window._rrn_pendingScore || window._rrn_lastScore || 0;
      try {
        postScore(pendingScore);
      } catch(e) { console.log(e); }
      
      const midRollReady = typeof window !== "undefined" && window.isAdReady;
      if (midRollReady) {
        console.log("Road Racer Nitro: User selected NO, showing midroll ad");
        showAd();
      } else {
        console.log("Road Racer Nitro: Midroll ad not ready, showing game over directly");
        showGameOverPopup(pendingScore);
      }
    });
  }
}

// Set up rewarded video buttons when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', setupRewardedVideoButtons);
} else {
  setupRewardedVideoButtons();
}

// Rewarded grant: continue from last score
window.grantRewardContinue = function() {
  try {
    const resumeScore = Number(window._rrn_lastScore) || 0;
    player.returnedFromRewardedAd = true; // Set flag so next loss shows midroll
    Start(resumeScore, player.nitros);
  } catch(e) { console.log(e); }
};

// ====== Rewarded Ad Grant (called from wrapper on reward) ======
window.grantRewardNitro = function() {
  try {
    player.nitros = (player.nitros || 0) + 1;
    const checkpointScore = player.isStart ? player.score : (window._rrn_lastScore || 0);
    if (!Array.isArray(player.nitroCheckpoints)) {
      player.nitroCheckpoints = [];
    }
    player.nitroCheckpoints.push(checkpointScore);
    updateNitroBalanceDisplay();
    console.log("Reward granted: +1 nitro (total:", player.nitros, ")");
    
    // After reward is granted, return player to game
    // This will be called after rewarded ad closes
    // Hide rewarded popup if still visible
    const rewardedPopup = document.getElementById("rewardedVideoPopup");
    if (rewardedPopup) {
      rewardedPopup.style.display = "none";
    }
    
    // Return player to game from last score
    setTimeout(() => {
      if (!player.isStart) {
        const resumeScore = Number(window._rrn_lastScore) || 0;
        player.returnedFromRewardedAd = true; // Set flag so next loss shows midroll
        console.log("Road Racer Nitro: Returning player to game after rewarded ad, score:", resumeScore);
        Start(resumeScore, player.nitros);
      }
    }, 300);
  } catch(e) { console.log(e); }
};