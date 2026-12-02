# CareBand — Project Startup Guide (USB Debugging on Physical Android Phone)

This guide covers the exact setup and commands to run the CareBand **Backend** and **Mobile (React Native CLI)** app on a physical Android phone via USB debugging.

> **Note:** CareBand is a bare React Native CLI project (`mobile/package.json`), **not** an Expo Go app. You do **not** need Expo Go on your phone—`npm run android` builds and installs the standalone app directly via USB.

---

## 1. Environment Prerequisites (Already Configured on This PC)

- **Node.js:** `v22.23.2` (`C:\Users\Mukesh\AppData\Local\Programs\nodejs-x64`, prepended to System `Path`)
- **JDK:** `17.0.21` (`JAVA_HOME = C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot`)
- **Android SDK:** `ANDROID_HOME = C:\Users\Mukesh\AppData\Local\Android\Sdk`
  - `platform-tools` (`adb`)
  - `platforms;android-37.0`
  - `build-tools;37.0.0`
  - `ndk;27.1.12297006`
- **Firebase Android config:** `mobile/android/app/google-services.json`
- **Metro Windows path fix:** `mobile/metro.config.js` canonicalizes drive-letter casing (`C:\...`)

Verify in a fresh terminal if needed:

```bat
node -v
java -version
adb version
```

---

## 2. Phone Setup (USB Debugging + Wi-Fi)

1. **Enable Developer Options** (one-time):
   - **Settings → About phone → Software information → tap `Build number` 7 times**.
2. **Enable USB Debugging:**
   - **Settings → Developer options → turn ON `USB debugging`**.
3. **Samsung devices (e.g. Galaxy S25 Ultra):**
   - **Settings → Security and privacy → `Auto Blocker` → turn OFF** while installing/debugging (Auto Blocker blocks ADB commands and USB debug APK installs).
4. **Connect via USB:**
   - Plug the phone into your PC, unlock it, and tap **Allow** on the **"Allow USB debugging?"** popup (check *Always allow from this computer*).
   - Pull down the USB notification → ensure **USB controlled by: `This device`** and **Use USB for: `Transferring files / Android Auto`**.
5. **Connect Phone & PC to the Same Wi-Fi:**
   - Ensure your phone is on the **same Wi-Fi network** as your PC (not 5G/mobile data), so it can reach the backend over your PC's LAN IP.
6. *(First time switching from another APK)* Uninstall any previously installed CareBand APK signed by another machine to avoid `INSTALL_FAILED_UPDATE_INCOMPATIBLE`.

---

## 3. Check Your PC IP Before Starting

Your router may assign a new local IP after reconnecting to Wi-Fi. Check your current IPv4 address:

```bat
ipconfig
```

Look under **Wireless LAN adapter Wi-Fi → IPv4 Address** (currently `192.168.1.8`).
If it changed:
1. Update **`mobile/src/services/api/config.ts`**:
   ```ts
   export const API_BASE_URL = 'http://<YOUR_PC_IP>:5000/api/v1';
   export const SOCKET_BASE_URL = 'http://<YOUR_PC_IP>:5000';
   ```
2. Update `CORS_ORIGIN` in **`backend/.env`**:
   ```env
   CORS_ORIGIN="http://localhost:8081,http://<YOUR_PC_IP>:8081"
   ```

---

## 4. Run the Project (Open 3 Separate Terminals)

### Terminal 1 — Start Backend Server (`port 5000`)

```bat
cd "c:\Users\Mukesh\Bala VitalLink\CareBand\backend"
npm run dev
```

*(Or use `npm start` if you don't want `node --watch` auto-restarts.)*

Expected output:
```text
CareBand backend listening on port 5000 (development)
```

Verify from your PC (and from your **phone's browser**):
- `http://localhost:5000/health`
- `http://192.168.1.8:5000/health` (replace with your current IP if changed)

---

### Terminal 2 — Start React Native Metro Bundler (`port 8081`)

```bat
cd "c:\Users\Mukesh\Bala VitalLink\CareBand\mobile"
npm start
```

*(If Metro ever shows a stale cache error, run `npm start -- --reset-cache`.)*

Verify Metro is running:
- `http://localhost:8081/status` → `packager-status:running`

---

### Terminal 3 — Verify USB Connection & Launch Android App

```bat
cd "c:\Users\Mukesh\Bala VitalLink\CareBand\mobile"
adb devices
npm run android
```

- `adb devices` must list your phone as `device` (e.g. `RZGL823RMTV    device`), not `unauthorized` or empty.
- Keep your phone screen unlocked while `npm run android` installs and launches CareBand.
- Once installed, press **`r`** in Terminal 2 (Metro) anytime to reload JS changes.

---

## 5. Alternative: USB Tunneling (`adb reverse`) Instead of Wi-Fi IP

If your Wi-Fi router blocks device-to-device traffic (AP/client isolation) or you want to test without relying on Wi-Fi IP changes:

1. In `mobile/src/services/api/config.ts`, set:
   ```ts
   export const API_BASE_URL = 'http://localhost:5000/api/v1';
   export const SOCKET_BASE_URL = 'http://localhost:5000';
   ```
2. Forward both ports over USB:
   ```bat
   adb reverse tcp:5000 tcp:5000
   adb reverse tcp:8081 tcp:8081
   ```
3. Run `npm run android` (note: your phone must stay plugged into USB while using `localhost` tunneling).

---

## 6. Quick Troubleshooting

| Issue | Fix |
| --- | --- |
| `Error [ERR_REQUIRE_ESM]` / `Node.js v20.13.1` in backend | Close & reopen VS Code (or open a fresh terminal) so Node `v22.23.2` loads, or run `set PATH=C:\Users\Mukesh\AppData\Local\Programs\nodejs-x64;%PATH%`. |
| `adb devices` shows empty list | Unlock phone, set USB mode to **Transferring files / Android Auto**, toggle **USB debugging** OFF → ON, and ensure **Auto Blocker** is OFF. |
| `Network Error` on Google Sign-In | Confirm phone is on the **same Wi-Fi** (not 5G), backend is running on `:5000`, `config.ts` has your current `ipconfig` IPv4, and `http://<PC_IP>:5000/health` opens in your phone's browser. |
| Metro `Failed to get the SHA-1` error | Restart Metro with `npm start -- --reset-cache` (already fixed in `mobile/metro.config.js`). |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | Uninstall any older CareBand APK from the phone and re-run `npm run android`. |
