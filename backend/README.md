# CareBand Backend

Node.js + Express + Prisma + Socket.IO backend for the CareBand Smart Healthcare Monitoring System, configured for Neon PostgreSQL.

## Setup

1. Copy `.env.example` to `.env` and fill in your Neon PostgreSQL and Firebase Admin credentials:
   ```bash
   cp .env.example .env
   ```
   - `DATABASE_URL`: Neon pooled connection string (`?sslmode=require`)
   - `DIRECT_URL`: Neon direct connection string (`?sslmode=require`) for Prisma migrations
   - `CORS_ORIGIN`: Mobile/dev origin (default `http://localhost:8081`)

2. Install dependencies and generate Prisma Client:
   ```bash
   npm install
   npx prisma generate
   ```

3. Push schema or run migrations against Neon PostgreSQL:
   ```bash
   npx prisma migrate dev --name init
   ```

4. Start the server:
   ```bash
   npm run dev
   ```

## Implemented `/api/v1` Modules

- **Auth**: `POST /auth/google`, `POST /auth/refresh`, `POST /auth/logout`
- **Users & Medical Profile**: `GET /users/me`, `PUT /users/profile`, `GET /users/medical-profile`, `PUT /users/medical-profile`
- **Devices**: `POST /devices/register`, `GET /devices/me`, `POST /devices/status`, `DELETE /devices/:deviceId`
- **Monitoring**: `POST /monitoring/code`, `POST /monitoring/verify` (rate-limited), `GET /monitoring/active`, `DELETE /monitoring/:sessionId`
- **Vitals**: `POST /vitals`, `POST /vitals/simulate` (non-production only), `GET /vitals/latest/:userId`, `GET /vitals/history/:userId`
- **Location**: `POST /location`, `GET /location/:userId`, `GET /location/history/:userId`
- **Contacts**: `GET /contacts`, `POST /contacts`, `PUT /contacts/:contactId`, `DELETE /contacts/:contactId`
- **Alerts & Ambulance**: `POST /alerts`, `GET /alerts/history`, `GET /alerts/:alertId`, `POST /alerts/:alertId/acknowledge`, `POST /ambulance/request`, `GET /ambulance/:requestId/status`

## Socket.IO Events

Authenticate with JWT via `auth: { token }` or `Authorization: Bearer <token>`, then join authorized rooms via `room:join` (`{ patientUserId }`) to receive:
- `vitals:update`
- `location:update`
- `device:status`
- `alert:created`
- `sms:status`
