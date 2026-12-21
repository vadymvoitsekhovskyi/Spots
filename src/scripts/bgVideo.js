class SeamlessVideoLoop {
    constructor(wrapperId, primaryId, secondaryId, options = {}) {
        this.wrapper = document.getElementById(wrapperId);
        this.videos = [
            document.getElementById(primaryId),
            document.getElementById(secondaryId),
        ].filter(Boolean);

        this.fadeDuration = options.fadeDuration ?? 0.6;
        this.activeIndex = 0;
        this.isRunning = false;
        this.isCrossfading = false;
        this.rafId = null;
        this.swapTimer = null;

        this.initVideos();
        this.bindVisibility();
    }

    initVideos() {
        this.videos.forEach((video, index) => {
            video.muted = true;
            video.playsInline = true;
            video.loop = false;
            video.removeAttribute('loop');
            video.removeAttribute('autoplay');
            video.style.transition = 'none';
            video.style.opacity = index === 0 ? '1' : '0';
            video.style.zIndex = index === 0 ? '1' : '2';

            // Підстраховка, якщо вкладка була згорнута рівно в кінці ролика
            video.addEventListener('ended', () => {
                if (this.isRunning && video === this.getActiveVideo() && !this.isCrossfading) {
                    this.triggerCrossfade(true);
                }
            });
        });
    }

    bindVisibility() {
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && this.isRunning) {
                const active = this.getActiveVideo();
                if (active && active.paused) active.play().catch(() => { });
                if (this.isCrossfading) {
                    const standby = this.getStandbyVideo();
                    if (standby && standby.paused) standby.play().catch(() => { });
                }
            }
        });
    }

    getActiveVideo() {
        return this.videos[this.activeIndex];
    }

    getStandbyVideo() {
        return this.videos[1 - this.activeIndex];
    }

    start() {
        if (!this.wrapper || this.videos.length === 0) return;
        this.wrapper.classList.add('show');

        if (this.isRunning) return;
        this.isRunning = true;
        this.isCrossfading = false;

        const active = this.getActiveVideo();
        const standby = this.getStandbyVideo();

        active.muted = true;
        active.style.transition = 'none';
        active.style.opacity = '1';
        active.style.zIndex = '1';

        if (standby) {
            standby.pause();
            standby.currentTime = 0;
            standby.muted = true;
            standby.style.transition = 'none';
            standby.style.opacity = '0';
            standby.style.zIndex = '2';
            if (standby.readyState === 0) standby.load();
        }

        if (active.readyState === 0) active.load();
        active.play().catch(() => { });

        if (this.videos.length === 2) {
            this.startMonitor();
        }
    }

    stop() {
        this.isRunning = false;
        this.isCrossfading = false;

        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
        if (this.swapTimer !== null) {
            clearTimeout(this.swapTimer);
            this.swapTimer = null;
        }

        if (this.wrapper) {
            this.wrapper.classList.remove('show');
        }

        this.videos.forEach((video, index) => {
            video.pause();
            video.style.transition = 'none';
            video.style.opacity = index === this.activeIndex ? '1' : '0';
            video.style.zIndex = index === this.activeIndex ? '1' : '2';
        });
    }

    startMonitor() {
        if (this.rafId !== null) cancelAnimationFrame(this.rafId);

        const tick = () => {
            if (!this.isRunning) return;

            const active = this.getActiveVideo();
            if (
                !this.isCrossfading &&
                active &&
                Number.isFinite(active.duration) &&
                active.duration > 0.5
            ) {
                const fade = Math.min(this.fadeDuration, active.duration * 0.25);
                const lead = fade + 0.15;
                if (active.duration - active.currentTime <= lead) {
                    this.triggerCrossfade(false, fade);
                }
            }

            this.rafId = requestAnimationFrame(tick);
        };

        this.rafId = requestAnimationFrame(tick);
    }

    waitFirstFrame(video, callback) {
        if (typeof video.requestVideoFrameCallback === 'function') {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                callback();
            };
            const fallback = setTimeout(finish, 120);
            video.requestVideoFrameCallback(() => {
                clearTimeout(fallback);
                finish();
            });
        } else {
            requestAnimationFrame(() => requestAnimationFrame(callback));
        }
    }

    triggerCrossfade(instant = false, customFade = null) {
        const incoming = this.getStandbyVideo();
        const outgoing = this.getActiveVideo();
        if (!incoming || !outgoing || this.isCrossfading) return;

        this.isCrossfading = true;
        const fadeSec =
            customFade !== null
                ? customFade
                : Math.min(this.fadeDuration, (outgoing.duration || 4) * 0.25);

        incoming.muted = true;
        incoming.style.transition = 'none';
        incoming.style.opacity = '0';
        incoming.style.zIndex = '2';
        outgoing.style.zIndex = '1';
        outgoing.style.opacity = '1';

        try {
            if (incoming.currentTime > 0.05) incoming.currentTime = 0;
        } catch (_) { }

        const beginFade = () => {
            if (!this.isRunning) return;

            this.waitFirstFrame(incoming, () => {
                if (!this.isRunning) return;

                if (instant) {
                    incoming.style.transition = 'none';
                    incoming.style.opacity = '1';
                    this.finishSwap(outgoing, incoming);
                    return;
                }

                void incoming.offsetWidth;
                incoming.style.transition = `opacity ${fadeSec}s linear`;
                incoming.style.opacity = '1';

                this.swapTimer = setTimeout(() => {
                    this.finishSwap(outgoing, incoming);
                }, Math.round(fadeSec * 1000) + 40);
            });
        };

        const playPromise = incoming.play();
        if (playPromise && typeof playPromise.then === 'function') {
            playPromise.then(beginFade).catch(() => {
                this.isCrossfading = false;
                try {
                    outgoing.currentTime = 0;
                    outgoing.play().catch(() => { });
                } catch (_) { }
            });
        } else {
            beginFade();
        }
    }

    finishSwap(outgoing, incoming) {
        this.swapTimer = null;
        if (!this.isRunning) return;

        incoming.style.transition = 'none';
        incoming.style.zIndex = '1';
        incoming.style.opacity = '1';

        outgoing.style.transition = 'none';
        outgoing.style.opacity = '0';
        outgoing.style.zIndex = '2';
        outgoing.pause();
        try {
            outgoing.currentTime = 0;
        } catch (_) { }

        this.activeIndex = 1 - this.activeIndex;
        this.isCrossfading = false;
    }

    waitReady(timeoutMs = 4000) {
        const active = this.getActiveVideo();
        if (!active) return Promise.resolve();

        return new Promise((resolve) => {
            let settled = false;
            const done = () => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                active.removeEventListener('canplay', done);
                active.removeEventListener('playing', done);
                active.removeEventListener('loadeddata', done);
                active.removeEventListener('error', done);
                resolve();
            };

            const timer = setTimeout(done, timeoutMs);
            this.start();

            if (active.readyState >= 3) {
                done();
                return;
            }

            active.addEventListener('canplay', done);
            active.addEventListener('playing', done);
            active.addEventListener('loadeddata', done);
            active.addEventListener('error', done);
        });
    }
}

window.mainBgVideoLoop = new SeamlessVideoLoop(
    'backgroundVideoWrapper',
    'backgroundVideo',
    'backgroundVideoAlt',
    { fadeDuration: 0.6 }
);