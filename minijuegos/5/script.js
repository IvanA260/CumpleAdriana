document.addEventListener('DOMContentLoaded', () => {
    initSharedGame();

    const giftId = 2;
    const giftData = giftsData.find(g => g.id === giftId);
    if (!giftData) return;

    // ===== DOM =====
    const gameArea = document.getElementById('game-area');
    const startOverlay = document.getElementById('start-overlay');
    const btnStart = document.getElementById('btn-start');
    const platesLeft = document.getElementById('plates-left');
    const platesRight = document.getElementById('plates-right');
    const weightText = document.getElementById('weight-text');
    const streakDisplay = document.getElementById('streak-display');
    const streakCount = document.getElementById('streak-count');
    const hitTargets = document.querySelectorAll('.hit-target');
    const lanes = document.querySelectorAll('.lane');
    const missesIcons = document.getElementById('misses-icons');
    const missesText = document.getElementById('misses-text');
    const progressBarFill = document.getElementById('progress-bar-fill');
    const recordingIndicator = document.getElementById('recording-indicator');

    // ===== GAME CONFIG =====
    const NOTE_SPEED = 1.6; // travel time in seconds
    const HIT_WINDOW = 120; // px tolerance
    const MAX_MISSES = 999; // Fallos infinitos (para grabar ritmos)
    const WIN_HITS = 999;

    const PLATE_MILESTONES = [
        { time: 8000, plateClass: 'plate-1-25', label: '1.25', weight: 2.5 },
        { time: 16000, plateClass: 'plate-1-25', label: '1.25', weight: 2.5 },
        { time: 25000, plateClass: 'plate-2-5', label: '2.5', weight: 5 },
        { time: 35000, plateClass: 'plate-5', label: '5', weight: 10 },
        { time: 45000, plateClass: 'plate-5', label: '5', weight: 10 },
        { time: 54000, plateClass: 'plate-5', label: '5', weight: 10 },
        { time: 62000, plateClass: 'plate-10', label: '10', weight: 20 },
        { time: 68000, plateClass: 'plate-20', label: '20', weight: 40 },
    ];

    // ===== RHYTHM CHART =====
    // Aquí pondremos los 10 tiempos que me vas a pasar
    const CHART = [6.41, 6.79, 8.00, 8.39, 9.61, 10.01, 12.82, 13.21, 13.61, 14.03, 14.46, 14.85, 15.24, 15.62, 16.00, 16.41, 16.81, 17.22, 17.56, 18.05, 18.41, 18.79, 19.30, 19.87, 22.44, 23.04, 25.58, 27.41, 28.82, 29.57, 30.39, 32.02, 32.41, 32.79, 35.57, 35.97, 38.89, 39.40, 44.83, 45.21, 45.61, 46.13, 46.93, 47.09, 47.42, 47.57, 47.73, 47.85, 47.98, 48.39, 48.78, 49.46, 49.67, 49.97, 50.27, 50.63, 50.79, 50.94, 51.07, 51.61, 51.98, 52.83, 53.13, 53.42, 53.78, 53.96, 54.12, 54.25, 54.41, 57.64, 58.02, 58.38, 58.78, 59.19, 59.56, 59.83, 60.08, 60.23, 60.37, 60.51, 60.64, 61.16, 61.58, 62.21, 62.38, 62.53, 62.78, 63.05, 63.39, 63.51, 63.64, 63.77, 64.36, 64.80, 65.48, 65.76, 66.04, 66.21, 66.41, 66.61, 66.78, 66.92, 67.55, 67.93, 68.50, 68.80, 69.16, 69.44];
    let chartIndex = 0;

    const EXTRA_SHAKES = [20.33, 20.74, 21.12, 21.53, 21.94, 22.31, 22.86, 23.54, 23.98, 24.38, 24.78, 25.18, 25.53, 25.98, 26.38, 26.79, 27.18, 27.57, 27.95, 28.36, 28.73, 29.42];
    let extraShakeIndex = 0;

    // ===== GAME STATE =====
    let isPlaying = false;
    let totalHits = 0;
    let totalMisses = 0;
    let streak = 0;
    let bestStreak = 0;
    let currentWeight = 0;
    let spawnTimer = null;
    let activeNotes = [];
    let laneHeight = 0; // Cache this
    let lastMilestoneIndex = -1;
    let recordedTimes = []; // Para el mapeo rítmico

    let waveIndex = 0;
    let waveTimeout = null;
    let bgMusic = null;
    let progressInterval = null;
    let gameStartTime = 0;
    const TOTAL_DURATION = 70000;

    let audioCtx = null;

    function initAudio() {
        bgMusic = new Audio('../../recursos/Starships.mp3');
        bgMusic.volume = 0.5;
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }

    function playHitSound() {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(); osc.stop(audioCtx.currentTime + 0.2);
    }

    // Initialize Misses dots
    function initMisses() {
        missesIcons.innerHTML = '';
        for (let i = 0; i < MAX_MISSES; i++) {
            const dot = document.createElement('div');
            dot.className = 'miss-dot';
            missesIcons.appendChild(dot);
        }
        updateMissesUI();
    }

    function updateMissesUI() {
        const dots = missesIcons.querySelectorAll('.miss-dot');
        dots.forEach((dot, index) => {
            if (index < totalMisses) {
                dot.classList.add('filled');
            } else {
                dot.classList.remove('filled');
            }
        });
        missesText.textContent = `${totalMisses} / ${MAX_MISSES} fallos`;
    }

    initAudio();
    initMisses();

    // ===== START GAME =====
    btnStart.addEventListener('click', () => {
        startOverlay.classList.add('hidden');
        if (recordingIndicator) recordingIndicator.classList.add('active');
        isPlaying = true;
        gameStartTime = performance.now();
        lastMilestoneIndex = -1;
        chartIndex = 0;
        extraShakeIndex = 0; // Reset extra shakes
        activeNotes = [];
        recordedTimes = []; // Limpiar grabaciones anteriores
        laneHeight = lanes[0].offsetHeight;
        if (bgMusic) bgMusic.play().catch(e => console.log("Audio blocked", e));
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        startProgressTimer();
        requestAnimationFrame(gameLoop);
    });

    function startProgressTimer() {
        if (progressInterval) clearInterval(progressInterval);
        progressInterval = setInterval(() => {
            if (!isPlaying) {
                clearInterval(progressInterval);
                return;
            }
            const elapsed = performance.now() - gameStartTime;
            const percent = Math.min(Math.floor((elapsed / 70000) * 100), 100);
            progressBarFill.style.width = `${percent}%`;

            if (elapsed >= 70000) {
                winGame();
            }

            const nextMilestone = PLATE_MILESTONES[lastMilestoneIndex + 1];
            if (nextMilestone && elapsed >= nextMilestone.time) {
                lastMilestoneIndex++;
                addPlate(nextMilestone);
            }
        }, 100);
    }

    function checkChart(elapsedMs) {
        if (chartIndex >= CHART.length) return;
        const nextHitTime = CHART[chartIndex] * 1000;
        const spawnTimeNeeded = nextHitTime - (NOTE_SPEED * 1000);
        if (elapsedMs >= spawnTimeNeeded) {
            spawnNote();
            chartIndex++;
            checkChart(elapsedMs);
        }
    }

    function checkExtraShakes(elapsedMs) {
        if (extraShakeIndex >= EXTRA_SHAKES.length) return;
        const nextShakeTime = EXTRA_SHAKES[extraShakeIndex] * 1000;
        if (elapsedMs >= nextShakeTime) {
            triggerThump();
            triggerHitVisuals(-1); // -1 to skip lane flash
            extraShakeIndex++;
            checkExtraShakes(elapsedMs);
        }
    }

    function triggerThump() {
        gameArea.classList.remove('thump');
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                gameArea.classList.add('thump');
            });
        });
    }

    function triggerHitVisuals(laneIndex) {
        // const lane = lanes[laneIndex];
        // lane.classList.add('hit-flash');
        // setTimeout(() => lane.classList.remove('hit-flash'), 200);
        gameArea.classList.add('shake');
        setTimeout(() => gameArea.classList.remove('shake'), 100);
    }

    // Centered animation loop
    function gameLoop(now) {
        if (!isPlaying) return;
        const elapsed = now - gameStartTime;
        checkChart(elapsed);
        checkExtraShakes(elapsed);
        updateNotes(now);
        requestAnimationFrame(gameLoop);
    }

    function updateNotes(now) {
        for (let i = activeNotes.length - 1; i >= 0; i--) {
            const noteData = activeNotes[i];
            if (noteData.hit) {
                activeNotes.splice(i, 1);
                continue;
            }

            const lane = lanes[noteData.laneIndex];
            const laneHeight = lane.offsetHeight;
            const elapsed = (now - noteData.startTime) / 1000;
            const progress = elapsed / NOTE_SPEED;
            const yPos = progress * (laneHeight + 60) - 60;

            noteData.element.style.transform = `translate3d(-50%, ${yPos}px, 0)`;
            noteData.yPos = yPos; // Store for hit detection


            if (progress > 1.05) {
                noteData.hit = true;
                noteData.element.classList.add('missed');
                const el = noteData.element;
                setTimeout(() => el.remove(), 300);
                onMiss();
                activeNotes.splice(i, 1);
            }
        }
    }

    // ===== SPAWN NOTES =====
    function spawnNote() {
        if (!isPlaying) return;

        const laneIndex = Math.floor(Math.random() * 4);
        const lane = lanes[laneIndex];

        const note = document.createElement('div');
        note.className = 'note';
        note.dataset.lane = laneIndex;

        const weights = ['1.25', '2.5', '5', '10', '20'];
        note.textContent = weights[Math.floor(Math.random() * weights.length)] + 'kg';

        lane.appendChild(note);

        const startTime = performance.now();
        activeNotes.push({ element: note, laneIndex, startTime, hit: false });
    }

    // ===== HIT DETECTION =====
    function tryHitLane(laneIndex) {
        if (!isPlaying) return;

        // Grabar tiempo del click/toque
        const time = (performance.now() - gameStartTime) / 1000;
        recordedTimes.push(time.toFixed(2));
        console.log("Grabado (Touch/Click):", time.toFixed(2));

        const target = hitTargets[laneIndex];
        target.classList.add('active');
        setTimeout(() => target.classList.remove('active'), 150);

        const lane = lanes[laneIndex];
        const laneHeight = lane.offsetHeight;
        const hitZoneY = laneHeight - 90;

        let closestNote = null;
        let closestDist = Infinity;

        for (const noteData of activeNotes) {
            if (noteData.hit || noteData.laneIndex !== laneIndex) continue;
            const noteTop = noteData.yPos || -60;
            const dist = Math.abs(noteTop - hitZoneY);
            if (dist < HIT_WINDOW && dist < closestDist) {
                closestDist = dist;
                closestNote = noteData;
            }
        }

        if (closestNote) {
            captureNote(closestNote, laneIndex);
        } else {
            target.classList.add('hit-miss');
            setTimeout(() => target.classList.remove('hit-miss'), 300);
            onMiss();
        }
    }

    function captureNote(noteData, laneIndex) {
        const target = hitTargets[laneIndex];
        noteData.hit = true;
        noteData.element.classList.add('caught');
        setTimeout(() => noteData.element.remove(), 200);

        target.classList.add('hit-success');
        setTimeout(() => target.classList.remove('hit-success'), 300);

        // triggerHitVisuals(laneIndex); // Lo quito temporalmente por si querías borrarlo
        triggerThump();
        triggerHitVisuals(laneIndex);
        // Store current Y for potential animation use in CSS via custom property
        noteData.element.style.setProperty('--current-y', `${noteData.yPos}px`);

        onHit();
    }

    // ===== HIT / MISS HANDLERS =====
    function onHit() {
        totalHits++;
        streak++;
        streakCount.textContent = streak;
        if (streak >= 3) {
            streakDisplay.classList.add('visible');
        }
    }

    function onMiss() {
        totalMisses++;
        streak = 0;
        streakCount.textContent = '0';
        streakDisplay.classList.remove('visible');

        updateMissesUI();

        if (totalMisses >= MAX_MISSES) {
            loseGame();
        }
    }


    function addPlate(milestone) {
        // LEFT side: appendChild → new plate goes to the right (near bar center)
        const plateL = document.createElement('div');
        plateL.className = `plate ${milestone.plateClass}`;
        plateL.textContent = milestone.label;
        platesLeft.appendChild(plateL);

        // RIGHT side: prepend → new plate goes to the left (near bar center)
        const plateR = document.createElement('div');
        plateR.className = `plate ${milestone.plateClass}`;
        plateR.textContent = milestone.label;
        platesRight.prepend(plateR);

        currentWeight += milestone.weight;
        weightText.textContent = `${currentWeight} kg`;
    }

    // ===== WIN / LOSE =====
    function winGame() {
        isPlaying = false;
        if (recordingIndicator) recordingIndicator.classList.remove('active');
        clearInterval(progressInterval);
        if (bgMusic) {
            bgMusic.pause();
            bgMusic.currentTime = 0;
        }
        clearInterval(spawnTimer);
        clearTimeout(waveTimeout);

        document.querySelectorAll('.note').forEach(n => n.remove());
        activeNotes = []; // Clear memory

        // Clone the barbell into the victory modal
        const barbellClone = document.querySelector('.barbell').cloneNode(true);
        barbellClone.style.margin = '15px auto';
        barbellClone.style.transform = 'scale(1.2)';
        const weightClone = document.createElement('div');
        weightClone.textContent = `${currentWeight} kg`;
        weightClone.style.cssText = 'font-size:1.2rem;font-weight:800;color:#ff5e62;margin-top:12px;text-shadow:0 0 15px rgba(255,94,98,0.5);';

        const victoryModal = document.getElementById('victory-modal');
        const modalContent = victoryModal.querySelector('.modal-content');
        const giftReveal = modalContent.querySelector('.gift-reveal');
        modalContent.insertBefore(weightClone, giftReveal);
        modalContent.insertBefore(barbellClone, weightClone);

        const winMessage = giftData.victoryMessage || "¡Has superado el desafío!";

        // MOSTRAR TIEMPOS GRABADOS (Copiado del anterior para re-activar)
        if (recordedTimes.length > 0) {
            const timeList = recordedTimes.join(', ');
            const recordBox = document.createElement('div');
            recordBox.style.cssText = 'margin-top:20px;padding:15px;background:rgba(255,255,255,0.1);border-radius:10px;border:1px dashed #ff5e62;';
            recordBox.innerHTML = `
                <div style="font-size:0.8rem;color:#ff9966;margin-bottom:8px;">Tiempos grabados (para copiar al CHART):</div>
                <textarea readonly style="width:100%;height:60px;background:transparent;color:#fff;border:none;font-family:monospace;font-size:0.9rem;resize:none;">${timeList}</textarea>
                <div style="font-size:0.7rem;color:rgba(255,255,255,0.5);margin-top:5px;">Copia esto y pégalo en el array CHART de script.js</div>
            `;
            modalContent.appendChild(recordBox);
        }

        triggerVictory(giftId, giftData.physicalGiftNumber, winMessage);
    }

    function loseGame() {
        isPlaying = false;
        if (recordingIndicator) recordingIndicator.classList.remove('active');
        clearInterval(progressInterval);
        if (bgMusic) {
            bgMusic.pause();
            bgMusic.currentTime = 0;
        }
        clearInterval(spawnTimer);
        clearTimeout(waveTimeout);

        document.querySelectorAll('.note').forEach(n => n.remove());
        activeNotes = []; // Clear memory

        triggerDefeat();
    }

    // ===== INPUT HANDLERS =====
    hitTargets.forEach(target => {
        target.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const lane = parseInt(target.dataset.lane);
            tryHitLane(lane);
        }, { passive: false });

        target.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const lane = parseInt(target.dataset.lane);
            tryHitLane(lane);
        });
    });

    // Keyboard (D, F, J, K + SPACE for recording)
    const keyMap = { 'd': 0, 'f': 1, 'j': 2, 'k': 3 };
    document.addEventListener('keydown', (e) => {
        if (!isPlaying) return;

        // Grabar tiempo solo si es la barra ESPACIADORA (los carriles ya graban en tryHitLane)
        if (e.code === 'Space') {
            const time = (performance.now() - gameStartTime) / 1000;
            recordedTimes.push(time.toFixed(2));
            console.log("Grabado (Space):", time.toFixed(2));
        }

        const lane = keyMap[e.key.toLowerCase()];
        if (lane !== undefined) {
            tryHitLane(lane);
        }
    });
});
