class PuzzleSolver {
    static isSolvable(flat, size) {
        let inversions = 0;
        let emptyRowFromBottom = 1;

        for (let i = 0; i < flat.length; i++) {
            const valA = flat[i];
            if (valA === 0) {
                const emptyRow = Math.floor(i / size);
                emptyRowFromBottom = size - emptyRow;
                continue;
            }
            for (let j = i + 1; j < flat.length; j++) {
                const valB = flat[j];
                if (valB !== 0 && valA > valB) {
                    inversions++;
                }
            }
        }

        if (size % 2 === 1) {
            return inversions % 2 === 0;
        }
        return (inversions + emptyRowFromBottom) % 2 === 1;
    }

    static isSolved(flat) {
        const len = flat.length;
        for (let i = 0; i < len - 1; i++) {
            if (flat[i] !== i + 1) return false;
        }
        return flat[len - 1] === 0;
    }

    static solve(grid2D) {
        const size = grid2D.length;
        const flat = new Int8Array(size * size);
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                flat[r * size + c] = grid2D[r][c];
            }
        }

        if (this.isSolved(flat)) return [];
        if (!this.isSolvable(flat, size)) return null;

        let rawMoves = null;

        if (size === 3) {
            rawMoves = this.idaStar(flat, 3, 200000, null);
        } else if (size === 4) {
            rawMoves = this.idaStar(flat, 4, 45000, null);
            if (!rawMoves) {
                rawMoves = this.solveLayered(flat, 4);
            }
        } else {
            rawMoves = this.solveLayered(flat, size);
        }

        if (!rawMoves || rawMoves.length === 0) return null;

        const cleaned = this.simplifyMoves(rawMoves);
        const verifyBoard = Int8Array.from(flat);
        const detailedMoves = [];

        for (const move of cleaned) {
            const emptyIdx = verifyBoard.indexOf(0);
            const tileIdx = move.fromRow * size + move.fromCol;
            const toRow = Math.floor(emptyIdx / size);
            const toCol = emptyIdx % size;

            const tileValue = verifyBoard[tileIdx];
            verifyBoard[emptyIdx] = tileValue;
            verifyBoard[tileIdx] = 0;

            let direction = 'right';
            if (toCol > move.fromCol) direction = 'right';
            else if (toCol < move.fromCol) direction = 'left';
            else if (toRow > move.fromRow) direction = 'down';
            else if (toRow < move.fromRow) direction = 'up';

            detailedMoves.push({
                tileValue,
                fromRow: move.fromRow,
                fromCol: move.fromCol,
                toRow,
                toCol,
                direction,
            });
        }

        if (!this.isSolved(verifyBoard)) {
            return null;
        }

        return detailedMoves;
    }

    static simplifyMoves(moves) {
        const stack = [];
        for (const m of moves) {
            if (stack.length > 0) {
                const prev = stack[stack.length - 1];
                if (
                    prev.fromRow === m.toRow &&
                    prev.fromCol === m.toCol &&
                    prev.toRow === m.fromRow &&
                    prev.toCol === m.fromCol
                ) {
                    stack.pop();
                    continue;
                }
            }
            stack.push(m);
        }
        return stack;
    }

    static heuristic(board, size, locked) {
        let dist = 0;

        for (let idx = 0; idx < board.length; idx++) {
            const val = board[idx];
            if (val === 0) continue;
            if (locked && locked[idx]) continue;

            const goalIdx = val - 1;
            const r = Math.floor(idx / size);
            const c = idx % size;
            const gr = Math.floor(goalIdx / size);
            const gc = goalIdx % size;
            dist += Math.abs(r - gr) + Math.abs(c - gc);
        }

        for (let r = 0; r < size; r++) {
            for (let c1 = 0; c1 < size - 1; c1++) {
                const idx1 = r * size + c1;
                if (locked && locked[idx1]) continue;
                const v1 = board[idx1];
                if (v1 === 0 || Math.floor((v1 - 1) / size) !== r) continue;

                for (let c2 = c1 + 1; c2 < size; c2++) {
                    const idx2 = r * size + c2;
                    if (locked && locked[idx2]) continue;
                    const v2 = board[idx2];
                    if (v2 === 0 || Math.floor((v2 - 1) / size) !== r) continue;

                    if (v1 > v2) dist += 2;
                }
            }
        }

        for (let c = 0; c < size; c++) {
            for (let r1 = 0; r1 < size - 1; r1++) {
                const idx1 = r1 * size + c;
                if (locked && locked[idx1]) continue;
                const v1 = board[idx1];
                if (v1 === 0 || (v1 - 1) % size !== c) continue;

                for (let r2 = r1 + 1; r2 < size; r2++) {
                    const idx2 = r2 * size + c;
                    if (locked && locked[idx2]) continue;
                    const v2 = board[idx2];
                    if (v2 === 0 || (v2 - 1) % size !== c) continue;

                    if (v1 > v2) dist += 2;
                }
            }
        }

        return dist;
    }

    static idaStar(startBoard, size, maxNodes = 100000, locked = null) {
        const board = Int8Array.from(startBoard);
        let emptyIdx = board.indexOf(0);
        let threshold = this.heuristic(board, size, locked);
        const path = [];
        let nodesVisited = 0;
        let aborted = false;

        const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ];

        const search = (g, prevEmptyIdx) => {
            nodesVisited++;
            if (nodesVisited > maxNodes) {
                aborted = true;
                return Infinity;
            }

            const h = this.heuristic(board, size, locked);
            const f = g + h;
            if (f > threshold) return f;
            if (h === 0) return -1;

            let minNext = Infinity;
            const er = Math.floor(emptyIdx / size);
            const ec = emptyIdx % size;

            for (let d = 0; d < 4; d++) {
                const nr = er + dirs[d][0];
                const nc = ec + dirs[d][1];
                if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;

                const nIdx = nr * size + nc;
                if (nIdx === prevEmptyIdx) continue;
                if (locked && locked[nIdx]) continue;

                const movedVal = board[nIdx];
                board[emptyIdx] = movedVal;
                board[nIdx] = 0;
                const oldEmpty = emptyIdx;
                emptyIdx = nIdx;

                path.push({
                    fromRow: nr,
                    fromCol: nc,
                    toRow: er,
                    toCol: ec,
                });

                const res = search(g + 1, oldEmpty);
                if (res === -1) return -1;
                if (aborted) return Infinity;
                if (res < minNext) minNext = res;

                path.pop();
                board[nIdx] = movedVal;
                board[oldEmpty] = 0;
                emptyIdx = oldEmpty;
            }

            return minNext;
        };

        while (threshold <= 120) {
            nodesVisited = 0;
            const res = search(0, -1);
            if (res === -1) return path;
            if (aborted || res === Infinity) return null;
            threshold = res;
        }

        return null;
    }

    static solveLayered(startBoard, size) {
        const board = Int8Array.from(startBoard);
        const locked = new Uint8Array(size * size);
        const allMoves = [];

        const applyAndLock = (targets, lockIndices) => {
            const subMoves = this.aStarSubset(board, size, locked, targets);
            if (!subMoves) return false;
            for (const m of subMoves) {
                const fromIdx = m.fromRow * size + m.fromCol;
                const toIdx = m.toRow * size + m.toCol;
                board[toIdx] = board[fromIdx];
                board[fromIdx] = 0;
                allMoves.push(m);
            }
            for (const lIdx of lockIndices) {
                locked[lIdx] = 1;
            }
            return true;
        };

        let layer = 0;
        while (size - layer > 3) {
            for (let c = layer; c < size - 2; c++) {
                const idx = layer * size + c;
                const tile = idx + 1;
                if (!applyAndLock([{ tile, goalIdx: idx }], [idx])) return null;
            }

            const rIdx1 = layer * size + (size - 2);
            const rIdx2 = layer * size + (size - 1);
            if (
                !applyAndLock(
                    [
                        { tile: rIdx1 + 1, goalIdx: rIdx1 },
                        { tile: rIdx2 + 1, goalIdx: rIdx2 },
                    ],
                    [rIdx1, rIdx2]
                )
            ) {
                return null;
            }

            for (let r = layer + 1; r < size - 2; r++) {
                const idx = r * size + layer;
                const tile = idx + 1;
                if (!applyAndLock([{ tile, goalIdx: idx }], [idx])) return null;
            }

            const cIdx1 = (size - 2) * size + layer;
            const cIdx2 = (size - 1) * size + layer;
            if (
                !applyAndLock(
                    [
                        { tile: cIdx1 + 1, goalIdx: cIdx1 },
                        { tile: cIdx2 + 1, goalIdx: cIdx2 },
                    ],
                    [cIdx1, cIdx2]
                )
            ) {
                return null;
            }

            layer++;
        }

        const tailMoves = this.idaStar(board, size, 250000, locked);
        if (!tailMoves) return null;

        return allMoves.concat(tailMoves);
    }

    static aStarSubset(startBoard, size, locked, targets) {
        const isGoal = (b) => {
            for (let i = 0; i < targets.length; i++) {
                if (b[targets[i].goalIdx] !== targets[i].tile) return false;
            }
            return true;
        };

        if (isGoal(startBoard)) return [];

        const calcH = (b) => {
            let h = 0;
            const emptyIdx = b.indexOf(0);
            const er = Math.floor(emptyIdx / size);
            const ec = emptyIdx % size;
            let minEmptyDist = Infinity;

            for (let i = 0; i < targets.length; i++) {
                const { tile, goalIdx } = targets[i];
                const pos = b.indexOf(tile);
                const r = Math.floor(pos / size);
                const c = pos % size;
                const gr = Math.floor(goalIdx / size);
                const gc = goalIdx % size;
                const d = Math.abs(r - gr) + Math.abs(c - gc);
                h += d * 4;
                if (d > 0) {
                    const ed = Math.abs(er - r) + Math.abs(ec - c);
                    if (ed < minEmptyDist) minEmptyDist = ed;
                }
            }
            if (minEmptyDist < Infinity) h += minEmptyDist;
            return h;
        };

        const startKey = startBoard.join(',');
        const open = [
            {
                board: Int8Array.from(startBoard),
                g: 0,
                f: calcH(startBoard),
                moves: [],
            },
        ];
        const visited = new Set([startKey]);
        const dirs = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ];

        let iterations = 0;
        while (open.length > 0 && iterations < 35000) {
            iterations++;
            let bestIdx = 0;
            for (let i = 1; i < open.length; i++) {
                if (open[i].f < open[bestIdx].f) bestIdx = i;
            }
            const current = open[bestIdx];
            open[bestIdx] = open[open.length - 1];
            open.pop();

            if (isGoal(current.board)) {
                return current.moves;
            }

            const emptyIdx = current.board.indexOf(0);
            const er = Math.floor(emptyIdx / size);
            const ec = emptyIdx % size;

            for (let d = 0; d < 4; d++) {
                const nr = er + dirs[d][0];
                const nc = ec + dirs[d][1];
                if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;

                const nIdx = nr * size + nc;
                if (locked[nIdx]) continue;

                const nextBoard = Int8Array.from(current.board);
                nextBoard[emptyIdx] = nextBoard[nIdx];
                nextBoard[nIdx] = 0;

                const key = nextBoard.join(',');
                if (visited.has(key)) continue;
                visited.add(key);

                const nextG = current.g + 1;
                open.push({
                    board: nextBoard,
                    g: nextG,
                    f: nextG + calcH(nextBoard),
                    moves: current.moves.concat({
                        fromRow: nr,
                        fromCol: nc,
                        toRow: er,
                        toCol: ec,
                    }),
                });
            }
        }

        return null;
    }
}

class HintsManager {
    constructor() {
        this.storageKey = 'spots_game_hints_settings';
        this.uiHintsEnabled = true;
        this.tileHintsEnabled = true;
        this.menuTourSeen = false;
        this.gameTourSeen = false;

        this.inactivityDelayGame = 6000;
        this.tileHintDuration = 4000;
        this.inactivityTimer = null;
        this.tileHintAutoHideTimer = null;

        this.isTileHintVisible = false;
        this.tileHintShownAt = 0;
        this.lastMousePos = { x: -1, y: -1 };

        this.isUiTourActive = false;
        this.tourSteps = [];
        this.currentTourIndex = 0;
        this.tourCard = null;
        this.spotlightRing = null;
        this.wasGamePausedBeforeTour = false;
        this.elevatedNodes = [];

        this.pausedAudioElements = new Set();

        this.darkMirror = null;
        this.overlayLayer = null;
        this.tileHintLayer = null;
        this.tileHintButton = null;
        this.tileHintHideTimer = null;
        this.hintsTab = null;
        this.hintsContent = null;
        this.isPanelOpen = false;

        this.loadSettings();
        this.init();
    }

    init() {
        this.createOverlayElements();
        this.createHintsSettingsPanel();
        this.bindSettingsEvents();
        this.hookExistingManagers();
        this.bindMusicInterceptor();
        this.bindActivityListeners();
        this.observeScreenTransitions();
        this.updateUI();
    }

    loadSettings() {
        try {
            const raw = localStorage.getItem(this.storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.uiHintsEnabled =
                    parsed.uiHintsEnabled !== undefined ? parsed.uiHintsEnabled : true;
                this.tileHintsEnabled =
                    parsed.tileHintsEnabled !== undefined ? parsed.tileHintsEnabled : true;
                this.menuTourSeen = Boolean(parsed.menuTourSeen);
                this.gameTourSeen = Boolean(parsed.gameTourSeen);
            }
        } catch (e) {
            console.warn('Помилка завантаження налаштувань підказок:', e);
        }
    }

    saveSettings() {
        try {
            localStorage.setItem(
                this.storageKey,
                JSON.stringify({
                    uiHintsEnabled: this.uiHintsEnabled,
                    tileHintsEnabled: this.tileHintsEnabled,
                    menuTourSeen: this.menuTourSeen,
                    gameTourSeen: this.gameTourSeen,
                })
            );
        } catch (e) {
            console.warn('Помилка збереження налаштувань підказок:', e);
        }
    }

    /* ================= КЕРУВАННЯ ФОНОВОЮ МУЗИКОЮ ОБОХ ЕКРАНІВ ================= */

    isBackgroundMusicElement(audio) {
        if (!audio || !(audio instanceof HTMLAudioElement)) return false;
        if (audio.loop) return true;
        const hint = `${audio.id || ''} ${audio.className || ''} ${audio.src || ''}`.toLowerCase();
        return /music|bg|menu|game|theme|ambient|fon|soundtrack/.test(hint);
    }

    collectAllAudioInstances() {
        const found = new Set();
        document.querySelectorAll('audio').forEach((el) => found.add(el));

        if (window.soundManager) {
            Object.values(window.soundManager).forEach((val) => {
                if (val instanceof HTMLAudioElement) {
                    found.add(val);
                }
            });
        }
        return Array.from(found);
    }

    bindMusicInterceptor() {
        // Якщо фонова музика намагається запуститися під час активних підказок — одразу ставимо на паузу
        document.addEventListener(
            'play',
            (e) => {
                const audio = e.target;
                if (!(audio instanceof HTMLAudioElement)) return;
                if ((this.isUiTourActive || this.isTileHintVisible) && this.isBackgroundMusicElement(audio)) {
                    audio.pause();
                    this.pausedAudioElements.add(audio);
                }
            },
            true
        );
    }

    pauseBackgroundMusicForHints() {
        const audios = this.collectAllAudioInstances();
        audios.forEach((audio) => {
            if (!audio.paused && !audio.ended) {
                audio.pause();
                this.pausedAudioElements.add(audio);
            }
        });

        if (window.soundManager) {
            if (typeof window.soundManager.pauseBackgroundMusic === 'function') {
                window.soundManager.pauseBackgroundMusic();
            } else if (typeof window.soundManager.pauseMusic === 'function') {
                window.soundManager.pauseMusic();
            }
        }
    }

    resumeBackgroundMusicAfterHints() {
        if (this.isUiTourActive || this.isTileHintVisible) return;

        if (window.gamePause && window.gamePause.getIsPaused()) {
            this.pausedAudioElements.clear();
            return;
        }
        if (
            document.hidden ||
            (typeof document.hasFocus === 'function' && !document.hasFocus())
        ) {
            this.pausedAudioElements.clear();
            return;
        }
        if (
            window.soundManager &&
            (window.soundManager.musicEnabled === false ||
                window.soundManager.isMusicEnabled === false)
        ) {
            this.pausedAudioElements.clear();
            return;
        }

        const expectedId = this.isGameScreenVisible() ? 'gameMusic' : 'backgroundMusic';

        this.pausedAudioElements.forEach((audio) => {
            if (audio && audio.paused && audio.id === expectedId) {
                audio.play().catch(() => { });
            }
        });
        this.pausedAudioElements.clear();
    }

    /* ================= ПІДНЯТТЯ СТЕКУ НАКЛАДАННЯ ДЛЯ АКТИВНОЇ ІКОНКИ ================= */

    elevateTargetElement(targetEl) {
        this.restoreElevatedElements();
        if (!targetEl) return;

        // Піднімаємо сам елемент і всі його батьківські контейнери, щоб обійти нижчі stacking contexts
        let current = targetEl;
        while (current && current !== document.body && current !== document.documentElement) {
            const computed = window.getComputedStyle(current);
            const isTarget = current === targetEl;

            this.elevatedNodes.push({
                el: current,
                origZIndex: current.style.getPropertyValue('z-index'),
                origZPriority: current.style.getPropertyPriority('z-index'),
                origPosition: current.style.getPropertyValue('position'),
                origPosPriority: current.style.getPropertyPriority('position'),
            });

            if (computed.position === 'static') {
                current.style.setProperty('position', 'relative', 'important');
            }
            current.style.setProperty('z-index', isTarget ? '99993' : '99991', 'important');
            current = current.parentElement;
        }
    }

    restoreElevatedElements() {
        while (this.elevatedNodes.length > 0) {
            const item = this.elevatedNodes.pop();
            if (!item || !item.el) continue;

            if (item.origZIndex) {
                item.el.style.setProperty('z-index', item.origZIndex, item.origZPriority);
            } else {
                item.el.style.removeProperty('z-index');
            }

            if (item.origPosition) {
                item.el.style.setProperty('position', item.origPosition, item.origPosPriority);
            } else {
                item.el.style.removeProperty('position');
            }
        }
    }

    createOverlayElements() {
        this.darkMirror = document.createElement('div');
        this.darkMirror.className = 'hints-dark-mirror';
        this.darkMirror.id = 'hintsDarkMirror';
        document.body.appendChild(this.darkMirror);

        this.spotlightRing = document.createElement('div');
        this.spotlightRing.className = 'hint-spotlight-ring';
        this.spotlightRing.id = 'hintSpotlightRing';
        document.body.appendChild(this.spotlightRing);

        this.overlayLayer = document.createElement('div');
        this.overlayLayer.className = 'hints-overlay-layer';
        this.overlayLayer.id = 'hintsOverlayLayer';
        document.body.appendChild(this.overlayLayer);

        this.tileHintLayer = document.createElement('div');
        this.tileHintLayer.className = 'tile-hint-overlay-layer';
        this.tileHintLayer.id = 'tileHintOverlayLayer';
        document.body.appendChild(this.tileHintLayer);

        this.tileHintButton = document.createElement('button');
        this.tileHintButton.className = 'tile-hint-button';
        this.tileHintButton.id = 'tileHintButton';
        this.tileHintButton.type = 'button';
        this.tileHintButton.setAttribute('aria-label', 'Підказка');

        const hintIcon = document.createElement('img');
        hintIcon.src = 'https://cdn-icons-png.flaticon.com/128/8789/8789791.png';
        hintIcon.alt = 'Підказка';
        this.tileHintButton.appendChild(hintIcon);

        this.tileHintButton.addEventListener('click', (e) => {
            e.stopPropagation();
            this.showTileHint(true);
        });
        document.body.appendChild(this.tileHintButton);
    }

    syncTileHintButtonState() {
        if (!this.tileHintButton) return;

        const inGame = this.isGameScreenVisible();
        this.tileHintButton.classList.toggle('show', inGame);

        const timerContainer = document.getElementById('timerContainer');
        const timerDisabled =
            window.gameplayManager && window.gameplayManager.getTimerDisabled();
        const timerShown = Boolean(
            timerContainer &&
            timerContainer.classList.contains('show') &&
            !timerDisabled
        );
        this.tileHintButton.classList.toggle('no-timer', !timerShown);

        const isPaused = window.gamePause && window.gamePause.getIsPaused();
        const isWon = window.victoryHandler && window.victoryHandler.isGameWon();
        const isDefeat = window.gameTimer && window.gameTimer.isDefeatShowing;
        this.tileHintButton.disabled = Boolean(isPaused || isWon || isDefeat);
    }

    createHintsSettingsPanel() {
        const settingsContainer = document.querySelector('.settings-container');
        if (!settingsContainer) return;

        const sidebar = settingsContainer.querySelector('.settings-sidebar');
        const content = settingsContainer.querySelector('.settings-content');
        if (!sidebar || !content) return;

        const hintsTab = document.createElement('button');
        hintsTab.className = 'hints-tab';
        hintsTab.innerHTML = `<span>ПІДКАЗКИ</span>`;

        const gameplayTab = sidebar.querySelector('.gameplay-tab');
        if (gameplayTab && gameplayTab.nextSibling) {
            sidebar.insertBefore(hintsTab, gameplayTab.nextSibling);
        } else {
            sidebar.appendChild(hintsTab);
        }

        const hintsContent = document.createElement('div');
        hintsContent.className = 'hints-content';
        hintsContent.innerHTML = `
      <h3>Інтерактивні підказки</h3>

      <div class="gameplay-option">
        <div class="checkbox-container" id="uiHintsCheckboxContainer">
          <input type="checkbox" id="uiHintsCheckbox" class="hidden-checkbox" ${this.uiHintsEnabled ? 'checked' : ''}>
          <div class="custom-checkbox ${this.uiHintsEnabled ? 'checked' : ''}" id="uiHintsCustomCheckbox"></div>
          <label class="checkbox-label" for="uiHintsCheckbox">
            Підказки елементів керування
            <div class="checkbox-description">
              Послідовний інтерактивний огляд кнопок меню, паузи, перезапуску, часу та налаштувань.
            </div>
          </label>
        </div>
      </div>

      <div class="gameplay-option">
        <div class="checkbox-container" id="tileHintsCheckboxContainer">
          <input type="checkbox" id="tileHintsCheckbox" class="hidden-checkbox" ${this.tileHintsEnabled ? 'checked' : ''}>
          <div class="custom-checkbox ${this.tileHintsEnabled ? 'checked' : ''}" id="tileHintsCustomCheckbox"></div>
          <label class="checkbox-label" for="tileHintsCheckbox">
            Підказки ходу фішок
            <div class="checkbox-description">
              Якщо довго не вдається знайти хід — підсвітити потрібну фішку та правильний напрямок до перемоги.
            </div>
          </label>
        </div>
      </div>

      <button class="hints-replay-button" id="replayUiTourButton">
        ПОКАЗАТИ ОГЛЯД ЕЛЕМЕНТІВ ЗАРАЗ
      </button>
    `;

        content.appendChild(hintsContent);

        this.hintsTab = hintsTab;
        this.hintsContent = hintsContent;
        this.uiHintsCheckbox = document.getElementById('uiHintsCheckbox');
        this.uiHintsCustomCheckbox = document.getElementById('uiHintsCustomCheckbox');
        this.uiHintsCheckboxContainer = document.getElementById('uiHintsCheckboxContainer');
        this.tileHintsCheckbox = document.getElementById('tileHintsCheckbox');
        this.tileHintsCustomCheckbox = document.getElementById('tileHintsCustomCheckbox');
        this.tileHintsCheckboxContainer = document.getElementById('tileHintsCheckboxContainer');
        this.replayUiTourButton = document.getElementById('replayUiTourButton');
    }

    bindSettingsEvents() {
        if (this.hintsTab) {
            this.hintsTab.addEventListener('click', () => {
                this.toggleHintsPanel();
            });
        }

        const settingsClose = document.getElementById('settingsClose');
        if (settingsClose) {
            settingsClose.addEventListener('click', () => {
                this.closeHintsPanel();
            });
        }

        const sidebar = document.querySelector('.settings-sidebar');
        if (sidebar) {
            sidebar.addEventListener('click', (e) => {
                const clickedBtn = e.target.closest('button');
                if (clickedBtn && clickedBtn !== this.hintsTab && this.isPanelOpen) {
                    this.closeHintsPanel();
                }
            });
        }

        if (this.uiHintsCheckboxContainer && this.uiHintsCheckbox) {
            this.uiHintsCheckboxContainer.addEventListener('click', (e) => {
                if (e.target !== this.uiHintsCheckbox) {
                    this.uiHintsCheckbox.checked = !this.uiHintsCheckbox.checked;
                }
                this.uiHintsEnabled = this.uiHintsCheckbox.checked;
                this.updateUI();
                this.saveSettings();
            });
        }

        if (this.tileHintsCheckboxContainer && this.tileHintsCheckbox) {
            this.tileHintsCheckboxContainer.addEventListener('click', (e) => {
                if (e.target !== this.tileHintsCheckbox) {
                    this.tileHintsCheckbox.checked = !this.tileHintsCheckbox.checked;
                }
                this.tileHintsEnabled = this.tileHintsCheckbox.checked;
                this.updateUI();
                this.saveSettings();

                if (!this.tileHintsEnabled) {
                    this.hideTileHint(false);
                } else {
                    this.resetInactivityTimer();
                }
            });
        }

        if (this.replayUiTourButton) {
            this.replayUiTourButton.addEventListener('click', () => {
                this.closeHintsPanel();
                if (window.settingsModal) {
                    window.settingsModal.closeModal();
                }
                setTimeout(() => {
                    this.startUiTour(true);
                }, 320);
            });
        }
    }

    /* ================= АВТОПІДКЛЮЧЕННЯ ДО ІСНУЮЧИХ МЕНЕДЖЕРІВ ================= */

    ensureGridSolvable(panel) {
        if (!panel || !panel.grid || !panel.grid.length) return;
        const size = panel.gridSize || panel.grid.length;
        const flat = [];
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                flat.push(panel.grid[r][c]);
            }
        }

        if (!PuzzleSolver.isSolvable(flat, size)) {
            let first = null;
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (panel.grid[r][c] !== 0) {
                        if (!first) {
                            first = { r, c };
                        } else {
                            const tmp = panel.grid[first.r][first.c];
                            panel.grid[first.r][first.c] = panel.grid[r][c];
                            panel.grid[r][c] = tmp;
                            return;
                        }
                    }
                }
            }
        }
    }

    hookExistingManagers() {
        if (window.gamePanel) {
            if (typeof window.gamePanel.shuffleGrid === 'function') {
                const origShuffle = window.gamePanel.shuffleGrid.bind(window.gamePanel);
                window.gamePanel.shuffleGrid = () => {
                    origShuffle();
                    this.ensureGridSolvable(window.gamePanel);
                };
            }
            if (typeof window.gamePanel.showConfirmModal === 'function') {
                const origConfirm = window.gamePanel.showConfirmModal.bind(window.gamePanel);
                window.gamePanel.showConfirmModal = () => {
                    this.hideAllHints(false);
                    origConfirm();
                };
            }
            if (typeof window.gamePanel.shuffleAndRender === 'function') {
                const origShuffleRender = window.gamePanel.shuffleAndRender.bind(window.gamePanel);
                window.gamePanel.shuffleAndRender = () => {
                    this.hideAllHints(true);
                    origShuffleRender();
                    this.syncTileHintButtonState();
                };
            }
            if (typeof window.gamePanel.hidePanel === 'function') {
                const origHidePanel = window.gamePanel.hidePanel.bind(window.gamePanel);
                window.gamePanel.hidePanel = () => {
                    this.hideAllHints(true);
                    origHidePanel();
                    if (this.tileHintButton) {
                        this.tileHintButton.classList.remove('show');
                    }
                };
            }
        }

        const cancelBtn = document.getElementById('cancelButton');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                this.resetInactivityTimer();
            });
        }

        if (window.gameMechanics) {
            if (typeof window.gameMechanics.prepareForDrag === 'function') {
                const origPrepare = window.gameMechanics.prepareForDrag.bind(window.gameMechanics);
                window.gameMechanics.prepareForDrag = (cell, clientX, clientY) => {
                    this.handleTileGrab();
                    origPrepare(cell, clientX, clientY);
                };
            }
            if (typeof window.gameMechanics.moveCell === 'function') {
                const origMove = window.gameMechanics.moveCell.bind(window.gameMechanics);
                window.gameMechanics.moveCell = (fromRow, fromCol, toRow, toCol) => {
                    origMove(fromRow, fromCol, toRow, toCol);
                    this.resetInactivityTimer();
                };
            }
            if (typeof window.gameMechanics.cleanup === 'function') {
                const origCleanup = window.gameMechanics.cleanup.bind(window.gameMechanics);
                window.gameMechanics.cleanup = () => {
                    origCleanup();
                    this.resetInactivityTimer();
                };
            }
        }

        if (window.gamePause) {
            if (typeof window.gamePause.pauseGame === 'function') {
                const origPause = window.gamePause.pauseGame.bind(window.gamePause);
                window.gamePause.pauseGame = () => {
                    this.hideAllHints(false);
                    origPause();
                    this.syncTileHintButtonState();
                };
            }
            if (typeof window.gamePause.resumeGame === 'function') {
                const origResume = window.gamePause.resumeGame.bind(window.gamePause);
                window.gamePause.resumeGame = () => {
                    origResume();
                    this.syncTileHintButtonState();
                    this.resetInactivityTimer();
                };
            }
        }

        if (window.victoryHandler && typeof window.victoryHandler.showVictory === 'function') {
            const origVictory = window.victoryHandler.showVictory.bind(window.victoryHandler);
            window.victoryHandler.showVictory = () => {
                this.hideAllHints(false);
                origVictory();
                this.syncTileHintButtonState();
            };
        }

        if (window.gameTimer && typeof window.gameTimer.triggerDefeat === 'function') {
            const origDefeat = window.gameTimer.triggerDefeat.bind(window.gameTimer);
            window.gameTimer.triggerDefeat = () => {
                this.hideAllHints(false);
                origDefeat();
                this.syncTileHintButtonState();
            };
        }

        if (window.settingsModal) {
            if (typeof window.settingsModal.openModal === 'function') {
                const origOpen = window.settingsModal.openModal.bind(window.settingsModal);
                window.settingsModal.openModal = () => {
                    this.hideAllHints(false);
                    origOpen();
                };
            }
            if (typeof window.settingsModal.closeModal === 'function') {
                const origClose = window.settingsModal.closeModal.bind(window.settingsModal);
                window.settingsModal.closeModal = () => {
                    origClose();
                    this.resetInactivityTimer();
                };
            }
        }
    }

    updateUI() {
        if (this.uiHintsCustomCheckbox && this.uiHintsCheckbox) {
            this.uiHintsCheckbox.checked = this.uiHintsEnabled;
            this.uiHintsCustomCheckbox.classList.toggle('checked', this.uiHintsEnabled);
        }
        if (this.tileHintsCustomCheckbox && this.tileHintsCheckbox) {
            this.tileHintsCheckbox.checked = this.tileHintsEnabled;
            this.tileHintsCustomCheckbox.classList.toggle('checked', this.tileHintsEnabled);
        }
    }

    toggleHintsPanel() {
        if (this.isPanelOpen) {
            this.closeHintsPanel();
        } else {
            this.closeAllPanels();
            this.showHintsPanel();
        }
    }

    closeAllPanels() {
        if (window.soundManager && window.soundManager.isSoundPanelOpen()) {
            window.soundManager.closeSoundPanel();
        }
        if (window.gameplayManager && window.gameplayManager.isGameplayPanelOpen()) {
            window.gameplayManager.closeGameplayPanel();
        }
        if (window.rulesManager && window.rulesManager.isRulesPanelOpen()) {
            window.rulesManager.closeRulesPanel();
        }
        if (window.aboutManager && window.aboutManager.isAboutPanelOpen()) {
            window.aboutManager.closeAboutPanel();
        }

        const allContents = document.querySelectorAll('.settings-content > div');
        const allTabs = document.querySelectorAll('.settings-sidebar button');
        allContents.forEach((c) => c.classList.remove('active'));
        allTabs.forEach((t) => t.classList.remove('active'));
    }

    showHintsPanel() {
        this.closeAllPanels();
        if (this.hintsContent) this.hintsContent.classList.add('active');
        if (this.hintsTab) this.hintsTab.classList.add('active');
        this.isPanelOpen = true;
    }

    closeHintsPanel() {
        if (this.hintsContent) this.hintsContent.classList.remove('active');
        if (this.hintsTab) this.hintsTab.classList.remove('active');
        this.isPanelOpen = false;
    }

    isHintsPanelOpen() {
        return this.isPanelOpen;
    }

    /* ================= ВІДСТЕЖЕННЯ ЕКРАНІВ ТА АКТИВНОСТІ ================= */

    observeScreenTransitions() {
        const mainMenu = document.getElementById('mainMenu');
        const gamePanel = document.getElementById('gamePanel');

        if (mainMenu) {
            const menuObserver = new MutationObserver(() => {
                if (this.isMainMenuVisible() && this.uiHintsEnabled && !this.menuTourSeen) {
                    setTimeout(() => {
                        if (this.isMainMenuVisible() && this.uiHintsEnabled && !this.menuTourSeen) {
                            this.startUiTour(false);
                        }
                    }, 950);
                }
            });
            menuObserver.observe(mainMenu, { attributes: true, attributeFilter: ['style'] });
        }

        if (gamePanel) {
            const gameObserver = new MutationObserver(() => {
                this.syncTileHintButtonState();

                if (this.isGameScreenVisible()) {
                    if (this.uiHintsEnabled && !this.gameTourSeen) {
                        const gridSize = window.gamePanel ? window.gamePanel.getGridSize() : 4;
                        const spawnDuration = gridSize * gridSize * 100 + 600;
                        setTimeout(() => {
                            if (this.isGameScreenVisible() && this.uiHintsEnabled && !this.gameTourSeen) {
                                this.startUiTour(false);
                            } else {
                                this.resetInactivityTimer();
                            }
                        }, spawnDuration);
                    } else {
                        this.resetInactivityTimer();
                    }
                }
            });
            gameObserver.observe(gamePanel, {
                attributes: true,
                attributeFilter: ['style', 'class'],
            });

            const timerContainer = document.getElementById('timerContainer');
            if (timerContainer) {
                const timerObserver = new MutationObserver(() => {
                    this.syncTileHintButtonState();
                });
                timerObserver.observe(timerContainer, {
                    attributes: true,
                    attributeFilter: ['class'],
                });
            }
        }

        this.syncTileHintButtonState();
        if (this.isGameScreenVisible()) {
            this.resetInactivityTimer();
        }
    }

    bindActivityListeners() {
        document.addEventListener(
            'mousemove',
            (e) => {
                const dx = Math.abs(e.clientX - this.lastMousePos.x);
                const dy = Math.abs(e.clientY - this.lastMousePos.y);
                this.lastMousePos = { x: e.clientX, y: e.clientY };

                if (dx <= 2 && dy <= 2) return;
                if (this.isUiTourActive) return;

                if (!this.isTileHintVisible) {
                    this.resetInactivityTimer();
                }
            },
            { passive: true }
        );

        const onPointerOrTouch = (e) => {
            if (this.isUiTourActive) return;
            if (e && e.target && e.target.closest('#tileHintButton')) return;

            if (this.isTileHintVisible) {
                this.hideTileHint(true);
            } else {
                this.resetInactivityTimer();
            }
        };

        document.addEventListener('mousedown', onPointerOrTouch, { passive: true });
        document.addEventListener('touchstart', onPointerOrTouch, { passive: true });

        document.addEventListener('keydown', (e) => {
            if (this.isUiTourActive) {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    this.closeUiTour();
                } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
                    e.preventDefault();
                    this.nextTourStep();
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    this.prevTourStep();
                }
                return;
            }

            if (this.isTileHintVisible) {
                this.hideTileHint(true);
            } else {
                this.resetInactivityTimer();
            }
        });

        window.addEventListener('resize', () => {
            if (this.isUiTourActive) {
                this.renderTourStep(false);
            } else if (this.isTileHintVisible) {
                this.renderTileHintOverlay();
            }
        });
    }

    handleTileGrab() {
        if (this.isTileHintVisible) {
            this.hideTileHint(true);
        } else {
            this.resetInactivityTimer();
        }
    }

    isGameScreenVisible() {
        const gamePanel = document.getElementById('gamePanel');
        return (
            gamePanel &&
            (gamePanel.style.display === 'flex' || gamePanel.classList.contains('show'))
        );
    }

    isMainMenuVisible() {
        const mainMenu = document.getElementById('mainMenu');
        const splashScreen = document.getElementById('splashScreen');
        const splashHidden = !splashScreen || splashScreen.style.display === 'none';
        return splashHidden && mainMenu && mainMenu.style.display === 'flex';
    }

    /* ================= ПОСЛІДОВНИЙ ІНТЕРАКТИВНИЙ ГІД ПО ЕЛЕМЕНТАХ ================= */

    buildStepsForCurrentScreen() {
        const steps = [];

        if (this.isGameScreenVisible()) {
            steps.push(
                {
                    elementId: 'backButton',
                    title: 'Вихід у головне меню',
                    description:
                        'Натисніть цю стрілку, щоб повернутися на головний екран. Гра запитає підтвердження, тож прогрес не зникне випадково.',
                    round: true,
                },
                {
                    elementId: 'shuffleButton',
                    title: 'Перезапуск та перемішування',
                    description:
                        'Оновлює ігрове поле з новою гарантовано розв’язною комбінацією фішок та скидає таймер.',
                    round: true,
                },
                {
                    elementId: 'pauseButton',
                    title: 'Пауза та продовження гри',
                    description:
                        'Зупиняє таймер, музику та тимчасово приховує фішки, коли потрібно зробити перерву.',
                    round: true,
                }
            );

            const tileHintButton = document.getElementById('tileHintButton');
            if (tileHintButton && tileHintButton.classList.contains('show')) {
                steps.push({
                    elementId: 'tileHintButton',
                    title: 'Кнопка швидкої підказки',
                    description:
                        'Натисніть на лампочку у будь-який момент, щоб одразу побачити наступний правильний хід — навіть якщо автопідказки вимкнені в налаштуваннях.',
                    round: true,
                });
            }

            const timerContainer = document.getElementById('timerContainer');
            if (timerContainer && timerContainer.classList.contains('show')) {
                steps.push({
                    elementId: 'timerContainer',
                    title: 'Таймер раунду',
                    description:
                        'Показує залишок часу на складання головоломки. За 30 секунд до завершення спрацює попереджувальний сигнал.',
                    round: false,
                });
            }

            steps.push(
                {
                    elementId: 'gameSettingsButton',
                    title: 'Налаштування гри',
                    description:
                        'Тут можна змінити гучність звуків, складність (3×3, 4×4, 5×5), прочитати правила або вимкнути підказки.',
                    round: true,
                },
                {
                    elementId: 'panelGrid',
                    title: 'Ігрове поле та мета гри',
                    description:
                        'Розставте всі фішки по порядку зліва направо та зверху вниз (від 1 до 15), залишивши порожню клітинку в правому нижньому куті.',
                    round: false,
                    shape: 'board',
                },
                {
                    elementId: 'panelGrid',
                    title: 'Як переміщати фішки',
                    description:
                        'Затисніть фішку поруч із порожньою клітинкою мишкою або пальцем і перетягніть її на вільне місце (підсвітиться зеленим). За один хід рухається лише одна сусідня фішка.',
                    round: false,
                    shape: 'board',
                }
            );
        } else if (this.isMainMenuVisible()) {
            steps.push(
                {
                    elementId: 'newGameButton',
                    title: 'Почати нову гру',
                    description:
                        'Натисніть «НОВА ГРА», щоб перейти на ігрове поле та почати складати зимові п’ятнашки.',
                    round: false,
                },
                {
                    elementId: 'settingsButton',
                    title: 'Налаштування',
                    description:
                        'Відкриває меню керування звуком, рівнем складності, правилами та вимкненням підказок.',
                    round: true,
                }
            );
        }

        return steps.filter((step) => {
            const el = document.getElementById(step.elementId);
            if (!el) return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 && rect.height > 0;
        });
    }

    startUiTour(isManualReplay = false) {
        if (this.isUiTourActive) return;

        const modalOverlay = document.getElementById('modalOverlay');
        if (modalOverlay && modalOverlay.style.display === 'flex') return;

        const settingsModal = document.getElementById('settingsModal');
        if (settingsModal && settingsModal.classList.contains('show')) return;

        const steps = this.buildStepsForCurrentScreen();
        if (steps.length === 0) return;

        this.hideTileHint(false);

        this.tourSteps = steps;
        this.currentTourIndex = 0;
        this.isUiTourActive = true;

        if (!isManualReplay) {
            if (this.isGameScreenVisible()) {
                this.gameTourSeen = true;
            } else if (this.isMainMenuVisible()) {
                this.menuTourSeen = true;
            }
            this.saveSettings();
        }

        // Ставимо таймер та фонову музику на паузу на час перегляду гіда
        this.wasGamePausedBeforeTour =
            window.gamePause && window.gamePause.getIsPaused();
        if (
            this.isGameScreenVisible() &&
            !this.wasGamePausedBeforeTour &&
            window.gameTimer &&
            window.gameTimer.isGameRunning()
        ) {
            window.gameTimer.pauseTimer();
        }

        this.pauseBackgroundMusicForHints();

        document.body.classList.add('ui-tour-active');
        if (this.darkMirror) this.darkMirror.classList.add('active');
        if (this.overlayLayer) this.overlayLayer.classList.add('active');

        this.createTourCard();
        this.renderTourStep(true);
    }

    createTourCard() {
        if (!this.overlayLayer) return;
        this.overlayLayer.innerHTML = '';

        const card = document.createElement('div');
        card.className = 'hint-tour-card';
        card.id = 'hintTourCard';
        this.overlayLayer.appendChild(card);
        this.tourCard = card;
    }

    renderTourStep(animateBody = true) {
        if (!this.isUiTourActive || !this.tourCard) return;

        const step = this.tourSteps[this.currentTourIndex];
        const targetEl = document.getElementById(step.elementId);
        if (!targetEl) return;

        document.querySelectorAll('.hint-ui-spotlight').forEach((el) => {
            el.classList.remove('hint-ui-spotlight');
        });

        this.elevateTargetElement(targetEl);
        targetEl.classList.add('hint-ui-spotlight');

        const rect = targetEl.getBoundingClientRect();
        const pad = 8;
        if (this.spotlightRing) {
            this.spotlightRing.style.left = `${Math.round(rect.left - pad)}px`;
            this.spotlightRing.style.top = `${Math.round(rect.top - pad)}px`;
            this.spotlightRing.style.width = `${Math.round(rect.width + pad * 2)}px`;
            this.spotlightRing.style.height = `${Math.round(rect.height + pad * 2)}px`;
            this.spotlightRing.style.borderRadius = step.shape === 'board' ? '18px' : (step.round ? '50%' : '200px');
            this.spotlightRing.classList.add('visible');
        }

        const isFirst = this.currentTourIndex === 0;
        const isLast = this.currentTourIndex === this.tourSteps.length - 1;

        const dotsHtml = this.tourSteps
            .map(
                (_, idx) =>
                    `<button class="hint-tour-dot ${idx === this.currentTourIndex ? 'active' : ''}" data-step="${idx}" aria-label="Крок ${idx + 1}"></button>`
            )
            .join('');

        this.tourCard.innerHTML = `
      <div class="hint-tour-header">
        <span class="hint-tour-step-badge">Крок ${this.currentTourIndex + 1} з ${this.tourSteps.length}</span>
        <button class="hint-tour-close" id="hintTourCloseBtn" title="Закрити підказки">✕</button>
      </div>
      <div class="${animateBody ? 'hint-tour-body' : ''}">
        <div class="hint-tour-title">${step.title}</div>
        <div class="hint-tour-desc">${step.description}</div>
        <div class="hint-tour-settings-note">
          Підказки можна вимкнути у <strong>Налаштуваннях → Підказки</strong>.
        </div>
      </div>
      <div class="hint-tour-dots">${dotsHtml}</div>
      <div class="hint-tour-actions">
        <button class="hint-tour-btn prev" id="hintTourPrevBtn" ${isFirst ? 'disabled' : ''}>← Назад</button>
        <button class="hint-tour-btn next" id="hintTourNextBtn">${isLast ? 'Готово ✓' : 'Далі →'}</button>
      </div>
    `;

        const closeBtn = document.getElementById('hintTourCloseBtn');
        const prevBtn = document.getElementById('hintTourPrevBtn');
        const nextBtn = document.getElementById('hintTourNextBtn');

        if (closeBtn) {
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.closeUiTour();
            });
        }
        if (prevBtn) {
            prevBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.prevTourStep();
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.nextTourStep();
            });
        }

        this.tourCard.querySelectorAll('.hint-tour-dot').forEach((dot) => {
            dot.addEventListener('click', (e) => {
                e.stopPropagation();
                const targetStep = parseInt(dot.getAttribute('data-step'), 10);
                if (!Number.isNaN(targetStep) && targetStep !== this.currentTourIndex) {
                    this.currentTourIndex = targetStep;
                    this.renderTourStep(true);
                }
            });
        });

        this.positionTourCard(rect);
        requestAnimationFrame(() => {
            if (this.tourCard) this.tourCard.classList.add('visible');
        });
    }

    positionTourCard(targetRect) {
        if (!this.tourCard) return;

        const cardRect = this.tourCard.getBoundingClientRect();
        const margin = 14;
        const gap = 18;
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        let left = targetRect.left + targetRect.width / 2 - cardRect.width / 2;
        let top = targetRect.bottom + gap;

        const fitsBottom = targetRect.bottom + gap + cardRect.height <= vh - margin;
        const fitsTop = targetRect.top - gap - cardRect.height >= margin;
        const fitsRight = targetRect.right + gap + cardRect.width <= vw - margin;
        const fitsLeft = targetRect.left - gap - cardRect.width >= margin;

        if (fitsBottom) {
            top = targetRect.bottom + gap;
        } else if (fitsTop) {
            top = targetRect.top - gap - cardRect.height;
        } else if (fitsRight) {
            left = targetRect.right + gap;
            top = targetRect.top + targetRect.height / 2 - cardRect.height / 2;
        } else if (fitsLeft) {
            left = targetRect.left - gap - cardRect.width;
            top = targetRect.top + targetRect.height / 2 - cardRect.height / 2;
        } else {
            top = targetRect.top > vh / 2 ? margin : vh - cardRect.height - margin;
        }

        left = Math.max(margin, Math.min(left, vw - cardRect.width - margin));
        top = Math.max(margin, Math.min(top, vh - cardRect.height - margin));

        this.tourCard.style.left = `${Math.round(left)}px`;
        this.tourCard.style.top = `${Math.round(top)}px`;
    }

    nextTourStep() {
        if (!this.isUiTourActive) return;
        if (this.currentTourIndex < this.tourSteps.length - 1) {
            this.currentTourIndex++;
            this.renderTourStep(true);
        } else {
            this.closeUiTour();
        }
    }

    prevTourStep() {
        if (!this.isUiTourActive) return;
        if (this.currentTourIndex > 0) {
            this.currentTourIndex--;
            this.renderTourStep(true);
        }
    }

    closeUiTour() {
        if (!this.isUiTourActive) return;
        this.isUiTourActive = false;

        this.restoreElevatedElements();

        document.body.classList.remove('ui-tour-active');
        if (this.darkMirror) this.darkMirror.classList.remove('active');
        if (this.spotlightRing) this.spotlightRing.classList.remove('visible');
        if (this.overlayLayer) {
            this.overlayLayer.classList.remove('active');
            this.overlayLayer.innerHTML = '';
        }
        this.tourCard = null;

        document.querySelectorAll('.hint-ui-spotlight').forEach((el) => {
            el.classList.remove('hint-ui-spotlight');
        });

        if (
            this.isGameScreenVisible() &&
            !this.wasGamePausedBeforeTour &&
            window.gameTimer &&
            window.gameTimer.isTimerPaused()
        ) {
            window.gameTimer.resumeTimer();
        }

        this.resumeBackgroundMusicAfterHints();
        this.resetInactivityTimer();
    }

    /* ================= ПІДКАЗКИ ПО ФІШКАХ (ПРИ БЕЗДІЯЛЬНОСТІ ТА ПО КНОПЦІ) ================= */

    canTriggerTileHintNow(force = false) {
        if (!force && !this.tileHintsEnabled) return false;
        if (this.isUiTourActive) return false;
        if (!this.isGameScreenVisible()) return false;

        const loadingScreen = document.getElementById('loadingScreen');
        if (loadingScreen && loadingScreen.style.display === 'flex') return false;

        const modalOverlay = document.getElementById('modalOverlay');
        if (modalOverlay && modalOverlay.style.display === 'flex') return false;

        const settingsModal = document.getElementById('settingsModal');
        if (settingsModal && settingsModal.classList.contains('show')) return false;

        if (window.gamePause && window.gamePause.getIsPaused()) return false;
        if (window.victoryHandler && window.victoryHandler.isGameWon()) return false;
        if (window.gameTimer && window.gameTimer.isDefeatShowing) return false;
        if (window.gameMechanics && window.gameMechanics.isDragging) return false;
        if (window.gamePanel && window.gamePanel.isInitializing) return false;

        return true;
    }

    resetInactivityTimer() {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
            this.inactivityTimer = null;
        }

        // Якщо фішки ще анімовано з'являються — перезапускаємо перевірку одразу після їх появи
        if (window.gamePanel && window.gamePanel.isInitializing && this.isGameScreenVisible()) {
            this.inactivityTimer = setTimeout(() => {
                this.resetInactivityTimer();
            }, 350);
            return;
        }

        if (!this.canTriggerTileHintNow(false)) return;

        this.inactivityTimer = setTimeout(() => {
            if (this.canTriggerTileHintNow(false) && !this.isTileHintVisible) {
                this.showTileHint(false);
            }
        }, this.inactivityDelayGame);
    }

    showTileHint(force = false) {
        if (!this.canTriggerTileHintNow(force)) return;

        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
            this.inactivityTimer = null;
        }

        if (this.tileHintHideTimer) {
            clearTimeout(this.tileHintHideTimer);
            this.tileHintHideTimer = null;
        }

        if (this.tileHintAutoHideTimer) {
            clearTimeout(this.tileHintAutoHideTimer);
            this.tileHintAutoHideTimer = null;
        }

        this.isTileHintVisible = true;
        this.tileHintShownAt = performance.now();

        this.renderTileHintOverlay();

        if (this.tileHintLayer) {
            this.tileHintLayer.classList.remove('active');
            requestAnimationFrame(() => {
                if (this.tileHintLayer && this.isTileHintVisible) {
                    this.tileHintLayer.classList.add('active');
                }
            });
        }

        this.tileHintAutoHideTimer = setTimeout(() => {
            this.tileHintAutoHideTimer = null;
            this.hideTileHint(true);
        }, this.tileHintDuration);
    }



    hideTileHint(restartTimer = true) {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
            this.inactivityTimer = null;
        }

        if (this.tileHintAutoHideTimer) {
            clearTimeout(this.tileHintAutoHideTimer);
            this.tileHintAutoHideTimer = null;
        }

        if (this.isTileHintVisible) {
            this.isTileHintVisible = false;

            if (this.tileHintLayer) {
                this.tileHintLayer.classList.remove('active');
                this.tileHintHideTimer = setTimeout(() => {
                    if (!this.isTileHintVisible && this.tileHintLayer) {
                        this.tileHintLayer.innerHTML = '';
                    }
                    this.tileHintHideTimer = null;
                }, 400);
            }

            const panelGrid = document.getElementById('panelGrid');
            if (panelGrid) {
                panelGrid.classList.remove('hint-board-active');
            }
            document
                .querySelectorAll('.hint-source-tile, .hint-target-empty')
                .forEach((cell) => {
                    if (cell.classList.contains('animate-in')) {
                        cell.style.opacity = '1';
                    }
                    cell.classList.remove(
                        'hint-source-tile',
                        'hint-target-empty',
                        'animate-in'
                    );
                });
        }

        if (restartTimer) {
            this.resetInactivityTimer();
        }
    }

    renderTileHintOverlay() {
        if (!this.tileHintLayer || !window.gamePanel) return;
        if (this.tileHintHideTimer) {
            clearTimeout(this.tileHintHideTimer);
            this.tileHintHideTimer = null;
        }
        this.tileHintLayer.innerHTML = '';

        const panelGrid = document.getElementById('panelGrid');
        if (panelGrid) {
            panelGrid.classList.remove('hint-board-active');
        }
        document
            .querySelectorAll('.hint-source-tile, .hint-target-empty')
            .forEach((cell) => {
                cell.classList.remove('hint-source-tile', 'hint-target-empty');
            });

        const grid = window.gamePanel.grid;
        if (!grid || !grid.length) return;

        const solution = PuzzleSolver.solve(grid);
        if (!solution || solution.length === 0) return;

        const nextMove = solution[0];
        if (!panelGrid) return;

        const sourceCell = panelGrid.querySelector(
            `.panel-cell[data-row="${nextMove.fromRow}"][data-col="${nextMove.fromCol}"]`
        );
        const targetCell = panelGrid.querySelector(
            `.panel-cell[data-row="${nextMove.toRow}"][data-col="${nextMove.toCol}"]`
        );

        if (!sourceCell || !targetCell) return;

        panelGrid.classList.add('hint-board-active');
        sourceCell.style.opacity = '1';
        sourceCell.classList.add('hint-source-tile');
        targetCell.classList.add('hint-target-empty');

        const srcRect = sourceCell.getBoundingClientRect();
        const dstRect = targetCell.getBoundingClientRect();
        const midX =
            (srcRect.left + srcRect.width / 2 + dstRect.left + dstRect.width / 2) / 2;
        const midY =
            (srcRect.top + srcRect.height / 2 + dstRect.top + dstRect.height / 2) / 2;

        const arrowSymbols = {
            right: '→',
            left: '←',
            up: '↑',
            down: '↓',
        };
        const directionWords = {
            right: 'праворуч',
            left: 'ліворуч',
            up: 'вгору',
            down: 'вниз',
        };

        const arrow = document.createElement('div');
        arrow.className = `hint-direction-arrow dir-${nextMove.direction}`;
        arrow.style.left = `${Math.round(midX)}px`;
        arrow.style.top = `${Math.round(midY)}px`;

        const arrowImg = document.createElement('img');
        arrowImg.src = 'https://cdn-icons-png.flaticon.com/128/17735/17735597.png';
        arrowImg.alt = directionWords[nextMove.direction];
        arrow.appendChild(arrowImg);

        this.tileHintLayer.appendChild(arrow);

        const previewSteps = solution
            .slice(0, 3)
            .map((s) => `${s.tileValue} ${arrowSymbols[s.direction]}`)
            .join('  •  ');

        const banner = document.createElement('div');
        banner.className = 'hint-tile-banner';
        banner.innerHTML = `
      <div class="hint-tile-banner-title">
        Перетягніть фішку <strong>${nextMove.tileValue}</strong> ${directionWords[nextMove.direction]}
      </div>
      <div class="hint-tile-banner-sub">
        Найближчі кроки: ${previewSteps} (залишилось: ${solution.length})
      </div>
      
    `;
        this.tileHintLayer.appendChild(banner);
    }

    hideAllHints(restartTimer = true) {
        this.closeUiTour();
        this.hideTileHint(restartTimer);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        window.hintsManager = new HintsManager();
    }, 150);
});