/* global jsQR */
/**
 * Decodifica QR fora da thread principal, para a câmera não engasgar nem esquentar mais.
 * Recebe pixels RGBA reduzidos e devolve o texto e os 4 cantos do código.
 */
importScripts('vendor/jsQR.js');

self.onmessage = (event) => {
  const { id, width, height, buffer } = event.data;
  let code;
  try {
    // attemptBoth: QR em tela de computador costuma ser branco no fundo preto (invertido).
    code = jsQR(new Uint8ClampedArray(buffer), width, height, { inversionAttempts: 'attemptBoth' });
  } catch {
    code = null;
  }
  self.postMessage({
    id,
    code: code
      ? {
          data: code.data,
          corners: [
            code.location.topLeftCorner,
            code.location.topRightCorner,
            code.location.bottomRightCorner,
            code.location.bottomLeftCorner,
          ],
        }
      : null,
  });
};
