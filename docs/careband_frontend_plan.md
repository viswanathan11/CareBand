# CareBand — Mobile Application Development Plan

**Document:** `frontend_plan.md`  
**Project:** Smart Healthcare Monitoring System  
**Platform:** Android (initial MVP)  
**Framework:** React Native CLI + TypeScript (No Expo Go)  
**Development Tool:** Antigravity  
**Backend:** Node.js REST API (`/api/v1`) + Socket.IO  
**Visual Reference:** `docs/careband_ui_reference.png` (Screens 1–11)  
**Hardware Boundary:** Isolated inside `src/services/bluetooth/bleAdapter.ts`  
**Version:** 1.1 — Visual & API Reconciled Specification

---

# 1. Project Overview

CareBand is a wearable-based healthcare monitoring application that allows users to monitor their health vitals and location through a connected wearable device.

The application supports two user modes within a single authenticated account:

1. **Band Owner:** A user who pairs a wearable band, sets up medical/emergency details, and generates a 5-digit monitoring code.
2. **Monitor:** A family member or caregiver who enters a 5-digit code to view another user's live vitals, location, and emergency alerts.

### Software-Hardware Division of Work

* **You (Software):** Build the entire React Native mobile application and Node.js backend.
* **Your Friend (Hardware):** Builds the wearable hardware/firmware and owns **only** `src/services/bluetooth/bleAdapter.ts` to map his BLE service/characteristic UUIDs and raw byte packets into CareBand's standard JSON vitals structure.

## 1.1 Core Features

* Google OAuth authentication via Firebase Authentication.
* Wearable device scanning and Bluetooth Low Energy (BLE) pairing.
* Personal and medical profile management.
* Emergency hospital, ambulance, and relative contact configuration.
* Unique backend-generated five-digit monitoring code.
* Live health vitals dashboard (with simulated/demo mode support).
* Live GPS location tracking via mobile device.
* Remote monitoring dashboard with Socket.IO real-time updates.
* Wearable battery monitoring and connection status.
* Dual-layer emergency alerts: backend SMS/push when online + native Android SMS composer (`react-native-sms`) fallback when offline.
* Health readings and alert history.

## 1.2 Supported Health Parameters

| Parameter | Unit | Source | UI Notes |
| :--- | :--- | :--- | :--- |
| **Heart Rate** | BPM | Wearable (`bleAdapter.ts`) | Live metric (e.g., `78 bpm`) |
| **Blood Oxygen** | $\text{SpO}_2$ % | Wearable (`bleAdapter.ts`) | Live metric (e.g., `98 %`) |
| **Body Temperature** | °C | Wearable (`bleAdapter.ts`) | Live metric (e.g., `36.6 °C`) |
| **Blood Pressure** | mmHg | Simulated / Demo | Always display a `"Prototype - Demo"` subtitle/badge unless validated BP hardware is connected |
| **Battery** | % | Wearable (`bleAdapter.ts`) | Full-width progress bar card (e.g., `87%`) |
| **GPS Location** | Lat / Lng | Mobile Phone | Embedded mini-map card with `"Updated just now"` timestamp |

---

# 2. Technology Stack

| Purpose | Library / Technology |
| :--- | :--- |
| **Mobile Framework** | React Native (`@react-native-community/cli` — bare native Android project) |
| **Language** | TypeScript |
| **Navigation** | React Navigation (`@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`) |
| **UI Styling** | React Native `StyleSheet` + centralized theme tokens |
| **Bluetooth (BLE)** | `react-native-ble-plx` |
| **Permissions** | `react-native-permissions` |
| **API Client** | `axios` |
| **Server State** | `@tanstack/react-query` |
| **Realtime Updates** | `socket.io-client` |
| **Google Auth** | `@react-native-firebase/app`, `@react-native-firebase/auth`, `@react-native-google-signin/google-signin` |
| **Push Notifications** | `@react-native-firebase/messaging` |
| **Offline SMS Fallback** | `react-native-sms` (opens pre-filled native SMS composer without restricted `SEND_SMS` permission) |
| **Forms & Validation** | `react-hook-form` + `zod` |
| **Secure Storage** | `react-native-keychain` (JWT storage) & `react-native-mmkv` (offline reading cache) |
| **Maps & GPS** | `react-native-maps` + `react-native-geolocation-service` |
| **Icons & Dates** | `lucide-react-native` + `date-fns` |

**Build Requirement:** Do **not** use Expo Go. `react-native-ble-plx`, `react-native-mmkv`, and `react-native-keychain` require native Android compilation (`npx react-native run-android`) and must be tested on a physical Android device for BLE.

---

# 3. UI/UX Design System

Antigravity must strictly match `docs/careband_ui_reference.png`: a **minimal, light-mode healthcare interface** with soft mint/teal accents and rounded white cards.

## 3.1 Color Palette

| Token | Hex Color | Usage |
| :--- | :--- | :--- |
| **Primary** | `#159B78` | Primary CTA buttons (`Allow & Continue`, `Next`, `Finish Setup`, `Monitor Now`), progress bars, active tab icons |
| **Primary Dark** | `#173B37` | Brand logo accents, dark text highlights |
| **Background** | `#F5F8F7` | Main screen background across all screens |
| **Card** | `#FFFFFF` | Elevated rounded cards (`borderRadius: 14`) |
| **Secondary Background** | `#E5EFEB` | Band code highlight banner (`Your Band Code`), soft icon containers |
| **Main Text** | `#172B28` | Screen headings, vital values, input text |
| **Secondary Text** | `#71817C` | Subtitles, timestamps (`Updated just now`), inactive tabs |
| **Success** | `#16A34A` | `● Live` pill badge, `✓ Sent` SMS delivery status |
| **Warning** | `#E69A35` | Stale data, low battery, demo indicator |
| **Emergency** | `#DC4545` | Emergency Alert header, high-reading highlight box, SOS trigger |
| **Emergency Tint** | `#FDECEC` | Soft red background tint for Emergency Alert screen & critical vital box |
| **Information** | `#318CE7` | `SpO₂` droplet icon, Location pin accent |

## 3.2 Typography

* **Screen Headings:** 22–24 px, Bold (`#172B28`), centered on onboarding/auth screens
* **Section Headings:** 15–17 px, SemiBold (`#172B28`)
* **Body Text:** 14–15 px, Regular/Medium
* **Supporting Text / Timestamps:** 12–13 px, Regular (`#71817C`)
* **Vital Readings:** 24–28 px, Bold (`#172B28`) with inline unit (`bpm`, `%`, `°C`, `mmHg`)

## 3.3 Reusable UI Components (`src/components/`)

Build these components before assembling screens:

* `ScreenContainer` / `ScreenHeader` (supports back arrow, centered title, and right-aligned status pill or profile icon)
* `PrimaryButton` (full-width `#159B78` rounded button)
* `InputRowCard` (white rounded card row with leading icon, label, value/input, and optional chevron)
* `VitalCard` (2-column card with top-left icon + metric title, large bold reading, and optional `Prototype - Demo` subtitle)
* `BatteryBarCard` (full-width card showing `Band Battery`, percentage, and horizontal `#159B78` progress bar)
* `LocationMapCard` (rounded card embedding `react-native-maps` with `"Live Location"` and `"Updated just now"` overlay)
* `BandCodeBanner` (soft mint `#E5EFEB` card displaying `"Your Band Code"`, bold 5-digit code, and copy icon)
* `OtpDigitBoxes` (5 individual square input boxes for entering the 5-digit band code)
* `EmergencyAlertBanner` / `SmsStatusChecklist`

---

# 4. Application Navigation

```text
App
├── Authentication
│   └── GoogleLoginScreen (Screen 1)
├── Onboarding
│   ├── WelcomeScreen (Screen 2: "Connect to Device" vs "Monitor Someone")
│   └── PermissionScreen (Screen 3: Toggle list + "Allow & Continue")
├── Owner Flow
│   ├── BluetoothScanScreen (Screen 4: Pulsing radar + discovered device card)
│   ├── PersonalInfoScreen (Screen 5)
│   ├── MedicalInfoScreen (Screen 6)
│   ├── EmergencySetupScreen (Screen 7)
│   └── OwnerTabs (Screen 8: Bottom tabs -> Home, History, Settings)
├── Monitor Flow
│   ├── MonitorCodeScreen (Screen 9: 5-digit box entry + "Monitor Now")
│   └── MonitorTabs (Screen 10: Bottom tabs -> Vitals, Alerts, History)
└── Shared Modals / Sub-Screens
    ├── EmergencyAlertScreen (Screen 11)
    ├── HospitalManagementScreen (Opened via Owner Dashboard "Hospital" button)
    ├── ContactManagementScreen (Opened via Owner Dashboard "Contacts" button)
    └── ProfileScreen (Opened via Owner Dashboard top-right profile icon)
```

---

# 5. Screen-by-Screen UI Implementation (Matching Mockup Screens 1–11)

### Screen 1: Sign In (`GoogleLoginScreen`)
* Centered teal heart-with-pulse icon + bold **CareBand** title.
* Subtitle: *"Smart Health Monitoring & Emergency Response"*.
* Center illustration/render of the teal smart health band.
* Bottom white pill/rounded button with Google `"G"` icon: **"Continue with Google"**.
* Authenticates via Google OAuth + Firebase Auth, exchanges ID token at `POST /api/v1/auth/google`, and stores JWT securely in `react-native-keychain`.

### Screen 2: Choose Option (`WelcomeScreen`)
* Header: **"Welcome!"** with subtitle *"Choose how you want to use CareBand"*.
* Two large white rounded selection cards with right chevrons (`>`):
  1. **Connect to Device** (wearable icon in soft mint badge): *"Set up your health band and monitor your vitals"*.
  2. **Monitor Someone** (people icon in soft mint badge): *"Enter a 5-digit code to view their health and location"*.

### Screen 3: Allow Required Permissions (`PermissionScreen`)
* Header with back arrow: **"Allow Required Permissions"** and subtitle *"To work properly, CareBand needs a few permissions."*
* White card containing four toggle rows (`Switch` controls):
  1. **Bluetooth** — *"Connect to your health band"*
  2. **Location (GPS)** — *"Share live location for emergencies"*
  3. **Notifications** — *"Get health alerts and updates"*
  4. **SMS** — *"Send emergency messages to hospital and relatives"* (Note: Triggers OS permission/readiness check for offline native SMS composer fallback; does not require restricted background `SEND_SMS`).
* Bottom full-width teal button: **"Allow & Continue"**.

### Screen 4: Connect to Device (`BluetoothScanScreen`)
* Header with back arrow: **"Connect to Device"** and subtitle *"Scanning for nearby devices..."*.
* Center concentric pulsing teal radar circles with a central Bluetooth icon.
* Discovered device card at bottom (e.g., `CareBand_4F2A` — *"Health Wearable"* with green signal strength bars). Tapping pairs via `bleAdapter.ts`, calls `POST /api/v1/devices/register`, and advances to Screen 5.
* Include a subtle secondary link **"Skip / Use Demo Mode"** below the card so you can test and demo without physical hardware.

### Screen 5: Personal Information (`PersonalInfoScreen`)
* Header with back arrow: **"Personal Information"** and subtitle *"Tell us about yourself"*.
* Stacked icon-prefixed input cards:
  1. **Full Name** (person icon)
  2. **Date of Birth** (calendar icon)
  3. **Blood Group** (droplet icon)
  4. **Phone Number** (phone icon)
* Bottom full-width teal button: **"Next"** $\rightarrow$ calls `PUT /api/v1/users/profile`.

### Screen 6: Medical Information (`MedicalInfoScreen`)
* Header with back arrow: **"Medical Information"** and subtitle *"Your health background"*.
* Stacked icon-prefixed input cards:
  1. **Health Condition(s)** (heart icon, dropdown/multi-select + custom text)
  2. **Allergies** (asterisk/allergy icon)
  3. **Current Medications** (pill icon)
  4. **Medical History** (clipboard/document icon)
* Bottom full-width teal button: **"Next"** $\rightarrow$ calls `PUT /api/v1/users/medical-profile`.

### Screen 7: Emergency Setup (`EmergencySetupScreen`)
* Header with back arrow: **"Emergency Setup"** and subtitle *"Configure your emergency contacts"*.
* **Top Section:**
  * **Preferred Hospital** card (hospital icon, chevron `>`)
  * **Ambulance Contact** card (ambulance icon, chevron `>`)
* **Emergency Relatives Section:**
  * Dynamic list of relative cards (e.g., **Father** `+91 90000 22222`, **Friend** `+91 90000 33333`) with red minus/remove icon (`⊖`).
  * Centered green action link: **`+ Add Another Contact`**.
* Bottom full-width teal button: **"Finish Setup"** $\rightarrow$ saves contacts via `POST /api/v1/contacts`, generates the 5-digit code via `POST /api/v1/monitoring/code`, and navigates to Screen 8.

### Screen 8: Band Owner Dashboard (`OwnerDashboard`)
* **Top Bar:** Centered title **"My Health Dashboard"** with a right-aligned user profile icon.
* **Band Code Banner:** Soft mint rounded banner displaying **"Your Band Code"** on the left, bold 5-digit code (e.g., **`43721`**) and copy-to-clipboard icon on the right.
* **2×2 Vitals Grid:**
  1. **Heart Rate** (red heart icon): **`78 bpm`**
  2. **SpO₂** (blue droplet icon): **`98 %`**
  3. **Temperature** (amber thermometer icon): **`36.6 °C`**
  4. **Blood Pressure** (purple pulse icon): **`120 / 80 mmHg`** with `(Prototype - Demo)` sub-label
* **Band Battery Card:** Full-width white card showing battery icon, **"Band Battery"**, **`87%`**, and a green horizontal progress bar.
* **Live Location Card:** Rounded `react-native-maps` card with top-left overlay **"Live Location"** / *"Updated just now"* and a teal location pin.
* **Quick Action Row (2 equal buttons):**
  * Left white button: Hospital icon + **"Hospital"** (opens `HospitalManagementScreen`).
  * Right white button: People icon + **"Contacts"** (opens `ContactManagementScreen`).
* **Bottom Tab Bar (3 tabs):** **Home** | **History** | **Settings** (plus a discrete SOS / Simulate Alert trigger inside Settings or long-press on the header for live demo testing).

### Screen 9: Enter 5-Digit Code (`MonitorCodeScreen`)
* Header with back arrow: **"Monitor Someone"**.
* Centered teal person-with-pulse illustration.
* Instruction text: *"Enter the 5-digit band code of the person you want to monitor."*
* **5 Individual Square Digit Boxes** (e.g., `[ 4 ] [ 3 ] [ 7 ] [ 2 ] [ 1 ]`) with auto-advance numeric keypad focus.
* Bottom full-width teal button: **"Monitor Now"** $\rightarrow$ calls `POST /api/v1/monitoring/verify` and opens Screen 10.

### Screen 10: Monitor Dashboard (`MonitorDashboard`)
* **Top Bar:** Back arrow, centered title **"Monitoring: `43721`"**, and a right-aligned green **`● Live`** status pill.
* **2×2 Vitals Grid:** Identical layout to Owner Dashboard (**Heart Rate**, **SpO₂**, **Temperature**, **Blood Pressure** `(Prototype)`), updated in real time via Socket.IO `vitals:update`.
* **Band Battery Card:** Full-width battery progress card (`87%`), updated via Socket.IO `device:status`.
* **Live Location Card:** Full-height map card showing the wearer's real-time GPS pin, updated via Socket.IO `location:update`.
* **Bottom Tab Bar (3 tabs):** **Vitals** | **Alerts** | **History** (no owner edit buttons).

### Screen 11: Emergency Alert (`EmergencyAlertScreen`)
* **Top Alert Header (Soft Red Tint):** Back arrow, red flashing siren icon, bold red title **"Emergency Alert"**, subtitle *"Abnormal reading detected"*.
* **Trigger Highlight Card (Red-bordered `#FDECEC` box):** Red heart icon + bold text (e.g., **"Heart Rate: 124 bpm (High)"**).
* **Alert Actions Card:**
  * Section title: **"Alert Actions"**
  * Three status rows with leading icons and green **`✓ Sent`** badges (updated live via Socket.IO `sms:status`):
    1. **SMS to Relatives** — `✓ Sent`
    2. **SMS to Hospital** — `✓ Sent`
    3. **SMS to Ambulance** — `✓ Sent`
  * Optional bottom action button **"Request Ambulance"** (`POST /api/v1/ambulance/request`) if manual escalation is needed.

---

# 6. Clean Hardware Boundary (`bleAdapter.ts`)

All hardware-specific BLE logic is isolated in **`src/services/bluetooth/bleAdapter.ts`**. Your friend edits **only this file** to plug in his wearable UUIDs and packet parser without touching any UI, state, or API code.

```typescript
// src/services/bluetooth/bleAdapter.ts
// HARDWARE DEVELOPER BOUNDARY: Edit UUIDs and parseRawPacket() to match firmware.

export interface NormalizedVitalsPacket {
  deviceIdentifier: string;
  heartRate: number | null;
  spo2: number | null;
  temperature: number | null;
  bloodPressure?: {
    systolic: number;
    diastolic: number;
    isSimulated: boolean;
  };
  batteryLevel: number | null;
  recordedAt: string; // ISO-8601 UTC string
  source: 'BLE_DEVICE' | 'SIMULATED';
}

export const BLE_CONFIG = {
  SERVICE_UUID: '0000180d-0000-1000-8000-00805f9b34fb', // Placeholder: friend updates
  VITALS_CHAR_UUID: '00002a37-0000-1000-8000-00805f9b34fb', // Placeholder: friend updates
  BATTERY_CHAR_UUID: '00002a19-0000-1000-8000-00805f9b34fb', // Placeholder: friend updates
};

export interface BleAdapter {
  scanForDevices(onDeviceFound: (device: { id: string; name: string; rssi: number }) => void): () => void;
  connectAndSubscribe(
    deviceId: string,
    onData: (packet: NormalizedVitalsPacket) => void,
    onDisconnect: () => void
  ): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
}
```

---

# 7. Dual-Layer Emergency & Offline SMS Strategy

1. **Online Flow (Internet Available):**
   * `vitalsService` uploads readings to `POST /api/v1/vitals` (or triggers `POST /api/v1/alerts` on threshold breach).
   * Backend dispatches SMS to relatives, hospital, and ambulance contacts, sends FCM push notifications, and emits `alert:created` + `sms:status` over Socket.IO so Screen 11 displays live `✓ Sent` checkmarks.
2. **Offline Fallback (No Internet):**
   * Mobile app checks local threshold rules (`HR > 130` or `HR < 45`, $\text{SpO}_2 < 90\%$, `Temp > 39.5°C`) on every incoming `NormalizedVitalsPacket`.
   * If internet is unreachable during a breach, the app caches the alert in MMKV and invokes `react-native-sms` (`SendSMS.send(...)`) to open Android's native SMS composer pre-addressed to the emergency contacts with the wearer's vitals and last known GPS coordinates. This requires zero restricted `SEND_SMS` permissions.

---

# 8. Unified Backend API Integration (`/api/v1`)

Base URL:
* **Android Emulator:** `http://10.0.2.2:5000/api/v1`
* **Physical Android Phone (LAN):** `http://<YOUR_PC_LAN_IP>:5000/api/v1` (or `adb reverse tcp:5000 tcp:5000` over USB using `http://localhost:5000/api/v1`)

| Feature | Method | Endpoint |
| :--- | :--- | :--- |
| **Google Auth** | `POST` | `/auth/google` |
| **Refresh Token** | `POST` | `/auth/refresh` |
| **Logout** | `POST` | `/auth/logout` |
| **Get Current User** | `GET` | `/users/me` |
| **Update Personal/Hospital Profile** | `PUT` | `/users/profile` |
| **Get/Update Medical Record** | `GET` / `PUT` | `/users/medical-profile` |
| **Register/Get Wearable** | `POST` / `GET` | `/devices/register`, `/devices/me` |
| **Update Device Status** | `POST` | `/devices/status` |
| **Generate 5-Digit Code** | `POST` | `/monitoring/code` |
| **Verify 5-Digit Code** | `POST` | `/monitoring/verify` |
| **List/Revoke Monitoring Sessions** | `GET` / `DELETE` | `/monitoring/active`, `/monitoring/:sessionId` |
| **Upload Vitals / Simulate Vitals** | `POST` | `/vitals`, `/vitals/simulate` |
| **Latest & Historical Vitals** | `GET` | `/vitals/latest/:userId`, `/vitals/history/:userId` |
| **Upload & Get GPS Location** | `POST` / `GET` | `/location`, `/location/:userId` |
| **Manage Emergency Contacts** | `GET` / `POST` / `PUT` / `DELETE` | `/contacts`, `/contacts/:contactId` |
| **Create/List Emergency Alerts** | `POST` / `GET` | `/alerts`, `/alerts/history`, `/alerts/:alertId` |
| **Request/Track Ambulance** | `POST` / `GET` | `/ambulance/request`, `/ambulance/:requestId/status` |

---

# 9. Android Permissions (`AndroidManifest.xml`)

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
```

*Do **not** declare `SEND_SMS` or `READ_CONTACTS`—offline SMS uses the native SMS intent composer (`react-native-sms`), and emergency contacts are entered manually on Screen 7.*

---

# 10. Project Folder Structure

```text
CareBand/
├── mobile/
│   ├── android/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── screens/
│   │   │   ├── auth/
│   │   │   ├── onboarding/
│   │   │   ├── device/
│   │   │   ├── profile/
│   │   │   ├── dashboard/
│   │   │   ├── monitoring/
│   │   │   ├── history/
│   │   │   └── settings/
│   │   ├── navigation/
│   │   ├── services/
│   │   │   ├── api/
│   │   │   ├── auth/
│   │   │   ├── bluetooth/
│   │   │   │   └── bleAdapter.ts    <-- Friend's only file
│   │   │   ├── location/
│   │   │   ├── realtime/
│   │   │   └── sms/
│   │   ├── store/
│   │   ├── theme/
│   │   ├── types/
│   │   └── utils/
│   └── package.json
├── backend/
└── docs/
    ├── backend_plan.md
    ├── frontend_plan.md
    └── careband_ui_reference.png
```

---

# 11. Instructions for Coding Agent (Antigravity)

1. **Follow Reconciled Contracts & Visual Mockup:** Use the exact `/api/v1` endpoints, Socket.IO event names, color tokens, and screen layouts (Screens 1–11) in `frontend_plan.md`, `backend_plan.md`, and `docs/careband_ui_reference.png`.
2. **Isolate Hardware Logic:** Never import `react-native-ble-plx` inside UI screens or stores. All BLE calls must go through `src/services/bluetooth/bleAdapter.ts`, with a `"Skip / Use Demo Mode"` toggle on Screen 4 for testing without physical hardware.
3. **Label Simulated Data:** Always render a visible `"Prototype - Demo"` label on Blood Pressure readings and simulated vital streams.
4. **Build Incrementally:**
   * Step 1: Initialize bare React Native TypeScript project + theme tokens + reusable components.
   * Step 2: Build Screens 1–7 (Auth, Welcome, Permissions, BLE Scan, Personal/Medical/Emergency Setup) wired to backend APIs.
   * Step 3: Build Screens 8–11 (Owner Dashboard, 5-Digit Monitor Entry, Monitor Dashboard, Emergency Alert Screen) with Socket.IO live updates.
   * Step 4: Wire `bleAdapter.ts`, GPS location updates, and dual-layer emergency alert + offline SMS composer fallback.