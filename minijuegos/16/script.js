document.addEventListener('DOMContentLoaded', () => {
    if (typeof initSharedGame === 'function') initSharedGame();

    const state = {
        phase: 1,
        gridSize: { x: 8, y: 6 },
        reflectors: [], 
        obstacles: [],
        timeLeft: 20,
        timerId: null,
        beamPath: [],
        f1: { hits: 0, speed: 1.2, pos: 0, dir: 1, active: false, attempts: 5, pInterval: null }
    };

    const puzzleGrid = document.getElementById('puzzle-grid');

    // --- FASE 1: RAYCASTING PUZZLE - DISEÑO DE USUARIO ---

    function initPuzzle() {
        puzzleGrid.innerHTML = '<svg id="ray-svg" class="ray-svg"><polyline id="light-ray" points="" /></svg>';
        
        // E: (0, 2), R: (5, 4)
        const emitter = document.createElement('div');
        emitter.id = 'emitter';
        emitter.className = 'doll-box emitter';
        emitter.innerHTML = `<img src="../../recursos/dsivan.jpg" alt="Emisor" class="doll-img">`;
        emitter.style.gridColumn = '1'; emitter.style.gridRow = '3'; // (0, 2)
        
        const receiver = document.createElement('div');
        receiver.id = 'receiver';
        receiver.className = 'doll-box receiver';
        receiver.innerHTML = `<img src="../../recursos/dsadriana.jpg" alt="Receptor" class="doll-img">`;
        receiver.style.gridColumn = '6'; receiver.style.gridRow = '5'; // (5, 4)

        puzzleGrid.appendChild(emitter);
        puzzleGrid.appendChild(receiver);

        state.reflectors = [];
        state.obstacles = [];

        const userGrid = [
            "PP..O.PP",
            "P.PPPP..",
            "EPO..O..",
            "P..P...P",
            "..PO.RP.",
            "PP..P..P"
        ];

        for (let y = 0; y < state.gridSize.y; y++) {
            for (let x = 0; x < state.gridSize.x; x++) {
                const char = userGrid[y][x];
                if (char === 'E' || char === 'R') continue;

                const cell = document.createElement('div');
                cell.className = 'puzzle-cell';
                cell.style.gridColumn = x + 1;
                cell.style.gridRow = y + 1;

                if (char === 'O') {
                    const block = document.createElement('div');
                    block.className = 'obstacle';
                    cell.appendChild(block);
                    state.obstacles.push({x, y});
                } else if (char === 'P') {
                    const prism = document.createElement('div');
                    prism.className = 'prism';
                    prism.dataset.x = x;
                    prism.dataset.y = y;
                    prism.dataset.rot = (Math.floor(Math.random() * 4) * 90); 
                    
                    prism.style.transform = `rotate(${prism.dataset.rot}deg)`;
                    
                    prism.addEventListener('click', () => {
                        let currentRot = parseInt(prism.dataset.rot);
                        currentRot = (currentRot + 90) % 360;
                        prism.dataset.rot = currentRot;
                        prism.style.transform = `rotate(${currentRot}deg)`;
                        calculateBeam();
                    });
                    
                    cell.appendChild(prism);
                    state.reflectors.push(prism);
                }
                puzzleGrid.appendChild(cell);
            }
        }
        calculateBeam();
        startTimer();
    }

    function startTimer() {
        if (state.timerId) clearInterval(state.timerId);
        state.timeLeft = 20;
        updateTimerDisplay();
        state.timerId = setInterval(() => {
            state.timeLeft--;
            updateTimerDisplay();
            if (state.timeLeft <= 0) {
                clearInterval(state.timerId);
                handleGameOver();
            }
        }, 1000);
    }

    function updateTimerDisplay() {
        const timerDisplay = document.getElementById('timer-display');
        if (!timerDisplay) return;
        const secs = state.timeLeft < 10 ? '0' + state.timeLeft : state.timeLeft;
        timerDisplay.textContent = `00:${secs}`;
        
        if (state.timeLeft <= 5) {
            timerDisplay.classList.add('timer-critical');
        } else {
            timerDisplay.classList.remove('timer-critical');
        }
    }

    function handleGameOver() {
        puzzleGrid.style.filter = 'grayscale(1) brightness(0.5)';
        setTimeout(() => {
            puzzleGrid.style.filter = 'none';
            initPuzzle();
        }, 1500);
    }


    function calculateBeam() {
        const path = [{ x: 0, y: 2 }]; // Emisor en (0, 2)
        let currentX = 0;
        let currentY = 2;
        let dir = { x: 1, y: 0 }; 

        let step = 0;
        const maxSteps = 48; 
        while (step < maxSteps) {
            currentX += dir.x;
            currentY += dir.y;

            if (currentX < 0 || currentX >= state.gridSize.x || currentY < 0 || currentY >= state.gridSize.y) {
                break;
            }

            path.push({ x: currentX, y: currentY });

            if (state.obstacles.find(o => o.x === currentX && o.y === currentY)) {
                break;
            }

            // ¿Llegó al receptor? (5, 4)
            if (currentX === 5 && currentY === 4) {
                drawRay(path, true);
                if (state.timerId) clearInterval(state.timerId);
                setTimeout(winPhase1, 1500); 
                return;
            }

            const prism = state.reflectors.find(p => parseInt(p.dataset.x) === currentX && parseInt(p.dataset.y) === currentY);
            if (prism) {
                const rot = parseInt(prism.dataset.rot);
                let canReflect = false;

                if (rot === 0) { if (dir.x === -1 || dir.y === 1) canReflect = true; }
                else if (rot === 90) { if (dir.x === -1 || dir.y === -1) canReflect = true; }
                else if (rot === 180) { if (dir.x === 1 || dir.y === -1) canReflect = true; }
                else if (rot === 270) { if (dir.x === 1 || dir.y === 1) canReflect = true; }

                if (canReflect) {
                    const tempX = dir.x;
                    if (rot === 0 || rot === 180) { dir.x = dir.y; dir.y = tempX; }
                    else { dir.x = -dir.y; dir.y = -tempX; }
                } else {
                    break;
                }
            }

            step++;
        }
        drawRay(path, false);
    }

    function drawRay(path, success) {
        const ray = document.getElementById('light-ray');
        const svg = document.getElementById('ray-svg');
        if (!ray || !svg) return;
        const rect = svg.getBoundingClientRect();
        const cellW = rect.width / state.gridSize.x;
        const cellH = rect.height / state.gridSize.y;

        const points = path.map((p, index) => {
            let px = p.x * cellW + cellW/2;
            let py = p.y * cellH + cellH/2;
            
            if (index === 0) {
                px = p.x * cellW + cellW * 0.9;
            }
            
            return `${px},${py}`;
        }).join(' ');

        ray.setAttribute('points', points);
        ray.style.stroke = success ? 'var(--cyan)' : 'rgba(0, 242, 255, 0.4)';
    }

    function winPhase1() {
        if (state.phase !== 1) return;
        state.phase = 2;
        document.getElementById('phase-1').classList.add('phase-hidden');
        document.getElementById('phase-2').classList.remove('phase-hidden');
        initPhase2();
    }

    function initPhase2() {
        state.f1.active = true;
        state.f1.hits = 0;
        state.f1.attempts = 5; // Global attempts for the whole phase
        state.f1.timeLeft = 10; // 10 seconds 
        state.f1.speed = 1.35;
        state.f1.pos = 0;
        state.f1.dir = 1; // Always reset direction to right

        // Reset particles
        if (state.f1.pInterval) clearInterval(state.f1.pInterval);
        const particles = document.getElementById('tire-particles');
        if (particles) {
            particles.className = 'particle-container';
            particles.innerHTML = ''; // clear all child nodes
        }

        // Visual Reset
        document.querySelectorAll('.f1-led').forEach(led => led.classList.remove('active'));
        updateAttemptsUI();
        
        // Premium Icon
        const tireNut = document.getElementById('tire-nut');
        if (tireNut) {
            tireNut.innerHTML = `<svg viewBox="0 0 100 100">
                <polygon points="50,5 95,25 95,75 50,95 5,75 5,25" fill="#222" stroke="#444" stroke-width="2"/>
                <circle cx="50" cy="50" r="25" fill="#333" stroke="#555" stroke-width="2"/>
                <circle cx="50" cy="50" r="10" fill="#000" opacity="0.8">
                    <animate attributeName="opacity" values="0.8;0.3;0.8" dur="1.5s" repeatCount="indefinite" />
                </circle>
            </svg>`;
        }

        animateF1();
        
        const newAction = (e) => {
            if (state.phase !== 2 || !state.f1.active) return;
            // Prevent default if we are in active game to stop double-firing on some mobiles
            if (e && e.cancelable) e.preventDefault();
            
            // Critical Zone Check (68-87 is the RED ZONE)
            if (state.f1.pos >= 68 && state.f1.pos <= 87) {
                state.f1.hits++;
                updateF1Lights(); 
                state.f1.speed += 0.55; // Slightly faster per hit
                
                if (state.f1.hits === 5) { 
                    state.f1.active = false;
                    winGame();
                }
            } else {
                state.f1.attempts--;
                updateAttemptsUI();
                manageParticles();
                
                // Feedback visual de fallo
                const gauge = document.querySelector('.gauge-bar-complex');
                gauge.style.background = 'rgba(255, 0, 0, 0.4)';
                setTimeout(() => gauge.style.background = '', 200);

                if (state.f1.attempts <= 0) {
                    // Muerte Mecánica
                    state.f1.active = false;
                    
                    const failModal = document.getElementById('fail-modal');
                    
                    // Show modal
                    setTimeout(() => {
                        failModal.style.display = 'flex';
                        failModal.classList.remove('fade-out');
                    }, 200);

                    // Auto-reset after 2.5 seconds
                    setTimeout(() => {
                        failModal.classList.add('fade-out');
                        setTimeout(() => {
                            failModal.style.display = 'none';
                            initPhase2();
                        }, 500);
                    }, 2700); // 200ms delay + 2.5s display
                }
            }
        };

        if (window._f1ActionHandler) {
            window.removeEventListener('pointerdown', window._f1ActionHandler);
        }
        window._f1ActionHandler = newAction;
        window.addEventListener('pointerdown', window._f1ActionHandler, {passive: false});
    }

    function manageParticles() {
        if (state.f1.pInterval) clearInterval(state.f1.pInterval);
        if (state.f1.attempts >= 5) return;

        let freq = 200, type = 'light';
        if (state.f1.attempts === 4 || state.f1.attempts === 3) { freq = 200; type = 'light'; }
        else if (state.f1.attempts === 2 || state.f1.attempts === 1) { freq = 100; type = 'heavy'; }
        else if (state.f1.attempts <= 0) { freq = 40; type = 'fire-node'; }

        state.f1.pInterval = setInterval(() => {
            spawnParticleNode(type);
            
            if (type === 'fire-node' && Math.random() > 0.5) {
                spawnParticleNode('heavy');
            }
            if ((state.f1.attempts === 2 || state.f1.attempts === 1) && Math.random() > 0.85) {
                spawnParticleNode('fire-node');
            }
        }, freq);
    }

    function spawnParticleNode(type) {
        const container = document.getElementById('tire-particles');
        if (!container || !state.f1.active && type !== 'fire-node') return; 
        
        const p = document.createElement('div');
        p.className = 'smoke-node ' + type;
        
        let size, drift, dur;
        if (type === 'light') {
            size = 30 + Math.random() * 20;
            drift = Math.random() * 40 - 20;
            dur = 1.5 + Math.random();
        } else if (type === 'heavy') {
            size = 50 + Math.random() * 40;
            drift = Math.random() * 80 - 40;
            dur = 1 + Math.random();
        } else if (type === 'fire-node') {
            size = 40 + Math.random() * 30;
            drift = Math.random() * 60 - 30;
            dur = 0.5 + Math.random() * 0.5;
        }

        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.setProperty('--drift', drift + 'px');
        p.style.animationDuration = dur + 's';
        
        container.appendChild(p);
        setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, dur * 1000);
    }
    function updateF1Lights() {
        for (let i = 1; i <= state.f1.hits; i++) {
            const ledTop = document.getElementById(`light-1-${i}`);
            const ledBottom = document.getElementById(`light-2-${i}`);
            if (ledTop) ledTop.classList.add('active');
            if (ledBottom) ledBottom.classList.add('active');
        }
    }

    function updateAttemptsUI() {
        for (let i = 1; i <= 5; i++) {
            const led = document.getElementById(`att-${i}`);
            if (led) {
                if (i <= state.f1.attempts) {
                    led.classList.add('active');
                    led.classList.remove('failed');
                } else {
                    led.classList.remove('active');
                    led.classList.add('failed');
                }
            }
        }
    }


    function animateF1() {
        if (!state.f1.active || state.phase !== 2) return;
        state.f1.pos += state.f1.speed * state.f1.dir;
        
        if (state.f1.pos >= 100) {
            state.f1.pos = 100;
            state.f1.dir = -1;
        } else if (state.f1.pos <= 0) {
            state.f1.pos = 0;
            state.f1.dir = 1;
        }
        
        const needle = document.getElementById('gauge-needle');
        if (needle) needle.style.left = state.f1.pos + '%';
        
        requestAnimationFrame(animateF1);
    }

    function winGame() {
        state.f1.active = false;
        if (typeof triggerVictory === 'function') {
            triggerVictory(16, 16, "Presión Estabilizada. Sincronización al 100%. <br><br>¡Tu sorpresa mecánica está lista!");
        }
    }

    initPuzzle();
});
