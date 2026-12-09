import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cadence.app',
  appName: 'CADENCE',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
