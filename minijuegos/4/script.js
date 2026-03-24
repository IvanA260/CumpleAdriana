document.addEventListener('DOMContentLoaded', () => {
    // Init shared game (auth, back button, claim button, retry)
    initSharedGame();

    const giftId = 15;
    const giftData = giftsData.find(g => g.id === giftId);
    if (!giftData) return;

    // ===== CARD DATA: 8 pairs of face mask / beauty items =====
    const cardPairs = [
        { image: '../../recursos/ALOE VERA.png', label: 'Aloe Vera' },
        { image: '../../recursos/CARBON.png', label: 'Carbón' },
        { image: '../../recursos/COCO.png', label: 'Coco' },
        { image: '../../recursos/HIDRATANTE.png', label: 'Hidratante' },
        { image: '../../recursos/LIMON.png', label: 'Limón' },
        { image: '../../recursos/MIEL.png', label: 'Miel' },
        { image: '../../recursos/ROSA MOSQUETA.png', label: 'Rosa Mosqueta' },
        { image: '../../recursos/PEPINOS.png', label: 'Pepinos' },
    ];

    // DOM
    const grid = document.getElementById('memory-grid');
    const timerEl = document.getElementById('timer');
    const movesEl = document.getElementById('moves');
    const pairsFoundEl = document.getElementById('pairs-found');

    // Game state
    let cards = [];
    let flippedCards = [];
    let matchedPairs = 0;
    const totalPairs = cardPairs.length;
    let moves = 0;
    let isLocked = false; // Prevent clicking during check
    let timerInterval;
    let timeLeft = 45; // 0:45

    // ===== SHUFFLE =====
    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // ===== BUILD GRID =====
    function buildGrid() {
        grid.innerHTML = '';
        // Duplicate pairs
        const allCards = shuffle([...cardPairs, ...cardPairs]);

        allCards.forEach((data, index) => {
            const card = document.createElement('div');
            card.className = 'memory-card';
            card.style.animationDelay = `${index * 0.05}s`;
            card.dataset.image = data.image;
            card.dataset.label = data.label;

            card.innerHTML = `
                <div class="card-front">
                    <img class="card-image" src="${data.image}" alt="${data.label}">
                </div>
                <div class="card-back">
                    <div class="face-icon"></div>
                </div>
            `;

            card.addEventListener('click', () => flipCard(card));
            grid.appendChild(card);
            cards.push(card);
        });
    }

    // ===== FLIP CARD =====
    function flipCard(card) {
        // Guard: don't flip if locked, already flipped, or matched
        if (isLocked) return;
        if (card.classList.contains('flipped')) return;
        if (card.classList.contains('matched')) return;
        if (flippedCards.length >= 2) return;

        card.classList.add('flipped');
        flippedCards.push(card);

        if (flippedCards.length === 2) {
            moves++;
            movesEl.textContent = `${moves} movimientos`;
            checkMatch();
        }
    }

    // ===== CHECK MATCH =====
    function checkMatch() {
        isLocked = true;
        const [a, b] = flippedCards;

        if (a.dataset.image === b.dataset.image) {
            // Match!
            setTimeout(() => {
                a.classList.add('matched');
                b.classList.add('matched');
                matchedPairs++;
                pairsFoundEl.textContent = `${matchedPairs} / ${totalPairs}`;
                flippedCards = [];
                isLocked = false;

                if (matchedPairs === totalPairs) {
                    winGame();
                }
            }, 400);
        } else {
            // No match — shake and flip back
            setTimeout(() => {
                a.classList.add('shake');
                b.classList.add('shake');

                setTimeout(() => {
                    a.classList.remove('flipped', 'shake');
                    b.classList.remove('flipped', 'shake');
                    flippedCards = [];
                    isLocked = false;
                }, 500);
            }, 700);
        }
    }

    // ===== TIMER =====
    function startTimer() {
        updateTimerDisplay();
        timerInterval = setInterval(() => {
            timeLeft--;
            updateTimerDisplay();

            if (timeLeft <= 20) {
                timerEl.classList.add('timer-warning');
            }

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                loseGame();
            }
        }, 1000);
    }

    function updateTimerDisplay() {
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    // ===== WIN =====
    function winGame() {
        clearInterval(timerInterval);
        const winMessage = giftData.victoryMessage || "¡Has superado el desafío!";
        triggerVictory(giftId, giftData.physicalGiftNumber, winMessage);
    }

    // ===== LOSE =====
    function loseGame() {
        isLocked = true;
        triggerDefeat();
    }

    // ===== INIT =====
    buildGrid();
    startTimer();
});
