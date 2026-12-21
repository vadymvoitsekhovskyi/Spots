class GamePanel {
  constructor() {
    this.grid = [];
    this.emptyPosition = { row: 3, col: 3 };
    this.gridSize = 4;
    this.backgroundMusic = document.getElementById('backgroundMusic');
    this.gameMusic = document.getElementById('gameMusic');
    this.loadingScreen = document.getElementById('loadingScreen');
    this.fadeOverlay = document.getElementById('fadeOverlay');
    this.modalOverlay = document.getElementById('modalOverlay');
    this.backgroundVideo = document.getElementById('backgroundVideo');
    this.gameBackgroundVideo = document.getElementById('gameBackgroundVideo');
    this.animationTimeouts = [];
    this.isInitializing = false;
    this.isTransitioning = false;
    this.buttonsBound = false;
    this.updateGridSize();
    this.initializeGrid();
    this.bindEvents();
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  waitForNextFrames(count = 2) {
    return new Promise((resolve) => {
      const step = (remaining) => {
        if (remaining <= 0) {
          resolve();
        } else {
          requestAnimationFrame(() => step(remaining - 1));
        }
      };
      step(count);
    });
  }

  waitForVideoReady(video, timeoutMs = 4000) {
    if (!video) return Promise.resolve();

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener('canplay', done);
        video.removeEventListener('playing', done);
        video.removeEventListener('loadeddata', done);
        video.removeEventListener('error', done);
        resolve();
      };

      const timer = setTimeout(done, timeoutMs);

      video.muted = true;
      video.playsInline = true;
      video.classList.add('show');

      if (video.readyState === 0) {
        video.load();
      }

      video.play().catch(() => { });

      if (video.readyState >= 3) {
        done();
        return;
      }

      video.addEventListener('canplay', done);
      video.addEventListener('playing', done);
      video.addEventListener('loadeddata', done);
      video.addEventListener('error', done);
    });
  }

  waitForAudioReady(audio, shouldPlay = true, timeoutMs = 3000) {
    if (!audio) return Promise.resolve();

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        audio.removeEventListener('canplay', done);
        audio.removeEventListener('canplaythrough', done);
        audio.removeEventListener('error', done);

        if (shouldPlay) {
          const gamePanel = document.getElementById('gamePanel');
          const inGame = Boolean(
            gamePanel &&
            (gamePanel.style.display === 'flex' || gamePanel.classList.contains('show'))
          );
          const isWrongTrack =
            (audio.id === 'gameMusic' && !inGame) ||
            (audio.id === 'backgroundMusic' && inGame);

          if (!isWrongTrack) {
            const other = document.getElementById(
              audio.id === 'gameMusic' ? 'backgroundMusic' : 'gameMusic'
            );
            if (other) {
              other.pause();
              other.muted = true;
              delete other.dataset.wasPlaying;
            }

            audio.currentTime = 0;
            const isPageInactive =
              document.hidden ||
              (typeof document.hasFocus === 'function' && !document.hasFocus());

            audio.muted = isPageInactive;
            audio.play().catch(() => { });

            if (isPageInactive) {
              audio.dataset.wasPlaying = 'true';
            } else {
              delete audio.dataset.wasPlaying;
              audio.play().catch(() => { });
            }
          }
        }
        resolve();
      };

      const timer = setTimeout(done, timeoutMs);

      if (window.soundManager) {
        const vol = window.soundManager.getCurrentVolume();
        const muted = window.soundManager.isSoundMuted();
        audio.volume = muted ? 0 : vol;
      }

      if (audio.readyState === 0) {
        audio.load();
      }

      if (audio.readyState >= 3) {
        done();
        return;
      }

      audio.addEventListener('canplay', done);
      audio.addEventListener('canplaythrough', done);
      audio.addEventListener('error', done);
    });
  }

  waitForImageReady(src, timeoutMs = 3000) {
    return new Promise((resolve) => {
      const img = new Image();
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };

      const timer = setTimeout(done, timeoutMs);
      img.onload = done;
      img.onerror = done;
      img.src = src;

      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(() => { });
      }
    });
  }

  async showLoadingOverlay() {
    if (!this.loadingScreen) return;
    this.loadingScreen.style.display = 'flex';
    void this.loadingScreen.offsetWidth;
    this.loadingScreen.classList.add('show');
    await this.delay(350);
  }

  async hideLoadingOverlay() {
    if (!this.loadingScreen) return;
    this.loadingScreen.classList.remove('show');
    await this.delay(350);
    this.loadingScreen.style.display = 'none';
  }

  updateGridSize() {
    if (window.gameplayManager) {
      this.gridSize = window.gameplayManager.getGridSize();
    } else {
      this.gridSize = 4;
    }
    this.emptyPosition = { row: this.gridSize - 1, col: this.gridSize - 1 };
  }

  initializeGrid() {
    this.grid = [];
    for (let i = 0; i < this.gridSize; i++) {
      this.grid[i] = [];
      for (let j = 0; j < this.gridSize; j++) {
        if (i === this.gridSize - 1 && j === this.gridSize - 1) {
          this.grid[i][j] = 0;
        } else {
          this.grid[i][j] = i * this.gridSize + j + 1;
        }
      }
    }
  }

  shuffleGrid() {
    const numbers = [];
    const totalCells = this.gridSize * this.gridSize;

    for (let i = 1; i < totalCells; i++) {
      numbers.push(i);
    }

    for (let i = numbers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
    }

    let index = 0;
    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        if (i === this.gridSize - 1 && j === this.gridSize - 1) {
          this.grid[i][j] = 0;
          this.emptyPosition = { row: i, col: j };
        } else {
          this.grid[i][j] = numbers[index];
          index++;
        }
      }
    }
  }

  clearAnimationTimeouts() {
    this.animationTimeouts.forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    this.animationTimeouts = [];
  }

  pauseInitialization() {
    if (!this.isInitializing) return;

    this.clearAnimationTimeouts();

    const panelGrid = document.getElementById('panelGrid');
    if (!panelGrid) return;

    panelGrid.setAttribute('data-grid-size', this.gridSize);
    const cells = panelGrid.querySelectorAll('.panel-cell:not(.animate-in)');

    this.pendingCells = Array.from(cells).map((cell) => ({
      element: cell,
      row: parseInt(cell.getAttribute('data-row')),
      col: parseInt(cell.getAttribute('data-col'))
    }));
  }

  resumeInitialization() {
    if (!this.isInitializing) return;

    this.clearAnimationTimeouts();

    const panelGrid = document.getElementById('panelGrid');
    if (!panelGrid) {
      this.isInitializing = false;
      return;
    }

    const fromPending = (this.pendingCells || [])
      .map((item) => item.element)
      .filter((el) => el && el.isConnected && !el.classList.contains('animate-in'));

    const pending =
      fromPending.length > 0
        ? fromPending
        : Array.from(panelGrid.querySelectorAll('.panel-cell:not(.animate-in)'));

    this.pendingCells = [];

    pending.forEach((cell, index) => {
      const delay = index * 100;
      const timeoutId = setTimeout(() => {
        if (!window.gamePause || !window.gamePause.getIsPaused()) {
          cell.classList.add('animate-in');
        }
      }, delay);
      this.animationTimeouts.push(timeoutId);
    });

    const finalTimeoutId = setTimeout(() => {
      if (window.gamePause && window.gamePause.getIsPaused()) return;
      if (window.gameMechanics) {
        window.gameMechanics.initializeMechanics();
      }
      panelGrid.querySelectorAll('.panel-cell').forEach((cell) => {
        cell.style.opacity = '1';
        cell.classList.remove('animate-in');
      });
      this.isInitializing = false;
    }, pending.length * 100 + 550);
    this.animationTimeouts.push(finalTimeoutId);
  }

  showGameButtons() {
    const backButton = document.getElementById('backButton');
    const shuffleButton = document.getElementById('shuffleButton');
    const gameSettingsButton = document.getElementById('gameSettingsButton');
    const settingsButton = document.getElementById('settingsButton');

    backButton.style.display = 'block';
    shuffleButton.style.display = 'block';
    gameSettingsButton.style.display = 'block';
    settingsButton.style.display = 'none';
  }

  showBackButton() {
    this.showGameButtons();
  }

  shuffleAndRender() {
    if (window.victoryHandler) {
      window.victoryHandler.resetVictoryState();
      if (window.gameTimer) {
        window.gameTimer.resetTimer();
        window.gameTimer.startTimer();
      }
    }

    if (window.gamePause) {
      window.gamePause.resetPauseState();
    }

    const gameSettingsButton = document.getElementById('gameSettingsButton');
    if (gameSettingsButton) {
      gameSettingsButton.disabled = false;
      gameSettingsButton.style.opacity = '';
      gameSettingsButton.style.pointerEvents = '';
    }

    this.updateGridSize();
    this.initializeGrid();
    this.shuffleGrid();
    this.renderPanel();
  }

  hideTiles() {
    const panelGrid = document.getElementById('panelGrid');
    if (panelGrid) {
      panelGrid.classList.add('tiles-hidden');
    }
  }

  showTiles() {
    const panelGrid = document.getElementById('panelGrid');
    if (panelGrid) {
      panelGrid.classList.remove('tiles-hidden');
    }
  }

  showConfirmModal() {
    if (this.modalOverlay.style.display === 'flex') return;

    const wasAlreadyPaused = window.gamePause && window.gamePause.getIsPaused();

    if (!wasAlreadyPaused) {
      if (window.gameTimer && window.gameTimer.isGameRunning()) {
        window.gameTimer.pauseTimer();
      }
      if (window.gameMechanics) {
        window.gameMechanics.setVictoryState(true);
      }
      if (this.isInitializing) {
        this.pauseInitialization();
      }
      this.hideTiles();
    }

    this.modalOverlay.style.display = 'flex';

    const confirmButton = document.getElementById('confirmButton');
    const cancelButton = document.getElementById('cancelButton');

    const confirmHandler = () => {
      this.modalOverlay.style.display = 'none';
      this.hidePanel();
      confirmButton.removeEventListener('click', confirmHandler);
      cancelButton.removeEventListener('click', cancelHandler);
    };

    const cancelHandler = () => {
      this.modalOverlay.style.display = 'none';

      if (!wasAlreadyPaused) {
        if (window.gameTimer && window.gameTimer.isTimerPaused()) {
          window.gameTimer.resumeTimer();
        }
        if (window.gameMechanics) {
          window.gameMechanics.setVictoryState(false);
        }

        this.showTiles();
        if (this.isInitializing) {
          this.resumeInitialization();
        }
      }

      confirmButton.removeEventListener('click', confirmHandler);
      cancelButton.removeEventListener('click', cancelHandler);
    };

    confirmButton.addEventListener('click', confirmHandler);
    cancelButton.addEventListener('click', cancelHandler);
  }

  renderPanel() {
    this.showTiles();
    this.clearAnimationTimeouts();
    this.pendingCells = [];
    this.isInitializing = true;

    const panelGrid = document.getElementById('panelGrid');
    panelGrid.innerHTML = '';
    panelGrid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
    panelGrid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

    let fontSize;
    if (this.gridSize === 3) {
      fontSize = window.innerWidth <= 768 ? '48px' : '100px';
    } else if (this.gridSize === 4) {
      fontSize = window.innerWidth <= 768 ? '36px' : '80px';
    } else {
      fontSize = window.innerWidth <= 768 ? '24px' : '64px';
    }

    for (let i = 0; i < this.gridSize; i++) {
      for (let j = 0; j < this.gridSize; j++) {
        const cell = document.createElement('div');
        cell.className = 'panel-cell';
        cell.setAttribute('data-row', i);
        cell.setAttribute('data-col', j);
        cell.style.opacity = '0';
        cell.style.fontSize = fontSize;

        if (this.grid[i][j] === 0) {
          cell.classList.add('empty');
          cell.textContent = '';
        } else {
          cell.textContent = this.grid[i][j];
        }

        panelGrid.appendChild(cell);

        const delay = (i * this.gridSize + j) * 100;
        const timeoutId = setTimeout(() => {
          if (!window.gamePause || !window.gamePause.getIsPaused()) {
            cell.classList.add('animate-in');
          }
        }, delay);
        this.animationTimeouts.push(timeoutId);
      }
    }

    const totalCells = this.gridSize * this.gridSize;
    const finalTimeoutId = setTimeout(() => {
      if (window.gameMechanics && (!window.gamePause || !window.gamePause.getIsPaused())) {
        window.gameMechanics.initializeMechanics();
      }
      document.querySelectorAll('#panelGrid .panel-cell.animate-in').forEach((cell) => {
        cell.style.opacity = '1';
        cell.classList.remove('animate-in');
      });
      this.isInitializing = false;
    }, totalCells * 100 + 500);
    this.animationTimeouts.push(finalTimeoutId);
  }

  async showPanel() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    const mainMenu = document.getElementById('mainMenu');
    const gamePanel = document.getElementById('gamePanel');
    const panelGrid = document.getElementById('panelGrid');
    const gameSettingsButton = document.getElementById('gameSettingsButton');

    await this.showLoadingOverlay();

    if (mainMenu) {
      mainMenu.style.display = 'none';
      mainMenu.style.opacity = '';
      mainMenu.style.transform = '';
    }
    if (window.mainBgVideoLoop) {
      window.mainBgVideoLoop.stop();
    } else if (this.backgroundVideo) {
      this.backgroundVideo.classList.remove('show');
      this.backgroundVideo.pause();
    }
    if (window.__bgMusicStartTimer) {
      clearTimeout(window.__bgMusicStartTimer);
      window.__bgMusicStartTimer = null;
    }
    if (this.backgroundMusic) {
      this.backgroundMusic.pause();
      this.backgroundMusic.currentTime = 0;
      delete this.backgroundMusic.dataset.wasPlaying;
    }

    if (window.gamePause) {
      window.gamePause.resetPauseState();
    }
    if (window.victoryHandler) {
      window.victoryHandler.gameWon = false;
    }
    if (window.gameMechanics) {
      window.gameMechanics.setVictoryState(false);
    }
    if (gameSettingsButton) {
      gameSettingsButton.disabled = false;
      gameSettingsButton.style.opacity = '';
      gameSettingsButton.style.pointerEvents = '';
    }

    this.updateGridSize();
    if (panelGrid) {
      panelGrid.innerHTML = '';
      panelGrid.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
      panelGrid.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;
    }
    this.showTiles();

    if (gamePanel) {
      gamePanel.style.display = 'flex';
      gamePanel.classList.add('show');
    }
    this.showGameButtons();

    if (window.gameTimer) {
      window.gameTimer.resetTimer();
    }

    await Promise.all([
      this.waitForVideoReady(this.gameBackgroundVideo),
      this.waitForAudioReady(this.gameMusic, true),
      this.waitForImageReady('src/resources/panel.jpg'),
      this.waitForNextFrames(2),
      this.delay(300)
    ]);

    await this.hideLoadingOverlay();

    this.initializeGrid();
    this.shuffleGrid();
    this.renderPanel();

    if (window.gameTimer) {
      window.gameTimer.startTimer();
    }

    this.isTransitioning = false;
  }

  async hidePanel() {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.clearAnimationTimeouts();
    this.pendingCells = [];
    this.isInitializing = false;

    const mainMenu = document.getElementById('mainMenu');
    const gamePanel = document.getElementById('gamePanel');
    const panelGrid = document.getElementById('panelGrid');
    const backButton = document.getElementById('backButton');
    const shuffleButton = document.getElementById('shuffleButton');
    const gameSettingsButton = document.getElementById('gameSettingsButton');
    const settingsButton = document.getElementById('settingsButton');

    if (window.gameTimer) {
      window.gameTimer.stopTimer();
      window.gameTimer.hideTimer();
    }
    if (window.__bgMusicStartTimer) {
      clearTimeout(window.__bgMusicStartTimer);
      window.__bgMusicStartTimer = null;
    }
    if (this.gameMusic) {
      this.gameMusic.pause();
      this.gameMusic.currentTime = 0;
      delete this.gameMusic.dataset.wasPlaying;
    }

    if (window.fallingAnimation) {
      window.fallingAnimation.clearAll();
    }

    if (window.victoryHandler) {
      window.victoryHandler.gameWon = false;
    }

    await this.showLoadingOverlay();

    if (this.gameBackgroundVideo) {
      this.gameBackgroundVideo.classList.remove('show');
      this.gameBackgroundVideo.pause();
    }

    if (backButton) backButton.style.display = 'none';
    if (shuffleButton) shuffleButton.style.display = 'none';
    if (gameSettingsButton) gameSettingsButton.style.display = 'none';

    if (panelGrid) {
      panelGrid.innerHTML = '';
    }
    this.showTiles();

    if (gamePanel) {
      gamePanel.classList.remove('show');
      gamePanel.style.display = 'none';
      gamePanel.style.transform = '';
      gamePanel.style.opacity = '';
    }

    if (window.gamePause) {
      window.gamePause.resetPauseState();
    }

    if (settingsButton) {
      settingsButton.style.display = 'block';
    }
    if (mainMenu) {
      mainMenu.style.display = 'flex';
      mainMenu.style.opacity = '1';
      mainMenu.style.transform = 'scale(1)';
    }

    await Promise.all([
      window.mainBgVideoLoop
        ? window.mainBgVideoLoop.waitReady()
        : this.waitForVideoReady(this.backgroundVideo),
      this.waitForAudioReady(this.backgroundMusic, true),
      this.waitForNextFrames(2),
      this.delay(300)
    ]);

    await this.hideLoadingOverlay();
    this.isTransitioning = false;
  }

  bindEvents() {
    const attach = () => {
      if (this.buttonsBound) return;

      const newGameButton = document.getElementById('newGameButton');
      const backButton = document.getElementById('backButton');
      const shuffleButton = document.getElementById('shuffleButton');
      const gameSettingsButton = document.getElementById('gameSettingsButton');

      if (!newGameButton) return;
      this.buttonsBound = true;

      newGameButton.addEventListener('click', () => {
        this.showPanel();
      });

      if (backButton) {
        backButton.addEventListener('click', () => {
          this.showConfirmModal();
        });
      }

      if (shuffleButton) {
        shuffleButton.addEventListener('click', () => {
          this.shuffleAndRender();
        });
      }

      if (gameSettingsButton) {
        gameSettingsButton.addEventListener('click', () => {
          if (window.settingsModal) {
            window.settingsModal.openModal();
          }
        });
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attach);
    } else {
      attach();
    }
  }

  getGridSize() {
    return this.gridSize;
  }
}

window.gamePanel = new GamePanel();