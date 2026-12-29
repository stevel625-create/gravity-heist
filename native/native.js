// Bridge between the game and the phone. Bundled into www/ by tools/build-web.mjs, app builds only.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';

if (Capacitor.isNativePlatform()) {
  // Native storage: the system can clear a web view's own localStorage.
  const key = 'save';
  globalThis.NATIVE = {
    load: async () => JSON.parse((await Preferences.get({ key })).value || 'null'),
    save: s => Preferences.set({ key, value: JSON.stringify(s) })
  };
  App.addListener('backButton', () => { if (!GAME.back()) App.minimizeApp(); });
}
