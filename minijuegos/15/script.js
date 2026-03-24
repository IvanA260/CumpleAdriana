(function () {
    'use strict';

    // ============ CONFIG ============
    const TOTAL_LAPS = 7;
    const PIT_LAP = 4; // Start at 1, pit on lap 4
    const TAPS_PER_TIRE = 5;
    const AI_PIT_TIME = 3900;
    const TRACK_WIDTH = 65;
    const SPEED_MAX = 1.8;
    const SPEED_COAST = 0.9;
    const SPEED_BRAKE = 0.25;
    const AI_SPEED = 1.48;
    const AI2_SPEED = 1.51; // Slightly faster than AI_SPEED (1.48)
    const PIT_ZONE_START = 0.85;
    const PIT_ZONE_END = 0.98;
    const BASE_W = 900, BASE_H = 550;

    function getWearRate(lap, pitted) {
        if (pitted) return 0.008;
        if (lap < PIT_LAP - 1) return 0.018; // Laps 1-2
        if (lap === PIT_LAP - 1) return 0.06;  // Lap 3: Moderate degradation
        return 0.05; // Lap 4+: Critical (Pits or boom soon)
    }

    // ============ TRACK ============
    const WAYPOINTS = [
        { x: 200, y: 430 }, { x: 420, y: 445 }, { x: 620, y: 420 },
        { x: 740, y: 360 }, { x: 780, y: 270 }, { x: 760, y: 175 },
        { x: 690, y: 115 }, { x: 620, y: 80 }, { x: 580, y: 140 }, { x: 500, y: 85 },
        { x: 370, y: 78 },
        { x: 230, y: 100 }, { x: 155, y: 165 }, { x: 125, y: 280 },
        { x: 135, y: 385 }
    ];

    // ============ MATH ============
    function catmullRom(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return { x: .5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3), y: .5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3) }; }
    function buildPath(wps, segs) { const n = wps.length, path = []; for (let i = 0; i < n; i++) { const p0 = wps[(i - 1 + n) % n], p1 = wps[i], p2 = wps[(i + 1) % n], p3 = wps[(i + 2) % n]; for (let j = 0; j < segs; j++)path.push(catmullRom(p0, p1, p2, p3, j / segs)); } return path; }
    function pathAngle(path, idx) { const a = path[idx], b = path[(idx + 1) % path.length]; return Math.atan2(b.y - a.y, b.x - a.x); }
    function darken(hex, f) { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return `rgb(${(r * f) | 0},${(g * f) | 0},${(b * f) | 0})`; }
    function lerp(a, b, t) { return a + (b - a) * t; }

    // ============ STATE ============
    let canvas, ctx, W, H, scaleX, scaleY;
    let trackPath = [];
    let state = 'MENU';
    let playerIdx = 0, aiIdx = 0, ai2Idx = 0, playerLap = 0, aiLap = 0, ai2Lap = 0, prevPlayerIdx = 0, prevAiIdx = 0, prevAi2Idx = 0;
    let tireWear = 100, playerSpeed = 0;
    let playerPosValue = 1;
    let hasPitted = false, pitWon = false;
    let keys = { up: false }, pitRequested = false, isMobile = false;
    let countdownVal = 0, countdownTimer = 0, countdownEl = null;
    let pitTires = [0, 0, 0, 0], pitStartTime = 0, pitDone = false;
    let particles = [], radioShown = false, explosionTimer = 0;
    let msgTimeout = null, screenShake = 0, bgMusic = null, pitRadioMusic = null, victoryAudioMusic = null, pitTireMusic = null;

    // ============ DOM ============
    const $ = id => document.getElementById(id);
    const hudEl = $('hud'), lapCur = $('lap-current'), lapTot = $('lap-total');
    const posText = $('position-text'), tireBar = $('tire-bar-inner');
    const msgBox = $('race-message-box'), msgText = $('race-message-text');
    const pitOverlay = $('pit-overlay'), pitTimeVal = $('pit-time-value');
    const aiBarInner = $('ai-bar-inner'), startOverlay = $('start-overlay');
    const pitInstr = $('pit-instruction'), pitPrompt = $('pit-prompt'), pitPromptText = $('pit-prompt-text');
    const tirePercent = $('tire-percent');
    const lbPlayer = $('lb-player'), lbAi1 = $('lb-ai1'), lbAi2 = $('lb-ai2');

    // ============ INPUT ============
    function setupInput() {
        window.addEventListener('keydown', e => {
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.up = true; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.down = true; }
            if (e.key === 'p' || e.key === 'P') pitRequested = true;
        });
        window.addEventListener('keyup', e => {
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
        });
        isMobile = 'ontouchstart' in window;
        if (isMobile) $('mobile-controls').classList.remove('hidden');
        const bindTouch = (id, key) => {
            const btn = $(id); if (!btn) return;
            btn.addEventListener('touchstart', e => { e.preventDefault(); keys[key] = true; }, { passive: false });
            btn.addEventListener('touchend', e => { e.preventDefault(); keys[key] = false; }, { passive: false });
            btn.addEventListener('mousedown', () => keys[key] = true);
            btn.addEventListener('mouseup', () => keys[key] = false);
        };
        bindTouch('btn-accel', 'up');
        const pitBtn = $('btn-pit');
        if (pitBtn) { pitBtn.addEventListener('touchstart', e => { e.preventDefault(); pitRequested = true; }, { passive: false }); pitBtn.addEventListener('click', () => pitRequested = true); }
    }

    // ============ TRACK DRAWING ============
    function strokeTP(yOff) { ctx.beginPath(); trackPath.forEach((p, i) => { const sx = p.x * scaleX, sy = p.y * scaleY + (yOff || 0); i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy); }); ctx.closePath(); ctx.stroke(); }

    function drawGrass() {
        ctx.fillStyle = '#1a5c1a'; ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 0.06;
        for (let y = 0; y < H; y += 6) { ctx.strokeStyle = y % 12 === 0 ? '#0d3d0d' : '#2a7a2a'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.globalAlpha = 1;
    }

    function drawTrack() {
        const tw = TRACK_WIDTH * scaleX;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.lineWidth = tw + 10; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; strokeTP(3);
        ctx.lineWidth = tw + 6; ctx.strokeStyle = '#ccc'; strokeTP();
        ctx.lineWidth = tw + 6; ctx.strokeStyle = 'rgba(220,0,0,0.7)'; ctx.setLineDash([6 * scaleX, 6 * scaleX]); strokeTP(); ctx.setLineDash([]);
        ctx.lineWidth = tw; ctx.strokeStyle = '#3a3a3a'; strokeTP();
        ctx.lineWidth = 1.5 * scaleX; ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.setLineDash([6 * scaleX, 14 * scaleX]); strokeTP(); ctx.setLineDash([]);
        drawPitEntryZone();
        drawFinishLine();
    }



    function drawPitEntryZone() {
        const n = trackPath.length;
        const startIdx = Math.floor(n * PIT_ZONE_START);
        const endIdx = Math.floor(n * PIT_ZONE_END);
        const tw = TRACK_WIDTH * scaleX;

        ctx.beginPath();
        for (let i = startIdx; i <= endIdx; i++) {
            const p = trackPath[i];
            i === startIdx ? ctx.moveTo(p.x * scaleX, p.y * scaleY) : ctx.lineTo(p.x * scaleX, p.y * scaleY);
        }
        ctx.lineWidth = tw;
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.stroke();

        // Pit Boxes/Lines decoration
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 2 * scaleX;
        for (let i = startIdx; i <= endIdx; i += 8) {
            const p = trackPath[i];
            const angle = pathAngle(trackPath, i);
            const perpX = -Math.sin(angle) * (tw * 0.55);
            const perpY = Math.cos(angle) * (tw * 0.55);
            ctx.beginPath();
            ctx.moveTo(p.x * scaleX, p.y * scaleY);
            ctx.lineTo(p.x * scaleX + perpX, p.y * scaleY + perpY);
            ctx.stroke();

            // Numbers
            if (i % 16 === 0) {
                ctx.fillStyle = 'rgba(255,255,255,0.2)';
                ctx.font = `bold ${8 * scaleX}px Outfit`;
                ctx.fillText(Math.floor((i - startIdx) / 8) + 1, p.x * scaleX + perpX * 0.75, p.y * scaleY + perpY * 0.75);
            }
            // Mechanist/Tire stacks
            if (i % 24 === 0) {
                ctx.fillStyle = '#111';
                ctx.fillRect(p.x * scaleX + perpX * 1.2, p.y * scaleY + perpY * 1.2, 5 * scaleX, 8 * scaleY);
                ctx.fillStyle = '#333';
                ctx.fillRect(p.x * scaleX + perpX * 1.3, p.y * scaleY + perpY * 1.3, 4 * scaleX, 4 * scaleY);
            }
        }

        // ENTRY LINE (Yellow Line)
        const pS = trackPath[startIdx];
        const angle = pathAngle(trackPath, startIdx);
        const perp = angle + Math.PI / 2;
        ctx.save();
        ctx.translate(pS.x * scaleX, pS.y * scaleY);
        ctx.rotate(perp);
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-tw / 2, -3 * scaleY, tw, 6 * scaleY);
        ctx.restore();

        // Label on ground
        const pMid = trackPath[Math.floor((startIdx + endIdx) / 2)];
        ctx.fillStyle = 'rgba(255,215,0,0.3)';
        ctx.font = `bold ${20 * scaleX}px Outfit`;
        ctx.textAlign = 'center';
        ctx.fillText('BOXES', pMid.x * scaleX, pMid.y * scaleY + 25 * scaleY);
    }

    function drawFinishLine() {
        const p = trackPath[0], p2 = trackPath[1];
        const angle = Math.atan2((p2.y - p.y) * scaleY, (p2.x - p.x) * scaleX);
        const perp = angle + Math.PI / 2, hw = (TRACK_WIDTH / 2) * scaleX, cs = 5 * scaleX;
        ctx.save(); ctx.translate(p.x * scaleX, p.y * scaleY); ctx.rotate(perp);
        const rows = Math.ceil(hw * 2 / cs);
        for (let r = 0; r < rows; r++)for (let c = 0; c < 3; c++) { ctx.fillStyle = (r + c) % 2 === 0 ? '#fff' : '#111'; ctx.fillRect(-hw + r * cs, -1.5 * cs + c * cs, cs, cs); }
        ctx.restore();
    }

    // Curve detection: how much the track bends at a given index
    function getCurvature(idx) {
        const n = trackPath.length;
        const i0 = (idx - 5 + n) % n, i1 = idx % n, i2 = (idx + 5) % n;
        const p0 = trackPath[i0], p1 = trackPath[i1], p2 = trackPath[i2];
        const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
        const a2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        let diff = Math.abs(a2 - a1); if (diff > Math.PI) diff = 2 * Math.PI - diff;
        return diff; // 0=straight, >0.1=curve
    }

    // ============ CAR ============
    function drawCar(idx, color, isPlayer) {
        const n = trackPath.length;
        const pi = ((Math.floor(idx) % n) + n) % n;
        const p = trackPath[pi];
        const angle = pathAngle(trackPath, pi);
        const x = p.x * scaleX, y = p.y * scaleY, s = scaleX * 1.1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(2, 2, 18 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = color; ctx.beginPath();
        ctx.moveTo(-16 * s, -5 * s); ctx.lineTo(-16 * s, 5 * s); ctx.lineTo(8 * s, 5 * s); ctx.lineTo(16 * s, 2 * s); ctx.lineTo(18 * s, 0); ctx.lineTo(16 * s, -2 * s); ctx.lineTo(8 * s, -5 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = darken(color, 0.65); ctx.fillRect(-10 * s, -1.8 * s, 17 * s, 3.6 * s);
        ctx.fillStyle = '#0a0a0a'; ctx.beginPath(); ctx.ellipse(2 * s, 0, 5 * s, 2.5 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isPlayer ? '#FFD700' : '#87CEEB'; ctx.beginPath(); ctx.arc(4 * s, 0, 2 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = darken(color, 0.45); ctx.fillRect(-18 * s, -7 * s, 3 * s, 14 * s);
        ctx.fillStyle = darken(color, 0.55); ctx.fillRect(15 * s, -6 * s, 2 * s, 12 * s);
        const tC = (isPlayer && tireWear < 25 && state === 'RACING' && !hasPitted) ? '#5a4a1a' : '#1a1a1a';
        ctx.fillStyle = tC;
        ctx.fillRect(-12 * s, -8.5 * s, 6 * s, 3 * s); ctx.fillRect(-12 * s, 5.5 * s, 6 * s, 3 * s);
        ctx.fillRect(8 * s, -7 * s, 5 * s, 2.5 * s); ctx.fillRect(8 * s, 4.5 * s, 5 * s, 2.5 * s);
        // smoke
        if (isPlayer && tireWear < 35 && state === 'RACING' && !hasPitted) {
            const a = (35 - tireWear) / 70; ctx.fillStyle = `rgba(180,180,180,${a})`;
            for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-20 * s - Math.random() * 8 * s, (Math.random() - .5) * 12 * s, (2 + Math.random() * 3) * s, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.restore();
    }

    // ============ PARTICLES ============
    function spawnSparks(x, y, count, colors) {
        for (let i = 0; i < count; i++)particles.push({ x, y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, life: 30 + Math.random() * 20, color: colors ? colors[Math.floor(Math.random() * colors.length)] : '#FFD700', size: 1.5 + Math.random() * 2 });
    }
    function updateParticles() { for (let i = particles.length - 1; i >= 0; i--) { const p = particles[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life--; if (p.life <= 0) particles.splice(i, 1); } }
    function drawParticles() { particles.forEach(p => { ctx.globalAlpha = Math.max(0, p.life / 50); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * scaleX, 0, Math.PI * 2); ctx.fill(); }); ctx.globalAlpha = 1; }

    // ============ HUD ============
    function updateHUD() {
        lapCur.textContent = Math.min(playerLap, TOTAL_LAPS); lapTot.textContent = TOTAL_LAPS;

        // Tire HUD
        const w = Math.max(0, tireWear);
        tirePercent.textContent = Math.ceil(w) + '%';
        tireBar.style.width = w + '%';
        tireBar.style.background = w < 30 ? '#DC0000' : w < 60 ? '#FF8C00' : '#00CC44';

        updateLeaderboard();
    }

    function updateLeaderboard() {
        const getP = (lap, idx) => lap * (trackPath.length || 1000) + idx;
        const items = [
            { el: lbPlayer, p: getP(playerLap, playerIdx), name: 'A. SANCHEZ' },
            { el: lbAi1, p: getP(aiLap, aiIdx), name: 'EL PELOTUDO' },
            { el: lbAi2, p: getP(ai2Lap, ai2Idx), name: 'LA OTRA' }
        ];
        items.sort((a, b) => b.p - a.p);
        items.forEach((item, i) => {
            item.el.style.transform = `translateY(${i * 40}px)`;
            item.el.querySelector('.lb-pos').textContent = i + 1;
            if (item.name === 'A. SANCHEZ') playerPosValue = i + 1;
        });
    }
    function showMessage(text, dur) {
        if (msgTimeout) clearTimeout(msgTimeout);
        msgText.textContent = text; msgBox.classList.remove('hidden');
        if (dur > 0) msgTimeout = setTimeout(() => msgBox.classList.add('hidden'), dur);
    }
    function hideMessage() { msgBox.classList.add('hidden'); if (msgTimeout) clearTimeout(msgTimeout); }

    // ============ LAPS ============
    function checkLaps() {
        const n = trackPath.length, thr = n * 0.1, hi = n * 0.85;
        if (playerIdx < thr && prevPlayerIdx > hi) {
            if (state === 'FINISHED') return;
            playerLap++;
            if (playerLap === PIT_LAP && !hasPitted && !radioShown) showEngineerRadio();
            if (playerLap === TOTAL_LAPS) showMessage('ULTIMA VUELTA', 3000);
            if (playerLap > TOTAL_LAPS) {
                endRace(true); // Player crossed the line for the 6th time -> Win
                return;
            }
        }
        prevPlayerIdx = playerIdx;
        if (aiIdx < thr && prevAiIdx > hi) {
            if (state === 'FINISHED') return;
            aiLap++;
            if (aiLap > TOTAL_LAPS) {
                endRace(false, 'EL PELOTUDO'); // AI crossed the line for the 6th time -> Loss
                return;
            }
        }
        prevAiIdx = aiIdx;
        if (ai2Idx < thr && prevAi2Idx > hi) {
            if (state === 'FINISHED') return;
            ai2Lap++;
            if (ai2Lap > TOTAL_LAPS) {
                endRace(false, 'LA OTRA');
                return;
            }
        }
        prevAi2Idx = ai2Idx;

        // Positions are now handled by updateLeaderboard inside updateHUD
    }

    // ============ ENGINEER RADIO ============
    function showEngineerRadio() {
        radioShown = true;
        state = 'RADIO_PAUSE';
        // Set hint based on platform
        const hint = $("radio-hint");
        const pitKey = isMobile ? '🔧 PIT' : 'P';
        if (hint) hint.innerHTML = `BOXES EN ESTA VUELTA<br><span style="font-size:0.85em; opacity:0.8">Al pasar la l\u00ednea amarilla en la zona oscura, pulsa <b>${pitKey}</b> para entrar.</span>`;
        $('engineer-radio').classList.remove('hidden');
        if (bgMusic) bgMusic.pause();
        if (!pitRadioMusic) {
            pitRadioMusic = new Audio('../../recursos/entraalbox.mp3');
            pitRadioMusic.volume = 0.7;
        }
        pitRadioMusic.play().catch(e => { });
        setTimeout(() => {
            $('engineer-radio').classList.add('hidden');
            state = 'RACING';
            if (bgMusic && state === 'RACING') bgMusic.play().catch(e => { });
        }, 5500);
    }

    // ============ COUNTDOWN ============
    function startCountdown() {
        state = 'COUNTDOWN'; hudEl.classList.remove('hidden');
        countdownVal = 3; countdownTimer = 0; showCountdownNum(3);
        // Reset dynamic race state
        tireWear = 100; playerSpeed = 0;
        playerIdx = 40; aiIdx = 20; ai2Idx = 0; // Grid start: Player 1st, AI 1 2nd, AI 2 3rd
        playerLap = 1; aiLap = 1; ai2Lap = 1; prevPlayerIdx = 40; prevAiIdx = 20; prevAi2Idx = 0;
        hasPitted = false; pitWon = false; radioShown = false; explosionTimer = 0;
        pitRequested = false; screenShake = 0; hideMessage(); updateHUD();
    }
    function showCountdownNum(n) { if (countdownEl) countdownEl.remove(); countdownEl = document.createElement('div'); countdownEl.id = 'countdown-overlay'; const d = document.createElement('div'); d.className = 'countdown-number'; d.textContent = n === 0 ? 'GO' : n; if (n === 0) d.style.color = '#00CC44'; countdownEl.appendChild(d); document.body.appendChild(countdownEl); }
    function updateCountdown(dt) { countdownTimer += dt; if (countdownTimer > 900) { countdownTimer = 0; countdownVal--; if (countdownVal > 0) showCountdownNum(countdownVal); else if (countdownVal === 0) showCountdownNum(0); else { if (countdownEl) countdownEl.remove(); state = 'RACING'; showMessage('VUELTA 1', 2000); } } }

    // ============ RACING ============
    function updateRacing(dt) {
        const sf = dt / 16.67;
        // Player speed
        let target;
        if (tireWear <= 0) { target = 0; }
        else if (keys.up) { target = SPEED_MAX; }
        else { target = SPEED_COAST; }
        if (tireWear < 25 && !hasPitted) target *= Math.max(0.1, tireWear / 25);
        // Curve penalty: only in chicane (approx waypoints 6-10 -> indices 240-400)
        const curv = getCurvature(Math.floor(playerIdx));
        const inChicane = playerIdx >= 240 && playerIdx <= 400;
        if (inChicane && curv > 0.12 && keys.up) {
            target *= 0.2; // Massive penalty for not lifting off
            tireWear = Math.max(0, tireWear - curv * 0.8 * sf);
            showMessage("CHICANE - SUELTA EL ACELERADOR", 500);
            screenShake = Math.min(screenShake + 4, 15);
            const cp = trackPath[Math.floor(playerIdx)];
            spawnSparks(cp.x * scaleX, cp.y * scaleY, 2, ['#ffffff', '#ffcc00']);
        }
        playerSpeed = lerp(playerSpeed, target, 0.12);
        playerIdx = (playerIdx + playerSpeed * sf) % trackPath.length;
        // AI 1 (Blue)
        const aiSpd = AI_SPEED + Math.sin(aiIdx * 0.005) * 0.08;
        aiIdx = (aiIdx + aiSpd * sf) % trackPath.length;
        // AI 2 (Gray)
        const ai2Spd = AI2_SPEED + Math.cos(ai2Idx * 0.005) * 0.06;
        ai2Idx = (ai2Idx + ai2Spd * sf) % trackPath.length;
        if (ai2Idx < 0) ai2Idx += trackPath.length;
        // Tire wear
        const rate = getWearRate(playerLap, hasPitted);
        tireWear = Math.max(0, tireWear - playerSpeed * sf * rate);
        // Ensure position is updated with latest lap counts
        checkLaps();
        if (state !== 'RACING') return;

        // Pit zone detection
        const frac = playerIdx / trackPath.length;
        const inPit = frac >= PIT_ZONE_START && frac <= PIT_ZONE_END;
        if (inPit && !hasPitted && radioShown) {
            $('btn-pit').classList.remove('hidden');
            pitPromptText.textContent = isMobile ? 'PULSA PIT PARA ENTRAR A BOXES' : 'PULSA P PARA ENTRAR A BOXES';
            pitPrompt.classList.remove('hidden');
        } else {
            $('btn-pit').classList.add('hidden');
            pitPrompt.classList.add('hidden');
        }
        if (pitRequested && inPit && !hasPitted && radioShown) { pitRequested = false; triggerPitEntry(); return; }
        pitRequested = false;
        // Tire explosion
        if (tireWear <= 0 && !hasPitted) { triggerExplosion(); return; }
        // Warnings
        if (tireWear < 15 && !hasPitted && playerLap >= PIT_LAP) showMessage('NEUMATICOS CRITICOS', 0);
        updateHUD();
    }

    // ============ PIT ENTRY ============
    function triggerPitEntry() {
        state = 'PIT_TRANSITION'; hideMessage(); pitPrompt.classList.add('hidden'); $('btn-pit').classList.add('hidden');
        if (bgMusic) bgMusic.pause();
        showMessage('Entrais los dos pilotos a boxes... Quien saldra primero?', 3500);
        setTimeout(() => { hideMessage(); openPitStop(); }, 3800);
    }

    // ============ PIT STOP ============
    function openPitStop() {
        state = 'PIT_STOP'; pitTires = [0, 0, 0, 0]; pitStartTime = performance.now(); pitDone = false; pitWon = false;
        if (!pitTireMusic) {
            pitTireMusic = new Audio('../../recursos/cambioruedas.mp3');
            pitTireMusic.volume = 0.6;
        }
        pitTireMusic.play().catch(e => { });
        document.querySelectorAll('.pit-tire').forEach(el => { el.classList.remove('completed'); el.querySelector('.tire-done').classList.add('hidden'); el.querySelector('.tire-ring-fill').style.strokeDashoffset = '251.33'; el.querySelector('.tire-ring-fill').style.stroke = '#DC0000'; });
        aiBarInner.style.width = '0%'; pitTimeVal.textContent = '0.0';
        pitOverlay.classList.remove('hidden'); pitInstr.textContent = '¡Toca cada neumático lo más rápido posible!';
    }
    function updatePitStop() {
        if (pitDone) return;
        const elapsed = performance.now() - pitStartTime;
        pitTimeVal.textContent = (elapsed / 1000).toFixed(1);
        const aiProg = Math.min(1, elapsed / AI_PIT_TIME);
        aiBarInner.style.width = (aiProg * 100) + '%';
        if (pitTires.every(t => t >= 1)) { pitDone = true; pitWon = true; pitInstr.textContent = 'PIT STOP COMPLETADO'; setTimeout(() => closePitStop(true), 1200); return; }
        if (aiProg >= 1) { pitDone = true; pitWon = false; pitInstr.textContent = 'El rival termino primero'; setTimeout(() => closePitStop(false), 1500); }
    }
    function onTireTap(e) {
        if (state !== 'PIT_STOP' || pitDone) return; e.preventDefault();
        const el = e.currentTarget, idx = parseInt(el.dataset.tire);
        if (pitTires[idx] >= 1) return;
        pitTires[idx] = Math.min(1, pitTires[idx] + 1 / TAPS_PER_TIRE);
        const fill = el.querySelector('.tire-ring-fill');
        fill.style.strokeDashoffset = 251.33 * (1 - pitTires[idx]);
        el.classList.remove('tap-flash'); void el.offsetWidth; el.classList.add('tap-flash');
        const r = el.getBoundingClientRect(); spawnSparks(r.left + r.width / 2, r.top + r.height / 2, 3);
        if (pitTires[idx] >= 1) { fill.style.stroke = '#00CC44'; el.classList.add('completed'); el.querySelector('.tire-done').classList.remove('hidden'); }
    }
    function closePitStop(won) {
        pitOverlay.classList.add('hidden'); hasPitted = true; pitWon = won;
        playerIdx = 0; prevPlayerIdx = 0;
        playerLap++; // Effectively completed the lap on which they entered pits
        if (won) {
            aiIdx = trackPath.length - trackPath.length * 0.12;
            aiLap = playerLap - 1; // AI is still finishing the previous lap
        } else {
            aiIdx = trackPath.length * 0.18;
            aiLap = playerLap; // AI jumped over the line too
        }
        prevAiIdx = aiIdx; tireWear = 100; state = 'RACING';
        if (bgMusic) bgMusic.play().catch(e => { });
        const msg = won ? 'SALES PRIMERO' : 'El rival sale 2s antes';
        showMessage(msg, 3000);
    }

    // ============ EXPLOSION ============
    function triggerExplosion() {
        state = 'EXPLOSION'; explosionTimer = 0;
        const p = trackPath[Math.floor(playerIdx) % trackPath.length];
        spawnSparks(p.x * scaleX, p.y * scaleY, 50, ['#FF4500', '#FF6B00', '#FFD700', '#FF0000', '#333']);
        hideMessage(); $('btn-pit').classList.add('hidden');
    }
    function updateExplosion(dt) {
        explosionTimer += dt;
        if (explosionTimer < 2000) {
            const p = trackPath[Math.floor(playerIdx) % trackPath.length];
            for (let i = 0; i < 4; i++)particles.push({ x: p.x * scaleX + (Math.random() - .5) * 30, y: p.y * scaleY + (Math.random() - .5) * 30, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4, life: 20 + Math.random() * 20, color: ['#FF4500', '#333', '#FF6B00'][Math.floor(Math.random() * 3)], size: 2 + Math.random() * 5 });
        }
        if (explosionTimer > 2500 && state === 'EXPLOSION') {
            showMessage('REVENTON DE NEUMATICOS', 3000);
            state = 'FINISHED'; setTimeout(() => triggerDefeat(), 2000);
        }
    }

    // ============ END RACE ============
    function endRace(won, winnerName) {
        state = 'FINISHED'; hideMessage(); $('btn-pit').classList.add('hidden');
        if (bgMusic) {
            bgMusic.pause();
            bgMusic.currentTime = 0;
        }
        if (won) {
            // Update final leaderboard
            const getP = (lap, idx) => lap * (trackPath.length || 1000) + idx;
            const finalResults = [
                { name: 'A. SANCHEZ', p: getP(playerLap, playerIdx), cls: 'p1' },
                { name: 'EL PELOTUDO', p: getP(aiLap, aiIdx), cls: 'ai1' },
                { name: 'LA OTRA', p: getP(ai2Lap, ai2Idx), cls: 'ai2' }
            ];
            finalResults.sort((a, b) => b.p - a.p);
            const flb = $('final-leaderboard');
            flb.innerHTML = `
                <div class="f1-table-header">
                    <span style="width: 40px">POS</span>
                    <span class="f1-tab-col">PILOTO</span>
                    <span>ESTADO</span>
                </div>
                ${finalResults.map((r, i) => {
                let status = 'FINISH';
                if (i === 0) status = 'GANADORA';
                else if (r.name === 'EL PELOTUDO') status = 'SE DEJO GANAR';
                else if (r.name === 'LA OTRA') status = 'QUE LA MAME';

                return `
                        <div class="f1-table-row ${r.cls}">
                            <div class="col-pos">${i + 1}</div>
                            <div class="col-name">
                                <span class="ai-color-dot dot-${r.cls}"></span>
                                ${r.name}
                            </div>
                            <div class="col-status">${status}</div>
                        </div>
                    `;
            }).join('')}
            `;

            if (!victoryAudioMusic) {
                victoryAudioMusic = new Audio('../../recursos/finalintrof1.mp3');
                victoryAudioMusic.volume = 0.6;
            }
            victoryAudioMusic.play().catch(e => { });

            showMessage('VICTORIA', 3000);
            setTimeout(() => { const g = giftsData.find(g => g.gameType === 'f1-race'); triggerVictory(g ? g.id : 22, g ? g.physicalGiftNumber : 17, g ? g.victoryMessage : '¡Has ganado el Gran Premio!'); }, 2000);
        } else {
            showMessage((winnerName || 'Rival') + ' ha ganado', 3000);
            setTimeout(() => triggerDefeat(), 2000);
        }
    }

    // ============ MAIN LOOP ============
    let lastTime = 0;
    function gameLoop(ts) {
        const dt = Math.min(ts - lastTime, 50); lastTime = ts;
        ctx.save();
        if (screenShake > 0.1) {
            const sx = (Math.random() - 0.5) * screenShake;
            const sy = (Math.random() - 0.5) * screenShake;
            ctx.translate(sx, sy);
            screenShake *= 0.85;
        }
        ctx.clearRect(-20, -20, W + 40, H + 40); drawGrass(); drawTrack();
        switch (state) {
            case 'COUNTDOWN':
                updateCountdown(dt);
                drawCar(ai2Idx, '#888888', false);
                drawCar(aiIdx, '#2B5D9E', false);
                drawCar(playerIdx, '#DC0000', true);
                break;
            case 'RACING': case 'PIT_TRANSITION':
                if (state === 'RACING') updateRacing(dt);
                // Sort by progress for Z-order (simplified: draw furthest first)
                const getP = (lap, idx) => lap * (trackPath.length || 1000) + idx;
                const cars = [
                    { idx: playerIdx, lap: playerLap, color: '#DC0000', player: true, p: getP(playerLap, playerIdx) },
                    { idx: aiIdx, lap: aiLap, color: '#2B5D9E', player: false, p: getP(aiLap, aiIdx) },
                    { idx: ai2Idx, lap: ai2Lap, color: '#888888', player: false, p: getP(ai2Lap, ai2Idx) }
                ];
                cars.sort((a, b) => a.p - b.p);
                cars.forEach(c => drawCar(c.idx, c.color, c.player));
                break;
            case 'RADIO_PAUSE':
                drawCar(ai2Idx, '#888888', false);
                drawCar(aiIdx, '#2B5D9E', false);
                drawCar(playerIdx, '#DC0000', true);
                break;
            case 'PIT_STOP':
                updatePitStop();
                drawCar(ai2Idx, '#888888', false);
                drawCar(aiIdx, '#2B5D9E', false);
                drawCar(playerIdx, '#DC0000', true);
                break;
            case 'EXPLOSION':
                updateExplosion(dt);
                drawCar(ai2Idx, '#888888', false);
                drawCar(aiIdx, '#2B5D9E', false);
                if (explosionTimer < 500) drawCar(playerIdx, '#DC0000', true);
                break;
            case 'FINISHED':
                drawCar(ai2Idx, '#888888', false);
                drawCar(aiIdx, '#2B5D9E', false);
                drawCar(playerIdx, '#DC0000', true);
                break;
        }
        updateParticles(); drawParticles();
        ctx.restore();
        requestAnimationFrame(gameLoop);
    }

    // ============ CANVAS ============
    function resizeCanvas() { canvas = $('race-canvas'); W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; scaleX = W / BASE_W; scaleY = H / BASE_H; }

    // ============ INIT ============
    function init() {
        initSharedGame(); canvas = $('race-canvas'); ctx = canvas.getContext('2d'); resizeCanvas();
        trackPath = buildPath(WAYPOINTS, 40);
        // Full reset
        tireWear = 100; playerSpeed = 0;
        playerIdx = 40; aiIdx = 20; ai2Idx = 0; // Grid start
        playerLap = 1; aiLap = 1; ai2Lap = 1; prevPlayerIdx = 40; prevAiIdx = 20; prevAi2Idx = 0;
        hasPitted = false; pitWon = false; radioShown = false; pitRequested = false;
        setupInput();
        $('btn-start').addEventListener('click', () => {
            startOverlay.classList.add('hidden');
            startCountdown();
            if (!bgMusic) {
                bgMusic = new Audio('../../recursos/fondo_f1.mp3');
                bgMusic.loop = true;
                bgMusic.volume = 0.4;
            }
            bgMusic.play().catch(e => console.log("Audio play blocked", e));
        });
        document.querySelectorAll('.pit-tire').forEach(el => { el.addEventListener('click', onTireTap); el.addEventListener('touchstart', onTireTap, { passive: false }); });
        window.addEventListener('resize', resizeCanvas);
        requestAnimationFrame(gameLoop);
    }
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
