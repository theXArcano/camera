import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseQr } from '../../js/qr-parse.js';

test('link https vira botão de abrir com o domínio', () => {
  const r = parseQr('https://thexarcano.github.io/camera/');
  assert.equal(r.type, 'url');
  assert.equal(r.host, 'thexarcano.github.io');
  assert.equal(r.href, 'https://thexarcano.github.io/camera/');
});

test('javascript: e outros esquemas não viram link', () => {
  for (const raw of ['javascript:alert(1)', 'data:text/html,oi', 'file:///etc/passwd']) {
    const r = parseQr(raw);
    assert.equal(r.type, 'text', raw);
    assert.equal(r.href, undefined, raw);
  }
});

test('Wi-Fi traz rede, senha e segurança', () => {
  const r = parseQr('WIFI:T:WPA;S:Casa do Gabriel;P:senha123;;');
  assert.deepEqual(
    [r.type, r.ssid, r.password, r.security],
    ['wifi', 'Casa do Gabriel', 'senha123', 'WPA/WPA2'],
  );
  assert.equal(r.copy, 'senha123');
});

test('Wi-Fi respeita caracteres escapados', () => {
  const r = parseQr('WIFI:S:Rede\\;Legal;T:WPA;P:a\\:b\\\\c;;');
  assert.equal(r.ssid, 'Rede;Legal');
  assert.equal(r.password, 'a:b\\c');
});

test('Wi-Fi aberta sem senha', () => {
  const r = parseQr('WIFI:S:Visitantes;T:nopass;;');
  assert.equal(r.security, 'Aberta');
  assert.equal(r.password, '');
});

test('e-mail, telefone e contato', () => {
  assert.equal(parseQr('mailto:suporte@exemplo.com?subject=Oi').text, 'suporte@exemplo.com');
  assert.equal(parseQr('tel:+5598999990000').href, 'tel:+5598999990000');
  assert.equal(parseQr('BEGIN:VCARD\nVERSION:3.0\nFN:Maria Silva\nEND:VCARD').text, 'Maria Silva');
  assert.equal(parseQr('MECARD:N:Silva,Maria;TEL:123;;').text, 'Silva Maria');
});

test('texto comum continua texto', () => {
  const r = parseQr('  Patrimônio 004512  ');
  assert.deepEqual([r.type, r.text], ['text', 'Patrimônio 004512']);
});
