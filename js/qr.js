/**
 * Leitura de QR code em tempo real, como no app Câmera do iPhone:
 * enquanto um código aparece na imagem, desenha a moldura em volta dele e mostra
 * um cartão com o conteúdo e as ações (abrir link, copiar, copiar senha do Wi-Fi).
 *
 * Para não esquentar o aparelho, lê ~3 quadros por segundo, numa cópia reduzida da imagem,
 * dentro de um Web Worker. Onde o navegador tem BarcodeDetector nativo, usa ele.
 */
import { parseQr } from './qr-parse.js';
import { note } from './log.js';
import { prefs } from './prefs.js';
import { $, toast } from './ui.js';

const SCAN_EVERY_MS = 320;
const MAX_SIDE = 720;
const OUTLINE_GRACE_MS = 700;
const CARD_GRACE_MS = 6000;

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let enabled = prefs.get('qr') !== '0';
let busy = false;
let nativeDetector = null;
let worker = null;
let requestId = 0;
let lastSeen = 0;
let current = null;
let shouldPause = () => false;

function createWorker() {
  try {
    worker = new Worker(new URL('./qr-worker.js', import.meta.url));
    worker.onerror = (e) => {
      note(`Leitor de QR falhou: ${e.message || 'erro no worker'}`);
      worker = null;
    };
  } catch (e) {
    note(`Leitor de QR indisponível: ${e.message}`);
  }
}

async function setupDetector() {
  if ('BarcodeDetector' in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      if (formats.includes('qr_code')) {
        nativeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
        note('Leitor de QR: nativo do navegador');
        return;
      }
    } catch {
      /* cai para o worker */
    }
  }
  createWorker();
  note('Leitor de QR: jsQR em segundo plano');
}

function decodeWithWorker(image) {
  return new Promise((resolve) => {
    if (!worker) return resolve(null);
    const id = ++requestId;
    const onMessage = (e) => {
      if (e.data.id !== id) return;
      worker.removeEventListener('message', onMessage);
      resolve(e.data.code);
    };
    worker.addEventListener('message', onMessage);
    worker.postMessage({ id, width: image.width, height: image.height, buffer: image.data.buffer }, [
      image.data.buffer,
    ]);
  });
}

async function decodeNative() {
  const found = await nativeDetector.detect(canvas);
  if (!found.length) return null;
  const { rawValue, cornerPoints } = found[0];
  return { data: rawValue, corners: cornerPoints };
}

/** Converte um ponto da imagem reduzida para a posição na tela (object-fit: contain). */
function toScreen(point, scale, video, box) {
  const fit = Math.min(box.width / video.videoWidth, box.height / video.videoHeight);
  const offX = (box.width - video.videoWidth * fit) / 2;
  const offY = (box.height - video.videoHeight * fit) / 2;
  return [(point.x / scale) * fit + offX, (point.y / scale) * fit + offY];
}

function drawOutline(corners, scale, video) {
  const svg = $('qrBox');
  const box = svg.getBoundingClientRect();
  const pts = corners
    .map((p) =>
      toScreen(p, scale, video, box)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ');
  svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
  svg.querySelector('polygon').setAttribute('points', pts);
  svg.classList.add('on');
}

function hideOutline() {
  $('qrBox').classList.remove('on');
}

function hideCard() {
  $('qrCard').hidden = true;
  current = null;
}

function escapeHtml(s) {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}

function showCard(raw) {
  if (current && current.raw === raw && !$('qrCard').hidden) return;
  const info = parseQr(raw);
  current = { raw, info };
  let body;
  let actions = '';
  if (info.type === 'url') {
    body = `<b>${escapeHtml(info.host)}</b><span>${escapeHtml(info.href)}</span>`;
    actions = `<a class="btn big" href="${escapeHtml(info.href)}" target="_blank" rel="noopener noreferrer">Abrir</a>`;
  } else if (info.type === 'wifi') {
    body =
      `<b>${escapeHtml(info.ssid || 'Rede sem nome')}</b>` +
      `<span>${escapeHtml(info.security)}${info.password ? ` · senha: ${escapeHtml(info.password)}` : ''}</span>`;
    if (info.password) actions = '<button class="btn big" data-copy="password">Copiar senha</button>';
  } else if (info.type === 'email' || info.type === 'phone') {
    body = `<b>${escapeHtml(info.text)}</b>`;
    actions = `<a class="btn big" href="${escapeHtml(info.href)}">${info.type === 'email' ? 'Escrever' : 'Ligar'}</a>`;
  } else {
    body = `<span class="full">${escapeHtml(info.text)}</span>`;
  }
  $('qrCard').innerHTML =
    `<div class="qrhead"><small>QR code · ${info.label}</small>` +
    `<button class="qrx" data-close aria-label="Fechar">×</button></div>` +
    `<div class="qrbody">${body}</div>` +
    `<div class="qracts">${actions}<button class="btn" data-copy="all">Copiar</button></div>`;
  $('qrCard').hidden = false;
  if (navigator.vibrate) navigator.vibrate(15);
  note(`QR lido (${info.type}): ${raw.slice(0, 80)}`);
}

async function scan(video) {
  if (!enabled || busy || document.hidden || shouldPause()) return;
  if (!video.videoWidth || video.readyState < 2) return;
  if (document.querySelector('.sheet:not([hidden])')) return;
  busy = true;
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const code = nativeDetector
      ? await decodeNative()
      : await decodeWithWorker(ctx.getImageData(0, 0, canvas.width, canvas.height));
    const now = Date.now();
    if (code && code.data) {
      lastSeen = now;
      drawOutline(code.corners, scale, video);
      showCard(code.data);
    } else {
      if (now - lastSeen > OUTLINE_GRACE_MS) hideOutline();
      if (current && now - lastSeen > CARD_GRACE_MS) hideCard();
    }
  } catch (e) {
    note(`QR: ${e.message}`);
  } finally {
    busy = false;
  }
}

function paintToggle() {
  $('qrBtn').classList.toggle('on', enabled);
  $('qrBtn').setAttribute('aria-pressed', String(enabled));
}

/**
 * @param {HTMLVideoElement} video
 * @param {{pause: () => boolean}} opts pausa a leitura (ex.: durante a gravação)
 */
export async function initQr(video, opts = {}) {
  if (opts.pause) shouldPause = opts.pause;
  paintToggle();
  $('qrBtn').addEventListener('click', () => {
    enabled = !enabled;
    prefs.set('qr', enabled ? '1' : '0');
    paintToggle();
    if (!enabled) {
      hideOutline();
      hideCard();
    }
    toast(enabled ? 'Leitura de QR ligada' : 'Leitura de QR desligada');
  });
  $('qrCard').addEventListener('click', async (e) => {
    if (e.target.closest('[data-close]')) {
      hideCard();
      hideOutline();
      lastSeen = 0;
      return;
    }
    const copy = e.target.closest('[data-copy]');
    if (!copy || !current) return;
    const value = copy.dataset.copy === 'password' ? current.info.password : current.info.copy;
    try {
      await navigator.clipboard.writeText(value);
      toast(copy.dataset.copy === 'password' ? 'Senha copiada' : 'Copiado');
    } catch {
      toast('Não consegui copiar');
    }
  });
  await setupDetector();
  setInterval(() => scan(video), SCAN_EVERY_MS);
}

export const qrState = () => ({
  enabled,
  engine: nativeDetector ? 'nativo' : worker ? 'jsQR' : 'indisponível',
});
