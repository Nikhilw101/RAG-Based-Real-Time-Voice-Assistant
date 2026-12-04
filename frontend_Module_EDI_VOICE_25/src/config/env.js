// ============================================================================
// RUNTIME ENVIRONMENT
// ============================================================================
// The web build talks to its own origin (Netlify serves the API on the same
// domain, and Vite proxies locally). The Android app is packaged with
// Capacitor, so its pages load from https://localhost and must call the
// deployed API explicitly.

const PRODUCTION_ORIGIN = 'https://vit-edi-voice-assistant.netlify.app';

const isNativeApp =
  typeof window !== 'undefined' &&
  (window.Capacitor?.isNativePlatform?.() === true ||
    window.location.protocol === 'capacitor:' ||
    window.location.protocol === 'file:' ||
    // Capacitor Android serves the WebView from https://localhost
    (window.location.hostname === 'localhost' && window.location.port === '' && !import.meta.env.DEV));

const configured = (import.meta.env.VITE_API_BASE_URL || '').trim();
const base = configured || (isNativeApp ? PRODUCTION_ORIGIN : '');

export const API_BASE_URL = base.replace(/\/+$/, '');
export const WS_BASE_URL =
  (import.meta.env.VITE_WS_BASE_URL || '').trim() || API_BASE_URL || undefined;
export const IS_NATIVE_APP = isNativeApp;
export const APP_ORIGIN = PRODUCTION_ORIGIN;
