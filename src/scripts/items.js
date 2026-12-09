class FallingAnimation {
  constructor() {
    this.fallingItems = [];
    this.animationFrame = null;
    this.isActive = false;
    this.itemCreationInterval = null;
    this.spawnTimeouts = [];
    this.maxItems = 100;
    this.preloadedImages = [];
    this.preloadItems();
  }

  preloadItems() {
    for (let i = 1; i <= 10; i++) {
      const img = new Image();
      img.src = `src/resources/items/item${i}.png`;
      this.preloadedImages.push(img);
    }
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

  createConfettiItem(isMobile = false, index = 0) {
    const item = document.createElement('img');
    const itemNumber = Math.floor(Math.random() * 10) + 1;
    item.src = `src/resources/items/item${itemNumber}.png`;
    item.className = isMobile ? 'falling-item mobile-item' : 'falling-item';

    const size = isMobile
      ? Math.random() * 32 + 24
      : Math.random() * 100 + 10;
    item.style.width = size + 'px';
    item.style.height = size + 'px';

    const fromLeft = isMobile ? index % 2 === 0 : Math.random() > 0.5;
    const startX = fromLeft
      ? isMobile
        ? -40
        : -50
      : window.innerWidth + (isMobile ? 40 : 50);
    const startY = isMobile
      ? window.innerHeight - (Math.random() * 140 + 80)
      : window.innerHeight - (Math.random() * 200 + 100);

    const verticalSpeed = isMobile
      ? Math.random() * 2.5 + 6.5
      : Math.random() * 5 + 8;

    const targetX = isMobile
      ? window.innerWidth / 2 +
      (Math.random() - 0.5) * (window.innerWidth * 0.7)
      : window.innerWidth / 2 + (Math.random() - 0.5) * 500;

    const horizontalSpeed =
      (targetX - startX) / (isMobile ? 135 : 100);

    const rotationDirection = Math.random() > 0.5 ? 1 : -1;
    const rotationSpeedZ = isMobile
      ? (Math.random() * 1.4 + 0.6) * rotationDirection
      : (Math.random() * 2 + 1) * rotationDirection;

    item.style.position = 'fixed';
    item.style.zIndex = '999';
    item.style.pointerEvents = 'none';
    item.style.opacity = '1';
    item.style.willChange = 'transform, opacity';

    if (isMobile) {
      item.style.left = '0px';
      item.style.top = '0px';
      item.style.transform = `translate3d(${startX}px, ${startY}px, 0) rotate(0deg)`;
    } else {
      item.style.left = startX + 'px';
      item.style.top = startY + 'px';
    }

    document.body.appendChild(item);

    return {
      element: item,
      isMobile: isMobile,
      x: startX,
      y: startY,
      verticalSpeed: verticalSpeed,
      horizontalSpeed: horizontalSpeed,
      rotationZ: 0,
      rotationSpeedZ: rotationSpeedZ,
      opacity: 1,
      fadeStartY: 50,
      gravity: isMobile ? 0.11 : 0.15,
    };
  }

  startAnimation() {
    if (this.isActive) return;

    this.isActive = true;
    const isMobile = this.isMobileDevice();

    if (isMobile) {
      const mobileTotalItems = 20;
      for (let i = 0; i < mobileTotalItems; i++) {
        const timeoutId = setTimeout(() => {
          if (this.isActive) {
            this.fallingItems.push(this.createConfettiItem(true, i));
          }
        }, i * 110);
        this.spawnTimeouts.push(timeoutId);
      }
    } else {
      for (let i = 0; i < 40; i++) {
        const timeoutId = setTimeout(() => {
          if (this.isActive && this.fallingItems.length < this.maxItems) {
            this.fallingItems.push(this.createConfettiItem(false, i));
          }
        }, i * 50);
        this.spawnTimeouts.push(timeoutId);
      }

      this.itemCreationInterval = setInterval(() => {
        if (this.isActive && this.fallingItems.length < this.maxItems) {
          const count = Math.min(3, this.maxItems - this.fallingItems.length);
          for (let i = 0; i < count; i++) {
            this.fallingItems.push(this.createConfettiItem(false, i));
          }
        }
      }, 200);
    }

    this.animate();
  }

  animate() {
    const updates = [];
    const bottomBoundary = window.innerHeight + 90;

    for (let i = this.fallingItems.length - 1; i >= 0; i--) {
      const item = this.fallingItems[i];

      item.y -= item.verticalSpeed;
      item.x += item.horizontalSpeed;
      item.verticalSpeed -= item.gravity;
      item.rotationZ += item.rotationSpeedZ;

      if (item.y < item.fadeStartY) {
        const fadeDistance = 50;
        const distanceIntoFade = item.fadeStartY - item.y;
        const fadeProgress = Math.min(distanceIntoFade / fadeDistance, 1);
        item.opacity = 1 - fadeProgress;
      }

      const fellBelowScreen =
        item.isMobile && item.verticalSpeed < 0 && item.y > bottomBoundary;

      if (item.opacity <= 0 || item.y < -100 || fellBelowScreen) {
        item.element.remove();
        this.fallingItems.splice(i, 1);
        continue;
      }

      updates.push(item);
    }

    updates.forEach((item) => {
      if (item.isMobile) {
        item.element.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) rotate(${item.rotationZ.toFixed(1)}deg)`;
        item.element.style.opacity = item.opacity;
      } else {
        item.element.style.transform = `rotate(${item.rotationZ}deg)`;
        item.element.style.left = item.x + 'px';
        item.element.style.top = item.y + 'px';
        item.element.style.opacity = item.opacity;
      }
    });

    if (this.isActive || this.fallingItems.length > 0) {
      this.animationFrame = requestAnimationFrame(() => this.animate());
    } else {
      this.animationFrame = null;
    }
  }

  stopCreatingItems() {
    this.isActive = false;

    this.spawnTimeouts.forEach((timeoutId) => clearTimeout(timeoutId));
    this.spawnTimeouts = [];

    if (this.itemCreationInterval) {
      clearInterval(this.itemCreationInterval);
      this.itemCreationInterval = null;
    }
  }

  clearAll() {
    this.stopCreatingItems();

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    this.fallingItems.forEach((item) => {
      if (item.element && item.element.parentNode) {
        item.element.remove();
      }
    });
    this.fallingItems = [];
  }

  isAnimating() {
    return this.isActive || this.fallingItems.length > 0;
  }
}

window.fallingAnimation = new FallingAnimation();