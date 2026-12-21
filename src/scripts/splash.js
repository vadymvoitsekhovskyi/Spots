(function initSplashScreen() {
  function setup() {
    const splashScreen = document.getElementById('splashScreen');
    const mainText = splashScreen ? splashScreen.querySelector('.main-text') : null;
    const mainMenu = document.getElementById('mainMenu');
    const settingsButton = document.getElementById('settingsButton');
    const backgroundVideo = document.getElementById('backgroundVideo');
    const backgroundMusic = document.getElementById('backgroundMusic');

    if (!splashScreen) return;

    if (mainMenu) mainMenu.style.display = 'none';
    if (settingsButton) settingsButton.style.display = 'none';

    function isMobileDevice() {
      const hasMobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
      const hasCoarsePointerOnly =
        window.matchMedia &&
        window.matchMedia('(pointer: coarse)').matches &&
        !window.matchMedia('(pointer: fine)').matches;

      return hasMobileUA || hasCoarsePointerOnly;
    }

    const hintText = isMobileDevice()
      ? 'Натисніть на екран, щоб продовжити'
      : 'Натисніть на будь-яку клавішу, щоб продовжити';

    let splashHint = document.getElementById('splashHint');
    if (!splashHint) {
      splashHint = document.createElement('p');
      splashHint.className = 'splash-hint';
      splashHint.id = 'splashHint';
      splashScreen.appendChild(splashHint);
    }
    splashHint.textContent = hintText;

    let isReady = false;
    let isTransitioning = false;
    let promptDelayTimer = null;

    function showPrompt() {
      if (isReady || isTransitioning) return;
      isReady = true;
      clearTimeout(promptDelayTimer);
      clearTimeout(fallbackTimer);
      splashScreen.classList.add('ready');
      splashHint.classList.add('visible');
    }

    if (mainText) {
      mainText.addEventListener('animationend', (e) => {
        if (e.animationName === 'textAppear') {
          promptDelayTimer = setTimeout(showPrompt, 200);
        }
      });
    }

    const fallbackTimer = setTimeout(showPrompt, 2600);

    function startMusicWithDelay(delayMs) {
      if (!backgroundMusic) return;

      if (window.__bgMusicStartTimer) {
        clearTimeout(window.__bgMusicStartTimer);
        window.__bgMusicStartTimer = null;
      }

      let shouldPlay = true;

      const wasMuted = backgroundMusic.muted;
      backgroundMusic.muted = true;
      backgroundMusic
        .play()
        .then(() => {
          if (shouldPlay) {
            backgroundMusic.pause();
            backgroundMusic.currentTime = 0;
          }
        })
        .catch(() => { });

      window.__bgMusicStartTimer = setTimeout(() => {
        window.__bgMusicStartTimer = null;
        shouldPlay = false;

        const gamePanel = document.getElementById('gamePanel');
        const inGame = Boolean(
          gamePanel &&
          (gamePanel.style.display === 'flex' || gamePanel.classList.contains('show'))
        );
        if (inGame) return;

        backgroundMusic.currentTime = 0;

        const isInactive =
          document.hidden ||
          (typeof document.hasFocus === 'function' && !document.hasFocus());
        const tourActive = window.hintsManager && window.hintsManager.isUiTourActive;

        const gameMusic = document.getElementById('gameMusic');
        if (gameMusic) {
          gameMusic.pause();
          gameMusic.muted = true;
        }

        backgroundMusic.muted = isInactive;
        if (!tourActive) {
          backgroundMusic.play().catch(() => { });
        }
      }, delayMs);
    }

    function launchMainMenu() {
      if (!isReady || isTransitioning) return;
      isTransitioning = true;
      clearTimeout(promptDelayTimer);
      clearTimeout(fallbackTimer);

      if (window.clickSoundManager) {
        window.clickSoundManager.playClickSound();
      }

      if (window.mainBgVideoLoop) {
        window.mainBgVideoLoop.start();
      } else if (backgroundVideo) {
        backgroundVideo.classList.add('show');
        backgroundVideo.muted = true;
        backgroundVideo.play().catch(() => { });
      }

      if (mainMenu) {
        mainMenu.style.display = 'flex';
        mainMenu.style.opacity = '0';
        mainMenu.style.transform = 'scale(0.95)';
      }

      if (settingsButton) {
        settingsButton.style.display = 'block';
        settingsButton.style.opacity = '0';
        settingsButton.style.transition = 'opacity 0.6s ease, transform 0.5s ease';
      }

      startMusicWithDelay(1000);

      splashScreen.classList.add('fade-out');

      requestAnimationFrame(() => {
        setTimeout(() => {
          if (mainMenu) {
            mainMenu.style.opacity = '1';
            mainMenu.style.transform = 'scale(1)';
          }
          if (settingsButton) {
            settingsButton.style.opacity = '1';
          }
        }, 300);
      });

      setTimeout(() => {
        splashScreen.style.display = 'none';
        if (mainMenu) {
          mainMenu.style.opacity = '';
          mainMenu.style.transform = '';
        }
        if (settingsButton) {
          settingsButton.style.opacity = '';
          settingsButton.style.transition = '';
        }
      }, 1000);

      cleanupListeners();
    }

    function onKeyDown(e) {
      if (e.repeat || e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'r')) {
        return;
      }
      launchMainMenu();
    }

    function onScreenTap(e) {
      if (e && e.cancelable) {
        e.preventDefault();
      }
      launchMainMenu();
    }

    function cleanupListeners() {
      document.removeEventListener('keydown', onKeyDown);
      splashScreen.removeEventListener('pointerdown', onScreenTap);
      splashScreen.removeEventListener('click', onScreenTap);
    }

    document.addEventListener('keydown', onKeyDown);
    splashScreen.addEventListener('pointerdown', onScreenTap);
    splashScreen.addEventListener('click', onScreenTap);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();