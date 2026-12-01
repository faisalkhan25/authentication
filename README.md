# 🔐 Full-Stack Authentication & Security System

A modern, production-grade **Full-Stack Authentication System** built with the **MERN Stack (MongoDB, Express.js, React, Node.js)**, **Redis**, and **Docker**.

Instead of a basic username-and-password login, this project shows how real-world applications keep users safe using **Two-Factor Email OTP**, **Short-Lived Access & Long-Lived Refresh Tokens**, **CSRF Protection**, **Redis Caching & Rate Limiting**, and **Role-Based Access Control (RBAC)**.

---

## 🌟 Key Features (Explained Simply)

### 1. 📧 Smart Registration (No Fake Accounts)
- When a user signs up, their data is **not** saved into MongoDB immediately.
- Instead, their hashed password and details are temporarily stored in **Redis for 5 minutes**, and a verification link is emailed via **Resend**.
- The account is permanently created in MongoDB **only after** the user clicks the verification link. This keeps your database completely free of fake or unverified accounts!

### 2. 🔑 Two-Step Login with Email OTP (2FA)
- Entering a valid email and password does **not** log you in right away.
- The server generates a **6-digit One-Time Password (OTP)**, saves it in Redis, and emails it to the user.
- Once the user enters the 6-digit code, the server verifies it, deletes the OTP so it can't be reused, and logs the user in.

### 3. 🍪 Dual-Token Session System (`Access` + `Refresh` Tokens)
- **Access Token (`15 minutes`)**: Used to access protected routes (like `/me` or `/logout`). Stored in an `httpOnly` cookie so browser JavaScript (and XSS attackers) cannot steal it.
- **Refresh Token (`7 days`)**: Stored in an `httpOnly` cookie **and** saved in Redis. When the 15-minute Access Token expires, the frontend automatically uses the Refresh Token in the background to get a brand-new Access Token without logging the user out.
- **Instant Logout & Revocation**: Because Refresh Tokens live in Redis, logging out deletes the token from Redis immediately—making stolen refresh tokens useless.

### 4. 🛡️ CSRF Protection (Double-Submit Cookie Pattern)
- Since browsers automatically attach cookies to requests, malicious websites could try to trick a logged-in user's browser into making unwanted `POST` requests (like logging out or changing data).
- To stop this, the backend generates a **CSRF Token** stored in a cookie **and** expects the frontend to send that exact token inside the `x-csrf-token` HTTP header on state-changing requests.
- The frontend **Axios Interceptor** automatically attaches this header and refreshes the CSRF token if it expires.

### 5. ⚡ Redis Caching & Rate Limiting
- **Rate Limiting**: Stops spammers and brute-force hackers by blocking repeated registration or login attempts from the same IP and email for **60 seconds** (`429 Too Many Requests`).
- **User Profile Caching**: When a logged-in user makes a request, their profile is cached in Redis for **15 minutes** (`user:<userId>`). Subsequent requests read directly from Redis in sub-millisecond time instead of querying MongoDB every time.

### 6. 🧹 Input Validation & NoSQL Injection Prevention
- **`mongo-sanitize`**: Strips out malicious `$` or `.` keys from request bodies so hackers cannot perform NoSQL injection attacks.
- **`Zod`**: Strictly validates names, email addresses, and minimum password lengths before any database or Redis call happens.

### 7. 👑 Role-Based Access Control (Admin vs. User)
- Every user has a `role` (`"user"` by default, or `"admin"`).
- Includes an `adminCheck` middleware and a futuristic **Nexus // Overlord Admin Dashboard** (`/dashboard`) where admins can probe the protected `/api/v1/admin` endpoint in real time.

---

## 🛠️ Tech Stack

### Backend (`/backend`)
| Technology | Purpose |
| :--- | :--- |
| **Node.js & Express 5** | REST API server and routing |
| **MongoDB & Mongoose** | Permanent database for verified user accounts |
| **Redis (`ioredis`)** | In-memory store for OTPs, email tokens, rate limits, refresh tokens, and user cache |
| **JSON Web Tokens (`jsonwebtoken`)** | Stateless Access (`15m`) & Refresh (`7d`) token generation and verification |
| **Bcrypt** | Hashing user passwords (`10` salt rounds) before storage |
| **Resend** | Transactional email service for Verification Links & 6-digit OTPs |
| **Zod & `mongo-sanitize`** | Schema validation and NoSQL injection protection |

### Frontend (`/frontend`)
| Technology | Purpose |
| :--- | :--- |
| **React 19 & Vite** | Fast, component-based UI and development bundler |
| **Tailwind CSS v4** | Modern dark-mode styling and cyberpunk Admin HUD design |
| **Axios (with Interceptors)** | Automatic cookie credentials, CSRF header attachment, and silent token refresh |
| **React Router DOM v7** | Client-side routing (`/`, `/login`, `/register`, `/verify/:token`, `/verifyotp`, `/profile`, `/dashboard`) |
| **React Toastify** | Clean toast notifications for errors and success messages |

### DevOps & Containerization
| Technology | Purpose |
| :--- | :--- |
| **Docker (`node:22-alpine`)** | Lightweight containers for both Backend (non-root `node` user) and Frontend |
| **Docker Compose** | One-command orchestration for Frontend, Backend, MongoDB 7, and Redis 7 |
| **Docker Volumes & Bridge Network** | Persistent storage (`mongo_data`, `redis_data`) and private service networking (`auth-network`) |

---

## 🔄 How the Flows Work (Step-by-Step)

### Flow 1: User Registration & Email Verification
```text
[User] ──(1. POST /register)──► [Backend]
                                   ├── Sanitizes & validates input with Zod
                                   ├── Checks Redis rate limit (60s cooldown)
                                   ├── Hashes password with bcrypt
                                   ├── Saves user data in Redis for 5 mins (verify:<token>)
                                   └── Sends verification email via Resend
[User] ──(2. GET /verify/:token)─► [Backend]
                                   ├── Reads temporary user data from Redis
                                   ├── Creates permanent user in MongoDB
                                   └── Deletes token from Redis
```

### Flow 2: Login & 2FA OTP Verification
```text
[User] ──(1. POST /login)───────► [Backend]
                                   ├── Checks Redis rate limit (60s cooldown)
                                   ├── Verifies email & bcrypt password in MongoDB
                                   ├── Generates 6-digit OTP & stores in Redis (otp:<email>)
                                   └── Sends OTP email via Resend
[User] ──(2. POST /verifyotp)───► [Backend]
                                   ├── Matches OTP against Redis & deletes it
                                   ├── Generates Access Token (15m), Refresh Token (7d), & CSRF Token
                                   ├── Stores Refresh Token in Redis
                                   └── Sets cookies & returns user + csrfToken
```

### Flow 3: Automatic Silent Token Refresh (Axios Interceptor)
```text
[React App] ──(Request to Protected Route)──► [Backend returns 403 (ACCESS-TOKEN or CSRF)]
     │
     └──► [Axios Response Interceptor catches 403]
            ├── If code === "ACCESS-TOKEN" ──► Calls GET /api/v1/refresh
            ├── If code === "CSRF"         ──► Calls GET /api/v1/csrf-token
            └── Automatically retries the original failed request seamlessly!
```

---

## 🐳 Docker Architecture

The entire stack runs inside **4 isolated containers** connected via a private Docker bridge network (`auth-network`):

```text
                        ┌──────────────────────────────────────────────┐
                        │            Docker Network: auth-network      │
                        │                                              │
  Browser :5173 ───────►│  [auth-frontend] (React + Vite, Node 22)     │
                        │         │                                    │
  API Calls :5000 ─────►│  [auth-backend]  (Express 5, Node 22)        │
                        │      ├──► [auth-mongodb] (mongo:7)           │──► Volume: mongo_data
                        │      └──► [auth-redis]   (redis:7-alpine)    │──► Volume: redis_data
                        └──────────────────────────────────────────────┘
```

| Service | Container Name | Image / Base | Port | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `frontend` | `auth-frontend` | `node:22-alpine` | `5173:5173` | Serves the React + Vite frontend (`--host 0.0.0.0`) |
| `backend` | `auth-backend` | `node:22-alpine` | `5000:5000` | Runs the Express REST API as a non-root `node` user |
| `mongodb` | `auth-mongodb` | `mongo:7` | Internal (`27017`) | Stores verified user accounts persistently in `mongo_data` |
| `my-redis` | `auth-redis` | `redis:7-alpine` | Internal (`6379`) | Stores OTPs, email tokens, refresh tokens, rate limits & user cache in `redis_data` |

> **Why aren't MongoDB and Redis ports exposed to your host machine?**  
> For better security! Only `auth-backend` needs to talk to them, so they communicate privately over `auth-network` using service hostnames (`mongodb://mongodb:27017/authentication` and `redis://my-redis:6379`).

---

## 📂 Project Structure

```text
authentication/
├── docker-compose.yml                # Orchestrates frontend, backend, MongoDB & Redis containers
├── backend/
│   ├── Dockerfile                    # Production-ready Node 22 Alpine image (non-root user)
│   ├── .dockerignore                 # Excludes node_modules, logs, and local env files
│   ├── .env.docker                   # Environment variables used by Docker Compose
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.config.js          # MongoDB connection setup
│   │   │   ├── env.config.js         # Environment variable validation & export
│   │   │   ├── html.js               # HTML email templates for OTP & Verification
│   │   │   ├── redis.config.js       # Redis client initialization
│   │   │   └── sendMail.config.js    # Resend email sender utility
│   │   ├── controllers/
│   │   │   └── user.controller.js    # Business logic for auth, OTP, profile, admin
│   │   ├── middlewares/
│   │   │   ├── adminCheckMiddleware.js # Restricts routes to role === "admin"
│   │   │   ├── csrfMiddleware.js     # Verifies x-csrf-token header matches cookie
│   │   │   ├── isAuth.js             # Verifies Access Token & caches user in Redis
│   │   │   └── tryCatch.js           # Async error wrapper for controllers
│   │   ├── routes/
│   │   │   └── user.routes.js        # All /api/v1 authentication endpoints
│   │   ├── schema/
│   │   │   └── user.schema.js        # Mongoose User model (name, email, password, role)
│   │   ├── utils/
│   │   │   └── generateTokens.js     # JWT & CSRF creation, verification, and revocation
│   │   ├── validations/
│   │   │   └── user.validation.js    # Zod schemas for Register & Login
│   │   ├── app.js                    # Express app, CORS, JSON, & cookie-parser setup
│   │   └── server.js                 # Entry point: connects DB + Redis and starts server
│   └── package.json
│
└── frontend/
    ├── Dockerfile                    # Node 22 Alpine image running Vite dev server
    ├── .dockerignore                 # Excludes node_modules and build artifacts
    ├── src/
    │   ├── components/               # Reusable UI (Navbar, HeroSection, AuthCard, FormInput, etc.)
    │   ├── config/
    │   │   ├── apiInterceptor.js     # Axios request/response interceptors (CSRF & Auto-Refresh)
    │   │   ├── axios-config.js       # Base Axios instance with credentials enabled
    │   │   └── token-setting.js      # In-memory CSRF token getter/setter
    │   ├── context/
    │   │   └── AppContext.jsx        # Global auth state (user, isAuth, isLoading, fetchUser)
    │   ├── pages/
    │   │   ├── Home.jsx              # Landing page
    │   │   ├── Login.jsx             # Step 1 of login (Email + Password)
    │   │   ├── Register.jsx          # Registration form UI
    │   │   ├── Verify.jsx            # Email verification page (/verify/:token)
    │   │   ├── VerifyOtp.jsx         # Step 2 of login (6-digit OTP input)
    │   │   ├── Profile.jsx           # Protected user profile & CSRF-protected logout
    │   │   └── Dashboard.jsx         # Admin-only Cyberpunk Telemetry Dashboard
    │   ├── App.jsx                   # React Router routes & ToastContainer
    │   └── main.jsx                  # React DOM root wrapped with ContextProvider
    └── package.json
```

---

## 📡 API Endpoints Reference

All backend routes are prefixed with `/api/v1`:

| Method | Endpoint | Middlewares | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/register` | — | Validates user input, stores pending user in Redis (5m), and emails verification link |
| `GET` | `/api/v1/verify/:token` | — | Verifies email token from Redis and creates the user account in MongoDB |
| `POST` | `/api/v1/login` | — | Validates credentials, generates a 6-digit OTP in Redis, and emails it to the user |
| `POST` | `/api/v1/verifyotp` | — | Verifies the 6-digit OTP and issues `accessToken`, `refreshToken`, and `csrfToken` cookies |
| `GET` | `/api/v1/me` | `isAuth` | Returns the currently logged-in user's profile (served from Redis cache if available) |
| `GET` | `/api/v1/refresh` | — | Validates the `refreshToken` cookie against Redis and issues a new `accessToken` cookie |
| `GET` | `/api/v1/csrf-token` | `isAuth` | Generates and sets a fresh `csrfToken` cookie and returns it in the JSON response |
| `POST` | `/api/v1/logout` | `isAuth`, `csrfTokenVerify` | Revokes the refresh token & user cache in Redis and clears all auth cookies |
| `POST` | `/api/v1/admin` | `isAuth`, `adminCheck` | Protected diagnostic endpoint accessible only to users with `role: "admin"` |

---

## 🚀 Getting Started

You can run the entire application in **one command with Docker** (no need to install Node.js, MongoDB, or Redis locally), or run it manually on your machine.

---

### 🐳 Option 1: Run with Docker (Recommended)

#### Prerequisites
1. **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** (includes Docker Compose)
2. **Resend API Key** (Free account at [Resend.com](https://resend.com/) for sending OTP & verification emails)

#### Steps
1. Create (or update) `backend/.env.docker` with your secrets:
   ```env
   PORT=5000
   NODE_ENV=development

   # Internal Docker service hostnames (already wired in docker-compose.yml)
   MONGO_URI=mongodb://mongodb:27017/authentication
   REDIS_URL=redis://my-redis:6379
   FRONTEND_URL=http://localhost:5173

   # JWT Secrets (replace with your own long random strings)
   ACCESS_TOKEN_SECRET=your_super_secret_access_token_key_here
   REFRESH_TOKEN_SECRET=your_super_secret_refresh_token_key_here

   # Email Service (Resend)
   RESEND_API_KEY=re_your_resend_api_key_here
   APP_NAME=AuthSystem
   ```

2. From the project root directory, build and start all 4 containers:
   ```bash
   docker compose up --build
   ```
   *(Add `-d` to run in the background: `docker compose up --build -d`)*

3. Open the app in your browser:
   - **Frontend:** `http://localhost:5173`
   - **Backend API:** `http://localhost:5000`

#### Useful Docker Commands
```bash
# View live logs from all containers (or a specific one like backend)
docker compose logs -f
docker compose logs -f backend

# Stop containers (keeps your MongoDB & Redis data safe)
docker compose down

# Stop containers AND wipe all stored MongoDB & Redis volume data
docker compose down -v
```

---

### 💻 Option 2: Run Locally (Without Docker)

#### Prerequisites
Make sure you have the following installed or ready:
1. **Node.js** (v18+ / v22 recommended)
2. **MongoDB** (Local instance or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
3. **Redis** (Local Redis server or a free [Upstash](https://upstash.com/) / Redis Cloud URL)
4. **Resend API Key** (Free account at [Resend.com](https://resend.com/))

#### 1️⃣ Backend Setup

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `backend/` root directory:
   ```env
   PORT=5000
   NODE_ENV=development

   # Database & Cache
   MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/auth_db
   REDIS_URL=redis://localhost:6379

   # Frontend URL (for CORS & email verification links)
   FRONTEND_URL=http://localhost:5173

   # JWT Secrets (use any long random strings)
   ACCESS_TOKEN_SECRET=your_super_secret_access_token_key_here
   REFRESH_TOKEN_SECRET=your_super_secret_refresh_token_key_here

   # Email Service (Resend)
   RESEND_API_KEY=re_your_resend_api_key_here
   APP_NAME=AuthSystem
   ```

4. Start the backend server:
   ```bash
   # Development mode (with auto-reload)
   npm run dev

   # Production mode
   npm start
   ```
   The backend will start on **`http://localhost:5000`**.

#### 2️⃣ Frontend Setup

1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will start on **`http://localhost:5173`**.

---

## 🧪 How to Test the Admin Dashboard

By default, newly registered users are assigned `role: "user"`. To explore the **Admin Dashboard (`/dashboard`)**:
1. Register and verify an account.
2. Promote the user to `"admin"` in MongoDB:
   - **If running with Docker:**
     ```bash
     docker exec -it auth-mongodb mongosh authentication --eval 'db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })'
     ```
   - **If running locally / Atlas:** Update the user's `role` field from `"user"` to `"admin"` in your `users` collection.
3. Log out and log back in (this clears the 15-minute Redis user cache so your new role takes effect immediately).
4. Visit `http://localhost:5173/dashboard` and click **"Probe /api/v1/admin"** to test live admin authorization!

---

## 🔒 Security Highlights Summary

| Threat | How This Project Stops It |
| :--- | :--- |
| **XSS (Cross-Site Scripting) Token Theft** | `accessToken` and `refreshToken` are stored in `httpOnly` cookies, making them invisible to `document.cookie`. |
| **CSRF (Cross-Site Request Forgery)** | Uses `sameSite: "lax"` cookies + custom `x-csrf-token` header verification on sensitive `POST` routes. |
| **Brute-Force & Spam Attacks** | Redis rate-limiting keys (`register-rate-limit` & `login-rate-limit`) enforce a 60-second cooldown per IP + Email. |
| **Password Database Leaks** | Passwords are never stored in plain text—hashed with `bcrypt` (10 salt rounds). |
| **NoSQL Injection** | Request payloads are scrubbed with `mongo-sanitize` and validated with `Zod` before querying MongoDB. |
| **Stolen Refresh Tokens** | Refresh tokens are tracked in Redis (`refresh-token-key:<userId>`) and immediately deleted upon logout. |

