// Carta
const regalo = document.querySelector(".regalo");
const regalos = document.querySelector(".regalos");
// const modalCarta = document.getElementById("modalCarta");

regalo.addEventListener("click", () => {
  window.location.href = "login.html";
});

regalos.addEventListener("click", () => {
  window.location.href = "login.html";
});

// Todo Oscuro + Soplido + Canción
const overlay = document.querySelector(".overlay");
const soplido = document.getElementById("soplido");
const cancion = document.getElementById("cancion");
const llama = document.querySelector(".llama");
const blowPrompt = document.getElementById("blow-prompt");

setTimeout(() => {
  if (blowPrompt && !overlay.classList.contains("hidden")) {
    blowPrompt.classList.remove("hidden");
    blowPrompt.style.opacity = "1";
  }
}, 2000);

llama.addEventListener("click", () => {
  soplido.currentTime = 0;
  soplido.play();

  llama.style.animation = "apagar 0.5s forwards"; // forwards -> Ultimo frame (to)
  
  if (blowPrompt) {
    blowPrompt.style.opacity = "0";
  }

  setTimeout(() => {
    cancion.currentTime = 0;
    cancion.play();
    overlay.classList.add("hidden");
    
    // Mostrar el mensaje "Abreme!" 5 segundos después de que aparece la vista
    setTimeout(() => {
      const openMePrompt = document.getElementById("open-me-prompt");
      if (openMePrompt) {
        openMePrompt.classList.add("visible");
        openMePrompt.classList.remove("hidden");
      }
    }, 5000);
  }, 1000);
});
