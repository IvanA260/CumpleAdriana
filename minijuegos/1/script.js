document.addEventListener('DOMContentLoaded', () => {
    // Inicializar lo compartido (Auth, UI global, Modal events)
    initSharedGame();

    const giftId = 1; // Este es el minijuego 1 siempre
    const giftData = giftsData.find(g => g.id === giftId);
    if (!giftData) return;

    // Configurar el UI base del juego (si la imagen existe, si no, es posible que use un vídeo)
    const dynamicBg = document.getElementById('dynamic-bg');
    if (dynamicBg) {
        dynamicBg.style.backgroundImage = `url('${giftData.hintBackground}')`;
    }

    // --- Lógica Específica del Juego 1 (Plumas) ---
    const area = document.getElementById('feathers-area');
    const status = document.getElementById('feathers-status');
    const counterContainer = document.getElementById('feathers-counter-container');
    const startBtn = document.getElementById('btn-start-feathers');

    // Configuración juego
    const maxToCatch = 5;
    const maxToMiss = 5;

    let caught = 0;
    let missed = 0;
    let active = false; // El juego empieza pausado
    let spawnInterval;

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

        // Aparecen en toda la pantalla (0% a 92% wide) para evitar cortarse en el borde
        feather.style.left = Math.random() * 92 + 'vw';

        // Variar ligeramente el tamaño modificando width/height para no pisar el transform del CSS
        const scale = Math.random() * 0.7 + 0.8;
        feather.style.width = (60 * scale) + 'px';
        feather.style.height = (60 * scale) + 'px';

        // Hacerlas MÁS LENTAS para que sean atrapables de nuevo (entre 1.5s y 2.5s)
        const fallDuration = Math.random() * 1.0 + 1.5;
        const swayDuration = Math.random() * 0.8 + 0.8;

        // Seleccionar un patrón de vuelo aleatorio
        const patterns = [
            'sway-chaotic ease-in-out infinite alternate',
            'sway-straight ease-in-out infinite alternate',
            'sway-diagonal-right linear forwards',
            'sway-diagonal-left linear forwards'
        ];
        // 40% straight, 20% chaotic, 20% left, 20% right
        const rand = Math.random();
        let selectedSway;
        if (rand < 0.4) selectedSway = patterns[1];
        else if (rand < 0.6) selectedSway = patterns[0];
        else if (rand < 0.8) selectedSway = patterns[2];
        else selectedSway = patterns[3];

        // Asignamos la caída y el balanceo dinámico
        feather.style.animation = `fall ${fallDuration}s linear forwards, ${selectedSway}`;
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

                // Disparar la victoria (función de shared-game.js)
                const winMessage = giftData.victoryMessage || "¡Has superado el desafío!";
                triggerVictory(giftId, giftData.physicalGiftNumber, winMessage);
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
                    status.innerHTML = '¡Las plumas se escaparon!';
                    document.getElementById('wind-effect-bg').classList.remove('active');
                    
                    Array.from(area.getElementsByClassName('feather')).forEach(f => f.remove());

                    // Disparar derrota (compartido)
                    triggerDefeat();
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
        
        // Empezar a soltar plumas rápido cada poco tiempo
        spawnInterval = setInterval(spawnFeather, 300);
    });
});
