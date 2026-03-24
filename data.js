// Datos de los 23 regalos
// Puedes editar 'hintBackground' con URLs a imágenes que sirvan de pista
// 'gameType' puede ser 'tic-tac-toe', 'memory', 'question', 'puzzle'
// 'physicalGiftNumber' es el número real del regalo que está en su cama

const giftsData = [
  { id: 1, title: "Hedwig", hintBackground: "https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&q=80&w=1920", gameType: "feathers", physicalGiftNumber: 14, url: "minijuegos/1/index.html", victoryMessage: "¡Has atrapado el mensaje nocturno!" },
  { id: 2, title: "Entrena Duro", hintBackground: "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=1920", gameType: "guitar-hero", physicalGiftNumber: 7, url: "minijuegos/5/index.html", victoryMessage: "¡Has completado tu rutina!" },
  { id: 3, title: "Opción 3", hintBackground: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 23 },
  { id: 4, title: "Opción 4", hintBackground: "https://images.unsplash.com/photo-1549488344-1f9b8d2bd1f3?auto=format&fit=crop&q=80&w=1920", gameType: "tic-tac-toe", physicalGiftNumber: 3 },
  { id: 5, title: "Seguridad VIP", hintBackground: "https://images.unsplash.com/photo-1597075687490-8f673c6c17f6?auto=format&fit=crop&q=80&w=1920", gameType: "security", physicalGiftNumber: 12, url: "minijuegos/12/index.html", victoryMessage: "¡Turno asegurado!" },
  { id: 6, title: "Opción 6", hintBackground: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 19 },
  { id: 7, title: "Opción 7", hintBackground: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&q=80&w=1920", gameType: "tic-tac-toe", physicalGiftNumber: 1 },
  { id: 8, title: "Opción 8", hintBackground: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&q=80&w=1920", gameType: "memory", physicalGiftNumber: 8 },
  { id: 9, title: "Opción 9", hintBackground: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 21 },
  { id: 10, title: "Opción 10", hintBackground: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&q=80&w=1920", gameType: "tic-tac-toe", physicalGiftNumber: 4 },
  { id: 11, title: "El Complemento Perfecto", hintBackground: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&q=80&w=1920", gameType: "matching", physicalGiftNumber: 16, url: "minijuegos/16/index.html", victoryMessage: "¡Pareja perfecta!" },
  { id: 12, title: "Opción 12", hintBackground: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 5 },
  { id: 13, title: "La Chispa", hintBackground: "https://images.unsplash.com/photo-1579895311905-f37021eebbef?auto=format&fit=crop&q=80&w=1920", gameType: "spark", physicalGiftNumber: 11, url: "minijuegos/3/index.html", victoryMessage: "¡Has encendido la chispa!" },
  { id: 14, title: "Opción 14", hintBackground: "https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&q=80&w=1920", gameType: "memory", physicalGiftNumber: 2 },
  { id: 15, title: "Ritual de Belleza", hintBackground: "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?auto=format&fit=crop&q=80&w=1920", gameType: "memory-masks", physicalGiftNumber: 22, url: "minijuegos/4/index.html", victoryMessage: "¡Has encontrado todos los secretos de belleza!" },
  { id: 16, title: "Un Retiro Inesperado", hintBackground: "https://images.unsplash.com/photo-1516483638261-f4085ee6b633?auto=format&fit=crop&q=80&w=1920", gameType: "text-adventure", physicalGiftNumber: 9, url: "minijuegos/17/index.html", victoryMessage: "¡Tu historia recién comienza!" },
  { id: 17, title: "Opción 17", hintBackground: "https://images.unsplash.com/photo-1524253482453-3fed8d2fe12b?auto=format&fit=crop&q=80&w=1920", gameType: "memory", physicalGiftNumber: 18 },
  { id: 18, title: "Opción 18", hintBackground: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 20 },
  { id: 19, title: "Opción 19", hintBackground: "https://images.unsplash.com/photo-1436891620584-47fd0e565afb?auto=format&fit=crop&q=80&w=1920", gameType: "tic-tac-toe", physicalGiftNumber: 13 },
  { id: 20, title: "Supervivencia Extrema", hintBackground: "https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&q=80&w=1920", gameType: "minesweeper", physicalGiftNumber: 6, url: "minijuegos/6/index.html", victoryMessage: "¡Gran incógnita revelada!" },
  { id: 21, title: "Opción 21", hintBackground: "https://images.unsplash.com/photo-1493770348161-369560ae357d?auto=format&fit=crop&q=80&w=1920", gameType: "question", physicalGiftNumber: 10 },
  { id: 22, title: "Gran Premio de Sainz de Baranda", hintBackground: "https://images.unsplash.com/photo-1541348263662-e068662d82af?auto=format&fit=crop&q=80&w=1920", gameType: "f1-race", physicalGiftNumber: 17, url: "minijuegos/15/index.html", victoryMessage: "¡Pit stop perfecto!" },
  { id: 23, title: "Opción 23", hintBackground: "https://images.unsplash.com/photo-1516483638261-f4085ee6b633?auto=format&fit=crop&q=80&w=1920", gameType: "memory", physicalGiftNumber: 15 }
];
