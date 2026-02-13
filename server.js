const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const db = require('./database');
const emailService = require('./emailService');
const {
  authenticateToken,
  generateToken,
  checkUserLocked,
  incrementLoginAttempts,
  resetLoginAttempts,
  isValidEmail,
  isValidPassword,
  sanitizeInput
} = require('./authMiddleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares de seguridad
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? 'https://tu-dominio.com' 
    : 'http://localhost:5500',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Límite de 100 requests por IP
  message: 'Demasiadas solicitudes, intente más tarde'
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos de autenticación, intente más tarde'
});

app.use('/api/', limiter);
app.use('/api/auth/', authLimiter);

// Función auxiliar para generar OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// ==================== RUTAS DE AUTENTICACIÓN ====================

/**
 * REGISTRO DE USUARIO
 * POST /api/auth/register
 */
app.post('/api/auth/register', async (req, res) => {
  try {
    let { nombre, apellido, email, password } = req.body;

    // Validaciones
    if (!nombre || !apellido || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos'
      });
    }

    // Sanitizar inputs
    nombre = sanitizeInput(nombre);
    apellido = sanitizeInput(apellido);
    email = email.toLowerCase().trim();

    // Validar email
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Email inválido'
      });
    }

    // Validar contraseña
    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número'
      });
    }

    // Verificar si el usuario ya existe
    db.get('SELECT id FROM users WHERE email = ?', [email], async (err, user) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error en el servidor'
        });
      }

      if (user) {
        return res.status(409).json({
          success: false,
          message: 'El email ya está registrado'
        });
      }

      // Hash de la contraseña
      const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
      const passwordHash = await bcrypt.hash(password, rounds);

      // Crear usuario
      db.run(
        `INSERT INTO users (nombre, apellido, email, password_hash, email_verified) 
         VALUES (?, ?, ?, ?, 0)`,
        [nombre, apellido, email, passwordHash],
        async function(err) {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Error al crear usuario'
            });
          }

          // Generar y guardar OTP
          const otpCode = generateOTP();
          const expirationMinutes = parseInt(process.env.OTP_EXPIRATION_MINUTES) || 10;
          const expiresAt = new Date();
          expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);

          db.run(
            `INSERT INTO otp_codes (email, code, type, expires_at) 
             VALUES (?, ?, 'verification', ?)`,
            [email, otpCode, expiresAt.toISOString()],
            async (err) => {
              if (err) {
                return res.status(500).json({
                  success: false,
                  message: 'Error al generar código de verificación'
                });
              }

              // Enviar email con OTP
              try {
                await emailService.sendVerificationOTP(email, nombre, apellido, otpCode);
                
                res.status(201).json({
                  success: true,
                  message: 'Registro exitoso. Revise su correo para verificar su cuenta.',
                  email: email
                });
              } catch (emailError) {
                console.error('Error enviando email:', emailError);
                res.status(201).json({
                  success: true,
                  message: 'Usuario creado pero hubo un error al enviar el email. Intente reenviar el código.',
                  email: email
                });
              }
            }
          );
        }
      );
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * VERIFICAR OTP DE REGISTRO
 * POST /api/auth/verify-otp
 */
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email y código son requeridos'
      });
    }

    // Buscar OTP válido
    db.get(
      `SELECT * FROM otp_codes 
       WHERE email = ? AND code = ? AND type = 'verification' 
       AND used = 0 AND expires_at > datetime('now')
       ORDER BY created_at DESC LIMIT 1`,
      [email.toLowerCase(), code],
      async (err, otp) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error en el servidor'
          });
        }

        if (!otp) {
          // Incrementar intentos
          db.run(
            'UPDATE otp_codes SET attempts = attempts + 1 WHERE email = ? AND code = ?',
            [email, code]
          );

          return res.status(400).json({
            success: false,
            message: 'Código inválido o expirado'
          });
        }

        // Verificar número de intentos
        const maxAttempts = parseInt(process.env.MAX_OTP_ATTEMPTS) || 3;
        if (otp.attempts >= maxAttempts) {
          return res.status(400).json({
            success: false,
            message: 'Demasiados intentos. Solicite un nuevo código.'
          });
        }

        // Marcar OTP como usado
        db.run('UPDATE otp_codes SET used = 1 WHERE id = ?', [otp.id]);

        // Verificar usuario
        db.run(
          'UPDATE users SET email_verified = 1 WHERE email = ?',
          [email],
          async (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error al verificar usuario'
              });
            }

            // Obtener datos del usuario
            db.get(
              'SELECT nombre, apellido FROM users WHERE email = ?',
              [email],
              async (err, user) => {
                if (user) {
                  try {
                    await emailService.sendWelcomeEmail(email, user.nombre, user.apellido);
                  } catch (e) {
                    console.error('Error enviando email de bienvenida:', e);
                  }
                }

                res.json({
                  success: true,
                  message: 'Email verificado exitosamente. Ya puede iniciar sesión.'
                });
              }
            );
          }
        );
      }
    );
  } catch (error) {
    console.error('Error en verificación OTP:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * REENVIAR OTP
 * POST /api/auth/resend-otp
 */
app.post('/api/auth/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email es requerido'
      });
    }

    // Verificar que el usuario existe
    db.get(
      'SELECT nombre, apellido, email_verified FROM users WHERE email = ?',
      [email.toLowerCase()],
      async (err, user) => {
        if (err || !user) {
          return res.status(404).json({
            success: false,
            message: 'Usuario no encontrado'
          });
        }

        if (user.email_verified) {
          return res.status(400).json({
            success: false,
            message: 'El email ya está verificado'
          });
        }

        // Invalidar OTPs anteriores
        db.run(
          'UPDATE otp_codes SET used = 1 WHERE email = ? AND type = "verification"',
          [email]
        );

        // Generar nuevo OTP
        const otpCode = generateOTP();
        const expirationMinutes = parseInt(process.env.OTP_EXPIRATION_MINUTES) || 10;
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);

        db.run(
          'INSERT INTO otp_codes (email, code, type, expires_at) VALUES (?, ?, "verification", ?)',
          [email, otpCode, expiresAt.toISOString()],
          async (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error al generar código'
              });
            }

            try {
              await emailService.sendVerificationOTP(email, user.nombre, user.apellido, otpCode);
              
              res.json({
                success: true,
                message: 'Nuevo código enviado a su correo'
              });
            } catch (emailError) {
              console.error('Error enviando email:', emailError);
              res.status(500).json({
                success: false,
                message: 'Error al enviar el email'
              });
            }
          }
        );
      }
    );
  } catch (error) {
    console.error('Error reenviando OTP:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * INICIAR SESIÓN
 * POST /api/auth/login
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos'
      });
    }

    const emailLower = email.toLowerCase();

    // Verificar si el usuario está bloqueado
    checkUserLocked(emailLower, async (err, isLocked, minutesLeft) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error en el servidor'
        });
      }

      if (isLocked) {
        return res.status(429).json({
          success: false,
          message: `Cuenta bloqueada por múltiples intentos fallidos. Intente en ${minutesLeft} minutos.`
        });
      }

      // Buscar usuario
      db.get(
        'SELECT * FROM users WHERE email = ?',
        [emailLower],
        async (err, user) => {
          if (err) {
            return res.status(500).json({
              success: false,
              message: 'Error en el servidor'
            });
          }

          if (!user) {
            return res.status(401).json({
              success: false,
              message: 'Email o contraseña incorrectos'
            });
          }

          // Verificar email
          if (!user.email_verified) {
            return res.status(403).json({
              success: false,
              message: 'Debe verificar su email antes de iniciar sesión',
              needsVerification: true
            });
          }

          // Verificar contraseña
          const passwordMatch = await bcrypt.compare(password, user.password_hash);

          if (!passwordMatch) {
            incrementLoginAttempts(emailLower, () => {
              res.status(401).json({
                success: false,
                message: 'Email o contraseña incorrectos'
              });
            });
            return;
          }

          // Login exitoso - resetear intentos
          resetLoginAttempts(emailLower, async () => {
            // Generar token JWT
            const token = generateToken(user.id, user.email);

            // Guardar sesión
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);

            db.run(
              `INSERT INTO sessions (user_id, token, ip_address, user_agent, expires_at) 
               VALUES (?, ?, ?, ?, ?)`,
              [
                user.id,
                token,
                req.ip,
                req.headers['user-agent'],
                expiresAt.toISOString()
              ]
            );

            // Actualizar último login
            db.run(
              'UPDATE users SET last_login = datetime("now") WHERE id = ?',
              [user.id]
            );

            res.json({
              success: true,
              message: 'Inicio de sesión exitoso',
              token: token,
              user: {
                id: user.id,
                nombre: user.nombre,
                apellido: user.apellido,
                email: user.email
              }
            });
          });
        }
      );
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * SOLICITAR RESTABLECIMIENTO DE CONTRASEÑA
 * POST /api/auth/forgot-password
 */
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email es requerido'
      });
    }

    const emailLower = email.toLowerCase();

    // Buscar usuario
    db.get(
      'SELECT * FROM users WHERE email = ?',
      [emailLower],
      async (err, user) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error en el servidor'
          });
        }

        // Por seguridad, siempre devolver el mismo mensaje
        const successMessage = 'Si el email existe, recibirá un código para restablecer su contraseña';

        if (!user) {
          return res.json({
            success: true,
            message: successMessage
          });
        }

        // Invalidar OTPs anteriores de reset
        db.run(
          'UPDATE otp_codes SET used = 1 WHERE email = ? AND type = "password_reset"',
          [emailLower]
        );

        // Generar OTP
        const otpCode = generateOTP();
        const expirationMinutes = parseInt(process.env.OTP_EXPIRATION_MINUTES) || 10;
        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);

        db.run(
          'INSERT INTO otp_codes (email, code, type, expires_at) VALUES (?, ?, "password_reset", ?)',
          [emailLower, otpCode, expiresAt.toISOString()],
          async (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error al generar código'
              });
            }

            try {
              await emailService.sendPasswordResetOTP(
                emailLower,
                user.nombre,
                user.apellido,
                otpCode
              );

              res.json({
                success: true,
                message: successMessage
              });
            } catch (emailError) {
              console.error('Error enviando email:', emailError);
              res.json({
                success: true,
                message: successMessage
              });
            }
          }
        );
      }
    );
  } catch (error) {
    console.error('Error en forgot password:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * VERIFICAR OTP DE RESET Y CAMBIAR CONTRASEÑA
 * POST /api/auth/reset-password
 */
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos'
      });
    }

    // Validar nueva contraseña
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número'
      });
    }

    const emailLower = email.toLowerCase();

    // Verificar OTP
    db.get(
      `SELECT * FROM otp_codes 
       WHERE email = ? AND code = ? AND type = 'password_reset' 
       AND used = 0 AND expires_at > datetime('now')
       ORDER BY created_at DESC LIMIT 1`,
      [emailLower, code],
      async (err, otp) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: 'Error en el servidor'
          });
        }

        if (!otp) {
          return res.status(400).json({
            success: false,
            message: 'Código inválido o expirado'
          });
        }

        // Verificar intentos
        const maxAttempts = parseInt(process.env.MAX_OTP_ATTEMPTS) || 3;
        if (otp.attempts >= maxAttempts) {
          return res.status(400).json({
            success: false,
            message: 'Demasiados intentos. Solicite un nuevo código.'
          });
        }

        // Marcar OTP como usado
        db.run('UPDATE otp_codes SET used = 1 WHERE id = ?', [otp.id]);

        // Hash de la nueva contraseña
        const rounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
        const passwordHash = await bcrypt.hash(newPassword, rounds);

        // Actualizar contraseña
        db.run(
          'UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE email = ?',
          [passwordHash, emailLower],
          async (err) => {
            if (err) {
              return res.status(500).json({
                success: false,
                message: 'Error al actualizar contraseña'
              });
            }

            // Invalidar todas las sesiones del usuario
            db.run('DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = ?)', [emailLower]);

            // Enviar confirmación por email
            db.get(
              'SELECT nombre, apellido FROM users WHERE email = ?',
              [emailLower],
              async (err, user) => {
                if (user) {
                  try {
                    await emailService.sendPasswordChangedConfirmation(
                      emailLower,
                      user.nombre,
                      user.apellido
                    );
                  } catch (e) {
                    console.error('Error enviando confirmación:', e);
                  }
                }

                res.json({
                  success: true,
                  message: 'Contraseña restablecida exitosamente. Ya puede iniciar sesión.'
                });
              }
            );
          }
        );
      }
    );
  } catch (error) {
    console.error('Error en reset password:', error);
    res.status(500).json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

/**
 * OBTENER PERFIL DE USUARIO (Requiere autenticación)
 * GET /api/user/profile
 */
app.get('/api/user/profile', authenticateToken, (req, res) => {
  db.get(
    'SELECT id, nombre, apellido, email, created_at, last_login FROM users WHERE id = ?',
    [req.user.userId],
    (err, user) => {
      if (err || !user) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      res.json({
        success: true,
        user: user
      });
    }
  );
});

/**
 * CERRAR SESIÓN
 * POST /api/auth/logout
 */
app.post('/api/auth/logout', authenticateToken, (req, res) => {
  db.run(
    'DELETE FROM sessions WHERE token = ?',
    [req.token],
    (err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Error al cerrar sesión'
        });
      }

      res.json({
        success: true,
        message: 'Sesión cerrada exitosamente'
      });
    }
  );
});

/**
 * VERIFICAR SI EL TOKEN ES VÁLIDO
 * GET /api/auth/verify-token
 */
app.get('/api/auth/verify-token', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: 'Token válido',
    user: req.user
  });
});

// Ruta de prueba
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Servidor funcionando correctamente',
    timestamp: new Date().toISOString()
  });
});

// Manejo de errores global
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   🎓 Colegio Backend API               ║
║   Servidor corriendo en puerto ${PORT}    ║
║   Entorno: ${process.env.NODE_ENV || 'development'}          ║
╚════════════════════════════════════════╝
  `);
});

module.exports = app;
