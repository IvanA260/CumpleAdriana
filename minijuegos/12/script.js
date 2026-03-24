document.addEventListener('DOMContentLoaded', () => {

    let GAME_RULES = [];
    let GAME_BLACKLIST = [];
    let GAME_BANNED_ROLES = [];
    let GAME_MIN_YEAR = 2008;

    const GOOD_ROLES = [
        "Guardaespaldas Líder", "Seguridad y Defensa", "Táctico / Médico", "Repartidor de Pizza",
        "Asistente de Vestuario", "Maquillador Jefe", "Doble de Acción", "Conductor VIP",
        "Actor Principal", "Director Técnico", "Especialista", "Doble VIP"
    ];

    const BAD_ROLES = [
        "Prensa / Revista Corazón", "Fotógrafo Indep.", "Prensa / TV Local", "Fotógrafo Bbc", "Paparazzi", "Prensa Infiltrada"
    ];

    const PERSONAS = [
        { name: "Ignacio", image: "persona01Ignacio.png" },
        { name: "Adrián", image: "persona02Adrian.png" },
        { name: "Marito", image: "persona03Marito.png" },
        { name: "El Pelotudo", image: "persona04El Pelotudo.png" },
        { name: "El Bicho", image: "persona05El Bicho.png" },
        { name: "Mauro", image: "persona06Mauro.png" },
        { name: "Melendi", image: "persona07Melendi.png" },
        { name: "Benito", image: "persona08Benito.png" },
        { name: "Travis", image: "persona09Travis.png" },
        { name: "Norris", image: "persona10Norris.png" },
        { name: "Alonso", image: "persona11Alonso.png" },
        { name: "Un Negro", image: "persona12Un Negro.png" },
        { name: "Pedrito", image: "persona13Pedrito.png" },
        { name: "Felipe", image: "persona14Felipe.png" },
        { name: "Iniesta", image: "persona15Iniesta.png" }
    ];

    let queue = [];
    let currentIndex = 0;
    let strikes = 0;
    const MAX_STRIKES = 3;
    let isProcessing = false;

    // DOM Elements
    const startOverlay = document.getElementById('start-overlay');
    const btnStart = document.getElementById('btn-start');
    const rulesList = document.getElementById('rules-list');
    
    const docCard = document.getElementById('current-document');
    const docPhoto = document.getElementById('doc-photo');
    const docName = document.getElementById('doc-name');
    const docRole = document.getElementById('doc-role');
    const docExp = document.getElementById('doc-exp');
    const docAuthorizer = document.getElementById('doc-authorizer');
    const stampMark = document.getElementById('stamp-mark');
    
    const silhouette = document.getElementById('character-silhouette');
    const btnApprove = document.getElementById('btn-approve');
    const btnDeny = document.getElementById('btn-deny');
    const strikesContainer = document.getElementById('strikes-container');

    const victoryModal = document.getElementById('victory-modal');
    const gameOverModal = document.getElementById('game-over-modal');
    const btnRetry = document.getElementById('btn-retry');

    // Audio
    const audioStamp = document.getElementById('audio-stamp');
    const audioError = document.getElementById('audio-error');
    const audioSlide = document.getElementById('audio-slide');
    const audioBell = document.getElementById('audio-bell');

    // Shared game init
    let miniGameId = 5; 
    let physicalGiftNum = 12;

    try {
        if (typeof giftsData !== 'undefined') {
            const gameData = giftsData.find(g => g.physicalGiftNumber === 12);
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

    function setupDynamicGame() {
        // Dynamic Min Year (memorize a new 4 digit number every game!)
        GAME_MIN_YEAR = 2000 + Math.floor(Math.random() * 17); // 2000 to 2016

        // Dynamic Blacklist (Pedrito + 3 randoms = 4 total)
        let otherNames = PERSONAS.map(p => p.name).filter(n => n !== "Pedrito" && n !== "Adrián");
        otherNames.sort(() => Math.random() - 0.5);
        GAME_BLACKLIST = ["Pedrito", otherNames[0], otherNames[1], otherNames[2]];

        // Banned Roles (2 random roles now instead of 1)
        let shuffledGoodRoles = [...GOOD_ROLES].sort(() => Math.random() - 0.5);
        GAME_BANNED_ROLES = [shuffledGoodRoles[0], shuffledGoodRoles[1]];

        // Dynamic Rules
        GAME_RULES = [
            `1. Los DNIs deben ser a partir del año ${GAME_MIN_YEAR}.`,
            "2. Personal con cargo 'Prensa' o semejante DENEGADO.",
            `3. LISTA NEGRA: ${GAME_BLACKLIST.join(", ")}.`,
            "4. ¡ATENCIÓN! Adrián lleva un pase DNI falso.",
            "5. Pases autorizados EXCLUSIVAMENTE por ADRIANA.",
            `6. HOY PROHIBIDO EL PASO A: ${GAME_BANNED_ROLES[0].toUpperCase()} y ${GAME_BANNED_ROLES[1].toUpperCase()}`
        ];
        
        if (rulesList) {
            rulesList.innerHTML = '';
            GAME_RULES.forEach(r => {
                let li = document.createElement('li');
                li.textContent = r;
                rulesList.appendChild(li);
            });
        }
        
        queue = generateQueue(PERSONAS.length);
    }
    
    // Generar la lógica al cargar de primeras
    setupDynamicGame();

    function initGame() {
        currentIndex = 0;
        strikes = 0;
        if(strikesContainer) strikesContainer.innerHTML = '';
        if(docCard) docCard.style.display = 'none';
        if(stampMark) stampMark.className = 'stamp-mark';
        
        isProcessing = false;
        
        nextCharacter();
    }

    function generateQueue(size) {
        let q = [];
        let pool = [...PERSONAS].sort(() => Math.random() - 0.5);
        
        for (let i = 0; i < size; i++) {
            let charBase = pool[i % pool.length];
            let person = JSON.parse(JSON.stringify(charBase));
            
            if (person.name === "Adrián") {
                // ALWAYS THE FAKE ID
                person.role = "Equipo de Seguridad VIP";
                person.expYear = GAME_MIN_YEAR - 1 - Math.floor(Math.random() * 3); // Guaranteed to be below the valid year
                person.forgeryAuthorizer = "IVÁN";
            } else {
                person.role = (Math.random() > 0.3) 
                    ? GOOD_ROLES[Math.floor(Math.random() * GOOD_ROLES.length)]
                    : BAD_ROLES[Math.floor(Math.random() * BAD_ROLES.length)];
                
                person.expYear = GAME_MIN_YEAR + Math.floor(Math.random() * 10); // Guaranteed valid year
                person.forgeryAuthorizer = "ADRIANA";
            }
            
            if (person.name === "Felipe") {
                person.isSilhouette = true;
            }
            
            q.push(person);
        }
        return q;
    }

    function playSound(audioEl) {
        if (!audioEl) return;
        try {
            audioEl.currentTime = 0;
            let p = audioEl.play();
            if (p && typeof p.catch === 'function') {
                p.catch(e => console.log('Audio error:', e));
            }
        } catch(e) {}
    }

    function nextCharacter() {
        if (currentIndex >= queue.length) {
            handleWin();
            return;
        }
        
        isProcessing = true;
        if(stampMark) stampMark.className = 'stamp-mark';
        
        if(silhouette) silhouette.classList.remove('visible');
        if(docCard) docCard.classList.remove('on-desk');
        
        setTimeout(() => {
            playSound(audioBell);
            
            let person = queue[currentIndex];
            if(silhouette) {
                if (person.image) {
                    silhouette.innerHTML = `<img src="../../recursos/${person.image}" style="width:100%;height:100%;object-fit:cover;border-radius:120px 120px 0 0;pointer-events:none;">`;
                } else {
                    silhouette.textContent = person.emoji;
                }
                
                if (['🥸', '🤡', '📸'].includes(person.emoji) || person.isSilhouette) {
                    silhouette.classList.add('silhouette-only');
                } else {
                    silhouette.classList.remove('silhouette-only');
                }
                silhouette.classList.add('visible');
            }
            
            setTimeout(() => {
                presentDocument(person);
            }, 800);
            
        }, 500);
    }

    function presentDocument(person) {
        playSound(audioSlide);
        if(!docCard) return;
        
        docCard.style.display = 'flex';
        
        // Little random rotation for the desk look
        let rot = (Math.random() * 6 - 3).toFixed(1) + 'deg';
        docCard.style.setProperty('--random-rot', rot);
        
        // Fill data
        if(docPhoto) {
            if (person.image) {
                docPhoto.innerHTML = `<img src="../../recursos/${person.image}" style="width:100%;height:100%;object-fit:cover;pointer-events:none;">`;
            } else {
                docPhoto.textContent = person.emoji;
            }
        }
        
        if(docName) docName.textContent = person.name;
        if(docRole) docRole.textContent = person.role;
        if(docExp) docExp.textContent = person.expYear;
        if(docAuthorizer) docAuthorizer.textContent = person.forgeryAuthorizer || 'ADRIANA';
        
        setTimeout(() => {
            docCard.classList.add('on-desk');
            isProcessing = false;
        }, 50);
    }

    // Button interactions safely bound
    if(btnApprove) btnApprove.addEventListener('click', () => stampAction('A'));
    if(btnDeny) btnDeny.addEventListener('click', () => stampAction('D'));

    function stampAction(action) {
        if (isProcessing) return;
        isProcessing = true;
        
        let person = queue[currentIndex];
        
        playSound(audioStamp);
        if(stampMark) {
            if (action === 'A') {
                stampMark.textContent = 'APROBADO';
                stampMark.className = 'stamp-mark show-green';
            } else {
                stampMark.textContent = 'DENEGADO';
                stampMark.className = 'stamp-mark show-red';
            }
        }

        setTimeout(() => {
            evaluateDecision(person, action);
        }, 800);
    }

    function evaluateDecision(person, userAction) {
        if (!person) return;
        
        let shouldApprove = person.expYear >= GAME_MIN_YEAR && 
                            !person.role.includes("Prensa") && !person.role.includes("Fotógrafo") && !person.role.includes("Paparazzi") &&
                            !GAME_BLACKLIST.includes(person.name) && person.forgeryAuthorizer === 'ADRIANA' &&
                            !GAME_BANNED_ROLES.includes(person.role);

        let userIsCorrect = (shouldApprove && userAction === 'A') || (!shouldApprove && userAction === 'D');
        
        if (!userIsCorrect) {
            addStrike(person, userAction);
            if (strikes >= MAX_STRIKES) return; 
        }

        currentIndex++;
        nextCharacter();
    }

    function addStrike(person, userAction) {
        strikes++;
        playSound(audioError);
        
        try {
            document.body.style.transform = 'translate(-5px, 0)';
            setTimeout(() => document.body.style.transform = 'translate(5px, 0)', 50);
            setTimeout(() => document.body.style.transform = 'translate(-5px, 0)', 100);
            setTimeout(() => document.body.style.transform = 'translate(0, 0)', 150);
        } catch(e){}

        if(strikesContainer) {
            let slip = document.createElement('div');
            slip.className = 'citation-slip';
            
            if (userAction === 'A') {
                slip.innerHTML = `<div class="citation-header">¡INFRACCIÓN DE SEGURIDAD!</div>Has dejado pasar personal no autorizado o con documento caducado.`;
            } else {
                slip.innerHTML = `<div class="citation-header">¡ATENCIÓN!</div>Has denegado el paso a alguien con autorización válida.`;
            }
            
            strikesContainer.appendChild(slip);
            setTimeout(() => slip.classList.add('visible'), 50);
            
            // Auto hide and remove after 3 seconds
            setTimeout(() => {
                slip.classList.remove('visible');
                setTimeout(() => {
                    if (slip.parentElement) slip.remove();
                }, 400); // Esperar a que acabe la animación (0.4s en el CSS)
            }, 3000);
        }

        if (strikes >= MAX_STRIKES) {
            setTimeout(handleDefeat, 1000);
        }
    }

    function handleWin() {
        if (typeof triggerVictory === 'function') {
            triggerVictory(miniGameId, physicalGiftNum, '¡Turno asegurado! Buen trabajo protegiendo el perímetro.');
        } else if (victoryModal) {
            try { confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } }); } catch(e){}
            setTimeout(() => {
                victoryModal.style.display = 'flex';
                void victoryModal.offsetWidth;
                victoryModal.classList.remove('fade-out');
            }, 500);
        }
    }

    function handleDefeat() {
        if (typeof triggerDefeat === 'function') {
            triggerDefeat();
        } else if (gameOverModal) {
            gameOverModal.style.display = 'flex';
            void gameOverModal.offsetWidth;
            gameOverModal.classList.remove('fade-out');
        }
    }

    // Overlay Event Listeners
    if(btnStart) {
        btnStart.addEventListener('click', () => {
            if(startOverlay) startOverlay.style.display = 'none';
            
            try {
                // Unlock audio context safely
                [audioStamp, audioError, audioSlide, audioBell].forEach(a => {
                    if(a) {
                        a.volume = 0;
                        let p = a.play();
                        if (p && typeof p.then === 'function') {
                            p.then(() => {
                                a.pause();
                                a.volume = 1;
                            }).catch(() => {});
                        } else {
                            a.pause();
                            a.volume = 1;
                        }
                    }
                });
            } catch (err) {
                console.log('Audio unlock skipped', err);
            }
            
            // Memory Flow Screen
            const memoryOverlay = document.getElementById('memory-overlay');
            const memoryTimer = document.getElementById('memory-timer');
            if (memoryOverlay && memoryTimer) {
                // Ya hemos ocultado startOverlay, mostramos el memoryOverlay
                memoryOverlay.style.display = 'flex';
                memoryOverlay.classList.remove('fade-out');
                
                let timeLeft = 15;
                memoryTimer.textContent = timeLeft;
                
                let timerInterval = setInterval(() => {
                    timeLeft--;
                    memoryTimer.textContent = timeLeft;
                    
                    if (timeLeft <= 0) {
                        clearInterval(timerInterval);
                        memoryOverlay.classList.add('fade-out');
                        setTimeout(() => {
                            memoryOverlay.style.display = 'none';
                            try {
                                initGame();
                            } catch (err) {
                                console.error("Init context error:", err);
                            }
                        }, 500); // Wait for fade-out
                    }
                }, 1000);
            } else {
                try {
                    initGame();
                } catch (err) {
                    console.error("Init context error:", err);
                }
            }
        });
    }

    if(btnRetry) {
        btnRetry.addEventListener('click', () => {
            if(gameOverModal) gameOverModal.classList.add('fade-out');
            setTimeout(() => {
                if(gameOverModal) gameOverModal.style.display = 'none';
                
                // Regenerar aleatoriedad y reglas antes de repetir turno!
                setupDynamicGame();
                
                // Disparar overlay de memoria de nuevo al repetir
                const memoryOverlay = document.getElementById('memory-overlay');
                const memoryTimer = document.getElementById('memory-timer');
                if (memoryOverlay && memoryTimer) {
                    memoryOverlay.style.display = 'flex';
                    memoryOverlay.classList.remove('fade-out');
                    let timeLeft = 15;
                    memoryTimer.textContent = timeLeft;
                    let timerInterval = setInterval(() => {
                        timeLeft--;
                        memoryTimer.textContent = timeLeft;
                        if (timeLeft <= 0) {
                            clearInterval(timerInterval);
                            memoryOverlay.classList.add('fade-out');
                            setTimeout(() => {
                                memoryOverlay.style.display = 'none';
                                initGame();
                            }, 500);
                        }
                    }, 1000);
                } else {
                    initGame();
                }
            }, 300);
        });
    }

});
