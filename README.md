# Doctor Tracker — REST API Server (Backend)

## Description

**Doctor Tracker Server** is a standalone Node.js, Express 5, and native MongoDB REST API powering the Doctor Tracker administrative portal. It provides secure JWT `HttpOnly`-cookie authentication, Zod request validation, indexed doctor and patient management with server-side search/filtering/pagination, and MongoDB Aggregation Pipeline analytics for the admin dashboard.

---

## Setup Guide

### Prerequisites
- Node.js 20+
- MongoDB Atlas (or local MongoDB instance)

### 1. Clone & Install
```bash
git clone https://github.com/sabbirckc/doctor-tracker-server.git
cd doctor-tracker-server
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the project root:
```env
MONGODB_URI=your_mongodb_connection_string
PORT=8000
CLIENT_URL=http://localhost:3000
JWT_SECRET=your_strong_jwt_secret
JWT_EXPIRES_IN=7d
```

### 3. Seed Admin (+ Optional Demo Data) & Start Server
```bash
npm run seed
npm run seed:demo
npm run dev
```
The API runs at [http://localhost:8000](http://localhost:8000) (`GET /api/health` confirms MongoDB connectivity).

---

## System Architecture

```text
src/
├── app.js                 # Express app, Helmet, CORS, JSON parser, routes, error handler
├── config/db.js           # Native MongoClient connection & lifecycle helpers
├── models/                # Collection getters & startup index initializers (User, Doctor, Patient)
├── validators/            # Zod schemas for auth, doctors, patients, and dashboard queries
├── middlewares/           # requireAuth, requireAdmin, Zod validate, notFound & errorHandler
├── controllers/           # Route business logic & MongoDB aggregation pipelines
├── routes/                # /api/auth, /api/doctors, /api/patients, /api/dashboard
└── utils/                 # AppError & ObjectId validation helper
scripts/
└── seedAdmin.js           # Idempotent default admin account seeder
```

### REST API Endpoints
- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Doctors:** `GET /api/doctors`, `GET /api/doctors/filters`, `POST /api/doctors`, `GET /api/doctors/:id`, `GET /api/doctors/:id/patients`, `POST /api/doctors/:id/patients`, `DELETE /api/doctors/:id/patients/:patientId`
- **Patients:** `GET /api/patients`, `GET /api/patients/filters`, `PATCH /api/patients/:id`, `DELETE /api/patients/:id`
- **Dashboard:** `GET /api/dashboard/stats?days=30`

---

## Technical Decisions

1. **Native MongoDB Driver + Startup Index Initialization:** Using `MongoClient` directly with `ensureUserIndexes`, `ensureDoctorIndexes`, and `ensurePatientIndexes` gives full control over compound indexes (`{ specialization: 1, createdAt: -1 }`, `{ doctorId: 1, createdAt: -1 }`, `{ condition: 1, createdAt: -1 }`) and aggregation pipelines without ORM overhead.
2. **HttpOnly Cookie JWT + Strict Zod Validation:** Issuing signed JWTs in `HttpOnly` cookies mitigates XSS token theft, while a reusable Zod `validate` middleware validates `params`, `query`, and `body` cleanly (storing parsed values on `req.validated` for Express 5 compatibility).

---

## Repositories
- **Backend Repository:** https://github.com/sabbirckc/doctor-tracker-server
- **Frontend Repository:** https://github.com/sabbirckc/doctor-tracker
