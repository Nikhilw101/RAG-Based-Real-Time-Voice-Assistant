# Android APK (VIT Pune Assistant)

The mobile app is a Capacitor wrapper around the same React build that Netlify
serves. It loads the UI from the packaged assets and calls the **deployed API**
at `https://vit-edi-voice-assistant.netlify.app`, so MongoDB, the vector index,
Groq Whisper, the LLM and ElevenLabs all stay on the server — nothing is
duplicated on the phone.

| | |
|---|---|
| App id | `edu.vitpune.voiceassistant` |
| App name | VIT Pune Assistant |
| Min SDK | 26 (Android 8.0) |
| WebView origin | `https://localhost` |
| API base | `https://vit-edi-voice-assistant.netlify.app` |
| Built APK | `release/VIT-Pune-Assistant-v1.0-debug.apk` (~7.3 MB) |

## Requirements

- Node.js 20+
- Android SDK (`ANDROID_HOME`). This machine uses `C:\Android\sdk`.
- JDK 17 or newer on `JAVA_HOME`. Gradle 9 and AGP 8 do **not** accept an
  invalid `JAVA_HOME`, for example:

  ```powershell
  $env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot'
  ```

## Build

```powershell
cd frontend_Module_EDI_VOICE_25

# 1. Vite build + copy web assets into the Android project
npm run android:sync

# 2. Assemble the debug APK
cd android
.\gradlew.bat assembleDebug
```

Both steps in one command:

```powershell
npm run android:apk
```

Output:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

A pre-built copy is also kept at `release/VIT-Pune-Assistant-v1.0-debug.apk`.

### First-time setup only

```powershell
npm install
npx cap add android                 # already done; skip if android/ exists
npx capacitor-assets generate --android `
  --iconBackgroundColor '#04122B' --iconBackgroundColorDark '#04122B' `
  --splashBackgroundColor '#04122B' --splashBackgroundColorDark '#04122B'
```

`assets/icon.png` (1024×1024) is the source for the launcher icon and splash.

## Install on a phone

```powershell
adb install -r release\VIT-Pune-Assistant-v1.0-debug.apk
```

Or copy the `.apk` to the device and open it. Android will ask to allow
installs from that source (the file manager or `adb`).

## How it reaches the API

`src/config/env.js` decides the base URL at runtime:

- **Web build** → empty string, meaning "same origin". Netlify serves the
  React app and proxies `/api/*` to the Node server on one domain, and Vite
  proxies locally during development.
- **Native build** → the page loads from `https://localhost` inside the
  WebView, so it resolves to `https://vit-edi-voice-assistant.netlify.app`.

`src/api/api.js` and `src/utils/websocket.js` both read from that module, so
the same bundle works in the browser and in the app.

## Permissions

`android/app/src/main/AndroidManifest.xml` declares:

- `INTERNET` — API and WebSocket traffic
- `RECORD_AUDIO` — press-and-hold voice input
- `MODIFY_AUDIO_SETTINGS` — required by Android alongside the microphone

Capacitor's `BridgeWebChromeClient.onPermissionRequest` maps
`android.webkit.resource.AUDIO_CAPTURE` to exactly those two runtime
permissions and shows the system prompt the first time the mic is used. The
app requests the microphone lazily on the first press, not on launch.

## Icons and splash

`npx capacitor-assets generate --android` writes:

- adaptive icon layers under `android/app/src/main/res/mipmap-*/`
- splash screens under `android/app/src/main/res/drawable*/`

Re-run it after changing `assets/icon.png`.

## Troubleshooting

**`JAVA_HOME is set to an invalid directory`**
Gradle reads `JAVA_HOME` before anything else. Point it at a real JDK 17/21
install, or unset it if `java` is already on `PATH`.

**App opens but says it cannot reach the assistant**
The API base is hardcoded to the Netlify site. Confirm it is up:

```powershell
curl.exe https://vit-edi-voice-assistant.netlify.app/api/voice/health
```

**CORS error in the WebView**
The WebView sends `Origin: https://localhost`. Netlify must allow it:

```powershell
netlify env:set CORS_ORIGIN "https://vit-edi-voice-assistant.netlify.app,https://localhost,capacitor://localhost"
netlify deploy --prod --trigger
```

Environment values are captured at deploy time, so a redeploy is required.

**Microphone does nothing**
Check the app has the microphone permission in Android settings
(*Apps → VIT Pune Assistant → Permissions → Microphone*), and that the
recording is held for at least one second.

**Web assets look stale**
`android/app/src/main/assets/public` is git-ignored. Always run
`npm run android:sync` before `gradlew assembleDebug`.

## Release build

`gradlew assembleRelease` produces an APK signed with the debug key. For the
Play Store you need your own keystore:

```properties
# android/key.properties
storeFile=/path/to/upload-keystore.jks
storePassword=...
keyAlias=...
keyPassword=...
```

Signing, bundling and Play submission are not configured here — the debug APK
is meant for direct install.
