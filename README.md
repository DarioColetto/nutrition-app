# Nutrition App

Aplicación de seguimiento nutricional construida con **Angular 21** (frontend) y **Node.js / Express / Mongoose** (backend), integrada con la API pública de [Open Food Facts](https://openfoodfacts.github.io/openfoodfacts-server/).

## Features

- **Login con JWT** (registro + inicio de sesión)
- **Dashboard principal** con resumen diario de calorías y macros
- **Diario de comidas** (desayuno, almuerzo, cena, snacks) con calorías totales por comida, macros (proteínas / carbohidratos / grasas) y micronutrientes (vitaminas, minerales). Editable para fecha actual y anteriores.
- **Panel de objetivos**: bajar / mantener / subir de peso, con cálculo automático de calorías diarias (Mifflin–St Jeor) y reparto de macros por porcentaje y gramos.
- **Configuración de perfil**: datos personales, antropometría, nivel de actividad.
- **Búsqueda de alimentos** vía Open Food Facts (proxy desde el backend con caché ligero).

## Stack

### Frontend (`/frontend`)
- Angular 21 (standalone APIs + signals)
- Angular Material (tema verde/saludable)
- Reactive Forms
- `@zxing/browser` + `@zxing/library` para escaneo de códigos de barras (EAN-8, EAN-13, UPC-A, UPC-E, QR)
- ESLint + Prettier + Husky + lint-staged

### Backend (`/backend`)
- Node.js (>= 20) + Express 4
- Mongoose 8 (MongoDB)
- JWT (`jsonwebtoken`) + bcrypt
- Proxy a Open Food Facts vía `axios`
- Validación con `zod`

## Estructura

```
nutrition-app/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/         # services, guards, interceptors
│   │   │   ├── shared/       # componentes/pipes/util
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── diary/
│   │   │   │   ├── goals/
│   │   │   │   └── profile/
│   │   │   ├── app.component.ts
│   │   │   ├── app.config.ts
│   │   │   └── app.routes.ts
│   │   ├── environments/
│   │   ├── styles.scss
│   │   ├── index.html
│   │   └── main.ts
│   ├── angular.json
│   ├── package.json
│   └── tsconfig.json
└── README.md
```

## Cómo correrlo

### 1. Pre-requisitos
- Node.js 20+
- MongoDB local (o Mongo Atlas) corriendo en `mongodb://localhost:27017/nutrition_app`

### 2. Backend
```bash
cd backend
cp .env.example .env   # ajustá MONGO_URI y JWT_SECRET
npm install
npm run dev            # nodemon en :3000
```

### 3. Frontend
```bash
cd frontend
npm install
npm start              # ng serve en :4200
```

### 4. Husky (una sola vez)
Desde la raíz del repo, inicializá git y los hooks:
```bash
git init
cd frontend
npx husky init                                # crea .husky/ y agrega pre-commit
echo "cd frontend && npx lint-staged" > .husky/pre-commit
```

Abrí <http://localhost:4200>. Registrate, completá tu perfil, definí objetivos y empezá a registrar comidas.

## Scripts útiles

### Backend
- `npm run dev` — servidor con nodemon
- `npm start` — servidor en producción
- `npm run lint` — eslint

### Frontend
- `npm start` — `ng serve`
- `npm run build` — build de producción
- `npm test` — `ng test`
- `npm run lint` — eslint
- `npm run format` — prettier --write

Husky corre `lint-staged` en cada commit (eslint + prettier).

## API endpoints

| Método | Ruta                              | Descripción                                  |
|--------|-----------------------------------|----------------------------------------------|
| POST   | `/api/auth/register`              | Registro con email + password                |
| POST   | `/api/auth/login`                 | Login -> `{ token, user }`                   |
| GET    | `/api/auth/me`                    | Perfil del usuario autenticado               |
| GET    | `/api/profile`                    | Datos antropométricos del usuario            |
| PUT    | `/api/profile`                    | Actualiza datos personales                   |
| GET    | `/api/goals`                      | Objetivos nutricionales activos              |
| PUT    | `/api/goals`                      | Setea / actualiza objetivos                  |
| GET    | `/api/diary?date=YYYY-MM-DD`      | Diario de un día                             |
| POST   | `/api/diary`                      | Agrega un alimento a una comida              |
| PATCH  | `/api/diary/:entryId`             | Edita un registro existente                  |
| DELETE | `/api/diary/:entryId`             | Borra un registro                            |
| GET    | `/api/foods/search?q=...`         | Busca alimentos en Open Food Facts           |
| GET    | `/api/foods/:barcode`             | Detalle por código de barras                 |

Todas las rutas (excepto `/api/auth/*`) requieren `Authorization: Bearer <jwt>`.

## Probar desde el celular con Cloudflare Tunnel

Para probar la app desde un teléfono (especialmente el escáner de códigos de barras, que requiere HTTPS porque `getUserMedia` no funciona sobre HTTP plano), exponé tu localhost al mundo con un quick tunnel de Cloudflare. No requiere cuenta ni signup.

### Setup (una sola vez)

1. Instalar `cloudflared`:
   ```powershell
   winget install --id Cloudflare.cloudflared
   ```
   Si winget no funciona, bajá el `.exe` directo desde <https://github.com/cloudflare/cloudflared/releases/latest> (`cloudflared-windows-amd64.exe`).

2. **Importante**: cerrá la terminal y abrí una nueva para que tome el PATH actualizado.

3. Verificá:
   ```powershell
   cloudflared --version
   ```

### Cómo correr la app contra el tunnel

Necesitás 3 terminales abiertas en paralelo:

```powershell
# Terminal 1: backend
cd backend
npm run dev   # :3000

# Terminal 2: frontend (debe usar la config con proxyConfig + allowedHosts)
cd frontend
npm start     # :4200, escucha en 0.0.0.0

# Terminal 3: tunnel
cloudflared tunnel --url http://localhost:4200
```

El tunnel imprime una URL tipo `https://random-words.trycloudflare.com`. Esa URL la abrís en el celular (o se la pasás a quien quieras) y ya está. Tenés HTTPS válido, cámara funcionando y todo el flujo real (auth + diario + scan + búsqueda OFF).

### Cómo está cableado

- **`frontend/proxy.conf.json`**: toda llamada a `/api/*` desde el browser se proxia internamente desde el dev server al backend en `:3000`. El browser piensa que todo va contra el mismo origen, así que no hay problema de CORS y no hace falta exponer un segundo tunnel para el backend.
- **`angular.json` → `serve.options`**:
  - `host: "0.0.0.0"` → el dev server escucha en todas las interfaces (necesario para que cloudflared lo alcance, no solo `localhost`).
  - `allowedHosts: true` → permite que el `Host` header sea `*.trycloudflare.com`, sino Angular rechaza por seguridad.
  - `proxyConfig: "proxy.conf.json"` → activa el proxy.
- **`environment.development.ts`** usa `apiBaseUrl: '/api'` (relativo), no `http://localhost:3000/api`. Así funciona tanto local como detrás del tunnel sin tocar nada.

### Consideraciones de seguridad

- La URL `*.trycloudflare.com` es **pública**. Cualquiera con la URL puede usar tu app, registrarse y operar contra tu Mongo local.
- Antes de abrir el tunnel, verificá que `JWT_SECRET` en `.env` sea un string aleatorio fuerte:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- Cloudflare termina TLS, así que ven el tráfico antes de reenviártelo. Para datos sensibles preferí un deploy real (Render + Atlas).
- Matá el tunnel (`Ctrl+C`) cuando termines. La URL muere con él.
- Para sesiones más largas o uso compartido, usá un named tunnel con cuenta Cloudflare (URL fija + autenticación) o saltá al deploy en Render.

### Endurecer (opcional)

Si vas a usar el tunnel seguido, en `angular.json` cambiá:

```json
"allowedHosts": [".trycloudflare.com", "localhost"]
```

Permite solo Cloudflare y local, en vez de cualquier host arbitrario.

## Open Food Facts: límites y buenas prácticas

OFF expone su API de forma pública pero con límites por IP. Conviene tenerlos presentes:

| Endpoint                                | Límite por IP            |
|-----------------------------------------|--------------------------|
| Lectura de producto (`/api/v2/product/:barcode`) | 100 req/min      |
| Búsqueda legacy (`/cgi/search.pl`)      | 10 req/min (a menudo bloqueado para anónimos con HTTP 503) |
| Search-a-licious (`/search`)            | sin límite estricto, pero "razonable"; 429/503 si se abusa |

Por eso este proyecto usa **Search-a-licious** para la búsqueda y reserva el API clásico v2 sólo para el lookup por código de barras.

**Reglas adicionales del Terms of Use de OFF:**
- Mandar siempre un **User-Agent identificable** con nombre de app, versión y email/URL de contacto. Configurable vía `OFF_USER_AGENT` en `.env`.
- No hacer scraping masivo: para datasets completos OFF ofrece dumps gratuitos (CSV/JSONL/Parquet/MongoDB) en <https://world.openfoodfacts.org/data>.
- No paralelizar requests sin necesidad.

**Mitigaciones ya implementadas en el backend:**
- `node-cache` con TTL de 1h en `services/openFoodFacts.js`: las búsquedas y lookups por barcode se sirven desde memoria mientras estén calientes.
- `express-rate-limit` con 200 req/min por IP en `/api/*`: protege al backend propio de clientes mal portados.
- Fallback graceful: si OFF devuelve 5xx, el endpoint `/api/foods/search` retorna `{ products: [], degraded: true }` en lugar de propagar el error — la UI muestra "Sin resultados" y la app sigue funcionando.
- Frontend con `debounceTime(350)` y mínimo 2 caracteres antes de buscar (`features/diary/food-search.dialog.ts`).

**Si la app crece, considerar:**
- Subir el TTL del caché de búsquedas a 24 h.
- Cachear productos en MongoDB (colección `Product` con `barcode` único) para no consultar OFF en cada uso.
- Crear cuenta en OFF y autenticar las requests para subir el rate limit.
- En producción seria, descargar el dump diario de OFF y servirlo desde una base propia.

## Licencia
MIT
