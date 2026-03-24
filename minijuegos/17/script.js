document.addEventListener('DOMContentLoaded', () => {
    // Current game state
    let state = {
        currentPhaseId: 'intro',
        phasesCompleted: 0
    };

    const bgImages = {
        'beach1': 'url("https://images.unsplash.com/photo-1473448912268-2022ce9509d8?q=80&w=2000")',
        'beach2': 'url("https://images.unsplash.com/photo-1518414592398-751bd7df83c4?q=80&w=2000")',
        'sand_write': 'url("https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=2000")',
        'sand_mess': 'url("https://images.unsplash.com/photo-1495954484750-af469f2f9be5?q=80&w=2000")',
        'bar_warm': 'url("https://images.unsplash.com/photo-1519999482648-25049ddd37b1?q=80&w=2000")',
        'bar_cold': 'url("https://images.unsplash.com/photo-1436018626274-89acd1d6ec9d?q=80&w=2000")',
        'rest_table': 'url("https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=2000")',
        'rest_awkward': 'url("https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=2000")',
        'storm_win': 'url("https://images.unsplash.com/photo-1518386129486-5d6dc1fc86a4?q=80&w=2000")',
        'storm_bed': 'url("https://images.unsplash.com/photo-1505693314120-0d443867891c?q=80&w=2000")',
        'darkhall_main': 'url("https://images.unsplash.com/photo-1620067644265-f67455d3f27f?q=80&w=2000")',
        'darkhall_lost': 'url("https://images.unsplash.com/photo-1505577058444-a3afe90eeaa1?q=80&w=2000")',
        'fire_close': 'url("https://images.unsplash.com/photo-1521223830154-1b12bba7f520?q=80&w=2000")',
        'fire_mad': 'url("https://images.unsplash.com/photo-1478144592103-25e218a04891?q=80&w=2000")',
        'fire_tea': 'url("https://images.unsplash.com/photo-1517256064527-09c73fc73e38?q=80&w=2000")',
        'fire_far': 'url("https://images.unsplash.com/photo-1501127122874-53fa3ea6cbcb?q=80&w=2000")',
        'fire_deep': 'url("https://images.unsplash.com/photo-1482869152345-0d226aae4b07?q=80&w=2000")',
        'fire_sleep': 'url("https://images.unsplash.com/photo-1543886566-6ee2fb95da78?q=80&w=2000")',
        'lobby_day': 'url("https://images.unsplash.com/photo-1566665797739-1674de7a421a?q=80&w=2000")',
        'lobby_taxi': 'url("https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?q=80&w=2000")'
    };

    function applyVFX(type) {
        const vfx = document.getElementById('vfx-layer');
        if (!vfx) return;
        
        transitionAudio(type);

        vfx.innerHTML = '';
        vfx.className = type ? `vfx-${type}` : '';

        if (type === 'rain') {
            for(let i=0; i<30; i++){
                let drop = document.createElement('div');
                drop.className = 'raindrop';
                drop.style.left = Math.random() * 100 + 'vw';
                drop.style.animationDuration = (0.4 + Math.random()*0.4) + 's';
                drop.style.animationDelay = Math.random() + 's';
                vfx.appendChild(drop);
            }
        } else if (type === 'embers') {
            for(let i=0; i<25; i++){
                let e = document.createElement('div');
                e.className = 'ember';
                e.style.left = Math.random() * 100 + 'vw';
                e.style.animationDuration = (3 + Math.random()*5) + 's';
                e.style.animationDelay = Math.random()*3 + 's';
                vfx.appendChild(e);
            }
        } else if (type === 'wind') {
            for(let i=0; i<15; i++){
                let w = document.createElement('div');
                w.className = 'wind-streak';
                w.style.top = Math.random() * 100 + 'vh';
                w.style.animationDuration = (0.8 + Math.random()*1.5) + 's';
                w.style.animationDelay = Math.random()*2 + 's';
                vfx.appendChild(w);
            }
        } else if (type === 'dust') {
            for(let i=0; i<40; i++){
                let d = document.createElement('div');
                d.className = 'dust-mote';
                d.style.left = Math.random() * 100 + 'vw';
                d.style.top = Math.random() * 100 + 'vh';
                d.style.animationDuration = (4 + Math.random()*6) + 's';
                d.style.animationDelay = Math.random()*5 + 's';
                vfx.appendChild(d);
            }
        }
    }

    const ambientSounds = {
        'wind': new Audio('https://actions.google.com/sounds/v1/weather/strong_wind.ogg'),
        'rain': new Audio('https://actions.google.com/sounds/v1/weather/thunderstorm.ogg'),
        'lightning': new Audio('https://actions.google.com/sounds/v1/weather/thunderstorm.ogg'),
        'embers': new Audio('https://actions.google.com/sounds/v1/foley/fire_crackling.ogg'),
        'dust': new Audio('https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg')
    };

    Object.values(ambientSounds).forEach(audio => {
        audio.loop = true;
        audio.volume = 0;
    });

    let currentAudio = null;

    function transitionAudio(type) {
        const newAudio = ambientSounds[type] || null;
        if (currentAudio === newAudio) return;
        
        if (currentAudio) {
            let fadeOutAudio = currentAudio;
            let fadeOutInterval = setInterval(() => {
                if (fadeOutAudio.volume > 0.05) {
                    fadeOutAudio.volume -= 0.05;
                } else {
                    fadeOutAudio.pause();
                    fadeOutAudio.volume = 0;
                    clearInterval(fadeOutInterval);
                }
            }, 100);
        }

        if (newAudio) {
            newAudio.volume = 0;
            let playPromise = newAudio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    let fadeInInterval = setInterval(() => {
                        if (newAudio.volume < 0.9) { 
                            newAudio.volume += 0.1;
                        } else {
                            newAudio.volume = 1.0;
                            clearInterval(fadeInInterval);
                        }
                    }, 100);
                }).catch(e => console.log("Autoplay interact blocked", e));
            }
        }
        
        currentAudio = newAudio;
    }

    function spawnMemory(text) {
        const memory = document.createElement('div');
        memory.className = 'memory-float';
        memory.innerHTML = `~ "${text}" ~`;
        
        const count = document.querySelectorAll('.memory-float').length;
        const isLeft = count % 2 === 0;
        
        let xCoord;
        if (window.innerWidth <= 600) {
            xCoord = isLeft ? (2 + Math.random() * 5) : (60 + Math.random() * 10);
        } else {
            xCoord = isLeft ? (3 + Math.random() * 12) : (70 + Math.random() * 10);
        }
        
        const yCoord = 15 + (count * 18) % 65 + Math.random() * 5; 
        
        memory.style.left = `${xCoord}vw`;
        memory.style.top = `${yCoord}vh`;
        
        document.body.appendChild(memory);
        
        setTimeout(() => {
            memory.style.opacity = 1;
            memory.style.transform = `scale(1) rotate(${Math.random() * 10 - 5}deg)`;
        }, 100);
    }

    const story = {
        'intro': {
            title: 'Fase 1: El Refugio Frío', bg: 'beach1', vfx: 'wind',
            text: 'Llegas a la playa intentando desconectar, pero hace un frío glacial. A lo lejos ves a otra persona temblando, aparentemente en la misma situación que tú. Ninguno domina este clima.',
            choices: [
                { text: 'Ignorarlo y dibujar un gran sol en la arena para motivarte.', next: 'phase2', isCorrect: true },
                { text: 'Acercarte a ofrecerle tu bufanda extra por pura empatía.', next: 'fake1', isCorrect: false }
            ]
        },
        'fake1': {
            title: 'Fase 2: Un Gesto Incomprendido', bg: 'beach2', vfx: 'wind',
            text: 'Se sorprende bastante y, por puro orgullo, rechaza tu bufanda diciendo que "está disfrutando de la brisa" (mientras castañetea los dientes). La situación es muy incómoda.',
            choices: [
                { text: 'Insistir, dejándole la bufanda en el suelo antes de marcharte.', next: 'lose_crazy', isCorrect: false },
                { text: 'Pedirle perdón por la intromisión y marcharte rápidamente.', next: 'lose_awkward', isCorrect: false }
            ]
        },
        'phase2': {
            title: 'Fase 2: La Respuesta en la Arena', bg: 'sand_write', vfx: 'wind',
            text: 'Al día siguiente, tu sol gigante tiene unas nubes gruñonas dibujadas encima y un mensaje escrito en mayúsculas: "OJALÁ FUNCIONARA ASÍ".',
            choices: [
                { text: 'Escribir al lado: "La intención es lo que cuenta".', next: 'phase3', isCorrect: true },
                { text: 'Borrar sus nubes. ¡Es tu dibujo, qué atrevimiento!', next: 'fake2', isCorrect: false }
            ]
        },
        'fake2': {
            title: 'Fase 3: Ofensa Territorial', bg: 'sand_mess', vfx: 'wind',
            text: 'Borras las nubes. Al rato, regresas y ves que alguien ha escrito "VAYA, TENEMOS MAL PERDER" ocupando toda la orilla.',
            choices: [
                { text: 'Hacer guardia para pillar al "gracioso".', next: 'lose_cold', isCorrect: false },
                { text: 'Dejar una nota pasivo-agresiva exigiéndole respeto.', next: 'lose_mad', isCorrect: false }
            ]
        },
        'phase3': {
            title: 'Fase 3: El Espacio Compartido', bg: 'bar_warm', vfx: 'dust',
            text: 'Por la tarde, te refugias en el bar del hotel. El misterioso huésped de la playa ya está allí, absorto en su portátil, ocupando el mejor sillón.',
            choices: [
                { text: 'Acercarte y preguntarle amablemente si puedes compartir el espacio.', next: 'fake3', isCorrect: false },
                { text: 'Ignorarlo, coger un libro de la estantería y leer en un rincón lejano.', next: 'phase4', isCorrect: true }
            ]
        },
        'fake3': {
            title: 'Fase 4: Burbuja Rota', bg: 'bar_cold', vfx: 'dust',
            text: 'Él cierra el portátil de golpe, suspira y dice que "supone que no le queda otra". La tensión corta el ambiente.',
            choices: [
                { text: 'Intentar romper el hielo preguntándole de qué huye.', next: 'lose_personal', isCorrect: false },
                { text: 'Permanecer en absoluto silencio para no molestar.', next: 'lose_silence', isCorrect: false }
            ]
        },
        'phase4': {
            title: 'Fase 4: La Incómoda Cena', bg: 'rest_table', vfx: 'dust',
            text: 'Llega la hora de cenar. Sois los únicos huéspedes. El camarero se acerca y sugiere juntaros en una mesa más grande para "ahorrar calefacción" en el salón.',
            choices: [
                { text: 'Aceptar sentaros juntos. Al fin y al cabo, estáis solos.', next: 'fake4', isCorrect: false },
                { text: 'Mirarle de reojo y pedir educadamente que te lleven la cena a la habitación para evitar la presión.', next: 'phase5', isCorrect: true }
            ]
        },
        'fake4': {
            title: 'Fase 5: Cena de Compromiso', bg: 'rest_awkward', vfx: 'dust',
            text: 'Aceptáis compartir mesa. Es una cena forzada llena de silencios donde el sonido de los cubiertos se hace insoportablemente ruidoso.',
            choices: [
                { text: 'Preguntarle a qué se dedica para llenar el silencio.', next: 'lose_boring_talk', isCorrect: false },
                { text: 'Disculparte, fingir un dolor de cabeza e irte sin cenar.', next: 'lose_awkward', isCorrect: false }
            ]
        },
        'phase5': {
            title: 'Fase 5: La Tormenta', bg: 'storm_win', vfx: 'rain',
            text: 'Estás cenando en tu cuarto cuando una tormenta bestial azota la costa. De golpe, un trueno ensordecedor corta la electricidad en todo el hotel. Todo se apaga.',
            choices: [
                { text: 'Quedarte bajo las sábanas temblando hasta que alguien te rescate.', next: 'fake5', isCorrect: false },
                { text: 'Salir al pasillo con la tenue luz del móvil para buscar al personal.', next: 'phase6', isCorrect: true }
            ]
        },
        'fake5': {
            title: 'Fase 6: Oscuridad Total', bg: 'storm_bed', vfx: 'rain',
            text: 'Pasan las horas. Tienes tanto frío que decides meterte en la cama vestida, esperando a que vuelva la luz.',
            choices: [
                { text: 'Intentar dormir para olvidar el frío.', next: 'lose_sleep', isCorrect: false },
                { text: 'Llamar a recepción, pero el teléfono fijo del hotel está muerto.', next: 'lose_scared', isCorrect: false }
            ]
        },
        'phase6': {
            title: 'Fase 6: Alianza a Oscuras', bg: 'darkhall_main', vfx: 'lightning',
            text: 'Sales al pasillo iluminando débilmente el suelo. Te chocas casi literalmente con él. Ninguno tiene cobertura y el personal, misteriosamente, no responde.',
            choices: [
                { text: 'Decirle que él busque por un lado y tú por otro para abarcar terreno.', next: 'fake6', isCorrect: false },
                { text: 'Proponer una tregua temporal para buscar velas y leña juntos.', next: 'phase7', isCorrect: true }
            ]
        },
        'fake6': {
            title: 'Fase 7: Perdidos', bg: 'darkhall_lost', vfx: 'lightning',
            text: 'Os separáis. El hotel a oscuras parece un laberinto. Escuchas crujidos por todas partes y tu imaginación te juega malas pasadas.',
            choices: [
                { text: 'Correr de vuelta a tu cuarto y encerrarte con pestillo.', next: 'lose_scared', isCorrect: false },
                { text: 'Gritar su nombre para que te encuentre porque tienes miedo.', next: 'lose_pride', isCorrect: false }
            ]
        },
        'phase7': {
            title: 'Fase 7: La Revelación', bg: 'fire_close', vfx: 'embers',
            text: 'Llegáis al salón principal. Mientras él se agacha con una vela para encender la chimenea, la luz ilumina sus zapatos: están manchados de arena volcánica húmeda. Es él.',
            choices: [
                { text: 'Soltar la bomba: "Así que eres tú el pesado de la arena".', next: 'fake7', isCorrect: false },
                { text: 'Sonreír para ti misma y no decir nada aún, disfrutando del secreto.', next: 'phase8', isCorrect: true }
            ]
        },
        'fake7': {
            title: 'Fase 8: Defensa Rota', bg: 'fire_mad', vfx: 'embers',
            text: 'Se tensa inmediatamente. Te acusa de invadir su privacidad al fijarte en sus zapatos. El mágico ambiente de supervivencia se esfuma.',
            choices: [
                { text: 'Defenderte diciendo que no es para tanto.', next: 'lose_mad', isCorrect: false },
                { text: 'Dejarle la vela y marcharte ofendida.', next: 'lose_friend', isCorrect: false }
            ]
        },
        'phase8': {
            title: 'Fase 8: Rompiendo el Hielo', bg: 'fire_tea', vfx: 'embers',
            text: 'El fuego empieza a rugir. Os sentáis frente a frente. Es la primera vez que os miráis a la cara más de tres segundos iluminados por el calor de la lumbre.',
            choices: [
                { text: 'Ofrecerle de tu termo de té sin decir una palabra, como ofrenda de paz.', next: 'phase9', isCorrect: true },
                { text: 'Empezar a interrogarle sobre qué hace un martes de invierno en este lugar.', next: 'fake8', isCorrect: false }
            ]
        },
        'fake8': {
            title: 'Fase 9: Demasiado Pronto', bg: 'fire_far', vfx: 'embers',
            text: 'Te clava una mirada fría. Toma aire y te dice secamente: "Hacer exactamente lo mismo que tú: huir". Se levanta y te deja sola con el fuego.',
            choices: [
                { text: 'Lanzarle un cojín a la espalda de rabia.', next: 'lose_mad', isCorrect: false },
                { text: 'Quedarte llorando frente a la chimenea sintiéndote miserable.', next: 'lose_sad', isCorrect: false }
            ]
        },
        'phase9': {
            title: 'Fase 9: La Noche en Vela', bg: 'fire_deep', vfx: 'embers',
            text: 'Un sorbo de té basta. La barrera cae por completo y descubrís que ambos estáis huyendo de una vida que se os ha ido de las manos.',
            choices: [
                { text: 'Mantener una fachada inquebrantable de mujer exitosa que solo buscaba "desconectar".', next: 'fake9', isCorrect: false },
                { text: 'Admitir que dibujar el sol en la arena fue un intento desesperado de animarte.', next: 'phase10', isCorrect: true }
            ]
        },
        'fake9': {
            title: 'Fase 10: La Mentira', bg: 'fire_sleep', vfx: 'embers',
            text: 'Él detecta inmediatamente que llevas una máscara y que te niegas a ser vulnerable. Termina su té, asiente con cortesía y se excusa para irse a dormir.',
            choices: [
                { text: 'Darle las buenas noches, sintiéndote vacía.', next: 'lose_friend', isCorrect: false },
                { text: 'Recoger sus cosas pero no intentar detenerle.', next: 'lose_sad', isCorrect: false }
            ]
        },
        'phase10': {
            title: 'Fase 10: Fin de las Vacaciones', bg: 'lobby_day', vfx: 'dust',
            text: 'Amanece. La luz vuelve. Tus vacaciones terminan. Él está en recepción devolviendo su llave, vestido de nuevo de manera impecable. El caótico mundo os espera.',
            choices: [
                { text: 'Darle un abrazo amistoso, darle las gracias por la charla y desearle suerte.', next: 'fake10', isCorrect: false },
                { text: 'Darle una nota con tu número y decirle: "Para cuando eches de menos jugar en la arena".', next: 'win', isCorrect: true }
            ]
        },
        'fake10': {
            title: 'El Adiós Definitivo', bg: 'lobby_taxi', vfx: 'dust',
            text: 'Te devuelve el abrazo. Es cálido, pero la formalidad del momento crea un muro infranqueable. Ninguno da el paso valiente de abrirse al 100%.',
            choices: [
                { text: 'Subirte a tu taxi y mirar hacia atrás con amargura.', next: 'lose_coward', isCorrect: false },
                { text: 'Borrar esa noche de tu mente y volver a tu estresante vida real.', next: 'lose_routine', isCorrect: false }
            ]
        }
    };

    const defeatMessages = {
        'lose_crazy': 'Se asustó por tu insistencia. Pasaste el resto del viaje esquivándolo.',
        'lose_awkward': 'La incomodidad fue tanta que no volviste a bajar a la playa por las mañanas.',
        'lose_cold': 'Te resfriaste terriblemente por hacer guardia en el frío y te quedaste en cama.',
        'lose_mad': 'Guerra de egos. Se enfadó él también y la chispa se transformó en resentimiento.',
        'lose_personal': 'Creyó que eras una cotilla y se encerró en su habitación para siempre.',
        'lose_silence': 'Fue un silencio tan tenso que acabaste yéndote del bar con dolor de cabeza.',
        'lose_offend': 'Su orgullo estaba herido. Te soltó un corte y arruinó la despedida.',
        'lose_boring_talk': 'Tuvisteis la conversación más aburrida del mundo y todo el misterio murió.',
        'lose_friend': 'Una despedida tan normal hizo que jamás volvieras a saber de él. Oportunidad perdida.',
        'lose_routine': 'Volviste a tu destructiva rutina y nunca te atreviste a conocerle.',
        'lose_sleep': 'El frío te congeló los huesos y la oportunidad de conectar se desvaneció en el sueño.',
        'lose_scared': 'El miedo a la oscuridad te paralizó, distanciándote de lo que pudo ser.',
        'lose_pride': 'Heristeis mutuamente vuestros orgullos frágiles en los pasillos a oscuras.',
        'lose_sad': 'La soledad de esa chimenea fue el eco de tu vuelta irreversible a la ciudad.',
        'lose_coward': 'Por no arriesgarte a dar el paso, el "y si..." te persiguió por mucho tiempo.'
    };

    // DOM Elements
    const startOverlay = document.getElementById('start-overlay');
    const btnStart = document.getElementById('btn-start');
    const storyBoard = document.getElementById('story-board');
    const phaseTitle = document.getElementById('phase-title');
    const storyText = document.getElementById('story-text');
    const pathsContainer = document.getElementById('paths-container');
    const victoryModal = document.getElementById('victory-modal');
    const gameOverModal = document.getElementById('game-over-modal');
    const defeatText = document.getElementById('defeat-text');
    const btnRetry = document.getElementById('btn-retry');

    // Init the shared game utility to unlock the gift at the end
    let miniGameId = 16; 
    let physicalGiftNum = 9;

    if (typeof giftsData !== 'undefined') {
        const gameData = giftsData.find(g => g.physicalGiftNumber === 9);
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

    // Start Button
    btnStart.addEventListener('click', () => {
        startOverlay.classList.add('hidden');
        
        // Unlock audio context on first interaction
        Object.values(ambientSounds).forEach(audio => {
            audio.play().then(() => audio.pause()).catch(() => {});
        });

        setTimeout(() => {
            startOverlay.style.display = 'none';
            startGame();
        }, 300);
    });

    btnRetry.addEventListener('click', () => {
        gameOverModal.classList.add('fade-out');
        setTimeout(() => {
            gameOverModal.style.display = 'none';
            startGame();
        }, 300);
    });

    function startGame() {
        state.currentPhaseId = 'intro';
        state.phasesCompleted = 0;
        storyBoard.classList.remove('visible'); 
        
        // Init background
        const bgArea = document.getElementById('dynamic-bg');
        if (bgArea && story['intro'].bg) {
            bgArea.style.backgroundImage = bgImages[story['intro'].bg];
        }
        applyVFX(story['intro'].vfx);

        setTimeout(() => {
            renderPhase();
        }, 100);
    }

    function renderPhase() {
        const phase = story[state.currentPhaseId];
        
        // Dynamic background transition & VFX
        const bgArea = document.getElementById('dynamic-bg');
        if (bgArea && phase.bg && bgImages[phase.bg]) {
            bgArea.style.backgroundImage = bgImages[phase.bg];
        }
        applyVFX(phase.vfx);

        // Add fade-out effect
        storyText.style.opacity = 0;
        pathsContainer.style.opacity = 0;
        
        setTimeout(() => {
            phaseTitle.textContent = phase.title;
            storyText.textContent = phase.text;
            
            // Clear choices
            pathsContainer.innerHTML = '';
            
            // Render new choices randomly
            const shuffledChoices = [...phase.choices].sort(() => Math.random() - 0.5);
            
            shuffledChoices.forEach((choice, index) => {
                const pathOpt = document.createElement('div');
                pathOpt.className = 'path-option';
                
                // Door structure without icon, just elegant
                const doorStruct = document.createElement('div');
                doorStruct.className = 'door-structure';
                doorStruct.innerHTML = `
                    <div class="d-frame">
                        <div class="d-light"></div>
                        <div class="d-panel"></div>
                    </div>
                `;
                
                // Text box
                const textBox = document.createElement('div');
                textBox.className = 'path-text-box';
                textBox.textContent = choice.text;
                
                pathOpt.appendChild(doorStruct);
                pathOpt.appendChild(textBox);
                
                let isClicked = false;
                pathOpt.addEventListener('click', () => {
                    if (isClicked) return;
                    isClicked = true;
                    
                    pathOpt.classList.add('selected');
                    Array.from(pathsContainer.children).forEach(sibling => {
                        if (sibling !== pathOpt) sibling.style.opacity = 0.3;
                    });
                    
                    setTimeout(() => handleChoice(choice), 600); 
                });
                
                pathsContainer.appendChild(pathOpt);
            });
            
            // Fade-in
            storyBoard.classList.add('visible');
            storyText.style.opacity = 1;
            pathsContainer.style.opacity = 1;
            pathsContainer.style.transition = 'opacity 0.4s ease';
        }, 300);
    }

    function handleChoice(choice) {
        if (choice.isCorrect) {
            state.phasesCompleted++;
        }
        
        // Spawn the visual memory of this choice in the background
        spawnMemory(choice.text);

        if (choice.next === 'win') {
            winGame();
        } else if (choice.next.startsWith('lose_')) {
            loseGame(defeatMessages[choice.next]);
        } else {
            state.currentPhaseId = choice.next;
            // Smoothly remove visible class to animate out before next render
            storyBoard.classList.remove('visible');
            setTimeout(renderPhase, 400);
        }
    }

    function winGame() {
        transitionAudio(null);
        if (typeof triggerVictory === 'function') {
            triggerVictory(miniGameId, physicalGiftNum, '¡Has completado la historia correctamente!');
        } else {
            confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
            setTimeout(() => {
                victoryModal.style.display = 'flex';
                void victoryModal.offsetWidth;
                victoryModal.classList.remove('fade-out');
            }, 500);
        }
    }

    function loseGame(message) {
        transitionAudio(null);
        defeatText.textContent = message;
        if (typeof triggerDefeat === 'function') {
            triggerDefeat();
        } else {
            gameOverModal.style.display = 'flex';
            void gameOverModal.offsetWidth;
            gameOverModal.classList.remove('fade-out');
        }
    }
});
