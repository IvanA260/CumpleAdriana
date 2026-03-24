document.addEventListener('DOMContentLoaded', () => {
    // Get parameters
    const urlParams = new URLSearchParams(window.location.search);
    const giftId = parseInt(urlParams.get('id')) || 13;
    const visualNumber = urlParams.get('visual');

    // DOM Elements
    const sparkContainer = document.getElementById('spark-container');
    const spark = document.getElementById('spark');
    const heatFill = document.getElementById('heat-fill');
    const instructions = document.getElementById('instructions');
    const victoryModal = document.getElementById('victory-modal');
    const physicalGiftNumberEl = document.getElementById('physical-gift-number');
    const btnClaim = document.getElementById('btn-claim');
    const body = document.body;

    // We will conditionally load data.js if needed, but easier is to let data.js be included in HTML if we want, OR we hardcode what we know from data for visual 11
    // Actually, we should include data.js in html to read victory message and physical number easily like other games do.


    // Game Variables
    let heat = 0;
    const maxHeat = 100;
    const heatPerTap = 5;
    const heatDecayRate = 16;
    let isGameWon = false;
    let lastTapTime = 0;

    // Update visuals based on heat
    function updateVisuals() {
        if (isGameWon) return;

        // Update progress bar
        heatFill.style.width = `${heat}%`;

        // Update spark size and intensity (MUCHO MÁS VISUAL)
        // Crece hasta casi el triple de tamaño y cambia el color del centro
        const scaleBase = 1 + (heat / 10); 
        const opacityBase = 0.3 + (heat / maxHeat) * 0.7;
        const blurBase = 10 + (heat * 1.5); // Brilla muchísimo más de lejos
        
        // Hacemos que el núcleo se vuelva más "blanco caliente" al acercarse al 100%
        const coreWhite = Math.min(255, 182 + (heat * 0.73)); // ff(255) b6(182) c1(193) -> va hacia blanco
        
        spark.style.transform = `scale(${scaleBase})`;
        spark.style.opacity = opacityBase;
        spark.style.boxShadow = `0 0 ${blurBase}px var(--flame-color), 0 0 ${blurBase * 1.5}px rgba(255, 105, 180, 0.4)`;
        spark.style.backgroundColor = `rgb(255, ${coreWhite}, ${coreWhite})`;

        // Fade out instructions as it gets hotter
        if (heat > 30) {
            instructions.classList.add('fade-out');
        } else {
            instructions.classList.remove('fade-out');
        }

        // Check win condition
        if (heat >= maxHeat && !isGameWon) {
            winGame();
        }
    }

    // Cooling effect loop
    let lastTime = performance.now();
    function coolingLoop(currentTime) {
        if (isGameWon) return;

        const deltaTime = (currentTime - lastTime) / 1000; // in seconds
        lastTime = currentTime;

        if (heat > 0) {
            // Dynamic decay: cools faster when hotter, but caps out
            // Suavizado el retroceso dinámico
            const dynamicDecay = heatDecayRate + (heat * 0.12);
            heat = Math.max(0, heat - (dynamicDecay * deltaTime));
            updateVisuals();
        }

        if (!isGameWon) {
            requestAnimationFrame(coolingLoop);
        }
    }

    // Handle Tap/Click
    function handleTap(e) {
        if (isGameWon) return;
        
        // Prevent default zoom or scroll behavior on touch
        if (e.type === 'touchstart') e.preventDefault();

        const now = performance.now();
        // Simple tap debouncer (prevent multi-touch triggering too fast, though we want rapid tapping)
        if (now - lastTapTime < 20) return; 
        lastTapTime = now;

        // Add heat
        heat = Math.min(maxHeat, heat + heatPerTap);

        // Visual flare effect
        spark.classList.add('flare');
        setTimeout(() => spark.classList.remove('flare'), 50);

        updateVisuals();
    }

    // Event Listeners for tapping anywhere on screen (or just the container)
    // We attach it to document.body so the user can tap wildly anywhere
    body.addEventListener('touchstart', handleTap, { passive: false });
    body.addEventListener('mousedown', handleTap);

    // Win Sequence
    function winGame() {
        isGameWon = true;

        // Save progress to local storage
        const completedGames = JSON.parse(localStorage.getItem('cumple_adriana_completed')) || [];
        if (!completedGames.includes(giftId)) {
            completedGames.push(giftId);
            localStorage.setItem('cumple_adriana_completed', JSON.stringify(completedGames));
        }

        // Visual effects for win
        body.classList.add('illuminated');
        sparkContainer.classList.add('hidden');
        document.getElementById('heat-meter').classList.add('hidden');
        instructions.classList.add('hidden');

        // Try to get physical gift number from global data if available (need to load data.js in html)
        if (typeof giftsData !== 'undefined') {
            const giftData = giftsData.find(g => g.id === giftId);
            if (giftData && giftData.physicalGiftNumber) {
                physicalGiftNumberEl.textContent = giftData.physicalGiftNumber;
            } else {
                physicalGiftNumberEl.textContent = '11'; // fallback
            }
        } else {
            physicalGiftNumberEl.textContent = '11';
        }

        // Show standard victory modal
        setTimeout(() => {
            victoryModal.classList.remove('fade-out');
            victoryModal.classList.add('fade-in-modal');
            
            // Generate confetti
            if (typeof confetti === 'function') {
                confetti({
                    particleCount: 150,
                    spread: 80,
                    origin: { y: 0.6 },
                    colors: ['#ff69b4', '#ffb6c1', '#ffffff']
                });
            }
        }, 1000); // Wait a second for the illumination effect
    }

    // Return to dashboard and auto-open card
    btnClaim.addEventListener('click', () => {
        // We pass open=visualNumber so dashboard knows to flip it
        window.location.href = `../../dashboard.html${visualNumber ? '?open=' + visualNumber : ''}`;
    });

    // Start cooling loop
    requestAnimationFrame(coolingLoop);
});
