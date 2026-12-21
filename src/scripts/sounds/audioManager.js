class VisibilityManager {
  constructor() {
    this.init();
  }

  init() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.muteAllMedia();
      } else {
        this.unmuteAllMedia();
      }
    });

    window.addEventListener('blur', () => this.muteAllMedia());
    window.addEventListener('focus', () => this.unmuteAllMedia());
    window.addEventListener('pagehide', () => this.muteAllMedia());
    window.addEventListener('pageshow', () => this.unmuteAllMedia());
    document.addEventListener('freeze', () => this.muteAllMedia());
    document.addEventListener('resume', () => this.unmuteAllMedia());

    // Глобальний запобіжник: два треки НІКОЛИ не можуть грати одночасно
    document.addEventListener(
      'play',
      (e) => {
        const audio = e.target;
        if (!(audio instanceof HTMLAudioElement)) return;
        if (audio.id !== 'backgroundMusic' && audio.id !== 'gameMusic') return;

        const inGame = this.isGameSceneActive();
        const isInactive = this.isPageInactive();

        if (audio.id === 'backgroundMusic') {
          if (inGame) {
            audio.pause();
            audio.muted = true;
            return;
          }
          const gameMusic = document.getElementById('gameMusic');
          if (gameMusic) {
            gameMusic.pause();
            gameMusic.muted = true;
          }
          if (isInactive) {
            audio.muted = true;
          }
        }

        if (audio.id === 'gameMusic') {
          if (!inGame || this.isGameManuallyBlocked()) {
            audio.pause();
            audio.muted = true;
            return;
          }
          const backgroundMusic = document.getElementById('backgroundMusic');
          if (backgroundMusic) {
            backgroundMusic.pause();
            backgroundMusic.muted = true;
          }
          if (isInactive) {
            audio.muted = true;
          }
        }
      },
      true
    );

    const unmuteOnUserGesture = (e) => {
      if (document.hidden) return;
      if (e.target && e.target.closest('#pauseButton')) return;
      this.unmuteAllMedia();
    };

    document.addEventListener('pointerdown', unmuteOnUserGesture, { passive: true });
    document.addEventListener('touchstart', unmuteOnUserGesture, { passive: true });
    document.addEventListener('keydown', unmuteOnUserGesture);
  }

  isPageInactive() {
    return (
      document.hidden ||
      (typeof document.hasFocus === 'function' && !document.hasFocus())
    );
  }

  isGameSceneActive() {
    const gamePanel = document.getElementById('gamePanel');
    return Boolean(
      gamePanel &&
      (gamePanel.style.display === 'flex' ||
        gamePanel.classList.contains('show'))
    );
  }

  isGameManuallyBlocked() {
    const isPaused =
      window.gamePause &&
      typeof window.gamePause.getIsPaused === 'function' &&
      window.gamePause.getIsPaused();
    const isWon =
      window.victoryHandler &&
      typeof window.victoryHandler.isGameWon === 'function' &&
      window.victoryHandler.isGameWon();
    const isDefeat = window.gameTimer && window.gameTimer.isDefeatShowing;
    return Boolean(isPaused || isWon || isDefeat);
  }

  muteAllMedia() {
    const backgroundMusic = document.getElementById('backgroundMusic');
    const gameMusic = document.getElementById('gameMusic');

    if (backgroundMusic) backgroundMusic.muted = true;
    if (gameMusic) gameMusic.muted = true;
  }

  unmuteAllMedia() {
    if (this.isPageInactive()) return;

    const backgroundMusic = document.getElementById('backgroundMusic');
    const gameMusic = document.getElementById('gameMusic');
    const inGame = this.isGameSceneActive();

    if (inGame) {
      if (backgroundMusic) {
        backgroundMusic.pause();
        backgroundMusic.muted = true;
      }
      if (gameMusic) {
        gameMusic.muted = false;
      }
    } else {
      if (gameMusic) {
        gameMusic.pause();
        gameMusic.muted = true;
      }
      // Не знімаємо mute під час 1-секундної тихої підготовки звуку в splash.js
      if (backgroundMusic && !window.__bgMusicStartTimer) {
        backgroundMusic.muted = false;
      }
    }
  }
}

window.visibilityManager = new VisibilityManager();