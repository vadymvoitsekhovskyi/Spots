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
    const backgroundMusic = document.getElementById('backgroundMusic');
    const gameMusic = document.getElementById('gameMusic');

    if (backgroundMusic && backgroundMusic.dataset.wasPlaying === 'true') {
      backgroundMusic
        .play()
        .catch((e) => console.log('Autoplay prevented:', e));
      delete backgroundMusic.dataset.wasPlaying;
    }

    if (gameMusic && gameMusic.dataset.wasPlaying === 'true') {
      gameMusic.play().catch((e) => console.log('Autoplay prevented:', e));
      delete gameMusic.dataset.wasPlaying;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.visibilityManager = new VisibilityManager();
});