class FallingAnimation {
  constructor() {
    this.itemUrls = [
      'https://cdn-icons-png.flaticon.com/128/8146/8146553.png',
      'https://cdn-icons-png.flaticon.com/128/6964/6964996.png',
      'https://cdn-icons-png.flaticon.com/128/1791/1791312.png',
      'https://cdn-icons-png.flaticon.com/128/6402/6402298.png',
      'https://cdn-icons-png.flaticon.com/128/164/164659.png',
      'https://cdn-icons-png.flaticon.com/128/4207/4207575.png',
      'https://cdn-icons-png.flaticon.com/128/189/189136.png',
      'https://cdn-icons-png.flaticon.com/128/1791/1791305.png',
      'https://cdn-icons-png.flaticon.com/128/4031/4031154.png',
      'https://cdn-icons-png.flaticon.com/128/595/595461.png',
      'https://cdn-icons-png.flaticon.com/128/2299/2299172.png',
      'https://cdn-icons-png.flaticon.com/128/8135/8135536.png',
      'https://cdn-icons-png.flaticon.com/128/7628/7628194.png',
      'https://cdn-icons-png.flaticon.com/128/16304/16304272.png'
    ];

    this.validUrls = this.itemUrls
      .map((url) => (typeof url === 'string' ? url.trim() : ''))
      .filter(Boolean);
    this.failedUrls = new Set();
    this.preloadedImages = [];
    this.fallingItems = [];
    this.animationFrame = null;
    this.spawnInterval = null;
    this.fadeTimer = null;
    this.isActive = false;
    this.lastFrameTime = 0;
    this.burstIndex = 0;
    this.layer = null;

    this.ensureLayer();
    this.preloadItems();
  }

  ensureLayer() {
    if (this.layer && this.layer.isConnected) return this.layer;
    const existing = document.getElementById('victoryItemsLayer');
    if (existing) {
      this.layer = existing;
      return this.layer;
    }
    if (!document.body) return null;

    const layer = document.createElement('div');
    layer.className = 'victory-items-layer';
    layer.id = 'victoryItemsLayer';
    document.body.appendChild(layer);
    this.layer = layer;
    return this.layer;
  }

  preloadItems() {
    this.validUrls.forEach((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.addEventListener('error', () => {
        this.failedUrls.add(url);
      });
      img.src = url;
      this.preloadedImages.push(img);
    });
  }

  getAvailableUrls() {
    return this.validUrls.filter((url) => !this.failedUrls.has(url));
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

  createSaluteItem(isMobile, zoneIndex) {
    const available = this.getAvailableUrls();
    if (available.length === 0) return null;

    const layer = this.ensureLayer();
    if (!layer) return null;

    const url = available[Math.floor(Math.random() * available.length)];
    const el = document.createElement('img');
    el.className = 'falling-item';
    el.alt = '';
    el.draggable = false;
    el.decoding = 'async';

    const size = isMobile
      ? Math.random() * 14 + 26
      : Math.random() * 20 + 34;
    el.style.width = `${size.toFixed(0)}px`;
    el.style.height = `${size.toFixed(0)}px`;
    el.style.opacity = '1';

    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;

    let startCenterX;
    let targetCenterX;

    if (zoneIndex === 0) {
      startCenterX = viewWidth * (0.16 + Math.random() * 0.14);
      targetCenterX = viewWidth * (0.16 + Math.random() * 0.56);
    } else if (zoneIndex === 1) {
      startCenterX = viewWidth * (0.42 + Math.random() * 0.16);
      targetCenterX = viewWidth * (0.12 + Math.random() * 0.76);
    } else {
      startCenterX = viewWidth * (0.7 + Math.random() * 0.14);
      targetCenterX = viewWidth * (0.28 + Math.random() * 0.56);
    }

    const x = startCenterX - size / 2;
    const y = viewHeight + size * 0.6 + Math.random() * 24;

    const gravity = Math.max(580, Math.min(viewHeight * 1.05, 1150));
    const rise = viewHeight * (0.5 + Math.random() * 0.35) + size * 0.6;
    const vy = -Math.sqrt(2 * gravity * rise);

    const flightTime = (2 * Math.abs(vy)) / gravity;
    const vx = (targetCenterX - startCenterX) / flightTime;

    const rotation = Math.random() * 360;
    const rotationSpeed =
      (65 + Math.random() * 115) * (vx >= 0 ? 1 : -1);

    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rotation.toFixed(1)}deg)`;

    const itemData = {
      element: el,
      x,
      y,
      vx,
      vy,
      gravity,
      size,
      rotation,
      rotationSpeed,
      age: 0,
      failed: false,
    };

    el.addEventListener('error', () => {
      itemData.failed = true;
      this.failedUrls.add(url);
    });

    el.src = url;
    layer.appendChild(el);
    return itemData;
  }

  launchVolley(count, maxItems, isMobile) {
    for (let i = 0; i < count; i++) {
      if (this.fallingItems.length >= maxItems) break;
      const zone = this.burstIndex % 3;
      this.burstIndex++;
      const item = this.createSaluteItem(isMobile, zone);
      if (item) {
        this.fallingItems.push(item);
      }
    }
  }

  startAnimation() {
    this.clearAll();

    if (this.getAvailableUrls().length === 0) return;

    const layer = this.ensureLayer();
    if (layer) {
      layer.classList.remove('fade-out');
    }

    this.isActive = true;
    this.burstIndex = 0;

    const isMobile = this.isMobileDevice();
    const maxItems = isMobile ? 16 : 32;
    const initialBurst = isMobile ? 3 : 4;
    const volleySize = isMobile ? 1 : 2;
    const spawnEveryMs = isMobile ? 550 : 450;

    this.launchVolley(initialBurst, maxItems, isMobile);

    this.spawnInterval = setInterval(() => {
      if (!this.isActive || this.fallingItems.length >= maxItems) return;
      this.launchVolley(volleySize, maxItems, isMobile);
    }, spawnEveryMs);

    this.lastFrameTime = performance.now();
    this.animationFrame = requestAnimationFrame((now) => this.animate(now));
  }

  animate(now) {
    const dt = Math.max(0, Math.min((now - this.lastFrameTime) / 1000, 0.05));
    this.lastFrameTime = now;

    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;

    for (let i = this.fallingItems.length - 1; i >= 0; i--) {
      const item = this.fallingItems[i];
      item.age += dt;
      item.vy += item.gravity * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.rotation += item.rotationSpeed * dt;

      const fellOut = item.vy > 0 && item.y > viewHeight + item.size + 30;
      const outSide = item.x < -item.size - 80 || item.x > viewWidth + 80;

      if (item.failed || fellOut || outSide || item.age > 5) {
        item.element.remove();
        this.fallingItems.splice(i, 1);
        continue;
      }

      item.element.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0) rotate(${item.rotation.toFixed(1)}deg)`;
    }

    if (this.isActive || this.fallingItems.length > 0) {
      this.animationFrame = requestAnimationFrame((t) => this.animate(t));
    } else {
      this.animationFrame = null;
    }
  }

  stopCreatingItems() {
    this.isActive = false;

    if (this.spawnInterval) {
      clearInterval(this.spawnInterval);
      this.spawnInterval = null;
    }
  }

  fadeOutAndStop(durationMs = 600) {
    this.stopCreatingItems();

    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.fallingItems.length === 0) {
      this.clearAll();
      return;
    }

    if (this.layer) {
      this.layer.classList.add('fade-out');
    }

    this.fadeTimer = setTimeout(() => {
      this.fadeTimer = null;
      this.clearAll();
    }, durationMs);
  }

  clearAll() {
    this.stopCreatingItems();

    if (this.fadeTimer) {
      clearTimeout(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    for (let i = 0; i < this.fallingItems.length; i++) {
      const item = this.fallingItems[i];
      if (item.element && item.element.parentNode) {
        item.element.remove();
      }
    }
    this.fallingItems = [];

    if (this.layer) {
      this.layer.classList.remove('fade-out');
      this.layer.textContent = '';
    }
  }

  isAnimating() {
    return this.isActive || this.fallingItems.length > 0;
  }
}

window.fallingAnimation = new FallingAnimation();