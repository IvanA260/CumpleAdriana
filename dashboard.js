document.addEventListener('DOMContentLoaded', () => {
    // 1. Verificar autenticación
    if (localStorage.getItem('cumple_adriana_auth') !== 'true') {
        window.location.href = 'login.html';
        return;
    }

    // 1.5 Intro animation (only once per session)
    const introOverlay = document.getElementById('intro-overlay');
    const headerContent = document.querySelector('.header-content');

    if (!sessionStorage.getItem('cumple_intro_shown')) {
        // Hide the real header content during intro
        headerContent.classList.add('intro-hidden');

        // After 5 seconds, start the transition
        setTimeout(() => {
            // Fade out the overlay
            introOverlay.classList.add('fade-out');

            // Show the real header content
            headerContent.classList.remove('intro-hidden');
            headerContent.style.transition = 'opacity 0.8s ease';
            headerContent.style.opacity = '1';

            // Remove overlay from DOM after animation
            setTimeout(() => {
                introOverlay.remove();
            }, 1000);

            sessionStorage.setItem('cumple_intro_shown', 'true');
        }, 5000);
    } else {
        // Already shown this session, remove intro immediately
        introOverlay.remove();
    }

    // 2. Lógica de Orden Predefinido
    // Array con el orden basado en el número físico (physicalGiftNumber).
    // Intercambios realizados: 4 por 1, y 17 por 6.
    // Secuencia física final: [14, 10, 11, 22, 7, 16, 9, 12, 6, 8, 4, 2, 20, 23, 21, 19, 1, 3, 18, 17, 15, 5, 13]
    const CORRECT_ORDER = [1, 21, 13, 15, 2, 11, 16, 5, 20, 8, 10, 14, 18, 3, 9, 6, 7, 4, 17, 22, 23, 12, 19];
    
    // Forzamos el nuevo orden en cada carga para asegurar que sea el correcto
    localStorage.setItem('cumple_adriana_shuffled_ids', JSON.stringify(CORRECT_ORDER));
    const shuffledIds = CORRECT_ORDER;

    // 3. Obtener estado de completados
    const completedGames = JSON.parse(localStorage.getItem('cumple_adriana_completed')) || [];

    // 4. Actualizar barra de progreso
    const progressText = document.getElementById('progress-text');
    const progressFill = document.getElementById('progress-fill');

    function updateProgress() {
        const opened = completedGames.length;
        progressText.textContent = `${opened} / 23 abiertos`;
        progressFill.style.width = `${(opened / 23) * 100}%`;
    }
    updateProgress();

    // 5. Renderizar Grid
    const grid = document.getElementById('gifts-grid');

    // Mostramos 23 cartas, el número visual es del 1 al 23
    for (let i = 0; i < 23; i++) {
        const visualNumber = i + 1;
        const actualGiftId = shuffledIds[i];
        const isCompleted = completedGames.includes(actualGiftId);
        
        const giftData = giftsData.find(g => g.id === actualGiftId);
        const physicalNumber = giftData ? giftData.physicalGiftNumber : visualNumber;

        // Lógica de bloqueo para el regalo físico 17 (ID 22)
        const isLocked = (physicalNumber === 17 && completedGames.length < 6);

        const card = document.createElement(isCompleted || isLocked ? 'div' : 'a');
        card.className = `gift-card ${isCompleted ? 'completed' : ''} ${isLocked ? 'locked' : ''}`;
        
        // Si está desbloqueado pero no completado y es el 17, añadir brillo
        if (physicalNumber === 17 && !isLocked && !isCompleted) {
            card.classList.add('unlocked-glow');
        }

        if (!isCompleted) {
            card.href = (giftData && giftData.url) ? `${giftData.url}?visual=${visualNumber}` : `game.html?id=${actualGiftId}&visual=${visualNumber}`;
        }

        let innerHTML = '';

        if (isCompleted) {
            // Formatear el número (ej: 01, 02... 23)
            const formattedNumber = physicalNumber < 10 ? `0${physicalNumber}` : physicalNumber;

            // Asignar el fondo oscuro con la imagen de la pareja
            card.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.6)), url('./recursos/fotoregalonumero_${formattedNumber}.jpeg')`;
            card.style.backgroundSize = "cover";
            card.style.backgroundPosition = "center";

            innerHTML = `
                <div class="unlocked-number">${physicalNumber}</div>
                <div class="completed-overlay">
                    <a href="${(giftData && giftData.url) ? giftData.url : 'game.html?id='+actualGiftId}?visual=${visualNumber}" class="replay-btn" title="Repetir Minijuego">
                        <i class='bx bx-refresh'></i>
                        <span>Repetir</span>
                    </a>
                </div>
            `;
        } else if (isLocked) {
            const progressPercent = (completedGames.length / 6) * 100;
            innerHTML = `
                <div class="card-icon">
                    <i class='bx bx-lock-alt'></i>
                </div>
                <div class="lock-progress-container">
                    <div class="lock-progress-bg">
                        <div class="lock-progress-fill" style="width: ${progressPercent}%"></div>
                    </div>
                    <span class="lock-progress-text">${completedGames.length} / 6 regalos</span>
                </div>
            `;
        } else {
            innerHTML = `
                <div class="card-icon">
                    <i class='bx bx-gift'></i>
                </div>
            `;
        }

        card.innerHTML = innerHTML;

        grid.appendChild(card);
    }

    // 6. Lógica de Reiniciar Todo
    const resetBtn = document.getElementById('reset-all-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            if (confirm("¿Estás seguro de que quieres reiniciar todos los regalos? ¡Tendrás que volver a ganar los 23 minijuegos!")) {
                localStorage.removeItem('cumple_adriana_completed');
                window.location.reload();
            }
        });
    }
});
