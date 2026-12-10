# Instalación

## 1. Neon PostgreSQL
1. Crea un proyecto en https://neon.tech y copia la *connection string* (con `sslmode=require`).

## 2. Cloudinary
1. Crea una cuenta en https://cloudinary.com y anota *Cloud name*, *API Key* y *API Secret* (Settings → API Keys).

## 3. Web + API
```bash
cd web
cp .env.example .env.local      # completa DATABASE_URL, JWT_SECRET, GOOGLE_BOOKS_API_KEY, CLOUDINARY_*, ADMIN_*, GOOGLE_*
npm install
npm run db:migrate              # crea el esquema si la BD está vacía, aplica migraciones y seeds
npm run db:seed-admin           # crea el usuario ADMIN de ADMIN_USERNAME / ADMIN_PASSWORD
npm run dev                     # http://localhost:3000
```
Requiere Node 20.6+. Genera `JWT_SECRET` con `openssl rand -base64 48`.

Variables de entorno principales (`web/.env.example`):
| Variable | Uso |
|---|---|
| `DATABASE_URL` | Neon (cadena *pooled* con `sslmode=require`) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Firma del token de sesión (mínimo 32 caracteres) |
| `CLOUDINARY_*` | Subida de portadas (el secreto solo vive en el servidor) |
| `GOOGLE_BOOKS_API_KEY` | Autocompletado por ISBN (Books API) |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_NOMBRE` | Usuario inicial para `db:seed-admin` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`, `MAIL_FROM`, `MAIL_TO` | Recuperación de contraseña por Gmail |

- **ISBN**: habilita **Books API** en Google Cloud, crea una clave y configúrala como `GOOGLE_BOOKS_API_KEY`. Restringe la clave a Books API.
- Nunca subas `.env.local` a GitHub (ya está en `.gitignore`).

## 4. Recuperación de contraseña (Gmail API)
Opcional: sin esto, el resto del panel funciona pero «¿Olvidaste tu contraseña?» fallará al enviar el código.
1. En Google Cloud habilita **Gmail API**.
2. Crea un cliente OAuth 2.0 de tipo **App de escritorio** y anota *Client ID* y *Client Secret*.
3. Colócalos en `web/.env.local` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) y ajusta `MAIL_FROM` / `MAIL_TO` (cuenta de la biblioteca).
4. Ejecuta y autoriza en el navegador:
   ```bash
   cd web
   npm run gmail:auth
   ```
   El script guarda `GOOGLE_REFRESH_TOKEN` en `.env.local`. Reinicia el servidor después.

## 5. Android
1. Abre la carpeta `android/` en Android Studio (Hedgehog o superior, JDK 17). Sincroniza Gradle.
2. La URL de la API está en `android/app/build.gradle` (`API_BASE_URL`). Por defecto apunta a producción
   (`https://biblioteca-scorza.vercel.app/api/`); cámbiala por tu dominio HTTPS al publicar.
   - Emulador contra un servidor local: usa `http://10.0.2.2:3000/api/`.
   - Teléfono real: usa la IP de tu PC (p. ej. `http://192.168.1.20:3000/api/`).
   - El `AndroidManifest` de *debug* permite HTTP; el *release* exige HTTPS.
3. Para generar un APK *release* firmado, desde `android/` crea un keystore Java válido:
   ```powershell
   keytool -genkeypair -v -keystore app\release.keystore -alias biblioscorza -keyalg RSA -keysize 2048 -validity 10000
   ```
   Guarda las contraseñas y crea `android/keystore.properties` (no lo subas a Git):
   ```properties
   storeFile=app/release.keystore
   storePassword=TU_CONTRASENA_DEL_KEYSTORE
   keyAlias=biblioscorza
   keyPassword=TU_CONTRASENA_DE_LA_CLAVE
   ```
   Gradle usa este archivo al generar el *release*. Si ya existe un keystore para una versión publicada, conserva ese mismo archivo y sus contraseñas.
4. Inicia sesión con el usuario creado en el paso 3. Concede permiso de cámara al escanear.

### App Web para Android
El APK de **BiblioScorza Web** (`android/webapp`) es una app independiente que abre el panel web y conserva el inicio de sesión.
Para compilarla desde `android/` con JDK 17 y Android SDK 34:
```powershell
.\gradlew.bat :webapp:assembleDebug
```
El APK queda en `android/webapp/build/outputs/apk/debug/webapp-debug.apk`. Para publicarlo junto a la web, cópialo como
`web/public/descargas/BiblioScorzaWeb.apk` y despliega la carpeta `web`. El APK del scanner se publica como
`web/public/descargas/BiblioScorza.apk`. Android siempre solicita confirmar la instalación de un APK descargado.

## 6. Despliegue (opcional)
Web en Vercel: carpeta raíz `web`, variables de entorno = las de `.env.example`. Usa la cadena *pooled* de Neon.

## Uso rápido
- Crear libros por cantidad (textos comunes) o individuales (con QR por ejemplar) en **Libros → Registrar libro**, o importarlos por **CSV**.
- QR: **Ejemplares → (ejemplar)** → Descargar / Imprimir / Regenerar. El QR contiene solo el código (`LIB-000145`).
- Reportes: **Reportes → (tipo)** con filtros y exportación a JSON / CSV / Excel.
- Notificaciones: campana del panel (web) y pantalla de notificaciones (Android) para vencidos y por vencer.
- Android: *Escanear ISBN* = registro rápido continuo; *Préstamo* y *Devolución* con QR.
- Catálogo público: `/biblioteca` (sin iniciar sesión).
