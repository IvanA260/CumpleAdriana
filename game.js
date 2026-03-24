document.addEventListener('DOMContentLoaded', () => {
    // 1. Validaciones
    if (localStorage.getItem('cumple_adriana_auth') !== 'true') {
        window.location.href = 'login.html';
        return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const giftId = parseInt(urlParams.get('id'));
    const visualNumber = parseInt(urlParams.get('visual'));
    
    // Obtenemos el dato de 'giftsData' (viene de data.js)
    const giftData = giftsData.find(g => g.id === giftId);
    if (!giftData) {
        window.location.href = 'dashboard.html';
        return;
    }

    // 2. Setup de la UI
    document.getElementById('game-title').textContent = `Sorpresa ${visualNumber}`;
    document.getElementById('dynamic-bg').style.backgroundImage = `url('${giftData.hintBackground}')`;
    document.getElementById('physical-gift-number').textContent = giftData.physicalGiftNumber;
    
    // Mostrar el módulo del juego correcto
    document.getElementById(`game-${giftData.gameType}`).classList.remove('hidden');

    // 3. Victory Logic
    function triggerVictory(customMessage = null) {
        // Guardar progreso
        const completed = JSON.parse(localStorage.getItem('cumple_adriana_completed')) || [];
        if (!completed.includes(giftId)) {
            completed.push(giftId);
            localStorage.setItem('cumple_adriana_completed', JSON.stringify(completed));
        }

        if (customMessage) {
            document.getElementById('victory-message').textContent = customMessage;
        }

        // Mostrar confeti
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#ff5e62', '#ff9966', '#ffffff']
        });

        // Mostrar Modal
        setTimeout(() => {
            document.getElementById('victory-modal').classList.remove('fade-out');
        }, 800);
    }

    document.getElementById('btn-claim').addEventListener('click', () => {
        window.location.href = 'dashboard.html';
    });


    // --- JUEGOS LOGIC ---

    // A) Tic Tac Toe
    if (giftData.gameType === 'tic-tac-toe') {
        const board = document.getElementById('ttt-board');
        const cells = Array.from(board.querySelectorAll('.cell'));
        const status = document.getElementById('ttt-status');
        let gameBoard = ['', '', '', '', '', '', '', '', ''];
        let active = true;

        const checkWin = (b, player) => {
            const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
            return wins.some(w => b[w[0]]===player && b[w[1]]===player && b[w[2]]===player);
        };

        const botMove = () => {
            const emptyIds = gameBoard.map((v, i) => v === '' ? i : null).filter(v => v !== null);
            if (emptyIds.length === 0) return;
            const move = emptyIds[Math.floor(Math.random() * emptyIds.length)]; // Random simple bot
            gameBoard[move] = 'O';
            cells[move].textContent = 'O';
            cells[move].classList.add('o');
            
            if (checkWin(gameBoard, 'O')) {
                status.textContent = 'Oh no, perdiste. ¡Inténtalo de nuevo!';
                setTimeout(() => resetTTT(), 2000);
            } else if (!gameBoard.includes('')) {
                resetTTT(); // Empate
            } else {
                status.textContent = 'Tu turno (X)';
                active = true;
            }
        };

        const resetTTT = () => {
            gameBoard = ['', '', '', '', '', '', '', '', ''];
            cells.forEach(c => { c.textContent = ''; c.className = 'cell'; });
            status.textContent = 'Tu turno (X)';
            active = true;
        };

        cells.forEach(cell => {
            cell.addEventListener('click', () => {
                if (!active || cell.textContent !== '') return;
                const idx = cell.dataset.idx;
                gameBoard[idx] = 'X';
                cell.textContent = 'X';
                cell.classList.add('x');
                
                if (checkWin(gameBoard, 'X')) {
                    status.textContent = '¡Ganaste!';
                    active = false;
                    triggerVictory();
                } else if (!gameBoard.includes('')) {
                    resetTTT();
                } else {
                    status.textContent = 'Pensando...';
                    active = false;
                    setTimeout(botMove, 600);
                }
            });
        });
    }

    // B) Memory
    if (giftData.gameType === 'memory') {
        const board = document.getElementById('memory-board');
        const status = document.getElementById('memory-status');
        const emojis = ['💖', '🎁', '🎂', '🌟', '💖', '🎁', '🎂', '🌟'];
        const shuffled = emojis.sort(() => Math.random() - 0.5);
        let flipped = [];
        let matched = 0;
        let moves = 0;
        let active = true;

        shuffled.forEach((emoji, idx) => {
            const card = document.createElement('div');
            card.className = 'mem-card';
            card.innerHTML = `
                <div class="mem-inner">
                    <div class="mem-front"></div>
                    <div class="mem-back">${emoji}</div>
                </div>
            `;
            card.addEventListener('click', () => {
                if (!active || card.classList.contains('flipped') || flipped.includes(card)) return;
                card.classList.add('flipped');
                flipped.push({ card, emoji });

                if (flipped.length === 2) {
                    moves++;
                    status.textContent = `Movimientos: ${moves}`;
                    active = false;
                    
                    if (flipped[0].emoji === flipped[1].emoji) {
                        matched += 2;
                        flipped = [];
                        active = true;
                        if (matched === emojis.length) triggerVictory();
                    } else {
                        setTimeout(() => {
                            flipped[0].card.classList.remove('flipped');
                            flipped[1].card.classList.remove('flipped');
                            flipped = [];
                            active = true;
                        }, 1000);
                    }
                }
            });
            board.appendChild(card);
        });
    }

    // C) Question
    if (giftData.gameType === 'question') {
        const btn = document.getElementById('btn-submit-answer');
        const input = document.getElementById('question-answer');
        const error = document.getElementById('question-status');

        btn.addEventListener('click', () => {
            const val = input.value.trim().toLowerCase();
            if (val === 'te amo' || val === 'teamo') {
                error.classList.add('hidden');
                triggerVictory();
            } else {
                error.classList.remove('hidden');
                // Shake effect
                input.style.transform = 'translateX(-5px)';
                setTimeout(() => input.style.transform = 'translateX(5px)', 50);
                setTimeout(() => input.style.transform = 'translateX(-5px)', 100);
                setTimeout(() => input.style.transform = 'translateX(0)', 150);
            }
        });
    }

    // D) Feathers Game (Hedwig)
    if (giftData.gameType === 'feathers') {
        const area = document.getElementById('feathers-area');
        const status = document.getElementById('feathers-status');
        const counterContainer = document.getElementById('feathers-counter-container');
        const startBtn = document.getElementById('btn-start-feathers');
        
        // Configuración juego
        const maxToCatch = 5;
        const maxToMiss = 3;
        
        let caught = 0;
        let missed = 0;
        let active = false; // El juego empieza pausado
        let spawnInterval;

        // Añadir div dinámicamente para el efecto de viento si no existe
        if (!document.getElementById('wind-effect-bg')) {
            const windBg = document.createElement('div');
            windBg.id = 'wind-effect-bg';
            windBg.className = 'wind-effect';
            document.body.appendChild(windBg);
        }

        const spawnFeather = () => {
            if (!active) return;
            
            const feather = document.createElement('div');
            feather.className = 'feather';
            
            // Un SVG de una pluma hermosa, blanca y brillante
            feather.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="rgba(255,255,255,1)" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"></path>
                    <line x1="16" y1="8" x2="2" y2="22"></line>
                    <line x1="17.5" y1="15" x2="9" y2="6.5"></line>
                </svg>
            `;
            
            // Random horizontal position (5% to 90% wide)
            feather.style.left = Math.random() * 85 + 5 + 'vw';
            
            // Variar ligeramente el tamaño para dar profundidad (80% al 150%)
            const scale = Math.random() * 0.7 + 0.8;
            feather.style.transform = `scale(${scale})`;
            
            // Random fall duration MÁS RÁPIDOS (1.5s to 3s) y oscilación loca MÁS RAPIDA (0.8s a 1.2s)
            const fallDuration = Math.random() * 1.5 + 1.5; 
            const swayDuration = Math.random() * 0.4 + 0.8;
            feather.style.animationDuration = `${fallDuration}s, ${swayDuration}s`;

            // Click event to catch it
            feather.addEventListener('mousedown', (e) => {
                if (!active || feather.classList.contains('caught')) return;
                
                // Efecto visual al atrapar
                feather.classList.add('caught');
                caught++;
                status.innerHTML = `Atrapadas: ${caught} / ${maxToCatch}<br><span style="font-size: 1rem; color: #ffcccc;">Perdidas: ${missed} / ${maxToMiss}</span>`;

                // Verificar victoria
                if (caught >= maxToCatch) {
                    active = false;
                    clearInterval(spawnInterval);
                    status.textContent = '¡Completado!';
                    document.getElementById('wind-effect-bg').classList.remove('active');
                    // Remover todas las plumas restantes
                    Array.from(area.getElementsByClassName('feather')).forEach(f => f.remove());
                    triggerVictory('¡Has atrapado el mensaje nocturno! Esa lechuza te ha traído algo especial...');
                } else {
                    // Remover esta pluma después del efecto
                    setTimeout(() => feather.remove(), 200);
                }
            });

            // Prevent mobile drag
            feather.addEventListener('touchstart', (e) => {
                e.preventDefault(); 
                feather.dispatchEvent(new Event('mousedown'));
            }, { passive: false });

            area.appendChild(feather);

            // Clean up si no la atrapa y llega abajo
            setTimeout(() => {
                // Si la pluma sigue estando en el DOM y el juego está activo, es que se cayó al suelo sin ser atrapada
                if (active && feather.parentElement && !feather.classList.contains('caught')) {
                    feather.remove();
                    missed++;
                    status.innerHTML = `Atrapadas: ${caught} / ${maxToCatch}<br><span style="font-size: 1rem; color: #ffcccc;">Perdidas: ${missed} / ${maxToMiss}</span>`;
                    
                    // Verificar derrota
                    if (missed >= maxToMiss) {
                        active = false;
                        clearInterval(spawnInterval);
                        status.textContent = '¡Las plumas se escaparon!';
                        document.getElementById('wind-effect-bg').classList.remove('active');
                        Array.from(area.getElementsByClassName('feather')).forEach(f => f.remove());
                        
                        // Mostrar Game Over Modal
                        setTimeout(() => {
                            document.getElementById('game-over-modal').classList.remove('fade-out');
                        }, 500);
                    }
                }
            }, fallDuration * 1000);
        };

        // Evento iniciar
        startBtn.addEventListener('click', () => {
            active = true;
            status.innerHTML = `Atrapadas: 0 / ${maxToCatch}<br><span style="font-size: 1rem; color: #ffcccc;">Perdidas: 0 / ${maxToMiss}</span>`;
            startBtn.classList.add('hidden'); // Ocultar el botón
            counterContainer.classList.remove('hidden'); // Mostrar contador
            document.getElementById('wind-effect-bg').classList.add('active'); // Activar viento visual
            
            // Empezar a soltar plumas rápido cada medio segundo
            spawnInterval = setInterval(spawnFeather, 500); 
        });
        
        // Lógica de los botones de derrota global
        document.getElementById('btn-retry')?.addEventListener('click', () => {
            window.location.reload();
        });
    }

});
