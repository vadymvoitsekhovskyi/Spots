class ClickSoundManager {
  constructor() {
    this.clickSound = null;
    this.volume = 0.5;
    this.enabled = true;
    this.lastPlayTime = 0;
    this.minIntervalMs = 50;
    this.init();
  }

  init() {
    this.clickSound = new Audio();
    this.clickSound.preload = 'auto';
    this.clickSound.src = 'src/resources/click.mp3';
    this.updateVolumeFromSoundManager();
    this.addClickHandlers();
  }

  updateVolumeFromSoundManager() {
    if (window.soundManager) {
      const sfxVolume = window.soundManager.getCurrentSfxVolume();
      const isMuted = window.soundManager.isSfxSoundMuted();
      this.volume = isMuted ? 0 : sfxVolume;
      this.clickSound.volume = this.volume;
    }
  }

  addClickHandlers() {
    document.addEventListener('click', (event) => {
      const buttonElement = this.getTargetButton(event.target);
      if (buttonElement && !this.isPauseButton(buttonElement)) {
        this.playClickSound();
      }
    });
  }

  getTargetButton(element) {
    if (!element || !element.closest) return null;
    return element.closest(this.getButtonSelectors());
  }

  isButton(element) {
    return Boolean(this.getTargetButton(element));
  }

  isPauseButton(element) {
    return Boolean(
      element &&
      (element.id === 'pauseButton' ||
        element.classList.contains('pause-button') ||
        element.closest('#pauseButton, .pause-button'))
    );
  }

  getButtonSelectors() {
    return 'button, .game-button, .back-button, .modal-button, [role="button"]';
  }

  playClickSound() {
    if (!this.enabled) return;

    const now = performance.now();
    if (now - this.lastPlayTime < this.minIntervalMs) return;
    this.lastPlayTime = now;

    try {
      this.updateVolumeFromSoundManager();
      this.clickSound.pause();
      this.clickSound.currentTime = 0;
      this.clickSound.play().catch((error) => {
        console.log('Click sound autoplay prevented:', error);
      });
    } catch (error) {
      console.log('Error playing click sound:', error);
    }
  }

  setClickSound(audioSrc) {
    this.clickSound.src = audioSrc;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  setVolume(volume) {
    this.volume = volume;
    if (this.clickSound) {
      this.clickSound.volume = volume;
    }
  }
}

function initClickSoundManager() {
  if (!window.clickSoundManager) {
    window.clickSoundManager = new ClickSoundManager();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initClickSoundManager);
} else {
  initClickSoundManager();
}