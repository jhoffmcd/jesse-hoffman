import { test, expect } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import fs from 'node:fs/promises';

const before = 'http://127.0.0.1:4180';
const after = 'http://127.0.0.1:4181';
const routes = [
  ['home', '/'],
  ['projects', '/projects'],
  ['project', '/projects/fixture-project'],
  ['writing', '/blog'],
];

async function ready(page, url) {
  await page.goto(url);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => img.decode().catch(() => {}))
    );
  });
  await page.mouse.move(0, 0);
}

for (const [device, viewport] of [
  ['desktop', { width: 1440, height: 1000 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  for (const [name, route] of routes) {
    test(`visual ${device} ${name}`, async ({ browser }, info) => {
      const context = await browser.newContext({
        viewport,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
      });
      await context.route(
        /google-analytics\.com|googletagmanager\.com/,
        (route) => route.abort()
      );
      const page = await context.newPage();
      await ready(page, before + route);
      const beforeBytes = await page.screenshot({
        path: info.outputPath('before.png'),
        fullPage: true,
        animations: 'disabled',
      });
      await ready(page, after + route);
      const afterBytes = await page.screenshot({
        path: info.outputPath('after.png'),
        fullPage: true,
        animations: 'disabled',
      });
      await info.attach('before', {
        body: beforeBytes,
        contentType: 'image/png',
      });
      await info.attach('after', {
        body: afterBytes,
        contentType: 'image/png',
      });
      const a = PNG.sync.read(beforeBytes),
        b = PNG.sync.read(afterBytes);
      expect({ width: b.width, height: b.height }).toEqual({
        width: a.width,
        height: a.height,
      });
      const diff = new PNG({ width: a.width, height: a.height });
      const changed = pixelmatch(a.data, b.data, diff.data, a.width, a.height, {
        threshold: 0.1,
      });
      await fs.writeFile(info.outputPath('diff.png'), PNG.sync.write(diff));
      await fs.writeFile(
        info.outputPath('metrics.json'),
        JSON.stringify({
          changedPixels: changed,
          totalPixels: a.width * a.height,
          ratio: changed / (a.width * a.height),
        })
      );
      await info.attach('diff', {
        body: PNG.sync.write(diff),
        contentType: 'image/png',
      });
      const ratio = changed / (a.width * a.height);
      await info.attach('metrics', {
        body: JSON.stringify({
          changedPixels: changed,
          totalPixels: a.width * a.height,
          ratio,
          maximumRatio: 0.001,
        }),
        contentType: 'application/json',
      });
      // A 0.1% ceiling allows antialiasing noise, not layout or typography drift.
      expect(ratio).toBeLessThanOrEqual(0.001);
      await context.close();
    });
  }
}

test('client navigation, active state, browser history, direct loads, and mobile drawer', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await ready(page, after);
  await page.evaluate(() => {
    window.__navigationMarker = 'same-document';
  });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await expect(
    page.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Close navigation' }).click();
  await expect(
    page.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page
    .getByRole('link', { name: 'Projects', exact: true })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(after + '/projects');
  await expect(
    page.getByRole('button', { name: 'Open navigation' })
  ).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => window.__navigationMarker)).toBe(
    'same-document'
  );
  await expect(
    page.locator('a[aria-current="page"][href="/projects/"]').first()
  ).toBeAttached();
  await page.getByRole('link', { name: /Fixture project/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Fixture project' })
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Fixture project' })
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(after + '/projects');
  await page.goBack();
  await expect(
    page.getByRole('heading', { name: 'Fixture heading' })
  ).toBeVisible();
  const response = await page.goto(after + '/projects/missing');
  expect(response.status()).toBe(404);
  expect(errors).toEqual([]);
  await context.close();
});

test('service worker upgrades legacy caches and serves a visited page offline', async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Seed the old Sapper cache names before Kit registers its worker.
  await context.addInitScript(async () => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', 'yes');
      await Promise.all(
        ['cache123', 'offline123', 'unrelated-cache'].map((name) =>
          caches.open(name)
        )
      );
    }
  });
  await ready(page, after);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller))
    )
    .toBe(true);
  await expect
    .poll(() => page.evaluate(() => caches.keys()))
    .not.toContain('cache123');
  expect(await page.evaluate(() => caches.keys())).toContain('unrelated-cache');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Fixture heading' })
  ).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Fixture heading' })
  ).toBeVisible();
  await context.close();
});
