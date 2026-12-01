# Tendering Management System (`tendering-management-system`)

A full-stack **Web, Android, and REST/WebSocket Backend** platform for managing institutional procurement and tendering workflows (originally built for Wolaita Sodo University). Both the React web application and native Android application share a single Node.js/Express backend and MongoDB database.

---

## Architecture Overview

```mermaid
flowchart LR
    Web["Web Frontend (React + MUI + Tailwind)\nweb/ -> Vercel"]
    Mobile["Android App (Java/Kotlin + Retrofit)\nmobile/ -> APK / Play Store"]
    Backend["Backend API (Node.js + Express + Socket.IO)\nbackend/ -> Render / Railway / VPS"]
    DB[("MongoDB\n(Local or Atlas)")]
    Cloud["Cloudinary / Local Uploads\nGemini AI · SMTP · Telebirr/Chapa"]

    Web -- "REST (/api) & Socket.IO" --> Backend
    Mobile -- "REST (/api)" --> Backend
    Backend --> DB
    Backend --> Cloud
```

---

## Repository Structure

```text
tendering-management-system/
├── web/                    # React web frontend (deployable to Vercel)
├── mobile/                 # Native Android application (Gradle Kotlin DSL)
├── backend/                # Express REST API, Socket.IO server & MongoDB models
├── docs/                   # Architecture diagrams, specs, guides & screenshots
│   └── screenshots/        # UI screenshots for documentation
├── .env.example            # Root environment variable reference
├── .gitignore              # Monorepo ignore rules (secrets, uploads, build outputs)
└── README.md               # Project documentation
```

---

## Key Features

- **Role-Based Access Control:** Supports Admin, Purchasing Officer, Finance Officer, Tender Committee, Technical Evaluator, and Bidder workflows.
- **End-to-End Tender Lifecycle:** Tender creation, publishing, automated expiry closing, bid submission, technical & financial evaluation, bid comparison, and awarding.
- **Document Privacy & Management:** Secure upload and gated download of tender/bid documents (Cloudinary with local `/uploads` fallback).
- **Payments Integration:** Telebirr (including mock merchant flow) and Chapa payment initiation & verification for tender document access.
- **Real-Time Notifications & Emails:** Live in-app updates via Socket.IO and email notifications via SMTP (Nodemailer).
- **AI Anti-Corruption & Assistant:** Document analysis and procurement assistant powered by Google Gemini (`@google/generative-ai`).
- **Analytics & Audit Trail:** Dashboards, PDF report generation (`jsPDF`), complaint handling, and system audit logs.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Web (`web/`)** | React 19 (`react-scripts`), Material UI 7, Tailwind CSS 3, React Router 7, Recharts, jsPDF, Socket.IO Client |
| **Mobile (`mobile/`)** | Android (Java & Kotlin), Gradle Kotlin DSL, Retrofit 2, OkHttp 3, Glide, MPAndroidChart |
| **Backend (`backend/`)** | Node.js, Express 4, Mongoose 7, Socket.IO 4, JWT, Multer, Cloudinary, Nodemailer, Google Generative AI |
| **Database** | MongoDB (Local or MongoDB Atlas) |

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js** v18+ and **npm**
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) URI)
- **Android Studio** (for building and running `mobile/`)

### 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and configure at minimum:
- `MONGODB_URI` (e.g., `mongodb://localhost:27017/wsutendering` or your Atlas URI)
- `JWT_SECRET` (a strong random string)
- `CORS_ORIGINS=http://localhost:3000,http://localhost:5173`

Optional: seed sample users and tenders:
```bash
node seed-database.js
```

Start the backend server:
```bash
npm start
```
The API and Socket.IO server will run on `http://localhost:5000` (health check: `GET /api/health`).

### 2. Web Frontend Setup (`web/`)

```bash
cd web
npm install
cp .env.example .env
npm start
```
- `web/.env` defaults to `REACT_APP_API_URL=http://localhost:5000`.
- The app runs on `http://localhost:3000`.

### 3. Android App Setup (`mobile/`)

1. Open the `mobile/` directory in **Android Studio**.
2. Let Gradle sync dependencies.
3. By default, debug builds point to `http://10.0.2.2:5000/` (Android Emulator → host `localhost:5000`).
4. To point to a LAN IP or deployed HTTPS backend:
   - Use the **Server Settings** dialog inside the app (Login / Tender List screen), **or**
   - Pass `-PAPI_BASE_URL=https://your-backend-domain.com/` in `mobile/gradle.properties` (or Gradle build command).
5. Run the app on an emulator or physical device.

---

## Core API Endpoints

All endpoints are mounted under `/api` in [backend/server.js](backend/server.js):

| Prefix | Purpose |
|---|---|
| `GET /api/health` | Backend health check |
| `/api/users` | Authentication, registration, profile & role management |
| `/api/tenders` | Tender CRUD, publishing, lifecycle & status |
| `/api/bids` | Bid submission, editing, comparison & bidder views |
| `/api/evaluations` | Technical & financial evaluation workflows |
| `/api/documents` | Tender & bid document uploads/downloads |
| `/api/payments` & `/api/mock-telebirr` | Payment initiation, verification & Telebirr mock flow |
| `/api/notifications` | Real-time & persisted user notifications |
| `/api/complaints` & `/api/feedback` | Bidder complaints and system feedback |
| `/api/analytics` & `/api/audit-logs` | Reporting, analytics & audit trail |

---

## Deployment

> The exact cloud setup used for the live demo (Atlas + Render + Vercel), including every
> environment variable and the fixes for common errors, is documented in
> [docs/CLOUD_DEPLOYMENT_RUNBOOK.md](docs/CLOUD_DEPLOYMENT_RUNBOOK.md).

### Web Frontend → Vercel
1. Import this repository in **Vercel** and set the **Root Directory** to `web`.
2. Set the environment variable:
   - `REACT_APP_API_URL=https://your-backend-domain.com`
3. Build command: `npm run build` | Output directory: `build` (`web/vercel.json` handles SPA routing).

### Backend API → Render / Railway / VPS
1. Deploy the `backend/` directory as a Node.js web service (`npm start`).
2. Configure environment variables from `backend/.env.example`:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `JWT_SECRET=<strong-secret>`
   - `FRONTEND_URL=https://your-vercel-app.vercel.app`
   - `CORS_ORIGINS=https://your-vercel-app.vercel.app`
   - `CLOUDINARY_*` (recommended in production since container filesystems are ephemeral)
3. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for VPS + Nginx + PM2 instructions.

### Android App → Deployed Backend
- Build with `API_BASE_URL=https://your-backend-domain.com/` in `mobile/gradle.properties` (or enter the `https://` URL in the in-app **Server Settings** dialog).

---

## Documentation & Screenshots

- Detailed architecture, use-case specs, and implementation guides are available in [docs/](docs/).
- Screenshots live in [docs/screenshots/](docs/screenshots/):

### Web Portal
![WSU Tendering System Web Portal](docs/screenshots/web-home.jpg)

