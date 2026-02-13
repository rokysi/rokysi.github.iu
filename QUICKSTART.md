# 🚀 Guía de Inicio Rápido

## ⚡ Instalación en 5 Minutos

### 1. Instalar Dependencias

```bash
cd backend
npm install
```

### 2. Configurar Variables de Entorno

Copia `.env.example` a `.env`:

```bash
cp .env.example .env
```

Genera un JWT Secret:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Edita `backend/.env` y configura:

```env
JWT_SECRET=<pega_aqui_el_secret_generado>
EMAILJS_PRIVATE_KEY=<tu_clave_privada_de_emailjs>
```

### 3. Iniciar Backend

```bash
npm start
```

### 4. Abrir Frontend

Abre `frontend/index.html` en tu navegador o:

```bash
cd frontend
python -m http.server 5500
```

Visita: http://localhost:5500

## 🎯 Flujo de Uso

1. **Registro** → Email con OTP → **Verificación**
2. **Login** → Dashboard con imágenes
3. **Olvidé contraseña** → Email con OTP → Nueva contraseña

## 🔑 Credenciales de EmailJS

Ya configuradas en el proyecto:
- Service ID: `service_c1ukejc`
- Template ID: `Xkzl24h`
- Public Key: `0LzNNLTnd1bSZs3Un`

Solo necesitas agregar tu **Private Key** en el archivo `.env`

## 📧 Configurar Template en EmailJS

Crea un template con estas variables:

```
Asunto: Código de Verificación - Colegio San Francisco

Estimado/a {{to_name}},

Su código de verificación es: {{otp_code}}

Este código es válido por {{expiration_minutes}} minutos.

Atentamente,
Colegio San Francisco
```

## ✅ Verificación

Prueba que el servidor funciona:

```bash
curl http://localhost:3000/api/health
```

Deberías ver:
```json
{
  "success": true,
  "message": "Servidor funcionando correctamente",
  "timestamp": "..."
}
```

## 🐛 Problemas Comunes

**Error de módulos:**
```bash
rm -rf node_modules
npm install
```

**Error de base de datos:**
```bash
mkdir database
```

**Email no llega:**
- Verifica tu Private Key de EmailJS
- Revisa la carpeta de spam

## 📖 Documentación Completa

Lee `README.md` para información detallada sobre:
- Arquitectura completa
- API endpoints
- Características de seguridad
- Despliegue a producción
- Personalización

---

¡Listo para usar! 🎉
