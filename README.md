# 🎓 Sistema Completo de Autenticación - Colegio San Francisco

## 📋 Descripción

Sistema profesional y seguro de autenticación con backend real, base de datos SQLite, envío de OTP por email, y gestión completa de usuarios. Incluye registro, verificación por email, inicio de sesión, recuperación de contraseña, y panel de usuario con galería de imágenes.

## ✨ Características Principales

### 🔐 Seguridad
- **Encriptación BCrypt**: Contraseñas hasheadas con 12 rounds
- **JWT Tokens**: Autenticación segura con tokens
- **Rate Limiting**: Protección contra ataques de fuerza bruta
- **Helmet.js**: Headers de seguridad HTTP
- **Validación de Inputs**: Sanitización y validación en frontend y backend
- **Bloqueo de Cuentas**: Bloqueo automático después de 5 intentos fallidos
- **Sesiones Seguras**: Gestión de sesiones con expiración

### 📧 Sistema de Email (EmailJS)
- **OTP de Verificación**: Código de 6 dígitos al registrarse
- **OTP de Recuperación**: Código para restablecer contraseña
- **Confirmaciones**: Emails automáticos de cambios importantes
- **Rate Limiting**: Control de envío para evitar spam

### 👤 Gestión de Usuarios
- **Registro Completo**: Nombre, apellido, email, contraseña
- **Verificación de Email**: Obligatoria antes de iniciar sesión
- **Inicio de Sesión**: Con email y contraseña
- **Recuperación de Contraseña**: Proceso completo con OTP
- **Perfil de Usuario**: Información personal protegida
- **Cierre de Sesión**: Seguro con invalidación de tokens

### 🖼️ Panel de Usuario
- **Dashboard Personalizado**: Saludo con nombre del usuario
- **Galería de Imágenes**: 10 imágenes del colegio
- **Interfaz Moderna**: Diseño profesional y responsive

## 🏗️ Arquitectura del Sistema

```
colegio-sistema/
├── backend/
│   ├── server.js           # Servidor Express principal
│   ├── database.js         # Configuración SQLite
│   ├── emailService.js     # Servicio de EmailJS
│   ├── authMiddleware.js   # Middleware de autenticación
│   ├── package.json        # Dependencias del backend
│   └── .env.example        # Variables de entorno
├── frontend/
│   ├── index.html          # Interfaz principal
│   └── app.js              # Lógica del frontend
└── database/
    └── colegio.db          # Base de datos (se crea automáticamente)
```

## 📊 Base de Datos

### Tablas

**users** - Usuarios registrados
- id, nombre, apellido, email, password_hash
- email_verified, created_at, updated_at, last_login
- login_attempts, locked_until

**otp_codes** - Códigos de verificación
- id, email, code, type (verification/password_reset)
- attempts, expires_at, used, created_at

**sessions** - Sesiones activas
- id, user_id, token, ip_address, user_agent
- expires_at, created_at

**reset_tokens** - Tokens de recuperación (opcional)
- id, user_id, token, expires_at, used, created_at

## 🚀 Instalación

### Prerrequisitos

- **Node.js** >= 16.0.0
- **npm** >= 8.0.0
- Cuenta de **EmailJS** (gratuita)

### Paso 1: Instalar Dependencias del Backend

```bash
cd backend
npm install
```

Esto instalará:
- express (servidor web)
- bcryptjs (encriptación)
- jsonwebtoken (JWT)
- sqlite3 (base de datos)
- helmet (seguridad)
- cors (políticas de origen cruzado)
- dotenv (variables de entorno)
- express-rate-limit (limitación de peticiones)
- express-validator (validación)
- node-fetch (peticiones HTTP)

### Paso 2: Configurar Variables de Entorno

Copia el archivo `.env.example` a `.env`:

```bash
cp .env.example .env
```

Edita el archivo `.env`:

```env
# Puerto del servidor
PORT=3000

# JWT Secret (Genera uno único)
JWT_SECRET=genera_un_secret_super_seguro_aqui

# EmailJS Credentials
EMAILJS_SERVICE_ID=service_c1ukejc
EMAILJS_TEMPLATE_OTP=Xkzl24h
EMAILJS_PUBLIC_KEY=0LzNNLTnd1bSZs3Un
EMAILJS_PRIVATE_KEY=tu_clave_privada_de_emailjs

# Configuración de OTP
OTP_EXPIRATION_MINUTES=10
MAX_OTP_ATTEMPTS=3

# Configuración de Seguridad
BCRYPT_ROUNDS=12
MAX_LOGIN_ATTEMPTS=5
LOCKOUT_TIME_MINUTES=15
```

### Paso 3: Generar JWT Secret Seguro

Ejecuta este comando para generar un secret aleatorio:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Copia el resultado y pégalo en `JWT_SECRET` en tu archivo `.env`.

### Paso 4: Configurar EmailJS

1. Ve a [EmailJS](https://www.emailjs.com/) y crea una cuenta gratuita
2. Crea un servicio de email (Gmail, Outlook, etc.)
3. Crea un template con ID `Xkzl24h` (o usa el que ya tienes)

**Template para OTP de Verificación:**

```
Asunto: Código de Verificación - Colegio San Francisco

Estimado/a {{to_name}},

Gracias por registrarse en el Portal Académico del Colegio San Francisco.

Su código de verificación es: {{otp_code}}

Este código es válido por {{expiration_minutes}} minutos.

Si usted no solicitó este código, por favor ignore este mensaje.

Atentamente,
Colegio San Francisco
```

**Variables del template:**
- `{{to_email}}` - Email del destinatario
- `{{to_name}}` - Nombre completo
- `{{otp_code}}` - Código OTP
- `{{expiration_minutes}}` - Minutos de validez
- `{{reset_code}}` - Código para reset (mismo template)

4. Obtén tu **Private Key** desde la configuración de EmailJS
5. Actualiza las credenciales en el archivo `.env`

### Paso 5: Iniciar el Backend

```bash
cd backend
npm start
```

Verás:
```
╔════════════════════════════════════════╗
║   🎓 Colegio Backend API               ║
║   Servidor corriendo en puerto 3000    ║
║   Entorno: production                  ║
╚════════════════════════════════════════╝
✓ Conectado a la base de datos SQLite
✓ Tabla users lista
✓ Tabla otp_codes lista
✓ Tabla reset_tokens lista
✓ Tabla sessions lista
```

### Paso 6: Iniciar el Frontend

Abre `frontend/index.html` en tu navegador web o usa un servidor local:

```bash
cd frontend

# Opción 1: Servidor Python
python -m http.server 5500

# Opción 2: Servidor Node.js (instalar primero: npm install -g http-server)
http-server -p 5500

# Opción 3: Live Server en VS Code
# Click derecho en index.html > Open with Live Server
```

El frontend estará disponible en: `http://localhost:5500`

## 🎯 Uso del Sistema

### 1️⃣ Registro de Usuario

1. Click en "Registrarse"
2. Completa el formulario:
   - Nombre
   - Apellido
   - Email
   - Contraseña (mínimo 8 caracteres, 1 mayúscula, 1 minúscula, 1 número)
3. Click en "Registrarse"
4. Recibirás un código OTP de 6 dígitos en tu email

### 2️⃣ Verificar Email

1. Revisa tu correo electrónico
2. Copia el código de 6 dígitos
3. Pégalo en el formulario de verificación
4. Click en "Verificar Código"
5. Tu email quedará verificado

### 3️⃣ Iniciar Sesión

1. Click en "Iniciar Sesión"
2. Ingresa tu email y contraseña
3. Click en "Iniciar Sesión"
4. Serás redirigido al dashboard con las imágenes del colegio

### 4️⃣ Recuperar Contraseña

1. En el login, click en "¿Olvidaste tu contraseña?"
2. Ingresa tu email
3. Recibirás un código OTP en tu correo
4. Ingresa el código y tu nueva contraseña
5. Click en "Restablecer Contraseña"
6. Inicia sesión con tu nueva contraseña

### 5️⃣ Cerrar Sesión

- Click en "Cerrar Sesión" en el dashboard
- O en la navegación superior

## 🔒 Características de Seguridad

### Contraseñas
- Hasheadas con BCrypt (12 rounds)
- Validación de fortaleza obligatoria
- Nunca se almacenan en texto plano

### Tokens JWT
- Expiración de 7 días
- Firmados con secret único
- Verificados en cada petición protegida

### Rate Limiting
- 100 requests/15min por IP en rutas generales
- 10 requests/15min por IP en rutas de autenticación
- Protección contra ataques de fuerza bruta

### Bloqueo de Cuentas
- Bloqueo automático después de 5 intentos fallidos
- Duración: 15 minutos
- Se resetea automáticamente

### Validación OTP
- Máximo 3 intentos por código
- Expiración de 10 minutos
- Códigos de un solo uso

### Headers de Seguridad
- Helmet.js configurado
- CORS restringido
- CSP (Content Security Policy)

## 📡 API Endpoints

### Autenticación

**POST /api/auth/register**
```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "email": "juan@example.com",
  "password": "Password123"
}
```

**POST /api/auth/verify-otp**
```json
{
  "email": "juan@example.com",
  "code": "123456"
}
```

**POST /api/auth/resend-otp**
```json
{
  "email": "juan@example.com"
}
```

**POST /api/auth/login**
```json
{
  "email": "juan@example.com",
  "password": "Password123"
}
```

**POST /api/auth/forgot-password**
```json
{
  "email": "juan@example.com"
}
```

**POST /api/auth/reset-password**
```json
{
  "email": "juan@example.com",
  "code": "123456",
  "newPassword": "NewPassword123"
}
```

**POST /api/auth/logout**
Headers: `Authorization: Bearer <token>`

**GET /api/auth/verify-token**
Headers: `Authorization: Bearer <token>`

### Usuario

**GET /api/user/profile**
Headers: `Authorization: Bearer <token>`

### Salud

**GET /api/health**
- Verifica que el servidor esté funcionando

## 🛠️ Desarrollo

### Modo Desarrollo

```bash
# Backend con auto-reload
cd backend
npm run dev

# Frontend
# Usa Live Server o cualquier servidor local
```

### Testing

```bash
# Prueba de salud del servidor
curl http://localhost:3000/api/health

# Registro
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Test","apellido":"User","email":"test@test.com","password":"Test1234"}'
```

## 📝 Logs y Debugging

El servidor muestra logs de:
- Conexiones a base de datos
- Errores de autenticación
- Envío de emails
- Rate limiting
- Errores generales

## 🔧 Personalización

### Cambiar Tiempo de Expiración de OTP

En `.env`:
```env
OTP_EXPIRATION_MINUTES=15  # Cambiar a 15 minutos
```

### Cambiar Intentos de Login

En `.env`:
```env
MAX_LOGIN_ATTEMPTS=3  # Reducir a 3 intentos
LOCKOUT_TIME_MINUTES=30  # Aumentar bloqueo a 30 min
```

### Agregar Imágenes Reales

En `frontend/index.html`, reemplaza los placeholders:

```html
<div class="gallery-item">
    <img src="img/edificio-principal.jpg" alt="Edificio Principal">
</div>
```

### Personalizar Colores

En `frontend/index.html`, modifica las variables CSS:

```css
:root {
    --primary: #0f172a;
    --accent: #f59e0b;
    /* Cambia estos valores */
}
```

## 🚀 Despliegue a Producción

### Backend (Heroku, Railway, Render, etc.)

1. Asegúrate de tener todas las variables de entorno configuradas
2. Cambia `NODE_ENV=production` en `.env`
3. Actualiza el `API_URL` en `frontend/app.js` con tu dominio

```javascript
const API_URL = 'https://tu-dominio.com/api';
```

### Frontend (Netlify, Vercel, GitHub Pages, etc.)

1. Actualiza `API_URL` en `app.js`
2. Actualiza CORS en `backend/server.js`:

```javascript
app.use(cors({
  origin: 'https://tu-frontend.com',
  credentials: true
}));
```

3. Sube los archivos del frontend

## 📦 Estructura de Archivos Completa

```
colegio-sistema/
├── backend/
│   ├── server.js              # 400+ líneas - Servidor principal
│   ├── database.js            # 150+ líneas - Gestión de BD
│   ├── emailService.js        # 120+ líneas - EmailJS
│   ├── authMiddleware.js      # 200+ líneas - Autenticación
│   ├── package.json           # Dependencias
│   ├── .env.example           # Ejemplo de configuración
│   └── .env                   # Tu configuración (NO subir a Git)
├── frontend/
│   ├── index.html             # 600+ líneas - UI completa
│   └── app.js                 # 500+ líneas - Lógica frontend
├── database/
│   └── colegio.db             # Base de datos SQLite
└── README.md                  # Esta documentación
```

## 🐛 Solución de Problemas

### Error: "Cannot connect to database"
- Verifica que el directorio `database/` existe
- Asegúrate de tener permisos de escritura

### Error: "EmailJS error"
- Verifica tus credenciales en `.env`
- Asegúrate de que el servicio de EmailJS esté activo
- Revisa que el template ID sea correcto

### Error: "CORS policy"
- Verifica que el `origin` en CORS coincida con tu frontend
- En desarrollo, usa `http://localhost:5500`

### Error: "Token inválido"
- El token puede haber expirado (7 días)
- Cierra sesión e inicia sesión nuevamente

### No llega el email
- Revisa la carpeta de spam
- Verifica las credenciales de EmailJS
- Asegúrate de que el template tenga todas las variables

## 📚 Tecnologías Utilizadas

### Backend
- **Node.js** - Runtime de JavaScript
- **Express** - Framework web
- **SQLite3** - Base de datos
- **BCryptJS** - Encriptación de contraseñas
- **JWT** - JSON Web Tokens
- **EmailJS** - Servicio de emails
- **Helmet** - Seguridad HTTP
- **CORS** - Control de acceso
- **Express Rate Limit** - Limitación de peticiones

### Frontend
- **HTML5** - Estructura
- **CSS3** - Estilos (Glassmorphism, Animaciones)
- **JavaScript (ES6+)** - Lógica
- **Fetch API** - Peticiones HTTP
- **LocalStorage** - Persistencia de sesión

## 📄 Licencia

Este proyecto es de uso educativo y puede ser modificado libremente.

## 🤝 Soporte

Para preguntas o problemas:
1. Revisa esta documentación
2. Verifica los logs del servidor
3. Abre un issue en GitHub

---

**Desarrollado con ❤️ para Colegio San Francisco**

Sistema profesional, seguro y listo para producción.
