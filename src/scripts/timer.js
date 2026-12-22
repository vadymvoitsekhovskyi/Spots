class DefeatRainAnimation {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.drops = [];
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.isMobile = false;
    this.isAnimating = false;
    this.rafId = null;
    this.fadeTimer = null;
    this.lastFrameTime = 0;
    this.boundResize = () => this.resize();
  }

  ensureCanvas() {
    if (this.canvas && this.canvas.isConnected) return this.canvas;
    const existing = document.getElementById('defeatRainCanvas');
    if (existing) {
      this.canvas = existing;
      this.ctx = this.canvas.getContext('2d');
      return this.canvas;
    }
    if (!document.body) return null;

    const canvas = document.createElement('canvas');
    canvas.className = 'defeat-rain-canvas';
    canvas.id = 'defeatRainCanvas';
    document.body.appendChild(canvas);
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    return this.canvas;
  }

  isMobileDevice() {
    const hasMobileUA =
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
    const hasCoarsePointerOnly =
      window.matchMedia &&
      window.matchMedia('(pointer: coarse)').matches &&
      !window.matchMedia('(pointer: fine)').matches;

    return hasMobileUA || hasCoarsePointerOnly || window.innerWidth <= 768;
  }

  resize() {
    if (!this.canvas || !this.ctx) return;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  createDrops() {
    const count = this.isMobile ? 26 : 52;
    this.drops = new Array(count);

    for (let i = 0; i < count; i++) {
      const layer = i % 3 === 0 ? 1 : 0;
      const len = layer === 1
        ? (this.isMobile ? 20 + Math.random() * 14 : 24 + Math.random() * 18)
        : (this.isMobile ? 12 + Math.random() * 10 : 14 + Math.random() * 12);
      const speedY = layer === 1
        ? (this.isMobile ? 430 + Math.random() * 140 : 540 + Math.random() * 180)
        : (this.isMobile ? 320 + Math.random() * 110 : 410 + Math.random() * 140);

      this.drops[i] = {
        layer,
        x: Math.random() * (this.width + 80),
        y: Math.random() * this.height,
        len,
        speedY,
        vx: -38,
        vxLen: -(len * 0.08),
      };
    }
  }

  start() {
    this.clearAll();
    const canvas = this.ensureCanvas();
    if (!canvas || !this.ctx) return;

    this.isMobile = this.isMobileDevice();
    this.resize();
    this.createDrops();
    this.isAnimating = true;

    window.addEventListener('resize', this.boundResize);

    requestAnimationFrame(() => {
      if (this.isAnimating && this.canvas) {
        this.canvas.classList.add('show');
      }
    });

    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.animate(now));
  }

  animate(now) {
    if (!this.isAnimating || !this.ctx || this.width === 0 || this.height === 0) {
      this.rafId = null;
      return;
    }

    const dt = Math.max(0, Math.min((now - this.lastFrameTime) / 1000, 0.05));
    this.lastFrameTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.lineCap = 'round';

    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      d.x += d.vx * dt;
      d.y += d.speedY * dt;

      if (d.y > this.height + 24 || d.x < -30) {
        d.x = Math.random() * (this.width + 80);
        d.y = -d.len - Math.random() * 60;
      }
    }

    ctx.strokeStyle = 'rgba(170, 208, 248, 0.32)';
    ctx.lineWidth = this.isMobile ? 1.2 : 1.4;
    ctx.beginPath();
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.layer !== 0) continue;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.vxLen, d.y + d.len);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(210, 232, 255, 0.52)';
    ctx.lineWidth = this.isMobile ? 1.6 : 1.9;
    ctx.beginPath();
    for (let i = 0; i < this.drops.length; i++) {
      const d = this.drops[i];
      if (d.layer !== 1) continue;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.vxLen, d.y + d.len);
    }
    ctx.stroke();

    this.rafId = requestAnimationFrame((t) => this.animate(t));
  }

  fadeOutAndStop(durationMs = 600) {
    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (!this.isAnimating && !this.rafId) {
      this.clearAll();
      return;
    }

    if (this.canvas) {
      this.canvas.classList.remove('show');
    }

    this.fadeTimer = setTimeout(() => {
      this.fadeTimer = null;
      this.clearAll();
    }, durationMs);
  }

  clearAll() {
    this.isAnimating = false;

    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    window.removeEventListener('resize', this.boundResize);

    if (this.canvas) {
      this.canvas.classList.remove('show');
    }
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.width, this.height);
    }
    this.drops = [];
  }
}

class GameTimer {
  constructor() {
    this.timeLeft = 300;
    this.totalTime = 300;
    this.timerInterval = null;
    this.isRunning = false;
    this.isPaused = false;
    this.warningPlayed = false;
    this.timerContainer = null;
    this.timerText = null;
    this.defeatSound = null;
    this.warningSound = null;
    this.defeatOverlay = null;
    this.defeatImages = null;
    this.defeatRain = new DefeatRainAnimation();
    this.defeatTimeouts = [];
    this.isDefeatShowing = false;
    this.isWarningPlaying = false;
    this.warningStartTime = null;
    this.initializeTimer();
    this.initializeDefeatElements();
  }

  clearDefeatTimeouts() {
    for (let i = 0; i < this.defeatTimeouts.length; i++) {
      clearTimeout(this.defeatTimeouts[i]);
    }
    this.defeatTimeouts = [];
  }

  initializeTimer() {
    this.timerContainer = document.createElement('div');
    this.timerContainer.className = 'timer-container';
    this.timerContainer.id = 'timerContainer';
    this.timerText = document.createElement('div');
    this.timerText.className = 'timer-text';
    this.timerText.textContent = this.formatTime(this.timeLeft);
    this.timerContainer.appendChild(this.timerText);
    document.body.appendChild(this.timerContainer);
  }

  initializeDefeatElements() {
    this.warningSound = document.createElement('audio');
    this.warningSound.src = 'src/resources/timer.mp3';
    this.warningSound.preload = 'auto';
    document.body.appendChild(this.warningSound);

    this.warningSound.addEventListener('ended', () => {
      this.isWarningPlaying = false;
    });

    this.defeatSound = document.createElement('audio');
    this.defeatSound.src = 'src/resources/defeat.mp3';
    this.defeatSound.preload = 'auto';
    document.body.appendChild(this.defeatSound);

    this.defeatOverlay = document.createElement('div');
    this.defeatOverlay.className = 'victory-overlay';
    this.defeatOverlay.id = 'defeatOverlay';
    document.body.appendChild(this.defeatOverlay);

    this.defeatImages = document.createElement('div');
    this.defeatImages.className = 'victory-images';
    this.defeatImages.id = 'defeatImages';

    const defeatImage = document.createElement('img');
    defeatImage.src = 'src/resources/defeat.png';
    defeatImage.alt = '...';
    defeatImage.className = 'victory-image';

    this.defeatImages.appendChild(defeatImage);
    document.body.appendChild(this.defeatImages);
  }

  updateVolumeFromSoundManager() {
    if (window.soundManager) {
      const sfxVolume = window.soundManager.getCurrentSfxVolume();
      const isMuted = window.soundManager.isSfxSoundMuted();

      if (this.warningSound) {
        this.warningSound.volume = isMuted ? 0 : sfxVolume;
      }
      if (this.defeatSound) {
        this.defeatSound.volume = isMuted ? 0 : sfxVolume;
      }
    }
  }

  formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(safeSeconds / 60);
    const secs = safeSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  startTimer() {
    if (window.gameplayManager && window.gameplayManager.getTimerDisabled()) {
      this.timerContainer.classList.remove('show');
      return;
    }

    if (this.isRunning) return;

    this.isRunning = true;
    this.timeLeft = this.totalTime;
    this.warningPlayed = false;
    this.warningStartTime = null;
    this.isWarningPlaying = false;
    this.timerContainer.classList.add('show');
    this.timerContainer.classList.remove('warning');
    this.timerText.classList.remove('warning');
    this.timerText.textContent = this.formatTime(this.timeLeft);
    this.timerInterval = setInterval(() => {
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      this.timerText.textContent = this.formatTime(this.timeLeft);

      if (this.timeLeft < 30 && !this.warningPlayed) {
        this.warningPlayed = true;
        this.playWarning();
      }

      if (this.timeLeft <= 0) {
        this.triggerDefeat();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this.isRunning = false;

    if (this.warningSound && this.isWarningPlaying) {
      this.warningSound.pause();
      this.warningSound.currentTime = 0;
      this.isWarningPlaying = false;
      this.warningStartTime = null;
    }
  }

  pauseTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    this.isPaused = true;

    if (this.warningSound && this.isWarningPlaying && !this.warningSound.paused) {
      this.warningSound.pause();
    }

    if (this.timerText.classList.contains('warning')) {
      this.timerText.style.animationPlayState = 'paused';
    }
  }

  resumeTimer() {
    if (!this.isRunning || !this.isPaused) return;

    this.isPaused = false;

    if (this.timeLeft < 30 && this.warningPlayed && this.isWarningPlaying && this.warningSound.paused) {
      this.updateVolumeFromSoundManager();
      this.warningSound.play().catch(() => { });
    }

    if (this.timerText.classList.contains('warning')) {
      this.timerText.style.animationPlayState = 'running';
    }

    this.timerInterval = setInterval(() => {
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      this.timerText.textContent = this.formatTime(this.timeLeft);

      if (this.timeLeft < 30 && !this.warningPlayed) {
        this.warningPlayed = true;
        this.playWarning();
      }

      if (this.timeLeft <= 0) {
        this.triggerDefeat();
      }
    }, 1000);
  }

  resetTimer() {
    this.stopTimer();
    this.timeLeft = this.totalTime;
    this.warningPlayed = false;
    this.warningStartTime = null;
    this.timerContainer.classList.remove('warning');
    this.timerText.classList.remove('warning');

    if (!window.gameplayManager || !window.gameplayManager.getTimerDisabled()) {
      this.timerContainer.classList.add('show');
    } else {
      this.timerContainer.classList.remove('show');
    }

    this.timerText.style.animation = '';

    if (this.warningSound) {
      this.warningSound.pause();
      this.warningSound.currentTime = 0;
      this.isWarningPlaying = false;
    }

    if (this.isDefeatShowing) {
      this.hideDefeat(true);
    } else {
      this.defeatRain.clearAll();
    }
  }

  hideTimer() {
    this.timerContainer.classList.remove('show');
  }

  playWarning() {
    this.isWarningPlaying = true;
    this.warningStartTime = Date.now();
    this.updateVolumeFromSoundManager();
    this.warningSound.currentTime = 0;
    this.warningSound.play().catch(() => { });
    this.timerContainer.classList.add('warning');
    this.timerText.classList.add('warning');
  }

  triggerDefeat() {
    this.stopTimer();
    if (this.timerText.classList.contains('warning')) {
      this.timerText.style.animation = 'none';
    }

    if (this.warningSound) {
      this.warningSound.pause();
      this.warningSound.currentTime = 0;
      this.isWarningPlaying = false;
    }

    if (this.isDefeatShowing) return;
    this.clearDefeatTimeouts();
    this.isDefeatShowing = true;

    const backButton = document.getElementById('backButton');
    const shuffleButton = document.getElementById('shuffleButton');
    const gameSettingsButton = document.getElementById('gameSettingsButton');

    if (backButton) {
      backButton.disabled = true;
      backButton.style.opacity = '0.5';
      backButton.style.pointerEvents = 'none';
    }
    if (shuffleButton) {
      shuffleButton.disabled = true;
      shuffleButton.style.opacity = '0.5';
      shuffleButton.style.pointerEvents = 'none';
    }
    if (gameSettingsButton) {
      gameSettingsButton.disabled = true;
      gameSettingsButton.style.opacity = '0.5';
      gameSettingsButton.style.pointerEvents = 'none';
    }

    if (window.gamePause) {
      window.gamePause.disablePauseButton();
    }

    if (window.gameMechanics) {
      window.gameMechanics.setVictoryState(true);
    }

    const gameMusic = document.getElementById('gameMusic');
    if (gameMusic) {
      gameMusic.pause();
    }

    this.updateVolumeFromSoundManager();
    this.defeatSound.currentTime = 0;
    this.defeatSound.play().catch(() => { });
    this.defeatImages.classList.remove('hide', 'show');
    this.defeatOverlay.classList.add('show');

    const showContentTimer = setTimeout(() => {
      this.defeatImages.classList.add('show');
      this.defeatRain.start();
    }, 250);
    this.defeatTimeouts.push(showContentTimer);

    const hideTimer = setTimeout(() => {
      this.hideDefeat(false);
    }, 4700);
    this.defeatTimeouts.push(hideTimer);
  }

  hideDefeat(immediate = false) {
    this.clearDefeatTimeouts();

    if (immediate) {
      this.defeatRain.clearAll();
      this.defeatOverlay.classList.remove('show');
      this.defeatImages.classList.remove('show', 'hide');
      this.isDefeatShowing = false;

      const backButton = document.getElementById('backButton');
      const shuffleButton = document.getElementById('shuffleButton');
      if (backButton) {
        backButton.disabled = false;
        backButton.style.opacity = '';
        backButton.style.pointerEvents = '';
      }
      if (shuffleButton) {
        shuffleButton.disabled = false;
        shuffleButton.style.opacity = '';
        shuffleButton.style.pointerEvents = '';
      }
      return;
    }

    this.defeatImages.classList.remove('show');
    this.defeatImages.classList.add('hide');
    this.defeatRain.fadeOutAndStop(600);

    const hideGlassTimer = setTimeout(() => {
      this.defeatOverlay.classList.remove('show');
    }, 650);
    this.defeatTimeouts.push(hideGlassTimer);

    const finishTimer = setTimeout(() => {
      this.defeatImages.classList.remove('hide');
      this.isDefeatShowing = false;

      const backButton = document.getElementById('backButton');
      const shuffleButton = document.getElementById('shuffleButton');
      if (backButton) {
        backButton.disabled = false;
        backButton.style.opacity = '';
        backButton.style.pointerEvents = '';
      }
      if (shuffleButton) {
        shuffleButton.disabled = false;
        shuffleButton.style.opacity = '';
        shuffleButton.style.pointerEvents = '';
      }
    }, 1350);
    this.defeatTimeouts.push(finishTimer);
  }

  isGameRunning() {
    return this.isRunning;
  }

  getTimeLeft() {
    return this.timeLeft;
  }

  isTimerPaused() {
    return this.isPaused;
  }

  isWarningActive() {
    return this.isWarningPlaying;
  }
}

window.gameTimer = new GameTimer();