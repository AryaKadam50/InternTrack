# InternTrack – Job and Internship Application Tracker

InternTrack is a full-stack MERN (MongoDB, Express, React, Node.js) web application designed to help students and job seekers organise, monitor, and manage their internship and job applications in a single workspace.

Applying across multiple portals often leaves candidates tracking statuses, interview dates, and follow-up notes across scattered spreadsheets and emails. InternTrack solves this by giving each user a private, authenticated pipeline where every application is stored with its status, application date, optional interview date, and preparation notes—backed by live dashboard statistics, search, and status filtering.

> **Note:** InternTrack is currently configured for local development and evaluation.

---

## Features

- **User Registration and Login:** Account creation and sign-in backed by MongoDB and Express APIs, with client-side and server-side validation.
- **JWT-Based Authentication:** Stateless Bearer token authentication persisted across browser reloads in `localStorage`, with automatic session cleanup on `401` responses.
- **Protected Routes & User Isolation:** Frontend route guards (`ProtectedRoute`, `PublicOnlyRoute`) and backend ownership checks ensuring users can only view, update, or delete their own applications.
- **Application CRUD:** Create, view, edit, and delete internship applications through modals and an interactive applications table/card view.
- **Application Status Tracking:** Track progress across five defined stages: `Applied`, `Assessment`, `Interview`, `Rejected`, and `Selected`.
- **Search and Status Filtering:** Live backend search by `company` or `role` (`?search=`) and status filtering (`?status=`) on the Applications page.
- **Dashboard Statistics & Summaries:** Live KPI cards (Total Applications, Active Pipeline, In Interview, Offers Selected), clickable status breakdown progress bars, upcoming interview schedule, and recent applications.
- **Interview Scheduling and Notes:** Track optional `interviewDate` values (including updating or clearing them) and application-specific `notes`.
- **Responsive Interface:** Fixed desktop sidebar navigation, collapsible mobile drawer, desktop table view, mobile card layout, and explicit loading, error (with retry), and empty states.

---

## Technology Stack

| Layer | Technologies Used |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7 (`react-router-dom`), Axios, Lucide React (`lucide-react`), CSS3 |
| **Backend** | Node.js (ES Modules), Express 5, CORS, `dotenv`, Nodemon (dev) |
| **Database** | MongoDB Atlas (dev/runtime), MongoDB (local test DB), Mongoose 9 |
| **Authentication & Security** | JSON Web Tokens (`jsonwebtoken`), password hashing (`bcryptjs`) |
| **Testing & Code Quality** | Vitest 5, Supertest 7, `@vitest/coverage-v8`, ESLint 10 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) |

---

## Architecture

InternTrack follows a client–server REST architecture with a decoupled React SPA (`client/`) communicating over HTTP/JSON with an Express API (`server/`):

```mermaid
flowchart LR
    subgraph Client["React Frontend"]
        UI["React SPA (Vite + React Router)"]
        API["Axios API Layer (JWT Interceptors)"]
        UI --> API
    end

    subgraph Server["Express REST API"]
        Gateway["Express Server (CORS + JSON)"]

        subgraph Public["Public Routes"]
            Health["Health Check (GET /api/health)"]
            AuthRoute["Auth Routes (POST /api/auth/register, /login)"]
        end

        subgraph Protected["Protected Routes"]
            AppRoute["Application CRUD (/api/applications)"]
            AuthMW["JWT Auth Middleware (auth.middleware.js)"]
        end

        AuthCtrl["Auth Controller (Validation & Business Logic)"]
        AppCtrl["Application Controller (Validation, Ownership & Logic)"]

        Gateway --> Health
        Gateway --> AuthRoute
        Gateway --> AppRoute
        AuthRoute --> AuthCtrl
        AppRoute --> AuthMW
        AuthMW --> AppCtrl
    end

    subgraph Database["Database Layer"]
        UserModel["Mongoose Model: User"]
        AppModel["Mongoose Model: Application"]
        DB[("MongoDB Atlas")]

        UserModel --> DB
        AppModel --> DB
    end

    API -->|"HTTP / JSON + Bearer JWT"| Gateway
    AuthMW -->|"Verify User"| UserModel
    AuthCtrl --> UserModel
    AppCtrl --> AppModel
```

### Backend Layer Separation

- **`server/routes/`** — Maps HTTP endpoints (`health.routes.js`, `auth.routes.js`, `application.routes.js`) to controller handlers and applies `authenticate` middleware to protected routes.
- **`server/middleware/`** — Cross-cutting request guards: JWT verification and user attachment (`auth.middleware.js`) and centralized 404/error formatting (`error.middleware.js`).
- **`server/controllers/`** — Validates request payloads and query parameters, enforces resource ownership, executes Mongoose queries, and formats consistent JSON responses.
- **`server/models/`** — Defines Mongoose schemas, field validation, enum constraints, references, and password-hashing hooks (`user.model.js`, `application.model.js`).
- **`server/config/` & `server/utils/`** — Loads and normalises environment variables (`env.js`), connects to MongoDB (`db.js`), and centralises JWT signing/verification (`jwt.js`).

### Frontend Layer Separation

- **`client/src/services/api.js`** — Centralised Axios instance using `VITE_API_URL`, attaching `Authorization: Bearer <token>` automatically and invoking an unauthorized callback on `401` responses.
- **`client/src/context/` & `client/src/hooks/`** — Manages authentication state, session persistence, `login`, `register`, and `logout`.
- **`client/src/pages/` & `client/src/components/`** — Route-level views (`LoginPage`, `RegisterPage`, `DashboardPage`, `ApplicationsPage`) and reusable UI/guard components (`Layout`, `ProtectedRoute`, `PublicOnlyRoute`, `ApplicationModal`, `DeleteConfirmModal`, `StatusBadge`).

---

## Project Structure

```text
interntrack/
├── package.json                          # Backend dependencies & root test scripts
├── package-lock.json
├── vitest.config.js                      # Vitest & V8 coverage configuration
├── README.md
├── client/                               # React + Vite frontend
│   ├── .env.example                      # Sample Vite environment variables
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json                      # Frontend dependencies & scripts
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── App.jsx                       # Router & route guard setup
│       ├── index.css                     # Application styles & responsive layout
│       ├── main.jsx
│       ├── assets/
│       ├── components/
│       │   ├── ApplicationModal.jsx      # Create & edit application modal
│       │   ├── DeleteConfirmModal.jsx    # Delete confirmation modal
│       │   ├── Layout.jsx                # Responsive sidebar & mobile drawer
│       │   ├── ProtectedRoute.jsx        # Authenticated route guard
│       │   ├── PublicOnlyRoute.jsx       # Redirects logged-in users to dashboard
│       │   └── StatusBadge.jsx           # Status pill badge
│       ├── constants/
│       │   └── statuses.js               # Status enum, badge styles, date helpers
│       ├── context/
│       │   ├── AuthContext.js
│       │   └── AuthProvider.jsx          # JWT session state & 401 handler
│       ├── hooks/
│       │   └── useAuth.js
│       ├── pages/
│       │   ├── ApplicationsPage.jsx      # Search, status filters & CRUD table/cards
│       │   ├── DashboardPage.jsx         # Live KPIs, pipeline & interview schedule
│       │   ├── LoginPage.jsx
│       │   └── RegisterPage.jsx
│       └── services/
│           └── api.js                    # Centralised Axios client & endpoint helpers
├── docs/
│   └── screenshots/                      # Application UI screenshots
└── server/                               # Node.js + Express backend
    ├── .gitignore                        # Ignores .env and node_modules
    ├── package.json                      # Server start, dev & test scripts
    ├── server.js                         # Express app setup, routes & startup
    ├── config/
    │   ├── db.js                         # Mongoose MongoDB connection helper
    │   └── env.js                        # dotenv loader & normalised env config
    ├── controllers/
    │   ├── application.controller.js     # Application CRUD, filter & search logic
    │   ├── auth.controller.js            # Register & login handlers
    │   └── health.controller.js          # Standalone health controller
    ├── middleware/
    │   ├── auth.middleware.js            # Bearer JWT verification & req.user
    │   └── error.middleware.js           # notFoundHandler & errorHandler
    ├── models/
    │   ├── application.model.js          # Application schema & status enum
    │   └── user.model.js                 # User schema, bcrypt hook & JSON transform
    ├── routes/
    │   ├── application.routes.js         # Protected /api/applications routes
    │   ├── auth.routes.js                # /api/auth routes
    │   └── health.routes.js              # /api/health route
    ├── tests/
    │   ├── applications.test.js          # Application CRUD, search & ownership tests
    │   ├── auth.test.js                  # Auth & JWT middleware tests
    │   ├── health.test.js                # Health & error middleware tests
    │   ├── security.test.js              # Hashing, ownership & integrity tests
    │   └── setup.js                      # Isolated test DB connect/clear/teardown
    └── utils/
        └── jwt.js                        # signToken & verifyToken helpers
```

---

## Database Models

### User (`server/models/user.model.js`)

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `name` | `String` | Required, trimmed |
| `email` | `String` | Required, unique, lowercase, trimmed, validated against `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` |
| `password` | `String` | Required, `minlength: 6`, `select: false` (excluded from queries by default) |
| `createdAt` / `updatedAt` | `Date` | Automatically managed via `timestamps: true` |

- **Hooks & Methods:** A `pre('save')` hook hashes `password` with `bcryptjs` (`genSalt(10)`) only when `password` is modified. `comparePassword(candidatePassword)` verifies login credentials, and a `toJSON` transform removes `password` before serialisation.

### Application (`server/models/application.model.js`)

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `company` | `String` | Required, trimmed |
| `role` | `String` | Required, trimmed |
| `status` | `String` | Enum: `Applied`, `Assessment`, `Interview`, `Rejected`, `Selected` (default: `Applied`) |
| `applicationDate` | `Date` | Default: `Date.now` |
| `interviewDate` | `Date` | Optional |
| `notes` | `String` | Optional, trimmed |
| `user` | `ObjectId` | Required reference to `User` (`ref: 'User'`, indexed) |
| `createdAt` / `updatedAt` | `Date` | Automatically managed via `timestamps: true` |

- **Relationship:** Each `Application` document belongs to a single `User` via the `user` ObjectId reference (`1:N` relationship from `User` to `Application`).

---

## API Documentation

Base URL (local development): `http://localhost:3000/api`

### Health Endpoint

| Method | Endpoint | Auth | Purpose | Expected Responses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Verify API server availability | `200 OK`: `{ status: "ok", timestamp }` |

### Authentication Endpoints (`/api/auth`)

| Method | Endpoint | Auth | Purpose | Request Body Fields | Expected Responses |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user and issue a JWT | `name` (required), `email` (required, valid email), `password` (required, min 6 chars) | `201 Created`: `{ success: true, message, token, user }` <br> `400`: missing/invalid fields <br> `409`: duplicate email |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue a JWT | `email` (required), `password` (required) | `200 OK`: `{ success: true, message, token, user }` <br> `400`: missing fields <br> `401`: invalid credentials |

### Application Endpoints (`/api/applications`)

All `/api/applications` endpoints require the `Authorization: Bearer <token>` header. Unauthenticated or invalid-token requests receive `401 Unauthorized`.

| Method | Endpoint | Auth | Purpose | Request Body / Query Params | Expected Responses |
| --- | --- | --- | --- | --- | --- |
| `POST` | `/api/applications` | Bearer JWT | Create a new application for the logged-in user | Body: `company` (req), `role` (req), `status` (opt), `applicationDate` (opt), `interviewDate` (opt), `notes` (opt) | `201 Created`: `{ success: true, message, application }` <br> `400`: missing/invalid fields or status |
| `GET` | `/api/applications` | Bearer JWT | List all applications owned by the logged-in user (sorted newest-first) | Query: `?status=<enum>` (opt), `?search=<company or role>` (opt) | `200 OK`: `{ success: true, count, applications }` <br> `400`: invalid `status` filter |
| `GET` | `/api/applications/:id` | Bearer JWT | Fetch one application by ID | Path param: `:id` | `200 OK`: `{ success: true, application }` <br> `400`: invalid ObjectId <br> `403`: owned by another user <br> `404`: not found |
| `PUT` | `/api/applications/:id` | Bearer JWT | Update an owned application | Path param: `:id`; Body: any of `company`, `role`, `status`, `applicationDate`, `interviewDate` (or `null` to clear), `notes` | `200 OK`: `{ success: true, message, application }` <br> `400`: invalid ID/fields <br> `403`: owned by another user <br> `404`: not found |
| `DELETE` | `/api/applications/:id` | Bearer JWT | Delete an owned application | Path param: `:id` | `200 OK`: `{ success: true, message }` <br> `400`: invalid ObjectId <br> `403`: owned by another user <br> `404`: not found |

---

## Security and Error Handling

- **Password Hashing:** Passwords are hashed before persistence using `bcryptjs` (`bcrypt.genSalt(10)` + `bcrypt.hash`) in the `User` pre-save hook and compared via `bcrypt.compare`. Password hashes are excluded from queries (`select: false`), stripped by `toJSON`, and omitted from auth response formatting.
- **JWT Authentication:** Tokens are signed and verified with `jsonwebtoken` using `JWT_SECRET` from environment variables. The [`authenticate`](file:///Users/aryakadam/interntrack/server/middleware/auth.middleware.js) middleware rejects missing headers, non-Bearer schemes, empty/malformed/expired tokens, tokens with invalid ObjectId `id` payloads, and tokens referencing deleted users (`401`).
- **User-Specific Resource Access:** `GET /api/applications` scopes queries to `{ user: req.user._id }`, and single-record operations verify `application.user.toString() === req.user._id.toString()` (`403` otherwise). Ownership (`user`) is assigned from `req.user._id` on creation and cannot be overridden via `req.body` on create or update.
- **Input Validation:** Both auth and application controllers validate required fields, non-empty strings, email format, minimum password length (6 characters), allowed status enum values, valid date strings, and regex-escaped search terms. Invalid update payloads return `400` before `application.save()` so existing records remain intact.
- **Invalid MongoDB ObjectId Handling:** `mongoose.Types.ObjectId.isValid(id)` is checked on `:id` routes and on decoded JWT `id` claims, returning `400` (application routes) or `401` (JWT payload) instead of unhandled Mongoose `CastError` failures.
- **Centralised Error Handling:** Unmatched routes pass through [`notFoundHandler`](file:///Users/aryakadam/interntrack/server/middleware/error.middleware.js) (`404`), and downstream errors/malformed JSON parse errors flow to [`errorHandler`](file:///Users/aryakadam/interntrack/server/middleware/error.middleware.js), returning consistent `{ success: false, message }` JSON responses.
- **Environment Variable Protection:** Sensitive configuration (`MONGODB_URI`, `JWT_SECRET`) is loaded via `dotenv` from gitignored `.env` files (`server/.gitignore` ignores `.env`), with no hardcoded fallback secrets in application code.

---

## Setup and Installation

### Prerequisites

- **Node.js** (v18+ or v22+ recommended) and **npm**
- **MongoDB Atlas** cluster (or MongoDB connection string) for running the backend
- **Local MongoDB (`mongod`)** (or a separate test database URI) for running the isolated automated backend test suite

### 1. Install Dependencies

From the project root (`interntrack/`):

```sh
# Install backend and test dependencies
npm install

# Install frontend dependencies
cd client && npm install && cd ..
```

### 2. Configure Environment Variables

Create `server/.env` (never commit this file):

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database-name>
JWT_SECRET=<your-strong-random-secret>
JWT_EXPIRES_IN=7d
# Optional: override default local test DB (mongodb://127.0.0.1:27017/interntrack_test)
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/interntrack_test
```

Create `client/.env` (or copy `client/.env.example`):

```env
VITE_API_URL=http://localhost:3000/api
```

### 3. Run the Application Locally

- **Start the backend development server** (default URL: `http://localhost:3000`):
  ```sh
  cd server && npm run dev
  ```
  *(Use `cd server && npm start` to run without `nodemon`.)*

- **Start the frontend development server** (default URL: `http://localhost:5173`):
  ```sh
  cd client && npm run dev
  ```

### 4. Run Tests, Coverage, Lint, and Build

- **Run automated backend tests** (from root or `server/`):
  ```sh
  npm test
  ```
- **Run backend tests with coverage report** (from root or `server/`):
  ```sh
  npm run test:coverage
  ```
- **Run frontend ESLint check** (from `client/`):
  ```sh
  cd client && npm run lint
  ```
- **Build frontend for production** (from `client/`):
  ```sh
  cd client && npm run build
  ```

---

## Testing and Verification

### Automated Backend Test Suite (Committed)

Automated integration tests are implemented with **Vitest** and **Supertest** in `server/tests/` against a separate local test database (`mongodb://127.0.0.1:27017/interntrack_test` by default, with safety guards preventing execution against `MONGODB_URI` or non-`test` databases).

Latest verified run (`npm run test:coverage`):

- **Test Suites:** `4 passed (4)` (`auth.test.js`, `applications.test.js`, `security.test.js`, `health.test.js`)
- **Total Automated Tests:** `35 passed`, `0 failed`
- **V8 Coverage (`server/**/*.js`):**
  - **Statements:** `79.15%`
  - **Branches:** `71.42%`
  - **Functions:** `84%`
  - **Lines:** `78.71%`

### Frontend Verification & End-to-End Checks

- **Frontend ESLint (`npm run lint`):** Passed with `0` errors and `0` warnings.
- **Frontend Production Build (`npm run build`):** Passed cleanly via Vite.
- **End-to-End Workflow Verification (Executed Externally):** Full-stack user flows were executed against the running backend and frontend servers in headless Chrome, covering user registration, login, creating applications across multiple statuses, dashboard statistics verification, search and status filtering, editing and deleting applications, persistence across browser refresh, logout, and protected route redirects. *(Note: No frontend end-to-end test suite is committed to the repository; only the Vitest + Supertest backend suite in `server/tests/` is committed.)*

---

## Frigga CodeZero AI Usage

**Frigga CodeZero** was used as an AI development assistant during the initial setup of the Express backend foundation. All generated code was independently inspected, configured, and tested before moving forward. Frigga CodeZero was **not** used to build the entire application—it did not implement the authentication module, application CRUD module, Vitest test suite, or React frontend.

1. **Initial Express Backend Scaffolding**
   - **Task:** Set up the initial Express server entry point with middleware and a health check route.
   - **How Frigga CodeZero Assisted:** Assisted with generating the initial Express server setup (`server/server.js`), configuring `cors()` and `express.json()`, and adding the `/api/health` endpoint.
   - **Independent Review & Verification:** I inspected the generated files, started the Express server locally, and tested `GET /api/health` using `curl` to confirm a `200 OK` JSON response.
   - **Outcome:** Working Express backend foundation.

2. **Route and Controller Organisation**
   - **Task:** Separate route definitions from controller logic for the health endpoint and fix initial route mounting.
   - **How Frigga CodeZero Assisted:** Assisted with creating `server/routes/health.routes.js` and `server/controllers/health.controller.js`, and resolving duplicate route mounting in `server.js`.
   - **Independent Review & Verification:** I reviewed route registration in `server/server.js` and `health.routes.js` and re-tested the `/api/health` endpoint to confirm routing worked cleanly.
   - **Outcome:** Cleaner separation of routing and controller responsibilities.

3. **Error Handling Middleware**
   - **Task:** Add centralised handling for unmatched routes and server errors returning JSON instead of default HTML error pages.
   - **How Frigga CodeZero Assisted:** Assisted with implementing `server/middleware/error.middleware.js`, including `notFoundHandler` and `errorHandler`.
   - **Independent Review & Verification:** I sent requests to an invalid API endpoint (e.g., `/api/nonexistent`) and verified the `404` status code and `{ success: false, message }` JSON response structure.
   - **Outcome:** Centralised, consistent JSON API error handling.

4. **Environment Configuration**
   - **Task:** Set up environment variable configuration and ensure sensitive `.env` files are excluded from version control.
   - **How Frigga CodeZero Assisted:** Assisted with creating `server/config/env.js`, `server/.env`, and `server/.gitignore`, and wiring server configuration.
   - **Independent Review & Verification:** I independently checked configuration loading, server port resolution, and backend startup behaviour.
   - **Outcome:** Environment-based server configuration structure.

---

## Limitations and Future Improvements

The following items are **not currently implemented** and represent realistic next steps for the project:

- **Password Reset & Account Management:** Forgot-password/reset-password flow and profile/password update endpoints.
- **Pagination:** Server-side and UI pagination for users tracking large volumes of applications.
- **Data Export:** Exporting filtered application lists to CSV or JSON.
- **Committed Frontend E2E Tests:** Adding a committed Playwright or Cypress end-to-end test suite to complement the committed Vitest + Supertest backend tests.

---

## Screenshots

- **Login Page:**
  ![InternTrack Login Page](docs/screenshots/login.png)
- **Registration Page:**
  ![InternTrack Registration Page](docs/screenshots/register.png)
- **Dashboard:**
  ![InternTrack Dashboard](docs/screenshots/dashboard.png)
- **Applications Page:**
  ![InternTrack Applications Page](docs/screenshots/applications.png)
- **Application Form:**
  ![InternTrack Application Form](docs/screenshots/application_form.png)

---

## Conclusion

InternTrack delivers a clean, modular MERN architecture with JWT-protected user data, full internship application CRUD with search and status filtering, live dashboard analytics, centralised error handling, and an automated backend integration test suite ready for local evaluation.
