(() => {
  const canvas = document.querySelector("#game-canvas");
  const context = canvas.getContext("2d");
  const overlay = document.querySelector("#game-overlay");
  const overlayKicker = document.querySelector("#overlay-kicker");
  const overlayTitle = document.querySelector("#overlay-title");
  const overlayCopy = document.querySelector("#overlay-copy");
  const customizeButton = document.querySelector("#customize-button");
  const characterDialog = document.querySelector("#character-dialog");
  const closeCharacterDialogButton = document.querySelector("#close-character-dialog");
  const characterPreview = document.querySelector("#character-preview");
  const previewContext = characterPreview.getContext("2d");
  const startButton = document.querySelector("#start-button");
  const bossStartButton = document.querySelector("#boss-start-button");
  const continueButton = document.querySelector("#continue-button");
  const shoutButton = document.querySelector("#shout-button");
  const gameHint = document.querySelector("#game-hint");
  const timerOutput = document.querySelector("#timer");
  const difficultyOutput = document.querySelector("#difficulty-level");
  const bossHud = document.querySelector("#boss-hud");
  const bossHealthBar = document.querySelector("#boss-health-bar");
  const bossHealthFill = document.querySelector("#boss-health-fill");
  const bossHealthCount = document.querySelector("#boss-health-count");
  const playerHeartsOutput = document.querySelector("#player-hearts");
  const colorInput = document.querySelector("#sled-color");
  const colorName = document.querySelector("#selected-color-name");
  const swatches = [...document.querySelectorAll(".swatch")];
  const leftButton = document.querySelector("#steer-left");
  const rightButton = document.querySelector("#steer-right");
  const appearanceInputs = {
    hairStyle: document.querySelector("#hair-style"),
    hairColor: document.querySelector("#hair-color"),
    hatStyle: document.querySelector("#hat-style"),
    eyeColor: document.querySelector("#eye-color"),
    shirtColor: document.querySelector("#shirt-color"),
    lowerStyle: document.querySelector("#lower-style"),
    lowerColor: document.querySelector("#lower-color"),
    beardStyle: document.querySelector("#beard-style")
  };

  const width = canvas.width;
  const height = canvas.height;
  const playerY = height - 102;
  const roadHalfWidth = 286;
  const baseRoadSpeed = 250;
  const speedIncreasePerLevel = 35;
  const obstacleIntervalStart = 860;
  const obstacleIntervalDecrease = 75;
  const minimumObstacleInterval = 500;
  const difficultyStepSeconds = 10;
  const maximumDifficultyLevel = 5;
  const maximumEndlessDifficultyLevel = 8;
  const bossStartSeconds = 60;
  const stuntStartSeconds = 150;
  const stuntDuration = 3800;
  const bossMaxHealth = 8;
  const playerMaxHearts = 3;
  const bossAttackInterval = 820;
  const bossAttackIntervalDecrease = 30;
  const minimumBossAttackInterval = 600;
  const shoutCooldown = 1000;
  const bossProjectileFlightTime = 1.05;
  const playerRadius = 23;
  const defaultAppearance = {
    hairStyle: "ponytail",
    hairColor: "#704a3b",
    hatStyle: "beanie",
    eyeColor: "#35435a",
    shirtColor: "#547fc7",
    lowerStyle: "pants",
    lowerColor: "#4a5872",
    beardStyle: "none"
  };
  const appearanceChoices = {
    hairStyle: ["ponytail", "short", "pigtails", "curly"],
    hatStyle: ["beanie", "cap", "crown", "none"],
    lowerStyle: ["pants", "dress"],
    beardStyle: ["none", "stubble", "full"]
  };
  const keysDown = new Set();
  const obstacles = [];
  const bossProjectiles = [];
  const jewelTypes = ["ring", "watch", "necklace", "earring"];
  const snowflakes = Array.from({ length: 75 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 0.8 + Math.random() * 2.1,
    drift: 12 + Math.random() * 34
  }));

  let gameState = "ready";
  let sledColor = colorInput.value;
  let appearance = { ...defaultAppearance };
  let playerX = width / 2;
  let worldOffset = 0;
  let elapsed = 0;
  let difficultyLevel = 0;
  let bossHealth = bossMaxHealth;
  let playerHearts = playerMaxHearts;
  let bestTime = 0;
  let lastFrame = 0;
  let countdownStartedAt = 0;
  let stuntStartedAt = 0;
  let stuntPlayed = false;
  let lastObstacleAt = 0;
  let lastBossAttackAt = 0;
  let lastShoutAt = -Infinity;
  let playerInvulnerableUntil = 0;
  let shoutUntil = 0;
  let jewelIndex = 0;
  let steeringDirection = 0;
  let animationFrame = 0;
  let audioContext = null;
  let soundEnabled = true;

  function loadBestTime() {
    try {
      const storedTime = Number(window.localStorage.getItem("manon-best-time"));
      return Number.isFinite(storedTime) && storedTime > 0 ? storedTime : 0;
    } catch (error) {
      console.warn("Impossible de charger le record de Manon.", error);
      return 0;
    }
  }

  function saveBestTime() {
    if (elapsed <= bestTime) return false;

    bestTime = elapsed;
    try {
      window.localStorage.setItem("manon-best-time", String(bestTime));
    } catch (error) {
      console.warn("Impossible de sauvegarder le record de Manon.", error);
    }
    return true;
  }

  function loadAppearance() {
    try {
      const savedAppearance = JSON.parse(window.localStorage.getItem("manon-appearance") || "null");
      if (!savedAppearance || typeof savedAppearance !== "object") return { ...defaultAppearance };

      const loadedAppearance = { ...defaultAppearance };
      for (const [key, choices] of Object.entries(appearanceChoices)) {
        if (choices.includes(savedAppearance[key])) loadedAppearance[key] = savedAppearance[key];
      }
      for (const key of ["hairColor", "eyeColor", "shirtColor", "lowerColor"]) {
        if (typeof savedAppearance[key] === "string" && /^#[\da-f]{6}$/i.test(savedAppearance[key])) {
          loadedAppearance[key] = savedAppearance[key];
        }
      }
      return loadedAppearance;
    } catch (error) {
      console.warn("Impossible de charger l'apparence de Manon.", error);
      return { ...defaultAppearance };
    }
  }

  function saveAppearance() {
    try {
      window.localStorage.setItem("manon-appearance", JSON.stringify(appearance));
    } catch (error) {
      console.warn("Impossible de sauvegarder l'apparence de Manon.", error);
    }
  }

  function updateAppearanceFromInputs() {
    appearance = Object.fromEntries(
      Object.entries(appearanceInputs).map(([key, input]) => [key, input.value])
    );
    saveAppearance();
    drawCharacterPreview();
    drawScene(0);
  }

  function syncAppearanceInputs() {
    for (const [key, input] of Object.entries(appearanceInputs)) {
      input.value = appearance[key];
    }
    drawCharacterPreview();
  }

  function enableSound() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundEnabled = false;
      return;
    }

    try {
      if (!audioContext) audioContext = new AudioContextConstructor();
      if (audioContext.state === "suspended") {
        audioContext.resume().catch((error) => console.warn("Impossible d'activer les effets sonores.", error));
      }
    } catch (error) {
      soundEnabled = false;
      console.warn("Les effets sonores ne sont pas disponibles.", error);
    }
  }

  function playTone(frequency, duration, type, volume, endFrequency = frequency, delay = 0) {
    if (!soundEnabled || !audioContext || audioContext.state !== "running") return;

    const startAt = audioContext.currentTime + delay;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), startAt + duration);
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
  }

  function playSound(name) {
    const sounds = {
      countdown: [[530, 0.1, "square", 0.045, 440, 0]],
      go: [[660, 0.12, "triangle", 0.045, 880, 0], [880, 0.18, "triangle", 0.04, 1100, 0.12]],
      crash: [[180, 0.32, "sawtooth", 0.07, 55, 0]],
      boss: [[330, 0.14, "triangle", 0.045, 440, 0], [440, 0.14, "triangle", 0.045, 587, 0.16], [587, 0.26, "triangle", 0.05, 392, 0.32]],
      jewel: [[920, 0.09, "sine", 0.025, 1250, 0], [1240, 0.12, "sine", 0.02, 760, 0.08]],
      shout: [[310, 0.3, "sawtooth", 0.055, 780, 0], [760, 0.2, "triangle", 0.04, 1160, 0.15]],
      damage: [[300, 0.18, "triangle", 0.05, 150, 0], [180, 0.23, "sine", 0.04, 110, 0.16]],
      victory: [[523, 0.16, "triangle", 0.045, 523, 0], [659, 0.16, "triangle", 0.045, 659, 0.17], [784, 0.28, "triangle", 0.05, 1047, 0.34]],
      stunt: [[660, 0.16, "triangle", 0.045, 880, 0], [880, 0.2, "triangle", 0.04, 1175, 0.14], [1047, 0.3, "sine", 0.04, 1320, 0.3]]
    };

    const notes = sounds[name];
    if (notes) notes.forEach((note) => playTone(...note));
  }

  function roadCenterAt(y) {
    return width / 2 + Math.sin((y + worldOffset) * 0.004) * 52;
  }

  function formatTime(seconds) {
    return seconds.toFixed(2);
  }

  function currentRoadSpeed() {
    return baseRoadSpeed + difficultyLevel * speedIncreasePerLevel;
  }

  function bossPositionAt(now) {
    return width / 2 + Math.sin(now / 1100) * 145;
  }

  function updateBossHud() {
    bossHealthFill.style.width = `${(bossHealth / bossMaxHealth) * 100}%`;
    bossHealthBar.setAttribute("aria-valuenow", String(bossHealth));
    bossHealthCount.textContent = `${bossHealth} / ${bossMaxHealth}`;

    const hearts = "♥ ".repeat(playerHearts) + "♡ ".repeat(playerMaxHearts - playerHearts);
    playerHeartsOutput.textContent = hearts.trim();
    playerHeartsOutput.setAttribute("aria-label", `${playerHearts} cœur${playerHearts === 1 ? "" : "s"} restant${playerHearts === 1 ? "" : "s"}`);
  }

  function updateDifficulty() {
    const difficultyCap = gameState === "endless" ? maximumEndlessDifficultyLevel : maximumDifficultyLevel;
    const nextLevel = Math.min(Math.floor(elapsed / difficultyStepSeconds), difficultyCap);
    if (nextLevel === difficultyLevel) return;

    difficultyLevel = nextLevel;
    const levelName = difficultyLevel === difficultyCap
      ? gameState === "endless" ? "Rythme maximal" : "Vitesse maximale"
      : difficultyLevel === 1
        ? "Ça accélère !"
        : difficultyLevel === 2
        ? "Rochers plus fréquents"
          : "Garde le cap !";
    difficultyOutput.textContent = `Niveau ${difficultyLevel + 1} · ${levelName}`;
  }

  function showOverlay(kicker, title, copy) {
    overlayKicker.textContent = kicker;
    overlayTitle.textContent = title;
    overlayCopy.textContent = copy;
    bossStartButton.hidden = true;
    continueButton.hidden = true;
    overlay.classList.remove("is-hidden");
  }

  function hideOverlay() {
    overlay.classList.add("is-hidden");
  }

  function startGame() {
    if (["countdown", "running", "bossIntro", "boss", "endless"].includes(gameState)) return;

    enableSound();
    gameState = "countdown";
    elapsed = 0;
    difficultyLevel = 0;
    stuntPlayed = false;
    bossHealth = bossMaxHealth;
    playerHearts = playerMaxHearts;
    difficultyOutput.textContent = "Niveau 1 · Piste tranquille";
    worldOffset = 0;
    lastObstacleAt = 0;
    obstacles.length = 0;
    bossProjectiles.length = 0;
    bossHud.hidden = true;
    playerHeartsOutput.hidden = true;
    shoutButton.hidden = true;
    startButton.hidden = false;
    customizeButton.disabled = true;
    keysDown.clear();
    steeringDirection = 0;
    playerX = width / 2;
    gameHint.innerHTML = '<span class="hint-dot" aria-hidden="true"></span> Utilise les flèches ou A et D pour tourner';
    timerOutput.innerHTML = '0.00 <span>s</span>';
    updateBossHud();
    startButton.disabled = true;
    startButton.innerHTML = 'Manon se prépare… <span aria-hidden="true">❄</span>';
    showOverlay("À VOS LUGES", "3", "La descente commence bientôt…");
    playSound("countdown");
    countdownStartedAt = performance.now();
    lastFrame = countdownStartedAt;
  }

  function startBossFight() {
    gameState = "bossIntro";
    elapsed = bossStartSeconds;
    obstacles.length = 0;
    bossProjectiles.length = 0;
    playerX = width / 2;
    bossHealth = bossMaxHealth;
    playerHearts = playerMaxHearts;
    lastShoutAt = -Infinity;
    playerInvulnerableUntil = 0;
    shoutUntil = 0;
    jewelIndex = 0;
    bossHud.hidden = true;
    playerHeartsOutput.hidden = true;
    shoutButton.hidden = true;
    customizeButton.disabled = true;
    startButton.hidden = true;
    difficultyOutput.textContent = "COMBAT FINAL · ANTOINE";
    gameHint.innerHTML = '<span class="hint-dot" aria-hidden="true"></span> Évite les bijoux et prépare ton cri !';
    timerOutput.innerHTML = `${formatTime(bossStartSeconds)} <span>s</span>`;
    updateBossHud();
    showOverlay(
      "LE BOSS FINAL",
      "Antoine débarque !",
      "Manon descend de sa luge. Utilise ← → ou A/D pour éviter les bijoux : Antoine vise ta position et accélère ses tirs quand il faiblit. Appuie sur Espace (ou le bouton « Glissade ! ») 8 fois, avec une seconde entre les cris. Tu as 3 cœurs : 3 bijoux reçus et c’est terminé."
    );
    bossStartButton.hidden = false;
    playSound("boss");
  }

  function finishGame() {
    gameState = "finished";
    steeringDirection = 0;
    keysDown.clear();
    bossHud.hidden = true;
    playerHeartsOutput.hidden = true;
    shoutButton.hidden = true;
    customizeButton.disabled = false;
    const recordMessage = saveBestTime() ? " Nouveau record !" : ` Record : ${formatTime(bestTime)} s.`;
    showOverlay("FIN DE LA DESCENTE", "Oups, un obstacle !", `Manon a glissé pendant ${formatTime(elapsed)} secondes.${recordMessage}`);
    gameHint.textContent = "Essaie encore ou bats ton record !";
    startButton.disabled = false;
    startButton.innerHTML = 'Rejouer avec Manon <span aria-hidden="true">↻</span>';
    startButton.hidden = false;
    timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
    playSound("crash");
  }

  function finishBossBattle(victory) {
    gameState = victory ? "victory" : "bossLost";
    steeringDirection = 0;
    keysDown.clear();
    bossProjectiles.length = 0;
    shoutButton.hidden = true;
    bossHud.hidden = true;
    playerHeartsOutput.hidden = true;
    startButton.hidden = false;
    startButton.disabled = false;
    customizeButton.disabled = false;
    startButton.innerHTML = 'Rejouer avec Manon <span aria-hidden="true">↻</span>';
    const recordMessage = saveBestTime() ? " Nouveau record !" : ` Record : ${formatTime(bestTime)} s.`;
    if (victory) {
      gameHint.textContent = "Antoine est vaincu. Continue la descente pour battre ton record !";
      playSound("victory");
    } else {
      gameHint.textContent = "Les bijoux ont eu raison de Manon. Réessaie !";
      playSound("damage");
    }
    showOverlay(
      victory ? "VICTOIRE !" : "COMBAT TERMINÉ",
      victory ? "Antoine est vaincu !" : "Manon est touchée !",
      victory
        ? `La montagne est à toi, Manon ! Temps : ${formatTime(elapsed)} s.${recordMessage}`
        : `Réessaie le combat final pour gagner ! Temps : ${formatTime(elapsed)} s.${recordMessage}`
    );
    if (victory) continueButton.hidden = false;
  }

  function continueEndlessDescent() {
    gameState = "endless";
    keysDown.clear();
    steeringDirection = 0;
    obstacles.length = 0;
    playerX = width / 2;
    worldOffset = 0;
    difficultyLevel = Math.min(
      Math.floor(elapsed / difficultyStepSeconds),
      maximumEndlessDifficultyLevel
    );
    lastObstacleAt = performance.now();
    bossHud.hidden = true;
    playerHeartsOutput.hidden = true;
    shoutButton.hidden = true;
    customizeButton.disabled = true;
    startButton.hidden = true;
    difficultyOutput.textContent = `DESCENTE SANS FIN · NIVEAU ${difficultyLevel + 1}`;
    gameHint.innerHTML = '<span class="hint-dot" aria-hidden="true"></span> La descente continue ! Évite les rochers et bats ton record.';
    timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
    hideOverlay();
    playSound("go");
  }

  function shoutAtAntoine(now) {
    if (gameState !== "boss" || now - lastShoutAt < shoutCooldown) return;

    lastShoutAt = now;
    shoutUntil = now + 650;
    bossHealth = Math.max(0, bossHealth - 1);
    updateBossHud();
    playSound("shout");
    if (bossHealth === 0) finishBossBattle(true);
  }

  function chooseColor(color, name) {
    sledColor = color;
    colorInput.value = color;
    colorName.textContent = name || "Ma couleur";
    document.documentElement.style.setProperty("--sled-color", color);

    swatches.forEach((swatch) => {
      const selected = swatch.dataset.color.toLowerCase() === color.toLowerCase();
      swatch.setAttribute("aria-pressed", String(selected));
      if (selected) colorName.textContent = swatch.dataset.name;
    });
  }

  function drawBackground(deltaTime) {
    context.fillStyle = "#eaf4f6";
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#e1edf0";
    context.beginPath();
    for (let y = 0; y <= height; y += 28) {
      const center = roadCenterAt(y);
      const halfWidth = roadHalfWidth + Math.sin((y + worldOffset) * 0.003) * 13;
      if (y === 0) context.moveTo(center - halfWidth - 42, y);
      else context.lineTo(center - halfWidth - 42, y);
    }
    for (let y = height; y >= 0; y -= 28) {
      const center = roadCenterAt(y);
      const halfWidth = roadHalfWidth + Math.sin((y + worldOffset) * 0.003) * 13;
      context.lineTo(center + halfWidth + 42, y);
    }
    context.closePath();
    context.fill();

    context.fillStyle = "#f8fcfd";
    context.beginPath();
    for (let y = 0; y <= height; y += 28) {
      const center = roadCenterAt(y);
      const halfWidth = roadHalfWidth + Math.sin((y + worldOffset) * 0.003) * 13;
      if (y === 0) context.moveTo(center - halfWidth, y);
      else context.lineTo(center - halfWidth, y);
    }
    for (let y = height; y >= 0; y -= 28) {
      const center = roadCenterAt(y);
      const halfWidth = roadHalfWidth + Math.sin((y + worldOffset) * 0.003) * 13;
      context.lineTo(center + halfWidth, y);
    }
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(191, 216, 223, 0.48)";
    context.lineWidth = 2;
    context.setLineDash([10, 17]);
    context.lineDashOffset = -worldOffset * 0.35;
    for (const side of [-1, 1]) {
      context.beginPath();
      for (let y = 0; y <= height; y += 24) {
        const center = roadCenterAt(y);
        const halfWidth = roadHalfWidth + Math.sin((y + worldOffset) * 0.003) * 13;
        const x = center + side * halfWidth * 0.55;
        if (y === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    context.setLineDash([]);

    for (const flake of snowflakes) {
      if (gameState === "running" || gameState === "endless" || gameState === "stunt") {
        flake.y += (currentRoadSpeed() + flake.drift) * deltaTime;
        if (flake.y > height) {
          flake.y = -5;
          flake.x = Math.random() * width;
        }
      }
      context.globalAlpha = 0.48;
      context.fillStyle = "#ffffff";
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawRock(obstacle) {
    context.save();
    context.translate(obstacle.x, obstacle.y);
    context.fillStyle = "rgba(63, 75, 90, 0.13)";
    context.beginPath();
    context.ellipse(2, 12, 25, 9, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#778797";
    context.beginPath();
    context.moveTo(-24, 5);
    context.lineTo(-20, -8);
    context.lineTo(-9, -17);
    context.lineTo(7, -18);
    context.lineTo(21, -8);
    context.lineTo(25, 5);
    context.lineTo(14, 13);
    context.lineTo(-15, 13);
    context.closePath();
    context.fill();

    context.fillStyle = "#aab8c4";
    context.beginPath();
    context.moveTo(-18, -7);
    context.lineTo(-8, -15);
    context.lineTo(5, -15);
    context.lineTo(1, -7);
    context.lineTo(-9, -3);
    context.closePath();
    context.fill();
    context.restore();
  }

  function drawManonHead(drawingContext, centerY, scale) {
    drawingContext.save();
    drawingContext.translate(0, centerY);
    drawingContext.scale(scale, scale);

    drawingContext.fillStyle = appearance.hairColor;
    drawingContext.beginPath();
    drawingContext.ellipse(0, -1, 9, 10, 0, 0, Math.PI * 2);
    drawingContext.fill();

    if (appearance.hairStyle === "ponytail") {
      drawingContext.beginPath();
      drawingContext.moveTo(6, -8);
      drawingContext.quadraticCurveTo(18, -10, 13, 2);
      drawingContext.quadraticCurveTo(11, 9, 7, 7);
      drawingContext.lineTo(7, -1);
      drawingContext.closePath();
      drawingContext.fill();
    } else if (appearance.hairStyle === "pigtails") {
      drawingContext.beginPath();
      drawingContext.arc(-9, -5, 4, 0, Math.PI * 2);
      drawingContext.arc(9, -5, 4, 0, Math.PI * 2);
      drawingContext.fill();
      drawingContext.fillRect(-13, -4, 4, 10);
      drawingContext.fillRect(9, -4, 4, 10);
    } else if (appearance.hairStyle === "curly") {
      for (const curl of [{ x: -7, y: -7 }, { x: 0, y: -10 }, { x: 7, y: -7 }]) {
        drawingContext.beginPath();
        drawingContext.arc(curl.x, curl.y, 4.5, 0, Math.PI * 2);
        drawingContext.fill();
      }
    }

    drawingContext.fillStyle = "#f4c49b";
    drawingContext.beginPath();
    drawingContext.ellipse(0, 0, 7, 8, 0, 0, Math.PI * 2);
    drawingContext.fill();

    if (appearance.beardStyle === "full") {
      drawingContext.fillStyle = appearance.hairColor;
      drawingContext.beginPath();
      drawingContext.moveTo(-7, 1);
      drawingContext.quadraticCurveTo(-8, 8, 0, 11);
      drawingContext.quadraticCurveTo(8, 8, 7, 1);
      drawingContext.quadraticCurveTo(0, 5, -7, 1);
      drawingContext.closePath();
      drawingContext.fill();
    } else if (appearance.beardStyle === "stubble") {
      drawingContext.fillStyle = appearance.hairColor;
      drawingContext.globalAlpha = 0.68;
      for (const dot of [{ x: -4, y: 5 }, { x: 0, y: 7 }, { x: 4, y: 5 }, { x: -6, y: 3 }, { x: 6, y: 3 }]) {
        drawingContext.beginPath();
        drawingContext.arc(dot.x, dot.y, 0.8, 0, Math.PI * 2);
        drawingContext.fill();
      }
      drawingContext.globalAlpha = 1;
    }

    if (appearance.hatStyle === "beanie") {
      drawingContext.fillStyle = "#6e82c9";
      drawingContext.beginPath();
      drawingContext.arc(0, -5, 9, Math.PI, 0);
      drawingContext.lineTo(9, -1);
      drawingContext.lineTo(-9, -1);
      drawingContext.closePath();
      drawingContext.fill();
      drawingContext.fillStyle = "#91a5e8";
      drawingContext.fillRect(-9, -3, 18, 2.5);
      drawingContext.beginPath();
      drawingContext.arc(0, -14, 2, 0, Math.PI * 2);
      drawingContext.fill();
    } else if (appearance.hatStyle === "cap") {
      drawingContext.fillStyle = "#e38a58";
      drawingContext.beginPath();
      drawingContext.arc(0, -4, 9, Math.PI, 0);
      drawingContext.lineTo(9, -1);
      drawingContext.lineTo(-9, -1);
      drawingContext.closePath();
      drawingContext.fill();
      drawingContext.beginPath();
      drawingContext.ellipse(5, -1, 8, 2, 0, 0, Math.PI * 2);
      drawingContext.fill();
    } else if (appearance.hatStyle === "crown") {
      drawingContext.fillStyle = "#e7bd56";
      drawingContext.beginPath();
      drawingContext.moveTo(-9, -2);
      drawingContext.lineTo(-8, -12);
      drawingContext.lineTo(-3, -8);
      drawingContext.lineTo(0, -14);
      drawingContext.lineTo(4, -8);
      drawingContext.lineTo(8, -12);
      drawingContext.lineTo(9, -2);
      drawingContext.closePath();
      drawingContext.fill();
      drawingContext.fillRect(-9, -2, 18, 3);
    }

    drawingContext.fillStyle = appearance.eyeColor;
    drawingContext.beginPath();
    drawingContext.arc(-2.5, -1, 0.95, 0, Math.PI * 2);
    drawingContext.arc(2.5, -1, 0.95, 0, Math.PI * 2);
    drawingContext.fill();
    drawingContext.strokeStyle = "#d57570";
    drawingContext.lineWidth = 1;
    drawingContext.beginPath();
    drawingContext.arc(0, 3, 2.5, 0.15, Math.PI - 0.15);
    drawingContext.stroke();
    drawingContext.restore();
  }

  function drawManon(originX = playerX, originY = playerY, rotation = 0, shadowY = originY, shadowScale = 1) {
    context.save();
    context.translate(originX, originY);

    context.fillStyle = `rgba(59, 86, 105, ${0.16 * shadowScale})`;
    context.beginPath();
    context.ellipse(2, shadowY - originY + 20, 37 * shadowScale, 17 * shadowScale, 0, 0, Math.PI * 2);
    context.fill();
    context.rotate(rotation);

    context.strokeStyle = "#7e8997";
    context.lineWidth = 4;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-21, 24);
    context.lineTo(-17, 39);
    context.quadraticCurveTo(0, 43, 17, 39);
    context.lineTo(21, 24);
    context.stroke();

    context.fillStyle = sledColor;
    context.beginPath();
    context.moveTo(-26, 30);
    context.quadraticCurveTo(-30, 4, -17, -22);
    context.quadraticCurveTo(0, -30, 17, -22);
    context.quadraticCurveTo(30, 4, 26, 30);
    context.quadraticCurveTo(0, 38, -26, 30);
    context.closePath();
    context.fill();

    context.strokeStyle = "rgba(255,255,255,0.72)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-17, 22);
    context.quadraticCurveTo(-20, 2, -12, -16);
    context.moveTo(17, 22);
    context.quadraticCurveTo(20, 2, 12, -16);
    context.stroke();

    context.fillStyle = appearance.lowerColor;
    context.beginPath();
    if (appearance.lowerStyle === "dress") {
      context.moveTo(-11, -1);
      context.lineTo(11, -1);
      context.quadraticCurveTo(14, 11, 17, 22);
      context.lineTo(-17, 22);
      context.quadraticCurveTo(-14, 11, -11, -1);
    } else {
      context.moveTo(-9, 6);
      context.lineTo(9, 6);
      context.lineTo(11, 25);
      context.lineTo(2, 25);
      context.lineTo(0, 13);
      context.lineTo(-2, 25);
      context.lineTo(-11, 25);
    }
    context.closePath();
    context.fill();

    context.fillStyle = appearance.shirtColor;
    context.beginPath();
    context.ellipse(0, 3, 13, 15, 0, 0, Math.PI * 2);
    context.fill();

    drawManonHead(context, -6, 1);

    context.fillStyle = "#f5d785";
    context.beginPath();
    context.arc(-13, 6, 3, 0, Math.PI * 2);
    context.arc(13, 6, 3, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawBossArena(deltaTime) {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#bcd8ee");
    sky.addColorStop(0.62, "#eff8fc");
    sky.addColorStop(1, "#f9fcff");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#a8c7dc";
    context.beginPath();
    context.moveTo(0, 207);
    context.lineTo(135, 88);
    context.lineTo(250, 202);
    context.lineTo(382, 72);
    context.lineTo(532, 207);
    context.lineTo(685, 94);
    context.lineTo(820, 204);
    context.lineTo(930, 113);
    context.lineTo(width, 182);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.fillStyle = "#f7fbfd";
    context.beginPath();
    context.moveTo(0, 245);
    context.quadraticCurveTo(240, 218, 440, 245);
    context.quadraticCurveTo(700, 270, width, 232);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    for (const tree of [{ x: 74, y: 207 }, { x: 870, y: 211 }, { x: 776, y: 218 }]) {
      context.fillStyle = "#537d79";
      context.beginPath();
      context.moveTo(tree.x, tree.y - 60);
      context.lineTo(tree.x - 25, tree.y + 8);
      context.lineTo(tree.x + 25, tree.y + 8);
      context.closePath();
      context.fill();
      context.fillStyle = "#ffffff";
      context.beginPath();
      context.moveTo(tree.x, tree.y - 60);
      context.lineTo(tree.x - 8, tree.y - 24);
      context.lineTo(tree.x + 5, tree.y - 28);
      context.lineTo(tree.x + 18, tree.y + 1);
      context.lineTo(tree.x + 25, tree.y + 8);
      context.lineTo(tree.x - 25, tree.y + 8);
      context.closePath();
      context.fill();
    }

    context.strokeStyle = "rgba(255, 255, 255, 0.75)";
    context.lineWidth = 2;
    for (const flake of snowflakes) {
      flake.y += (22 + flake.drift) * deltaTime;
      if (flake.y > height) {
        flake.y = -5;
        flake.x = Math.random() * width;
      }
      context.globalAlpha = 0.6;
      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fillStyle = "#ffffff";
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawAntoine(now) {
    context.save();
    context.translate(bossPositionAt(now), 127 + Math.sin(now / 280) * 3);

    context.fillStyle = "rgba(57, 57, 82, 0.17)";
    context.beginPath();
    context.ellipse(0, 74, 51, 13, 0, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#35485e";
    context.lineWidth = 9;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-16, 48);
    context.lineTo(-21, 70);
    context.moveTo(16, 48);
    context.lineTo(21, 70);
    context.stroke();

    context.fillStyle = "#764d78";
    context.beginPath();
    context.moveTo(-30, -1);
    context.quadraticCurveTo(-44, 7, -43, 50);
    context.lineTo(-27, 59);
    context.lineTo(0, 49);
    context.lineTo(27, 59);
    context.lineTo(43, 50);
    context.quadraticCurveTo(44, 7, 30, -1);
    context.lineTo(0, -12);
    context.closePath();
    context.fill();

    context.fillStyle = "#e5c26c";
    context.beginPath();
    context.moveTo(-29, 3);
    context.lineTo(-12, 1);
    context.lineTo(-1, 22);
    context.lineTo(-13, 34);
    context.closePath();
    context.moveTo(29, 3);
    context.lineTo(12, 1);
    context.lineTo(1, 22);
    context.lineTo(13, 34);
    context.closePath();
    context.fill();

    context.fillStyle = "#51a9a3";
    context.beginPath();
    context.moveTo(-9, 4);
    context.lineTo(9, 4);
    context.lineTo(12, 36);
    context.lineTo(0, 46);
    context.lineTo(-12, 36);
    context.closePath();
    context.fill();

    context.fillStyle = "#e7b28c";
    context.beginPath();
    context.ellipse(0, -26, 24, 27, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#3e344d";
    context.beginPath();
    context.moveTo(-23, -32);
    context.quadraticCurveTo(-29, -57, -4, -57);
    context.quadraticCurveTo(19, -63, 25, -39);
    context.lineTo(19, -34);
    context.quadraticCurveTo(1, -43, -14, -31);
    context.closePath();
    context.fill();

    context.strokeStyle = "#3e344d";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-15, -31);
    context.lineTo(-6, -34);
    context.moveTo(7, -34);
    context.lineTo(16, -31);
    context.stroke();
    context.fillStyle = "#394456";
    context.beginPath();
    context.arc(-10, -25, 2, 0, Math.PI * 2);
    context.arc(10, -25, 2, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#8b4e56";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-7, -12);
    context.quadraticCurveTo(0, -17, 8, -12);
    context.stroke();

    context.fillStyle = "#e5c26c";
    context.beginPath();
    context.arc(-34, 15, 7, 0, Math.PI * 2);
    context.arc(34, 15, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawJewelry(projectile) {
    context.save();
    context.translate(projectile.x, projectile.y);
    context.rotate(projectile.rotation);
    context.shadowColor = "rgba(64, 58, 79, 0.2)";
    context.shadowBlur = 8;
    context.shadowOffsetY = 4;
    context.lineCap = "round";
    context.lineJoin = "round";

    if (projectile.kind === "ring") {
      context.strokeStyle = "#d7a735";
      context.lineWidth = 6;
      context.beginPath();
      context.ellipse(0, 3, 13, 9, -0.2, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "#72cbd0";
      context.beginPath();
      context.moveTo(-4, -5);
      context.lineTo(0, -13);
      context.lineTo(5, -5);
      context.lineTo(0, 0);
      context.closePath();
      context.fill();
    } else if (projectile.kind === "watch") {
      context.fillStyle = "#bc9745";
      context.fillRect(-4, -18, 8, 36);
      context.fillStyle = "#dfbd67";
      context.beginPath();
      context.roundRect(-13, -13, 26, 26, 7);
      context.fill();
      context.fillStyle = "#f6f1df";
      context.beginPath();
      context.arc(0, 0, 8, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "#536476";
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(0, -5);
      context.moveTo(0, 0);
      context.lineTo(4, 2);
      context.stroke();
    } else if (projectile.kind === "necklace") {
      context.strokeStyle = "#d9b24d";
      context.lineWidth = 4;
      context.beginPath();
      context.arc(0, -2, 15, 0.15, Math.PI - 0.15);
      context.stroke();
      context.fillStyle = "#de7195";
      context.beginPath();
      context.moveTo(0, 4);
      context.lineTo(8, 13);
      context.lineTo(0, 23);
      context.lineTo(-8, 13);
      context.closePath();
      context.fill();
    } else {
      context.strokeStyle = "#d9b24d";
      context.lineWidth = 4;
      context.beginPath();
      context.arc(0, -2, 11, 0.2, Math.PI - 0.2);
      context.stroke();
      context.fillStyle = "#8e79d3";
      context.beginPath();
      context.moveTo(0, 8);
      context.lineTo(7, 16);
      context.lineTo(0, 24);
      context.lineTo(-7, 16);
      context.closePath();
      context.fill();
    }
    context.restore();
  }

  function drawManonOnFoot(now, drawingContext = context, originX = playerX, originY = playerY, scale = 1) {
    const ctx = drawingContext;
    ctx.save();
    ctx.translate(originX, originY);
    ctx.scale(scale, scale);
    if (now < playerInvulnerableUntil && Math.floor(now / 100) % 2 === 0) {
      ctx.globalAlpha = 0.42;
    }

    ctx.fillStyle = "rgba(59, 86, 105, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 40, 29, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = appearance.lowerColor;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-8, 17);
    ctx.lineTo(-12, 35);
    ctx.moveTo(8, 17);
    ctx.lineTo(12, 35);
    ctx.stroke();

    ctx.fillStyle = appearance.shirtColor;
    ctx.beginPath();
    ctx.moveTo(-15, -12);
    ctx.quadraticCurveTo(-19, -20, -22, -4);
    ctx.lineTo(-18, 15);
    ctx.quadraticCurveTo(0, 24, 18, 15);
    ctx.lineTo(22, -4);
    ctx.quadraticCurveTo(18, -20, 15, -12);
    ctx.quadraticCurveTo(0, -3, -15, -12);
    ctx.closePath();
    ctx.fill();

    if (appearance.lowerStyle === "dress") {
      ctx.fillStyle = appearance.lowerColor;
      ctx.beginPath();
      ctx.moveTo(-14, 5);
      ctx.lineTo(14, 5);
      ctx.quadraticCurveTo(18, 17, 23, 27);
      ctx.lineTo(-23, 27);
      ctx.quadraticCurveTo(-18, 17, -14, 5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = "#e9b88f";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-15, -8);
    ctx.lineTo(-25, 2);
    ctx.moveTo(15, -8);
    ctx.lineTo(25, 2);
    ctx.stroke();

    drawManonHead(ctx, -24, 2);

    ctx.fillStyle = "#e5c26c";
    ctx.beginPath();
    ctx.arc(-4, 4, 1.5, 0, Math.PI * 2);
    ctx.arc(4, 4, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (now < shoutUntil) {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#8b5daa";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(originX + 50 * scale, originY - 55 * scale, 58 * scale, 23 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#714b91";
      ctx.font = `bold ${15 * scale}px 'Segoe UI', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("Glissade !", originX + 50 * scale, originY - 50 * scale);
      ctx.restore();
    }
  }

  function drawCharacterPreview() {
    const previewWidth = characterPreview.width;
    const previewHeight = characterPreview.height;
    const sky = previewContext.createLinearGradient(0, 0, 0, previewHeight);
    sky.addColorStop(0, "#e0edff");
    sky.addColorStop(1, "#f7fbfd");
    previewContext.fillStyle = sky;
    previewContext.fillRect(0, 0, previewWidth, previewHeight);

    previewContext.fillStyle = "#cbdcf0";
    previewContext.beginPath();
    previewContext.moveTo(0, 178);
    previewContext.lineTo(74, 80);
    previewContext.lineTo(145, 170);
    previewContext.lineTo(235, 65);
    previewContext.lineTo(320, 160);
    previewContext.lineTo(320, 400);
    previewContext.lineTo(0, 400);
    previewContext.closePath();
    previewContext.fill();

    previewContext.fillStyle = "#f8fcff";
    previewContext.beginPath();
    previewContext.moveTo(0, 230);
    previewContext.quadraticCurveTo(150, 195, 320, 230);
    previewContext.lineTo(320, 400);
    previewContext.lineTo(0, 400);
    previewContext.closePath();
    previewContext.fill();

    drawManonOnFoot(Number.MAX_SAFE_INTEGER, previewContext, previewWidth / 2, 282, 2.65);
  }

  function drawScene(deltaTime, now = performance.now()) {
    if (gameState === "stunt") {
      drawBackground(deltaTime);
      const progress = Math.min(1, Math.max(0, (now - stuntStartedAt) / stuntDuration));
      const airtime = Math.sin(progress * Math.PI);
      const manonX = width / 2 + Math.sin(progress * Math.PI * 2) * 120;
      const manonY = playerY - airtime * 245;
      drawManon(manonX, manonY, Math.sin(progress * Math.PI * 2) * 0.22, playerY, 1 - airtime * 0.55);

      context.save();
      context.globalAlpha = 0.45 + airtime * 0.55;
      context.fillStyle = "#527be0";
      context.shadowColor = "rgba(50, 81, 150, 0.2)";
      context.shadowBlur = 12;
      context.font = '900 34px "Segoe UI", sans-serif';
      context.textAlign = "center";
      context.fillText("LE GRAND SAUT !", width / 2, 72);
      context.restore();
      return;
    }

    const bossScene = ["bossIntro", "boss", "victory", "bossLost"].includes(gameState);
    if (bossScene) {
      drawBossArena(gameState === "boss" ? deltaTime : 0);
      drawAntoine(now);
      bossProjectiles.forEach(drawJewelry);
      drawManonOnFoot(now);
      return;
    }

    drawBackground(deltaTime);
    obstacles.forEach(drawRock);
    drawManon();
  }

  function updateCountdown(now) {
    const countdownElapsed = Math.max(0, now - countdownStartedAt);
    if (countdownElapsed < 3000) {
      const number = 3 - Math.floor(countdownElapsed / 1000);
      if (overlayTitle.textContent !== String(number)) {
        showOverlay("À VOS LUGES", String(number), "La descente commence bientôt…");
        playSound("countdown");
      }
      return;
    }

    if (countdownElapsed < 3650) {
      if (overlayTitle.textContent !== "GO !") {
        showOverlay("LA PENTE T'ATTEND", "GO !", "C'est parti, garde le cap !");
        playSound("go");
      }
      return;
    }

    gameState = "running";
    elapsed = 0;
    lastObstacleAt = now;
    lastFrame = now;
    hideOverlay();
  }

  function updateGame(now, deltaTime) {
    elapsed += deltaTime;
    updateDifficulty();
    if (gameState === "endless" && !stuntPlayed && elapsed >= stuntStartSeconds) {
      elapsed = stuntStartSeconds;
      gameState = "stunt";
      stuntPlayed = true;
      stuntStartedAt = now;
      obstacles.length = 0;
      keysDown.clear();
      steeringDirection = 0;
      playerX = width / 2;
      timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
      playSound("stunt");
      return;
    }

    if (gameState === "running" && elapsed >= bossStartSeconds) {
      elapsed = bossStartSeconds;
      timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
      startBossFight();
      return;
    }

    const roadSpeed = currentRoadSpeed();
    worldOffset += roadSpeed * deltaTime;

    const direction = steeringDirection || (keysDown.has("ArrowRight") || keysDown.has("d") ? 1 : 0) -
      (keysDown.has("ArrowLeft") || keysDown.has("a") ? 1 : 0);
    playerX += direction * 360 * deltaTime;

    const roadCenter = roadCenterAt(playerY);
    playerX = Math.max(roadCenter - roadHalfWidth + 38, Math.min(roadCenter + roadHalfWidth - 38, playerX));

    const obstacleInterval = Math.max(
      minimumObstacleInterval,
      obstacleIntervalStart - difficultyLevel * obstacleIntervalDecrease
    );
    if (now - lastObstacleAt > obstacleInterval) {
      const laneOffset = (Math.random() * 2 - 1) * (roadHalfWidth - 58);
      obstacles.push({
        laneOffset,
        x: roadCenterAt(-25) + laneOffset,
        y: -25
      });
      lastObstacleAt = now;
    }

    for (let index = obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = obstacles[index];
      obstacle.y += roadSpeed * deltaTime;
      obstacle.x = roadCenterAt(obstacle.y) + obstacle.laneOffset;

      const horizontalDistance = Math.abs(playerX - obstacle.x);
      const verticalDistance = Math.abs(playerY - obstacle.y);
      if (horizontalDistance < playerRadius + 19 && verticalDistance < playerRadius + 15) {
        finishGame();
        return;
      }
      if (obstacle.y > height + 35) obstacles.splice(index, 1);
    }

    timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
  }

  function updateStunt(now, deltaTime) {
    worldOffset += currentRoadSpeed() * deltaTime;
    if (now - stuntStartedAt < stuntDuration) return;

    gameState = "endless";
    obstacles.length = 0;
    keysDown.clear();
    steeringDirection = 0;
    playerX = width / 2;
    lastObstacleAt = now;
  }

  function launchJewel(now) {
    const targetX = Math.max(45, Math.min(width - 45, playerX + (Math.random() - 0.5) * 80));
    const startX = bossPositionAt(now);
    const startY = 180;
    const targetY = playerY - 15;
    const kind = jewelTypes[jewelIndex % jewelTypes.length];
    jewelIndex += 1;

    bossProjectiles.push({
      x: startX,
      y: startY,
      velocityX: (targetX - startX) / bossProjectileFlightTime,
      velocityY: (targetY - startY) / bossProjectileFlightTime,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 3,
      kind
    });
    lastBossAttackAt = now;
    playSound("jewel");
  }

  function updateBossGame(now, deltaTime) {
    elapsed += deltaTime;
    timerOutput.innerHTML = `${formatTime(elapsed)} <span>s</span>`;
    const direction = steeringDirection || (keysDown.has("ArrowRight") || keysDown.has("d") ? 1 : 0) -
      (keysDown.has("ArrowLeft") || keysDown.has("a") ? 1 : 0);
    playerX += direction * 360 * deltaTime;
    playerX = Math.max(43, Math.min(width - 43, playerX));

    const attackInterval = Math.max(
      minimumBossAttackInterval,
      bossAttackInterval - (bossMaxHealth - bossHealth) * bossAttackIntervalDecrease
    );
    if (now - lastBossAttackAt >= attackInterval) launchJewel(now);

    for (let index = bossProjectiles.length - 1; index >= 0; index -= 1) {
      const projectile = bossProjectiles[index];
      projectile.x += projectile.velocityX * deltaTime;
      projectile.y += projectile.velocityY * deltaTime;
      projectile.rotation += projectile.spin * deltaTime;

      if (
        now >= playerInvulnerableUntil &&
        Math.abs(playerX - projectile.x) < 30 &&
        Math.abs(playerY - projectile.y) < 34
      ) {
        bossProjectiles.splice(index, 1);
        playerHearts = Math.max(0, playerHearts - 1);
        playerInvulnerableUntil = now + 1400;
        updateBossHud();
        playSound("damage");
        if (playerHearts === 0) {
          finishBossBattle(false);
          return;
        }
        continue;
      }

      if (projectile.y > height + 35 || projectile.x < -35 || projectile.x > width + 35) {
        bossProjectiles.splice(index, 1);
      }
    }
  }

  function frame(now) {
    const deltaTime = lastFrame ? Math.min((now - lastFrame) / 1000, 0.05) : 0;

    if (gameState === "countdown") {
      updateCountdown(now);
    } else if (gameState === "running" || gameState === "endless") {
      updateGame(now, deltaTime);
    } else if (gameState === "stunt") {
      updateStunt(now, deltaTime);
    } else if (gameState === "boss") {
      updateBossGame(now, deltaTime);
    }

    const isAnimating = ["running", "endless", "stunt", "boss"].includes(gameState);
    drawScene(isAnimating ? deltaTime : 0, now);
    lastFrame = now;
    animationFrame = window.requestAnimationFrame(frame);
  }

  function setSteering(direction) {
    steeringDirection = direction;
  }

  startButton.addEventListener("click", startGame);
  customizeButton.addEventListener("click", () => {
    syncAppearanceInputs();
    characterDialog.showModal();
  });
  closeCharacterDialogButton.addEventListener("click", () => characterDialog.close());
  Object.values(appearanceInputs).forEach((input) => {
    input.addEventListener("input", updateAppearanceFromInputs);
  });
  bossStartButton.addEventListener("click", () => {
    gameState = "boss";
    lastBossAttackAt = performance.now();
    bossHud.hidden = false;
    playerHeartsOutput.hidden = false;
    shoutButton.hidden = false;
    gameHint.innerHTML = '<span class="hint-dot" aria-hidden="true"></span> Évite les bijoux et appuie sur Espace pour crier « Glissade ! »';
    hideOverlay();
  });
  continueButton.addEventListener("click", continueEndlessDescent);
  shoutButton.addEventListener("click", () => shoutAtAntoine(performance.now()));
  colorInput.addEventListener("input", () => chooseColor(colorInput.value, "Ma couleur"));
  swatches.forEach((swatch) => {
    swatch.addEventListener("click", () => chooseColor(swatch.dataset.color, swatch.dataset.name));
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Space" && ["bossIntro", "boss"].includes(gameState)) {
      event.preventDefault();
      if (!event.repeat) shoutAtAntoine(performance.now());
      return;
    }

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowLeft", "ArrowRight", "a", "d"].includes(key)) {
      event.preventDefault();
      keysDown.add(key);
    }
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keysDown.delete(key);
  });
  window.addEventListener("blur", () => {
    keysDown.clear();
    steeringDirection = 0;
  });

  for (const [button, direction] of [[leftButton, -1], [rightButton, 1]]) {
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      setSteering(direction);
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", () => setSteering(0));
    button.addEventListener("pointercancel", () => setSteering(0));
    button.addEventListener("lostpointercapture", () => setSteering(0));
  }

  bestTime = loadBestTime();
  appearance = loadAppearance();
  syncAppearanceInputs();
  chooseColor(sledColor, "Orange givré");
  drawScene(0);
  animationFrame = window.requestAnimationFrame(frame);

  window.addEventListener("pagehide", () => window.cancelAnimationFrame(animationFrame), { once: true });
})();
