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

    const resumeOnUserGesture = (e) => {
      if (e.target && e.target.closest('#pauseButton')) return;
      this.resumeAllMedia();
    };

    document.addEventListener('pointerdown', resumeOnUserGesture, { passive: true });
    document.addEventListener('touchstart', resumeOnUserGesture, { passive: true });
    document.addEventListener('keydown', resumeOnUserGesture);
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

  tryResumeAudio(audio) {
    if (!audio || audio.dataset.wasPlaying !== 'true') return;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          delete audio.dataset.wasPlaying;
        })
        .catch(() => {
          // Залишаємо wasPlaying = 'true', щоб музика увімкнулась при першому кліку/дотику
        });
    } else {
      delete audio.dataset.wasPlaying;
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

      if (isGamePaused) {
        if (gameMusic) delete gameMusic.dataset.wasPlaying;
        return;
      }

      this.tryResumeAudio(gameMusic);
    } else {
      if (gameMusic) {
        gameMusic.pause();
        delete gameMusic.dataset.wasPlaying;
      }

      this.tryResumeAudio(backgroundMusic);
    }
  }
}