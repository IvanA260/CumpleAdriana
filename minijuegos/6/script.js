document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const boardEl = document.getElementById('minesweeper-board');
    const bombsLeftEl = document.getElementById('bombs-left');
    const cellsLeftEl = document.getElementById('cells-left');
    
    // UI Modals
    const startOverlay = document.getElementById('start-overlay');
    const btnStart = document.getElementById('btn-start');
    const victoryModal = document.getElementById('victory-modal');
    const defeatModal = document.getElementById('game-over-modal');
    const btnRetry = document.getElementById('btn-retry');
    const btnClaim = document.getElementById('btn-claim');

    // Power Ups
    const qtyDefuseEl = document.getElementById('qty-defuse');
    const qtyFutureEl = document.getElementById('qty-future');
    const qtySkipEl = document.getElementById('qty-skip');
    const puDefuse = document.getElementById('powerup-defuse');
    const puFuture = document.getElementById('powerup-future');
    const btnSkip = document.getElementById('btn-skip');

    // Audio
    const audClick = document.getElementById('audio-click');
    const audFlag = document.getElementById('audio-flag');
    const audError = document.getElementById('audio-error');
    const audBoom = document.getElementById('audio-explosion');
    const audDefuse = document.getElementById('audio-defuse');
    const audPowerup = document.getElementById('audio-powerup');

    // Shared game init
    let miniGameId = 20; 
    let physicalGiftNum = 6;

    try {
        if (typeof giftsData !== 'undefined') {
            const gameData = giftsData.find(g => g.physicalGiftNumber === 6);
            if (gameData) {
                miniGameId = gameData.id;
                physicalGiftNum = gameData.physicalGiftNumber;
                const el = document.getElementById('physical-gift-number');
                if(el) el.textContent = physicalGiftNum;
            }
        }
        if (typeof initSharedGame === 'function') {
            initSharedGame();
        }
    } catch(e) {
        console.error("Shared game init error:", e);
    }

    // --- Game Config & State ---
    const SVG_BOMB = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><circle cx="11" cy="13" r="7"/><path d="M10 4h2v3h-2z"/><path d="M11 4c0-2 2-3 2-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M14 2h1m.5-.5V1m.5 1h1M15.5 3v1" stroke="#ff3b30" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    const SVG_EYE = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12c-2.48 0-4.5-2.02-4.5-4.5S9.52 7.5 12 7.5 16.5 9.52 16.5 12 14.48 16.5 12 16.5zm0-7.5c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>`;
    const SVG_SKIP = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg>`;
    const SVG_LASER = `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><rect x="10" y="8" width="4" height="12" rx="1"/><path d="M9 7h6v2H9z"/><path d="M10 5h4v2h-4z"/><path d="M12 4V0" stroke="#ff3b30" stroke-width="2"/><path d="M10 4L8 1" stroke="#ff3b30" stroke-width="2"/><path d="M14 4l2-3" stroke="#ff3b30" stroke-width="2"/></svg>`;

    const ROWS = 10;
    const COLS = 10;
    const TOTAL_MINES = 15;
    const TOTAL_CELLS = ROWS * COLS;
    
    let grid = [];
    let isFirstClick = true;
    let gameOver = false;
    let cellsRevealed = 0;
    let minesFlagged = 0;

    // Inventory
    let inv = {
        defuse: 0,
        future: 0,
        skip: 0
    };
    let futureModeActive = false;

    // Items that can spawn on empty cells
    const funnyItems = [
        { name: "Barba", icon: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M21.5 13.5c-1.5-1-3.5-1.5-5.5-.5-1 .5-2 1.5-3.5 1.5-1.5 0-2.5-1-3.5-1.5-2-.5-4 0-5.5.5-1 .5-1.5 2-.5 3.5 1 1 3 2 5.5 2s4-1 5-2c1 1 2.5 2 5 2s4.5-1 5.5-2c1-1.5.5-3-.5-3.5z"/></svg>` },
        { name: "Patatas", icon: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M6 11h12v4c0 3.31-2.69 6-6 6s-6-2.69-6-6v-4z"/><path d="M8 11V4a1 1 0 012 0v7H8zm3 0V2a1 1 0 012 0v9h-2zm3 0V5a1 1 0 012 0v6h-2z"/></svg>` },
        { name: "Sandía", icon: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M12 21C6.48 21 2 16.52 2 11h20c0 5.52-4.48 10-10 10zm0-2c4.41 0 8-3.59 8-8H4c0 4.41 3.59 8 8 8z"/><path d="M8 13.5a1 1 0 11-2 0 1 1 0 012 0zm4 2a1 1 0 11-2 0 1 1 0 012 0zm4-2a1 1 0 11-2 0 1 1 0 012 0z"/></svg>` },
        { name: "Taco", icon: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor"><path d="M12 6C6.48 6 2 10.48 2 16v2h20v-2c0-5.52-4.48-10-10-10zm8 10H4c.54-4.22 4.09-7.53 8.44-8h.12C16.91 8.47 20.46 11.78 21 16z"/><path d="M3 15c.5-.5 1.5-1.5 3-1.5s2.5 1 3 1.5 1.5 1.5 3 1.5 2.5-1 3-1.5 1.5-1.5 3-1.5 2.5 1 3 1.5v3H3v-3z"/></svg>` },
        { name: "Arcoíris", icon: `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M3 18v-1a9 9 0 0118 0v1"/><path d="M7 18v-1a5 5 0 0110 0v1"/><path d="M11 18v-1a1 1 0 012 0v1"/></svg>` }
    ];

    // Initialize Game
    function initGame() {
        startOverlay.style.display = 'none';
        victoryModal.classList.add('fade-out');
        defeatModal.classList.add('fade-out');
        
        boardEl.innerHTML = '';
        grid = [];
        isFirstClick = true;
        gameOver = false;
        cellsRevealed = 0;
        minesFlagged = 0;
        futureModeActive = false;
        
        // Reset inventory slightly (maybe give 1 skip for free to feel good)
        inv = { defuse: 0, future: 1, skip: 1 };
        updateInventoryUI();
        
        bombsLeftEl.textContent = TOTAL_MINES;
        cellsLeftEl.textContent = TOTAL_CELLS - TOTAL_MINES;

        // Create Grid Elements
        for (let r = 0; r < ROWS; r++) {
            let rowObj = [];
            for (let c = 0; c < COLS; c++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');
                cell.dataset.r = r;
                cell.dataset.c = c;
                
                // Events
                cell.addEventListener('click', (e) => handleCellClick(r, c));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    handleRightClick(r, c);
                });
                // For mobile long press (simple simulation)
                let pressTimer;
                cell.addEventListener('touchstart', (e) => {
                    pressTimer = window.setTimeout(() => {
                        handleRightClick(r, c);
                    }, 500);
                }, {passive:true});
                cell.addEventListener('touchend', () => clearTimeout(pressTimer));
                cell.addEventListener('touchmove', () => clearTimeout(pressTimer));

                boardEl.appendChild(cell);
                
                rowObj.push({
                    r, c,
                    el: cell,
                    isMine: false,
                    isRevealed: false,
                    isFlagged: false,
                    neighborMines: 0,
                    itemSpawn: null // {type: 'defuse'|'future'|'skip'|'funny', data: ...}
                });
            }
            grid.push(rowObj);
        }
    }

    // Place Mines avoiding the first clicked cell and its immediate neighbors
    function placeMines(firstR, firstC) {
        let placed = 0;
        while (placed < TOTAL_MINES) {
            let r = Math.floor(Math.random() * ROWS);
            let c = Math.floor(Math.random() * COLS);
            
            // Avoid 3x3 area around first click
            let isSafeZone = Math.abs(r - firstR) <= 1 && Math.abs(c - firstC) <= 1;
            
            if (!grid[r][c].isMine && !isSafeZone) {
                grid[r][c].isMine = true;
                placed++;
            }
        }
        
        // Calculate neighbors
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (!grid[r][c].isMine) {
                    let count = 0;
                    getNeighbors(r, c).forEach(n => {
                        if (n.isMine) count++;
                    });
                    grid[r][c].neighborMines = count;
                }
            }
        }
        
        spawnItems();
    }

    // Spawn powerups randomly in empty cells (0 or 1 neighbors)
    function spawnItems() {
        let emptyCells = [];
        for(let r=0; r<ROWS; r++){
            for(let c=0; c<COLS; c++){
                if(!grid[r][c].isMine && grid[r][c].neighborMines <= 2) {
                    emptyCells.push(grid[r][c]);
                }
            }
        }
        
        // Shuffle
        emptyCells.sort(() => Math.random() - 0.5);
        
        // Distribute
        if(emptyCells.length > 5) {
            emptyCells[0].itemSpawn = { type: 'defuse' }; // Only 1 defuse
            emptyCells[1].itemSpawn = { type: 'future' };
            emptyCells[2].itemSpawn = { type: 'skip' };
            emptyCells[3].itemSpawn = { type: 'future' };
            
            // Some funny items
            for(let i=4; i<9 && i<emptyCells.length; i++) {
                let fItem = funnyItems[Math.floor(Math.random() * funnyItems.length)];
                emptyCells[i].itemSpawn = { type: 'funny', data: fItem };
            }
        }
    }

    function getNeighbors(r, c) {
        let neighbors = [];
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                let nr = r + dr;
                let nc = c + dc;
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                    neighbors.push(grid[nr][nc]);
                }
            }
        }
        return neighbors;
    }

    function handleCellClick(r, c) {
        if (gameOver) return;
        let cell = grid[r][c];
        if (cell.isRevealed || cell.isFlagged) return;

        // Future mode handling
        if (futureModeActive) {
            futureModeActive = false;
            puFuture.classList.remove('active-mode');
            
            // Peek at cell
            peekCell(cell);
            return;
        }

        if (isFirstClick) {
            isFirstClick = false;
            placeMines(r, c);
        }

        revealCell(cell);
    }

    function peekCell(cell) {
        audPowerup.play().catch(e=>{});
        cell.el.classList.add('xray');
        
        let peekContent = '';
        if(cell.isMine) peekContent = SVG_BOMB;
        else if(cell.neighborMines > 0) peekContent = cell.neighborMines;
        else peekContent = SVG_EYE;
        
        cell.el.innerHTML = peekContent;
        if(!cell.isMine && cell.neighborMines>0) {
            cell.el.dataset.num = cell.neighborMines;
        }

        setTimeout(() => {
            if(!cell.isRevealed) {
                cell.el.classList.remove('xray');
                cell.el.innerHTML = '';
                cell.el.dataset.num = '';
            }
        }, 2500);
    }

    function handleRightClick(r, c) {
        if (gameOver || isFirstClick) return;
        let cell = grid[r][c];
        if (cell.isRevealed) return;

        playSound(audFlag);
        cell.isFlagged = !cell.isFlagged;
        if (cell.isFlagged) {
            cell.el.classList.add('flagged');
            minesFlagged++;
        } else {
            cell.el.classList.remove('flagged');
            minesFlagged--;
        }
        bombsLeftEl.textContent = TOTAL_MINES - minesFlagged;
        checkWin();
    }

    function revealCell(cell) {
        if (cell.isRevealed || cell.isFlagged) return;
        
        cell.isRevealed = true;
        cell.el.classList.add('revealed');
        
        if (cell.isMine) {
            // Check for defuse
            if (inv.defuse > 0) {
                inv.defuse--;
                updateInventoryUI();
                playSound(audDefuse);
                cell.el.classList.add('defused');
                cell.el.innerHTML = "<i class='fa-solid fa-check'></i>";
                cell.isMine = false; // it's neutralized
                
                showFloaterText(cell.el, "¡Bomba Desactivada!");
                // we technically "cleared" this cell since it's neutralized
                cellsRevealed++; 
                checkWin();
                return;
            } else {
                // BOOM
                triggerGameOver(cell);
                return;
            }
        }

        cellsRevealed++;
        cellsLeftEl.textContent = Math.max(0, TOTAL_CELLS - TOTAL_MINES - cellsRevealed);
        
        playSound(audClick);

        if (cell.neighborMines > 0) {
            cell.el.innerHTML = cell.neighborMines;
            cell.el.dataset.num = cell.neighborMines;
        } else {
            // 0 mines nearby, pop item if any
            if(cell.itemSpawn) {
                collectItem(cell);
            }
            
            // Flood fill
            getNeighbors(cell.r, cell.c).forEach(n => {
                if (!n.isRevealed && !n.isFlagged) {
                    setTimeout(() => revealCell(n), 50); // slight delay for visual cascade
                }
            });
        }
        
        checkWin();
    }

    function collectItem(cell) {
        let type = cell.itemSpawn.type;
        playSound(audPowerup);
        
        let span = document.createElement('span');
        span.classList.add('item-icon');
        
        if (type === 'defuse') {
            inv.defuse++;
            span.innerHTML = SVG_LASER;
            showFloaterText(cell.el, "+1 LÁSER");
        } else if (type === 'future') {
            inv.future++;
            span.innerHTML = SVG_EYE;
            showFloaterText(cell.el, "+1 FUTURO");
        } else if (type === 'skip') {
            inv.skip++;
            span.innerHTML = SVG_SKIP;
            showFloaterText(cell.el, "+1 SALTO");
        } else if (type === 'funny') {
            span.innerHTML = cell.itemSpawn.data.icon;
            showFloaterText(cell.el, "¡" + cell.itemSpawn.data.name + "!");
        }
        
        updateInventoryUI();
        cell.el.appendChild(span);
    }

    function showFloaterText(element, text) {
        let floater = document.createElement('div');
        floater.classList.add('floater-text');
        floater.textContent = text;
        
        let rect = element.getBoundingClientRect();
        floater.style.left = (rect.left + 5) + 'px';
        floater.style.top = (rect.top - 10) + 'px';
        
        document.body.appendChild(floater);
        setTimeout(() => floater.remove(), 2000);
    }

    function updateInventoryUI() {
        qtyDefuseEl.textContent = inv.defuse;
        qtyFutureEl.textContent = inv.future;
        qtySkipEl.textContent = inv.skip;
        
        if(inv.defuse > 0) puDefuse.classList.remove('inactive');
        else puDefuse.classList.add('inactive');
        
        if(inv.future > 0) puFuture.classList.remove('inactive');
        else puFuture.classList.add('inactive');
        
        if(inv.skip > 0) btnSkip.classList.remove('inactive');
        else btnSkip.classList.add('inactive');
    }

    // Powerup Listeners
    puFuture.addEventListener('click', () => {
        if(inv.future > 0 && !futureModeActive && !gameOver) {
            inv.future--;
            updateInventoryUI();
            futureModeActive = true;
            puFuture.classList.add('active-mode');
            playSound(audClick);
        } else if (futureModeActive) {
            // Cancel mode
            inv.future++;
            updateInventoryUI();
            futureModeActive = false;
            puFuture.classList.remove('active-mode');
        }
    });

    btnSkip.addEventListener('click', () => {
        if(inv.skip > 0 && !gameOver && !isFirstClick) {
            inv.skip--;
            updateInventoryUI();
            
            // Find 3 unrevealed safe cells
            let safeCells = [];
            for(let r=0; r<ROWS; r++){
                for(let c=0; c<COLS; c++){
                    if(!grid[r][c].isRevealed && !grid[r][c].isMine && !grid[r][c].isFlagged) {
                        safeCells.push(grid[r][c]);
                    }
                }
            }
            
            safeCells.sort(() => Math.random() - 0.5);
            let toReveal = safeCells.slice(0, 3);
            
            toReveal.forEach(c => {
                c.el.classList.add('xray'); // visually highlight it
                setTimeout(() => revealCell(c), 500);
            });
            playSound(audPowerup);
        } else if(isFirstClick && inv.skip > 0){
            // Can't skip if game hasn't started
            playSound(audError);
            showFloaterText(btnSkip, "¡Haz un click primero!");
        }
    });


    function triggerGameOver(detonatedCell) {
        gameOver = true;
        playSound(audBoom);
        boardEl.classList.add('shake');
        
        detonatedCell.el.innerHTML = "<i class='fa-solid fa-burst'></i>";
        detonatedCell.el.style.background = '#ff3b30';
        detonatedCell.el.style.transform = 'scale(1.2) z-index 10';
        
        // Reveal all mines
        grid.forEach(row => {
            row.forEach(c => {
                if (c.isMine && !c.isRevealed && c !== detonatedCell) {
                    c.el.innerHTML = SVG_BOMB;
                    c.el.classList.add('revealed');
                } else if (!c.isMine && c.isFlagged) {
                    // Wrong flag
                    c.el.innerHTML = "<i class='fa-solid fa-xmark'></i>";
                    c.el.style.background = 'rgba(255,0,0,0.3)';
                }
            });
        });

        setTimeout(() => {
            if (typeof triggerDefeat === 'function') {
                triggerDefeat();
            } else if(defeatModal) {
                defeatModal.classList.remove('fade-out');
            }
        }, 1500);
    }

    function checkWin() {
        if (gameOver) return;
        
        // Win if all safe cells are revealed
        if (cellsRevealed >= TOTAL_CELLS - TOTAL_MINES) {
            gameOver = true;
            
            // Flag remaining unrevealed mines automatically
            grid.forEach(row => {
                row.forEach(c => {
                    if (c.isMine && !c.isFlagged && !c.isRevealed) {
                        c.el.classList.add('flagged');
                    }
                });
            });

            setTimeout(() => {
                triggerWin();
            }, 500);
        }
    }

    function triggerWin() {
        if (typeof triggerVictory === 'function') {
            triggerVictory(miniGameId, physicalGiftNum, '¡Has desactivado todos los peligros y evitado una catástrofe!');
        } else {
            confetti({
                particleCount: 150,
                spread: 80,
                origin: { y: 0.6 },
                colors: ['#34c759', '#ff9f0a', '#0a84ff']
            });
            victoryModal.classList.remove('fade-out');
        }
    }

    function playSound(audioEl) {
        if (!audioEl) return;
        audioEl.currentTime = 0;
        audioEl.play().catch(e => {}); // Ignore play errors (autoplay block)
    }

    // --- Boot ---
    btnStart.addEventListener('click', initGame);
    btnRetry.addEventListener('click', initGame);
    
    // Physical claim routing
    btnClaim.addEventListener('click', () => {
        window.location.href = '../../dashboard.html';
    });
});
