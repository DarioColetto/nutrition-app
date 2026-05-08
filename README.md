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

## Licencia
MIT
