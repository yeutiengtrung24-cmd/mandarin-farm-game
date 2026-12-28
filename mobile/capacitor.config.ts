import type { CapacitorConfig } from '@capacitor/cli';

// The APK is a thin WebView shell: it loads the farm server over the LAN.
// Override with HH_APP_URL when the PC's address changes, then `npm run sync`.
const url = process.env.HH_APP_URL || 'http://192.168.40.63:3300';

const config: CapacitorConfig = {
  appId: 'com.mft.harvest',
  appName: 'Mandarin Farm',
  webDir: 'www',
  server: { url, cleartext: true },
  android: { allowMixedContent: true },
};

export default config;
