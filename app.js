// Configuración de la API
const API_URL = 'http://localhost:3000/api';

// Variables globales
let currentUserEmail = '';
let authToken = null;

// ==================== UTILIDADES ====================

function showAlert(containerId, message, type) {
    const container = document.getElementById(containerId);
    const alertClass = `alert-${type}`;
    container.innerHTML = `<div class="alert ${alertClass}">${message}</div>`;
    
    setTimeout(() => {
        if (container.innerHTML.includes(message)) {
            container.innerHTML = '';
        }
    }, 5000);
}

function setLoading(buttonId, isLoading, originalText = '') {
    const button = document.getElementById(buttonId);
    if (isLoading) {
        button.disabled = true;
        button.dataset.originalText = button.innerHTML;
        button.innerHTML = '<span class="loading-spinner"></span> Procesando...';
    } else {
        button.disabled = false;
        button.innerHTML = button.dataset.originalText || originalText;
    }
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    input.type = input.type === 'password' ? 'text' : 'password';
}

async function makeRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (authToken) {
        options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        const result = await response.json();
        
        if (!response.ok && response.status === 403) {
            // Token expirado o inválido
            logout();
            throw new Error('Sesión expirada. Por favor, inicie sesión nuevamente.');
        }
        
        return result;
    } catch (error) {
        console.error('Error en la petición:', error);
        throw error;
    }
}

// ==================== NAVEGACIÓN ENTRE FORMULARIOS ====================

function openRegister() {
    document.getElementById('registerContainer').classList.add('active');
    document.getElementById('registerForm').reset();
    document.getElementById('registerAlert').innerHTML = '';
}

function closeRegister() {
    document.getElementById('registerContainer').classList.remove('active');
}

function openLogin() {
    document.getElementById('loginContainer').classList.add('active');
    document.getElementById('loginForm').reset();
    document.getElementById('loginAlert').innerHTML = '';
}

function closeLogin() {
    document.getElementById('loginContainer').classList.remove('active');
}

function openOTP() {
    document.getElementById('otpContainer').classList.add('active');
    document.getElementById('otpForm').reset();
    document.getElementById('otpAlert').innerHTML = '';
}

function closeOTP() {
    document.getElementById('otpContainer').classList.remove('active');
}

function openForgot() {
    document.getElementById('forgotContainer').classList.add('active');
    document.getElementById('forgotForm').reset();
    document.getElementById('forgotAlert').innerHTML = '';
}

function closeForgot() {
    document.getElementById('forgotContainer').classList.remove('active');
}

function openReset() {
    document.getElementById('resetContainer').classList.add('active');
    document.getElementById('resetForm').reset();
    document.getElementById('resetAlert').innerHTML = '';
}

function closeReset() {
    document.getElementById('resetContainer').classList.remove('active');
}

function switchToLogin() {
    closeRegister();
    closeForgot();
    openLogin();
}

function switchToRegister() {
    closeLogin();
    openRegister();
}

function switchToForgotPassword() {
    closeLogin();
    openForgot();
}

// ==================== REGISTRO ====================

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nombre = document.getElementById('reg-nombre').value.trim();
    const apellido = document.getElementById('reg-apellido').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;

    // Validaciones frontend
    if (!nombre || !apellido || !email || !password) {
        showAlert('registerAlert', 'Todos los campos son requeridos', 'error');
        return;
    }

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showAlert('registerAlert', 'Email inválido', 'error');
        return;
    }

    // Validar contraseña
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
        showAlert('registerAlert', 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número', 'error');
        return;
    }

    setLoading('registerBtn', true);

    try {
        const result = await makeRequest('/auth/register', 'POST', {
            nombre,
            apellido,
            email,
            password
        });

        if (result.success) {
            currentUserEmail = email;
            showAlert('registerAlert', '✓ ' + result.message, 'success');
            
            setTimeout(() => {
                closeRegister();
                openOTP();
            }, 1500);
        } else {
            showAlert('registerAlert', '✗ ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('registerAlert', '✗ Error al procesar el registro. Intente nuevamente.', 'error');
    } finally {
        setLoading('registerBtn', false);
    }
});

// ==================== VERIFICAR OTP ====================

document.getElementById('otpForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const code = document.getElementById('otp-code').value.trim();

    if (code.length !== 6) {
        showAlert('otpAlert', 'El código debe tener 6 dígitos', 'error');
        return;
    }

    setLoading('otpBtn', true);

    try {
        const result = await makeRequest('/auth/verify-otp', 'POST', {
            email: currentUserEmail,
            code
        });

        if (result.success) {
            showAlert('otpAlert', '✓ ' + result.message, 'success');
            
            setTimeout(() => {
                closeOTP();
                openLogin();
                showAlert('loginAlert', 'Email verificado. Ya puede iniciar sesión.', 'success');
            }, 1500);
        } else {
            showAlert('otpAlert', '✗ ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('otpAlert', '✗ Error al verificar el código. Intente nuevamente.', 'error');
    } finally {
        setLoading('otpBtn', false);
    }
});

// ==================== REENVIAR OTP ====================

async function resendOTP() {
    if (!currentUserEmail) {
        showAlert('otpAlert', 'Error: No hay email registrado', 'error');
        return;
    }

    try {
        const result = await makeRequest('/auth/resend-otp', 'POST', {
            email: currentUserEmail
        });

        if (result.success) {
            showAlert('otpAlert', '✓ ' + result.message, 'success');
        } else {
            showAlert('otpAlert', '✗ ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('otpAlert', '✗ Error al reenviar el código. Intente nuevamente.', 'error');
    }
}

// ==================== INICIAR SESIÓN ====================

document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        showAlert('loginAlert', 'Email y contraseña son requeridos', 'error');
        return;
    }

    setLoading('loginBtn', true);

    try {
        const result = await makeRequest('/auth/login', 'POST', {
            email,
            password
        });

        if (result.success) {
            // Guardar token y datos del usuario
            authToken = result.token;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('userData', JSON.stringify(result.user));

            showAlert('loginAlert', '✓ ' + result.message, 'success');
            
            setTimeout(() => {
                closeLogin();
                showDashboard(result.user);
            }, 1000);
        } else {
            if (result.needsVerification) {
                currentUserEmail = email;
                showAlert('loginAlert', '✗ ' + result.message, 'error');
                setTimeout(() => {
                    closeLogin();
                    openOTP();
                }, 2000);
            } else {
                showAlert('loginAlert', '✗ ' + result.message, 'error');
            }
        }
    } catch (error) {
        showAlert('loginAlert', '✗ Error al iniciar sesión. Intente nuevamente.', 'error');
    } finally {
        setLoading('loginBtn', false);
    }
});

// ==================== OLVIDÓ CONTRASEÑA ====================

document.getElementById('forgotForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('forgot-email').value.trim().toLowerCase();

    if (!email) {
        showAlert('forgotAlert', 'Email es requerido', 'error');
        return;
    }

    setLoading('forgotBtn', true);

    try {
        const result = await makeRequest('/auth/forgot-password', 'POST', {
            email
        });

        if (result.success) {
            currentUserEmail = email;
            showAlert('forgotAlert', '✓ ' + result.message, 'success');
            
            setTimeout(() => {
                closeForgot();
                openReset();
            }, 2000);
        } else {
            showAlert('forgotAlert', '✗ ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('forgotAlert', '✗ Error al procesar la solicitud. Intente nuevamente.', 'error');
    } finally {
        setLoading('forgotBtn', false);
    }
});

// ==================== RESTABLECER CONTRASEÑA ====================

document.getElementById('resetForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const code = document.getElementById('reset-code').value.trim();
    const newPassword = document.getElementById('reset-password').value;

    if (code.length !== 6) {
        showAlert('resetAlert', 'El código debe tener 6 dígitos', 'error');
        return;
    }

    // Validar contraseña
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
        showAlert('resetAlert', 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número', 'error');
        return;
    }

    setLoading('resetBtn', true);

    try {
        const result = await makeRequest('/auth/reset-password', 'POST', {
            email: currentUserEmail,
            code,
            newPassword
        });

        if (result.success) {
            showAlert('resetAlert', '✓ ' + result.message, 'success');
            
            setTimeout(() => {
                closeReset();
                openLogin();
                showAlert('loginAlert', 'Contraseña restablecida. Ya puede iniciar sesión.', 'success');
            }, 2000);
        } else {
            showAlert('resetAlert', '✗ ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('resetAlert', '✗ Error al restablecer la contraseña. Intente nuevamente.', 'error');
    } finally {
        setLoading('resetBtn', false);
    }
});

// ==================== DASHBOARD ====================

function showDashboard(user) {
    // Ocultar hero
    document.getElementById('heroSection').style.display = 'none';
    
    // Mostrar dashboard
    document.getElementById('dashboardSection').classList.add('active');
    
    // Actualizar navegación
    document.getElementById('navLinks').style.display = 'none';
    document.getElementById('navLinksAuth').style.display = 'flex';
    
    // Actualizar información del usuario
    document.getElementById('welcomeName').textContent = `Bienvenido, ${user.nombre} ${user.apellido}`;
    document.getElementById('welcomeEmail').textContent = user.email;
    document.getElementById('userEmail').textContent = user.email;
}

function hideDashboard() {
    // Mostrar hero
    document.getElementById('heroSection').style.display = 'flex';
    
    // Ocultar dashboard
    document.getElementById('dashboardSection').classList.remove('active');
    
    // Actualizar navegación
    document.getElementById('navLinks').style.display = 'flex';
    document.getElementById('navLinksAuth').style.display = 'none';
}

// ==================== CERRAR SESIÓN ====================

async function logout() {
    if (authToken) {
        try {
            await makeRequest('/auth/logout', 'POST');
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
        }
    }

    // Limpiar datos locales
    authToken = null;
    currentUserEmail = '';
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');

    // Volver al estado inicial
    hideDashboard();
}

// ==================== VERIFICAR SESIÓN AL CARGAR ====================

async function checkSession() {
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('userData');

    if (savedToken && savedUser) {
        authToken = savedToken;
        
        try {
            // Verificar que el token sigue siendo válido
            const result = await makeRequest('/auth/verify-token', 'GET');
            
            if (result.success) {
                const user = JSON.parse(savedUser);
                showDashboard(user);
            } else {
                logout();
            }
        } catch (error) {
            logout();
        }
    }
}

// ==================== AUTO-FORMAT OTP INPUTS ====================

document.getElementById('otp-code').addEventListener('input', function(e) {
    this.value = this.value.replace(/[^0-9]/g, '');
});

document.getElementById('reset-code').addEventListener('input', function(e) {
    this.value = this.value.replace(/[^0-9]/g, '');
});

// ==================== EVENT LISTENERS ====================

document.getElementById('btnLogin').addEventListener('click', (e) => {
    e.preventDefault();
    openLogin();
});

document.getElementById('btnRegister').addEventListener('click', (e) => {
    e.preventDefault();
    openRegister();
});

document.getElementById('btnLogout').addEventListener('click', logout);

// Cerrar modales al hacer clic fuera
window.addEventListener('click', (e) => {
    if (e.target.classList.contains('auth-container')) {
        e.target.classList.remove('active');
    }
});

// ==================== INICIALIZACIÓN ====================

// Verificar sesión al cargar la página
checkSession();

console.log('🎓 Sistema de Autenticación Cargado');
console.log('API URL:', API_URL);
