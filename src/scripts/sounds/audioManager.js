class VisibilityManager {
  constructor() {
    this.init();
  }

  init() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pauseAllMedia();
      } else {
        this.resumeAllMedia();
      }
    });

    window.addEventListener('blur', () => {
      this.pauseAllMedia();
    });

    window.addEventListener('focus', () => {
      this.resumeAllMedia();
    });

    window.addEventListener('pagehide', () => {
      this.pauseAllMedia();
    });
  }

  isGameSceneActive() {
    const gamePanel = document.getElementById('gamePanel');
    return Boolean(
      gamePanel &&
      (gamePanel.style.display === 'flex' ||
        gamePanel.classList.contains('show'))
    );
  }

  pauseAllMedia() {
    const backgroundMusic = document.getElementById('backgroundMusic');
    const gameMusic = document.getElementById('gameMusic');

    if (backgroundMusic && !backgroundMusic.paused) {
      backgroundMusic.pause();
      backgroundMusic.dataset.wasPlaying = 'true';
    }

    if (gameMusic && !gameMusic.paused) {
      gameMusic.pause();
      gameMusic.dataset.wasPlaying = 'true';
    }
  }

  resumeAllMedia() {
    if (document.hidden) return;

    const backgroundMusic = document.getElementById('backgroundMusic');
    const gameMusic = document.getElementById('gameMusic');
    const inGame = this.isGameSceneActive();

    if (inGame) {
      if (backgroundMusic) {
        backgroundMusic.pause();
        delete backgroundMusic.dataset.wasPlaying;
      }

      const isGamePaused =
        window.gamePause &&
        typeof window.gamePause.getIsPaused === 'function' &&
        window.gamePause.getIsPaused();

      if (
        gameMusic &&
        gameMusic.dataset.wasPlaying === 'true' &&
        !isGamePaused
      ) {
        gameMusic
          .play()
          .catch((e) => console.log('Autoplay prevented:', e));
      }
      if (gameMusic) {
        delete gameMusic.dataset.wasPlaying;
      }
    } else {
      if (gameMusic) {
        gameMusic.pause();
        delete gameMusic.dataset.wasPlaying;
      }

      if (backgroundMusic && backgroundMusic.dataset.wasPlaying === 'true') {
        backgroundMusic
          .play()
          .catch((e) => console.log('Autoplay prevented:', e));
        delete backgroundMusic.dataset.wasPlaying;
      }
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.visibilityManager = new VisibilityManager();
});