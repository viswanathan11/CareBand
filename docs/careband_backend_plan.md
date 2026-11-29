# CareBand — Unified Backend Plan

**Document:** `backend_plan.md`  
**Version:** 1.2 — Reconciled Prototype Specification (Dec 4 Target)  
**Status:** Ready for implementation (aligned 1:1 with `frontend_plan.md` and `docs/careband_ui_reference.png`)

---

## 1. Purpose

This document defines the backend architecture, database schema, unified `/api/v1` API contract, security requirements, and implementation sequence for the **CareBand** Smart Healthcare Monitoring System.

The initial goal is a working Android prototype for the **December 4, 2026** demonstration supporting:
* Google OAuth authentication via Firebase ID token verification (Screen 1)
* Band Owner and Monitor user journeys (Screens 2–11)
* Personal, medical, and emergency setup (relatives, preferred hospital, ambulance contact — Screens 5–7)
* Five-digit monitoring code generation, verification, and revocable access sessions (Screens 8–10)
* Single BLE monitoring device association per patient (Screen 4)
* Standardized JSON vitals ingestion (`POST /api/v1/vitals`) plus a development/demo simulator endpoint (`POST /api/v1/vitals/simulate`)
* Real-time dashboard updates via Socket.IO (`vitals:update`, `location:update`, `device:status`, `alert:created`, `sms:status`) and push notifications via Firebase Cloud Messaging (FCM)
* Emergency alert lifecycle, backend SMS gateway notifications (`✓ Sent` statuses on Screen 11), and ambulance request tracking

---

## 2. Confirmed Architecture & Decisions

| Area | Decision |
| :--- | :--- |
| **Product Target** | Working Prototype MVP (December 4 deadline) |
| **Mobile Application** | React Native (TypeScript, bare CLI / native dev build — no Expo Go) |
| **Backend Runtime** | Node.js + Express.js (TypeScript or modular JS) |
| **Database & ORM** | PostgreSQL + Prisma |
| **Authentication** | Google OAuth (Firebase Auth on mobile $\rightarrow$ `firebase-admin` on backend $\rightarrow$ App JWT) |
| **User Roles** | Unified `users` account supporting both **Band Owner (Patient)** and **Monitor (Caregiver)** modes |
| **Monitoring Access** | Backend-generated 5-digit access code $\rightarrow$ Scoped session token |
| **Hardware Boundary** | Hardware $\rightarrow$ BLE $\rightarrow$ Mobile `bleAdapter.ts` $\rightarrow$ HTTPS REST (`POST /api/v1/vitals`) $\rightarrow$ Backend |
| **Devices per Patient** | One registered wearable per patient |
| **Real-Time Updates** | Socket.IO (`vitals:update`, `location:update`, `device:status`, `alert:created`, `sms:status`) |
| **Emergency SMS** | Dual-layer: Backend SMS gateway when online; native Android SMS composer (`react-native-sms`) fallback when offline |

### Important Software-Hardware Boundary
The agreed data path is:

**Monitoring Hardware (Friend) $\rightarrow$ BLE Notifications $\rightarrow$ Mobile `bleAdapter.ts` $\rightarrow$ `POST /api/v1/vitals` $\rightarrow$ Node.js Backend $\rightarrow$ PostgreSQL**

* **Hardware Developer (Friend):** Owns sensors, microcontroller firmware, and BLE peripheral GATT services/characteristics. He only needs to update `src/services/bluetooth/bleAdapter.ts` in the mobile app if his UUIDs or raw packet formats change.
* **Software Developer (You):** Own the React Native app, Node.js backend, PostgreSQL database, Socket.IO server, and emergency/notification services. Your backend never communicates directly with BLE hardware.

---

## 3. High-Level System Architecture

```text
┌────────────────────────────────────────────────────────┐
│              Monitoring Hardware (Friend)              │
│       Sensors + Microcontroller + BLE Peripheral       │
└───────────────────────────┬────────────────────────────┘
                            │ BLE Notifications
                            ▼
┌────────────────────────────────────────────────────────┐
│           React Native Mobile App (Android)            │
│                                                        │
│  [bleAdapter.ts] ──► VitalsService ──► Axios Client    │
│  Firebase Google Auth | GPS Location | Offline SMS     │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS REST (/api/v1) + Socket.IO
                            ▼
┌────────────────────────────────────────────────────────┐
│               Node.js + Express Backend                │
│                                                        │
│  Auth (Firebase) | Users & Medical | Devices           │
│  Monitoring (5-Digit Code) | Vitals & Simulator        │
│  Locations | Contacts | Alerts & SMS | Ambulance       │
└───────────────────────────┬────────────────────────────┘
                            │ Prisma ORM
                            ▼
┌────────────────────────────────────────────────────────┐
│                  PostgreSQL Database                   │
└────────────────────────────────────────────────────────┘

External Integrations:
- Firebase Admin SDK (Verify Google ID Tokens + FCM Push)
- SMS Gateway Provider (e.g., MSG91 / Twilio for online emergency SMS)
```

---

## 4. Backend Technology Stack

| Technology | Purpose |
| :--- | :--- |
| **Node.js (LTS)** | Backend runtime environment |
| **Express.js** | REST API framework |
| **PostgreSQL** | Relational database |
| **Prisma** | Database schema, migrations, and type-safe queries |
| **firebase-admin** | Verifying Google OAuth ID tokens and sending FCM push notifications |
| **jsonwebtoken** | Issuing and verifying app-level JWT access/refresh tokens |
| **Socket.IO** | Authenticated real-time dashboard broadcasts |
| **Zod** | Request body, query, and environment variable validation |
| **express-rate-limit** | Brute-force protection on 5-digit code verification and auth routes |

---

## 5. Backend Project Structure

```text
backend/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── config/
│   │   ├── database.js
│   │   ├── environment.js
│   │   └── firebase.js
│   ├── middleware/
│   │   ├── authenticate.js
│   │   ├── authorize.js
│   │   ├── validate.js
│   │   ├── rateLimiter.js
│   │   └── errorHandler.js
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── devices/
│   │   ├── monitoring/
│   │   ├── vitals/
│   │   ├── locations/
│   │   ├── contacts/
│   │   ├── alerts/
│   │   ├── ambulance/
│   │   └── notifications/
│   ├── sockets/
│   │   └── socketManager.js
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 6. Database Plan & Prisma Schema

All tables use UUID primary keys, UTC timestamps, and indexed lookup columns. Because users authenticate via Google OAuth, local passwords (`password_hash`) are omitted in favor of `firebase_uid`.

### 6.1 Core Tables Summary

| Table | Purpose |
| :--- | :--- |
| `users` | Google identity (`firebase_uid`), email, name, phone, FCM token |
| `patient_profiles` | Owner biodata (DOB, gender, blood group) and preferred hospital/ambulance details |
| `medical_records` | Existing conditions, current illnesses, allergies, medications, medical history |
| `devices` | One registered wearable per patient (`device_identifier`, battery, connection status) |
| `vital_readings` | Heart rate, $\text{SpO}_2$, temperature, blood pressure (`BLE_DEVICE` or `SIMULATED`) |
| `monitoring_codes` | Hashed 5-digit access codes generated for band owners |
| `monitoring_sessions` | Historical and active monitor-to-patient viewing sessions created after code verification |
| `emergency_contacts` | Relatives, hospital, and ambulance phone numbers per patient |
| `locations` | Wearer GPS latitude, longitude, accuracy, and timestamp |
| `emergency_alerts` | Triggered alerts, severity, lifecycle status, and SMS delivery tracking (`smsRelativesSent`, `smsHospitalSent`, `smsAmbulanceSent`) |
| `ambulance_requests` | Ambulance assistance requests with pickup coordinates and status |
| `refresh_tokens` | Hashed session refresh tokens |

### 6.2 Database Relationship Diagram

```text
User 1 ── 0..1 PatientProfile
PatientProfile 1 ── 0..1 MedicalRecord
PatientProfile 1 ── 0..1 Device
PatientProfile 1 ── * VitalReadings
PatientProfile 1 ── * MonitoringCodes
MonitoringCode 1 ── * MonitoringSessions
User           1 ── * MonitoringSessions (as Monitor)
PatientProfile 1 ── * EmergencyContacts
PatientProfile 1 ── * Locations
PatientProfile 1 ── * EmergencyAlerts
EmergencyAlert 1 ── * AmbulanceRequests
```

### 6.3 Ready-to-Use `schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum DeviceStatus {
  REGISTERED
  CONNECTED
  DISCONNECTED
}

enum VitalType {
  HEART_RATE
  SPO2
  TEMPERATURE
  BLOOD_PRESSURE
}

enum ReadingSource {
  BLE_DEVICE
  SIMULATED
}

enum ContactType {
  RELATIVE
  HOSPITAL
  AMBULANCE
}

enum AlertType {
  MANUAL_SOS
  VITAL_THRESHOLD
}

enum AlertStatus {
  OPEN
  ACKNOWLEDGED
  RESOLVED
  CANCELLED
}

enum AlertSeverity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

model User {
  id           String   @id @default(uuid())
  firebaseUid  String   @unique @map("firebase_uid")
  email        String   @unique
  name         String
  phone        String?
  avatarUrl    String?  @map("avatar_url")
  fcmToken     String?  @map("fcm_token")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  patientProfile     PatientProfile?
  monitoringSessions MonitoringSession[] @relation("MonitorUser")
  refreshTokens      RefreshToken[]

  @@map("users")
}

model PatientProfile {
  id                     String    @id @default(uuid())
  userId                 String    @unique @map("user_id")
  dateOfBirth            DateTime? @map("date_of_birth")
  gender                 String?
  bloodGroup             String?   @map("blood_group")
  preferredHospitalName  String?   @map("preferred_hospital_name")
  preferredHospitalPhone String?   @map("preferred_hospital_phone")
  preferredHospitalAddr  String?   @map("preferred_hospital_addr")
  ambulanceServiceName   String?   @map("ambulance_service_name")
  ambulancePhone         String?   @map("ambulance_phone")
  createdAt              DateTime  @default(now()) @map("created_at")
  updatedAt              DateTime  @updatedAt @map("updated_at")

  user               User                @relation(fields: [userId], references: [id], onDelete: Cascade)
  medicalRecord      MedicalRecord?
  device             Device?
  vitalReadings      VitalReading[]
  monitoringCodes    MonitoringCode[]
  monitoringSessions MonitoringSession[] @relation("TargetPatient")
  emergencyContacts  EmergencyContact[]
  locations          Location[]
  emergencyAlerts    EmergencyAlert[]
  ambulanceRequests  AmbulanceRequest[]

  @@map("patient_profiles")
}

model MedicalRecord {
  id               String   @id @default(uuid())
  patientId        String   @unique @map("patient_id")
  conditions       String[] @default([])
  currentIllnesses String[] @default([]) @map("current_illnesses")
  allergies        String[] @default([])
  medications      String[] @default([])
  medicalHistory   String?  @map("medical_history")
  updatedAt        DateTime @updatedAt @map("updated_at")

  patient PatientProfile @relation(fields: [patientId], references: [id], onDelete: Cascade)

  @@map("medical_records")
}

model Device {
  id               String       @id @default(uuid())
  patientId        String       @unique @map("patient_id")
  deviceIdentifier String       @unique @map("device_identifier")
  deviceName       String       @map("device_name")
  batteryLevel     Int?         @map("battery_level")
  status           DeviceStatus @default(REGISTERED)
  lastSeenAt       DateTime?    @map("last_seen_at")
  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")

  patient       PatientProfile @relation(fields: [patientId], references: [id], onDelete: Cascade)
  vitalReadings VitalReading[]

  @@map("devices")
}

model VitalReading {
  id             String        @id @default(uuid())
  patientId      String        @map("patient_id")
  deviceId       String?       @map("device_id")
  type           VitalType
  value          Float?
  systolic       Int?
  diastolic      Int?
  unit           String
  source         ReadingSource @default(BLE_DEVICE)
  idempotencyKey String?       @unique @map("idempotency_key")
  recordedAt     DateTime      @map("recorded_at")
  receivedAt     DateTime      @default(now()) @map("received_at")

  patient PatientProfile @relation(fields: [patientId], references: [id], onDelete: Cascade)
  device  Device?        @relation(fields: [deviceId], references: [id], onDelete: SetNull)

  @@index([patientId, recordedAt])
  @@map("vital_readings")
}

model MonitoringCode {
  id        String    @id @default(uuid())
  patientId String    @map("patient_id")
  codeHash  String    @map("code_hash")
  isActive  Boolean   @default(true) @map("is_active")
  expiresAt DateTime? @map("expires_at")
  createdAt DateTime  @default(now()) @map("created_at")
  revokedAt DateTime? @map("revoked_at")

  patient  PatientProfile      @relation(fields: [patientId], references: [id], onDelete: Cascade)
  sessions MonitoringSession[]

  @@map("monitoring_codes")
}

model MonitoringSession {
  id               String    @id @default(uuid())
  monitoringCodeId String    @map("monitoring_code_id")
  patientId        String    @map("patient_id")
  monitorUserId    String    @map("monitor_user_id")
  isActive         Boolean   @default(true) @map("is_active")
  createdAt        DateTime  @default(now()) @map("created_at")
  revokedAt        DateTime? @map("revoked_at")

  monitoringCode MonitoringCode @relation(fields: [monitoringCodeId], references: [id], onDelete: Cascade)
  patient        PatientProfile @relation("TargetPatient", fields: [patientId], references: [id], onDelete: Cascade)
  monitorUser    User           @relation("MonitorUser", fields: [monitorUserId], references: [id], onDelete: Cascade)

  // Non-unique index so revoked monitors can re-join with a new code without DB constraint collisions
  @@index([patientId, monitorUserId, isActive])
  @@map("monitoring_sessions")
}

model EmergencyContact {
  id           String      @id @default(uuid())
  patientId    String      @map("patient_id")
  type         ContactType @default(RELATIVE)
  name         String
  relationship String?
  phone        String
  isPrimary    Boolean     @default(false) @map("is_primary")
  createdAt    DateTime    @default(now()) @map("created_at")
  updatedAt    DateTime    @updatedAt @map("updated_at")

  patient PatientProfile @relation(fields: [patientId], references: [id], onDelete: Cascade)

  @@map("emergency_contacts")
}

model Location {
  id         String   @id @default(uuid())
  patientId  String   @map("patient_id")
  latitude   Float
  longitude  Float
  accuracy   Float?
  recordedAt DateTime @map("recorded_at")
  receivedAt DateTime @default(now()) @map("received_at")

  patient PatientProfile @relation(fields: [patientId], references: [id], onDelete: Cascade)

  @@index([patientId, recordedAt])
  @@map("locations")
}

model EmergencyAlert {
  id               String        @id @default(uuid())
  patientId        String        @map("patient_id")
  type             AlertType
  status           AlertStatus   @default(OPEN)
  severity         AlertSeverity @default(HIGH)
  triggerMetric    String?       @map("trigger_metric")
  triggerValue     String?       @map("trigger_value")
  latitude         Float?
  longitude        Float?
  smsRelativesSent Boolean       @default(false) @map("sms_relatives_sent")
  smsHospitalSent  Boolean       @default(false) @map("sms_hospital_sent")
  smsAmbulanceSent Boolean       @default(false) @map("sms_ambulance_sent")
  triggeredAt      DateTime      @default(now()) @map("triggered_at")
  acknowledgedAt   DateTime?     @map("acknowledged_at")
  resolvedAt       DateTime?     @map("resolved_at")

  patient           PatientProfile     @relation(fields: [patientId], references: [id], onDelete: Cascade)
  ambulanceRequests AmbulanceRequest[]

  @@index([patientId, status])
  @@map("emergency_alerts")
}

model AmbulanceRequest {
  id          String   @id @default(uuid())
  alertId     String?  @map("alert_id")
  patientId   String   @map("patient_id")
  latitude    Float
  longitude   Float
  status      String   @default("REQUESTED")
  requestedAt DateTime @default(now()) @map("requested_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  alert   EmergencyAlert? @relation(fields: [alertId], references: [id], onDelete: SetNull)
  patient PatientProfile  @relation(fields: [patientId], references: [id], onDelete: Cascade)

  @@map("ambulance_requests")
}

model RefreshToken {
  id        String    @id @default(uuid())
  userId    String    @map("user_id")
  tokenHash String    @unique @map("token_hash")
  expiresAt DateTime  @map("expires_at")
  revokedAt DateTime? @map("revoked_at")
  createdAt DateTime  @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("refresh_tokens")
}
```

---

## 7. Unified API Contract (`/api/v1`)

These endpoints match `frontend_plan.md` 1:1 so mobile and backend code connect without mismatches.

### 7.1 Authentication
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/google` | Verify Firebase Google ID token; create/fetch user; return app JWT + refresh token |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token and issue new access JWT |
| `POST` | `/api/v1/auth/logout` | Revoke refresh token and clear FCM token |

### 7.2 User & Medical Profiles
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/users/me` | Get authenticated user account + owner profile + active 5-digit band code |
| `PUT` | `/api/v1/users/profile` | Create/update personal biodata, preferred hospital, and ambulance number |
| `GET` | `/api/v1/users/medical-profile` | Get owner's medical conditions, allergies, and medications |
| `PUT` | `/api/v1/users/medical-profile` | Create/update medical conditions, allergies, and medications |

### 7.3 Device Management
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/devices/register` | Link scanned BLE device identifier (e.g., `CareBand_4F2A`) to the authenticated owner |
| `GET` | `/api/v1/devices/me` | Get owner's currently registered wearable and battery/connection state |
| `POST` | `/api/v1/devices/status` | Update connection status (`CONNECTED`/`DISCONNECTED`) and battery % |
| `DELETE` | `/api/v1/devices/:deviceId` | Unpair/unregister wearable from owner account |

### 7.4 Monitoring Code & Sessions
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/monitoring/code` | Generate (or regenerate) a unique 5-digit monitoring code for the owner |
| `POST` | `/api/v1/monitoring/verify` | Verify a 5-digit code (rate-limited); deactivate any prior session for that pair and create a new active `MonitoringSession` |
| `GET` | `/api/v1/monitoring/active` | List active monitoring sessions (both people you monitor and people monitoring you) |
| `DELETE` | `/api/v1/monitoring/:sessionId` | Revoke a monitor's access session (`isActive: false`, `revokedAt: now()`) |

### 7.5 Health Vitals & Demo Simulator
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/vitals` | Upload normalized BLE readings (single or batch) from mobile app; evaluates thresholds (forces `source: SIMULATED` for `BLOOD_PRESSURE` unless validated hardware is flagged) |
| `POST` | `/api/v1/vitals/simulate` | Inject simulated normal or critical readings (e.g., `HR: 124 bpm`) for December 4 presentation testing (**disabled when `NODE_ENV === 'production'`**) |
| `GET` | `/api/v1/vitals/latest/:userId` | Get latest HR, $\text{SpO}_2$, temperature, and BP for owner or authorized monitor |
| `GET` | `/api/v1/vitals/history/:userId` | Get paginated historical readings filtered by vital type and date range |

### 7.6 GPS Location
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/location` | Upload wearer's latest mobile GPS coordinates |
| `GET` | `/api/v1/location/:userId` | Get wearer's latest GPS coordinates (for owner or authorized monitor) |
| `GET` | `/api/v1/location/history/:userId` | Get wearer's recent location trail |

### 7.7 Emergency Contacts
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/contacts` | List owner's emergency relatives, hospital, and ambulance contacts |
| `POST` | `/api/v1/contacts` | Add a new emergency contact |
| `PUT` | `/api/v1/contacts/:contactId` | Update an existing contact |
| `DELETE` | `/api/v1/contacts/:contactId` | Remove an emergency contact |

### 7.8 Emergency Alerts & Ambulance Workflow
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/v1/alerts` | Trigger manual SOS or vital-threshold alert; dispatches backend SMS + FCM push |
| `GET` | `/api/v1/alerts/history` | List alert history for owner or monitored patient |
| `GET` | `/api/v1/alerts/:alertId` | Get alert details and SMS delivery status (`smsRelativesSent`, `smsHospitalSent`, `smsAmbulanceSent`) |
| `POST` | `/api/v1/alerts/:alertId/acknowledge` | Acknowledge active emergency alert |
| `POST` | `/api/v1/ambulance/request` | Log ambulance assistance request with GPS coordinates (prototype workflow) |
| `GET` | `/api/v1/ambulance/:requestId/status` | Check ambulance request status |

---

## 8. Standardized Data & Socket.IO Contracts

### 8.1 Normalized Vitals Upload Payload (`POST /api/v1/vitals`)
The mobile `bleAdapter.ts` converts raw hardware packets into this exact schema before calling `POST /api/v1/vitals`:

```json
{
  "deviceIdentifier": "CareBand_4F2A",
  "batteryLevel": 87,
  "recordedAt": "2026-11-27T10:30:00.000Z",
  "source": "BLE_DEVICE",
  "readings": [
    { "type": "HEART_RATE", "value": 78, "unit": "bpm" },
    { "type": "SPO2", "value": 98, "unit": "%" },
    { "type": "TEMPERATURE", "value": 36.6, "unit": "°C" },
    { "type": "BLOOD_PRESSURE", "systolic": 120, "diastolic": 80, "unit": "mmHg", "source": "SIMULATED" }
  ]
}
```

### 8.2 Socket.IO Events
Clients authenticate on handshake using their JWT and join room `patient:${patientUserId}` only after the backend verifies ownership or an active `MonitoringSession`.

| Event Name | Direction | Payload Summary |
| :--- | :--- | :--- |
| `vitals:update` | Server $\rightarrow$ Client | Latest vital readings, `source`, and `recordedAt` timestamp |
| `location:update` | Server $\rightarrow$ Client | Latest `latitude`, `longitude`, `accuracy`, and `recordedAt` |
| `device:status` | Server $\rightarrow$ Client | `status` (`CONNECTED`/`DISCONNECTED`), `batteryLevel`, `lastSeenAt` |
| `alert:created` | Server $\rightarrow$ Client | New `EmergencyAlert` object with trigger reason and coordinates |
| `sms:status` | Server $\rightarrow$ Client | Updated `smsRelativesSent`, `smsHospitalSent`, `smsAmbulanceSent` flags |

---

## 9. Security, Safety & Prototype Guardrails

* **5-Digit Code Security:** Store only a SHA-256 hash of the 5-digit code in `monitoring_codes`. Enforce `express-rate-limit` (max 5 verification attempts per 15 minutes per user) on `POST /api/v1/monitoring/verify` to prevent brute-force guessing.
* **Blood Pressure & Simulated Readings:** Force `source: "SIMULATED"` on `BLOOD_PRESSURE` readings unless validated BP hardware is confirmed, and guard `POST /api/v1/vitals/simulate` so it only runs when `NODE_ENV !== 'production'`.
* **Emergency Disclaimer:** Crossing a numeric vital threshold triggers an alert workflow, not a medical diagnosis. Prototype ambulance requests record coordinates and notify configured contacts rather than claiming live public emergency dispatch.
* **Offline SMS Fallback:** When the mobile device has no internet connection, the app detects threshold breaches locally and opens Android's native SMS composer (`react-native-sms`) pre-filled with the patient's vitals and last GPS coordinates, avoiding restricted `SEND_SMS` background permissions.

---

## 10. Environment Variables (`.env.example`)

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/careband
JWT_SECRET=replace_with_secure_random_string
JWT_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_DAYS=30
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CLIENT_EMAIL=your-firebase-admin-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
SMS_GATEWAY_API_KEY=optional_for_demo
CORS_ORIGIN=http://localhost:8081
```

---

## 11. Implementation Sequence (Before Dec 4)

1. **Initialize Backend & Prisma:** Set up Node.js + Express, apply `schema.prisma` above, and run `npx prisma migrate dev --name init`.
2. **Auth & Profiles:** Implement `POST /api/v1/auth/google` (Firebase token verification + JWT) and `/users/profile` + `/users/medical-profile`.
3. **Monitoring Codes & Contacts:** Implement 5-digit code generation/verification (allowing revoked monitors to re-verify) and emergency contact CRUD.
4. **Vitals Ingestion & Simulator:** Build `POST /api/v1/vitals` and dev-guarded `POST /api/v1/vitals/simulate`, wired to Socket.IO `vitals:update` broadcasts.
5. **Location, Alerts & SMS:** Implement GPS endpoints, threshold evaluation, SMS delivery flags (`smsRelativesSent`, `smsHospitalSent`, `smsAmbulanceSent`), and `alert:created` broadcasts.
6. **Connect Mobile App:** Point React Native Axios + Socket.IO client to your LAN IP (`http://<YOUR_LAN_IP>:5000/api/v1`) or USB `adb reverse tcp:5000 tcp:5000` (`http://localhost:5000/api/v1`) and verify end-to-end flows with simulated data before your friend plugs in the hardware via `bleAdapter.ts`.