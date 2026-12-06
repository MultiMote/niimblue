import { NiimbotSerialClient, NiimbotBluetoothClient } from "@mmote/niimbluelib";

export const browserInfo = $state({
  isMobile: false,
  isAntiFingerprinting: false,
  isIOSSafari: false,
});

export const webBluetoothClientAvailable = () => NiimbotBluetoothClient.isAvailable();
export const webSerialClientAvailable = () => NiimbotSerialClient.isAvailable();
export const isStandaloneApp = (): boolean => "__TAURI__" in window;

/** Safari on iPhone and iPad can gain Web Bluetooth through the beacio extension. */
const isIOSSafari = () => {
  const userAgent = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);

  return isIOS && /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(userAgent);
};

/** Check if browser makes some modifications to canvas when reading */
const detectAntiFingerprinting = () => {
  const size = 32;
  const color = [0, 127, 255, 255];

  const canvas = document.createElement("canvas");
  canvas.height = size;
  canvas.width = size;

  const ctx = canvas.getContext("2d");

  if (ctx === null) return false;

  ctx.fillStyle = `rgba(${color[0]}, ${color[1]}, ${color[2]}, 1)`;

  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

  for (let i = 0; i < data.length; i += 1) {
    if (data[i] !== color[i % 4]) {
      canvas.remove();
      return true;
    }
  }

  canvas.remove();
  return false;
};

(() => {
  browserInfo.isIOSSafari = isIOSSafari();
  browserInfo.isAntiFingerprinting = detectAntiFingerprinting();

  const mediaQuery = window.matchMedia("(pointer: coarse)");

  browserInfo.isMobile = mediaQuery.matches;

  mediaQuery.addEventListener("change", (event) => {
    browserInfo.isMobile = event.matches;
  });
})();
