document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('login-form');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('error-message');

    // Múltiples contraseñas válidas por si acaso
    const validPasswords = ['2603', 'adriana23', 'Adriana23', '26032001', '26032024']; // Puedes cambiar esto

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const inPass = passwordInput.value.trim();
        
        if (validPasswords.includes(inPass)) {
            // Animación de salida
            const panel = document.querySelector('.glass-panel');
            panel.style.animation = 'slideUp 0.5s reverse forwards';
            
            // Guardar sesión en LocalStorage
            localStorage.setItem('cumple_adriana_auth', 'true');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 500);
        } else {
            // Mostrar error con animación
            errorMessage.classList.remove('hidden');
            passwordInput.style.borderColor = '#ef4444';
            
            // Shake effect
            const panel = document.querySelector('.glass-panel');
            panel.style.transform = 'translate(-5px, 0)';
            setTimeout(() => panel.style.transform = 'translate(5px, 0)', 50);
            setTimeout(() => panel.style.transform = 'translate(-5px, 0)', 100);
            setTimeout(() => panel.style.transform = 'translate(5px, 0)', 150);
            setTimeout(() => panel.style.transform = 'translate(0, 0)', 200);
            
            setTimeout(() => {
                errorMessage.classList.add('hidden');
                passwordInput.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            }, 3000);
        }
    });

    // Redirigir si ya está logueado
    if (localStorage.getItem('cumple_adriana_auth') === 'true') {
        window.location.href = 'dashboard.html';
    }
});
