# Aula Virtual · Pentesting Ético — Backend

Servidor del Aula Virtual del curso de Pentesting Ético (20 clases, 4 módulos). Node.js + Express con **arquitectura hexagonal**: expone la API, califica los quizzes, emite y verifica certificados, entrega los videos y sirve el frontend compilado.

El frontend está en otro repositorio: [aula-virtual-frontend](https://github.com/K43LIT0/aula-virtual-frontend).

## Ejecutar

```powershell
# 1. Compila el frontend (en el repositorio del frontend)
cd ../aula-virtual-frontend
npm install
npm run build          # genera dist/

# 2. Arranca el backend
cd ../aula-virtual-backend
npm install
copy .env.example .env # ajusta los valores si hace falta
npm start              # http://localhost:3000
```

El backend busca el frontend compilado en `../frontend/dist`. Si clonaste los repositorios con otros nombres de carpeta, indica la ruta con `FRONTEND_DIR` en `.env`.

**Primer arranque:** si no hay usuarios, se crea el usuario `admin` con una contraseña temporal aleatoria que aparece **una sola vez en la consola**. Al ingresar se pide cambiarla.

**Los videos no están en este repositorio.** Indica su carpeta con `VIDEOS_DIR` (estructura `Modulo X/Clase N/…`).

## Pruebas

```powershell
npm test               # 18 pruebas del dominio y de los casos de uso
```

Usan adaptadores falsos en memoria: no tocan disco, red ni HTTP.

## Estructura

```
src/
├── domain/          reglas puras: notas, secuencia, intento de quiz, usuario, contraseñas
├── application/     casos de uso (auth, usuarios, curso, progreso, quiz, certificados, estudiantes) y puertos
├── adapters/
│   ├── inbound/http/   Express: rutas, errores, cookies, cabeceras de seguridad
│   └── outbound/       JSON, scrypt, sesiones, límites, catálogo, videos, reloj e ids
├── composition/     raíz de composición: conecta adaptadores con casos de uso
└── config/          variables de entorno
test/                pruebas
data/course.json     contenido del curso (guía y banco de preguntas)
```

## Reglas principales

- **Secuencia:** una clase se abre solo si se aprobó (≥ 60 %) el quiz de todas las anteriores. Se aplica en el servidor (quiz, video y guardado de progreso).
- **Quiz:** 10 preguntas; termina al contestar 10 o fallar 3. Puntaje = aciertos × 10. Cuenta el mejor resultado de cada clase. Lo califica siempre el servidor.
- **Nota final:** promedio de los 20 quizzes, en escala de 20. `PASS_GRADE` (13) o más → certificado de aprobación; menos → constancia de participación.
- **Verificación pública:** `GET /api/verify/:código`; los códigos inexistentes cuentan contra un límite de 20 por IP cada 10 minutos.

## Seguridad

Contraseñas con scrypt y sal por usuario · cookie de sesión `HttpOnly` + `SameSite=Strict` · bloqueo de 15 min tras 5 intentos fallidos · límite de registros e intentos de verificación · verificación de `Origin` · cabeceras CSP, `X-Frame-Options` y `nosniff` · permisos aplicados en los casos de uso.

## Configuración (`.env`)

| Variable | Por defecto | Qué hace |
|---|---|---|
| `PORT` · `HOST` | `3000` · `127.0.0.1` | Dirección del servidor |
| `VIDEOS_DIR` | carpeta del curso | Dónde buscar los videos |
| `DATA_DIR` | `data` | Dónde guardar usuarios, progreso y certificados |
| `FRONTEND_DIR` | `../frontend/dist` | Carpeta del frontend compilado |
| `PASS_GRADE` | `13` | Nota mínima aprobatoria sobre 20 |
| `ALLOW_SELF_REGISTER` | `1` | `0` cierra el registro de estudiantes |
| `SESSION_HOURS` | `8` | Duración de la sesión |
| `ADMIN_PASSWORD` | aleatoria | Contraseña temporal del `admin` solo en el primer arranque |

`users.json`, `progress.json` y `certificates.json` (datos reales de las personas) y `.env` **no se versionan**.
