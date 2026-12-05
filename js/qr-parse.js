/**
 * Interpreta o conteúdo de um QR code. Função pura, testada em tests/unit/qr-parse.test.js.
 *
 * Tipos: url, wifi, email, phone, contact, text.
 * Só links http/https viram botão "Abrir"; qualquer outro esquema é tratado como texto,
 * para um QR malicioso não conseguir executar nada (ex.: javascript:).
 */

/** Divide "A:1;B:2;;" respeitando os escapes \; \, \: \\ do padrão de Wi-Fi e MECARD. */
function splitFields(body) {
  const fields = {};
  let key = '';
  let value = '';
  let inValue = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '\\' && i + 1 < body.length) {
      if (inValue) value += body[i + 1];
      else key += body[i + 1];
      i++;
    } else if (ch === ':' && !inValue) {
      inValue = true;
    } else if (ch === ';') {
      if (key) fields[key.toUpperCase()] = value;
      key = '';
      value = '';
      inValue = false;
    } else if (inValue) {
      value += ch;
    } else {
      key += ch;
    }
  }
  if (key) fields[key.toUpperCase()] = value;
  return fields;
}

const SECURITY = { WPA: 'WPA/WPA2', WPA2: 'WPA2', WPA3: 'WPA3', SAE: 'WPA3', WEP: 'WEP', NOPASS: 'Aberta' };

/**
 * @param {string} raw
 * @returns {{type: string, label: string, text: string, href?: string, host?: string,
 *            ssid?: string, password?: string, security?: string, copy: string}}
 */
export function parseQr(raw) {
  const text = String(raw ?? '').trim();

  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      return { type: 'url', label: 'Link', text, href: url.href, host: url.host, copy: url.href };
    } catch {
      /* URL inválida: cai para texto */
    }
  }

  if (/^WIFI:/i.test(text)) {
    const f = splitFields(text.slice(5));
    const security = SECURITY[(f.T || 'nopass').toUpperCase()] || f.T;
    return {
      type: 'wifi',
      label: 'Rede Wi-Fi',
      text,
      ssid: f.S || '',
      password: f.P || '',
      security,
      copy: f.P || f.S || '',
    };
  }

  if (/^mailto:/i.test(text)) {
    const address = decodeURIComponent(text.slice(7).split('?')[0]);
    return { type: 'email', label: 'E-mail', text: address, href: text, copy: address };
  }

  if (/^tel:/i.test(text)) {
    const number = text.slice(4);
    return { type: 'phone', label: 'Telefone', text: number, href: `tel:${number}`, copy: number };
  }

  if (/^BEGIN:VCARD/i.test(text)) {
    const name = (text.match(/^FN:(.+)$/im) || text.match(/^N:(.+)$/im) || [])[1] || 'Contato';
    return { type: 'contact', label: 'Contato', text: name.replace(/;/g, ' ').trim(), copy: text };
  }

  if (/^MECARD:/i.test(text)) {
    const f = splitFields(text.slice(7));
    return { type: 'contact', label: 'Contato', text: (f.N || 'Contato').replace(/,/g, ' '), copy: text };
  }

  return { type: 'text', label: 'Texto', text, copy: text };
}
