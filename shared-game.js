function checkAuth() {
    if (localStorage.getItem('cumple_adriana_auth') !== 'true') {
        window.location.href = '../../login.html';
        return false;
    }
    return true;
}

function initSharedGame() {
    if (!checkAuth()) return;

    // Obtener parámetros comunes
    const urlParams = new URLSearchParams(window.location.search);
    const visualNumber = parseInt(urlParams.get('visual')) || '?';
    
    // Setear el título de la sorpresa visual ('Sorpresa X')
    const titleEl = document.getElementById('game-title');
    if (titleEl) {
        titleEl.textContent = `Sorpresa ${visualNumber}`;
    }

    // Botón Volver (Back)
    document.querySelector('.back-btn')?.addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = '../../dashboard.html';
    });
    
    // Botón Reclamar regalo (Victory Modal)
    document.getElementById('btn-claim')?.addEventListener('click', () => {
        window.location.href = '../../dashboard.html';
    });
    
    // Botón Reintentar (Defeat Modal)
    document.getElementById('btn-retry')?.addEventListener('click', () => {
        window.location.reload();
    });
}

function triggerVictory(giftId, physicalGiftNumber, customMessage = null) {
    // Guardar progreso en localStorage
    const completed = JSON.parse(localStorage.getItem('cumple_adriana_completed')) || [];
    if (!completed.includes(giftId)) {
        completed.push(giftId);
        localStorage.setItem('cumple_adriana_completed', JSON.stringify(completed));
    }

    // Actualizar el número de regalo real
    const physEl = document.getElementById('physical-gift-number');
    if (physEl) physEl.textContent = physicalGiftNumber;

    // Actualizar el mensaje personalizado si hay
    if (customMessage) {
        const msgEl = document.getElementById('victory-message');
        if (msgEl) msgEl.innerHTML = customMessage;
    }

    // Mostrar confeti
    if (typeof confetti !== 'undefined') {
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#ff5e62', '#ff9966', '#ffffff']
        });
    }

    // Mostrar Modal de Victoria
    setTimeout(() => {
        const modal = document.getElementById('victory-modal');
        if (modal) modal.classList.remove('fade-out');
    }, 800);
}

function triggerDefeat() {
    setTimeout(() => {
        const modal = document.getElementById('game-over-modal');
        if (modal) modal.classList.remove('fade-out');
    }, 500);
}
