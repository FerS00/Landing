import { expect, test } from '@playwright/test';

for (const route of ['/', '/en/']) {
  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    test(`${route} keeps the hero height at ${width}px before and after scripts run`, async ({
      page,
    }) => {
      let releaseScripts = () => {};
      const scriptsReleased = new Promise<void>((resolve) => {
        releaseScripts = resolve;
      });
      await page.route(/\.js(\?|$)/, async (request) => {
        await scriptsReleased;
        await request.continue();
      });
      await page.setViewportSize({ width, height: 800 });
      await page.goto(route, { waitUntil: 'commit' });
      await page.locator('footer').waitFor();
      await page.evaluate(() => document.fonts.ready);

      const hero = page.locator('.hero');
      const heading = page.locator('.hero h1');
      await expect(heading).not.toHaveAttribute('data-ready', 'true');
      const height = () => hero.evaluate((element) => element.getBoundingClientRect().height);
      const initialHeight = await height();

      releaseScripts();
      await expect(heading).toHaveAttribute('data-ready', 'true');
      expect(Math.abs((await height()) - initialHeight)).toBeLessThanOrEqual(1);
    });
  }
}
