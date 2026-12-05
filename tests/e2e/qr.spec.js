import { test, expect } from '@playwright/test';

test('lê QR code em tempo real e mostra o link com o domínio', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toHaveText('Ao vivo');
  const card = page.locator('#qrCard');
  await expect(card).toBeVisible({ timeout: 8000 });
  await expect(card).toContainText('thexarcano.github.io');
  await expect(card.locator('a', { hasText: 'Abrir' })).toHaveAttribute(
    'href',
    'https://thexarcano.github.io/camera/',
  );
  await expect(card.locator('a', { hasText: 'Abrir' })).toHaveAttribute('rel', /noopener/);
  await expect(page.locator('#qrBox')).toHaveClass(/on/);
});

test('o botão QR desliga a leitura e esconde o cartão', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#qrCard')).toBeVisible({ timeout: 8000 });
  await page.locator('#qrBtn').click();
  await expect(page.locator('#qrCard')).toBeHidden();
  await expect(page.locator('#qrBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(1500);
  await expect(page.locator('#qrCard')).toBeHidden();
});

test('galeria mostra miniaturas quadradas', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#status')).toHaveText('Ao vivo');
  await page.locator('#qrBtn').click();
  await page.locator('#shot').click();
  await expect(page.locator('#badge')).not.toBeHidden();
  await page.locator('#thumb').click();
  const box = await page.locator('#grid .cell').first().boundingBox();
  expect(Math.abs(box.width - box.height)).toBeLessThan(2);
  expect(box.width).toBeGreaterThan(100);
});
