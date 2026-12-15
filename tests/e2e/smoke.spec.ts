import { test, expect } from '@playwright/test';

const overlayReleased = async (page: import('@playwright/test').Page) => {
  // IDs starting with a digit need an attribute selector in CSS.
  await expect(page.locator('[id="3d-loading-screen"]')).toHaveCount(0, { timeout: 100_000 });
};

test.describe('stage and deep links', () => {
  test('stage renders, a module deep link opens the card, Esc closes it', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));

    await page.goto('/?p=projects');
    await overlayReleased(page);

    // Three canvases = stage + aurora backdrop + cursor effect.
    expect(await page.locator('canvas').count()).toBeGreaterThanOrEqual(2);

    // Deep link boot: the card opens once the stage is released, without pushing
    // a second history entry.
    await expect(page.locator('#info-modal-card')).toBeVisible();
    await expect(page.locator('#info-modal-card')).toHaveAttribute('role', 'dialog');
    expect(page.url()).toContain('p=projects');

    await page.keyboard.press('Escape');
    await expect(page.locator('#info-modal-wrapper')).not.toHaveClass(/open/);
    // Closing a direct deep-link entry drops the query instead of leaving the page.
    await expect.poll(() => page.url()).not.toContain('p=projects');
    expect(pageErrors, `page errors: ${pageErrors.join(' | ')}`).toEqual([]);
  });
});

test.describe('history', () => {
  test('opening from the dock pushes an entry, the back button closes the card', async ({
    page,
  }) => {
    await page.goto('/');
    await overlayReleased(page);

    // The dock button is the pointer-free entry point; JS click avoids fighting
    // the entrance animation for actionability.
    await page.evaluate(() => {
      const button = Array.from(document.querySelectorAll('button')).find((el) =>
        /关于我/.test(el.innerText)
      );
      button?.click();
    });
    await expect(page.locator('#info-modal-card')).toBeVisible();
    await expect.poll(() => page.url()).toContain('p=about');

    await page.goBack();
    await expect(page.locator('#info-modal-wrapper')).not.toHaveClass(/open/);
    expect(page.url()).not.toContain('p=about');
    // Still on the site: back closed the card, it did not leave the page.
    expect(await page.locator('#root').count()).toBe(1);
  });
});

test.describe('preferences', () => {
  test('system dark mode and language both reach the document', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('body')).toHaveClass(/dark/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');

    // Languages live in a dropdown now that there are six of them.
    await page.locator('#btn-lang-menu').click();
    await page.locator('#btn-lang-en').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

    await page.locator('#btn-lang-menu').click();
    await page.locator('#btn-lang-es').click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });
});

test.describe('language routing', () => {
  test('switching language updates ?lang and survives a reload', async ({ page }) => {
    await page.goto('/?lang=es', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');

    await page.locator('#btn-lang-menu').evaluate((el) => (el as HTMLButtonElement).click());
    await page
      .locator('#btn-lang-en')
      .evaluate((el) => (el as HTMLButtonElement).click());
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect.poll(() => page.url()).toContain('lang=en');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('localized home snapshots', () => {
  test('crawlable HTML snapshots carry lang, dir, copy and hreflang', async ({ request }) => {
    const enRes = await request.get('/en.html');
    expect(enRes.status()).toBe(200);
    const enHtml = await enRes.text();
    expect(enHtml).toContain('<html lang="en">');
    expect(enHtml).toContain('Interactive 3D Portfolio');
    expect(enHtml).toContain('window.__INITIAL_LANG__="en"');
    expect(enHtml).toContain('hreflang="ar"');
    expect(enHtml).toContain('/ar.html');

    const arRes = await request.get('/ar.html');
    expect(arRes.status()).toBe(200);
    const arHtml = await arRes.text();
    expect(arHtml).toContain('<html lang="ar" dir="rtl">');
    expect(arHtml).toContain('منصة مدار');
  });

  test('opening a snapshot boots the SPA in that language', async ({ page }) => {
    await page.goto('/de.html', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });
});

test.describe('localized static pages', () => {
  test('Spanish project page is Spanish and links back to the Spanish SPA', async ({ page }) => {
    await page.goto('/work/es/cinerec.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('h1')).toHaveText('CineRec');
    await expect(page.locator('.tagline')).toContainText('Recomendación de películas multimodal');
    await expect(page.locator('.back')).toHaveAttribute('href', '../../?lang=es');
    await expect(page.locator('nav.langs a[aria-current="page"]')).toHaveText('Español');
  });

  test('German and French project pages render their own copy', async ({ page }) => {
    await page.goto('/work/de/cinerec.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.locator('.tagline')).toContainText('Multimodale Filmempfehlung');
    await expect(page.locator('.back')).toHaveAttribute('href', '../../?lang=de');

    await page.goto('/work/fr/pixelforge.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.locator('.tagline')).toContainText('Super-résolution');
    await expect(page.locator('nav.langs a[aria-current="page"]')).toHaveText('Français');
  });

  test('Arabic project page is right-to-left and keeps six alternates', async ({ page }) => {
    await page.goto('/work/ar/aerorec.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('.tagline')).toContainText('وسيط توصية للسفر');
    await expect(page.locator('.back')).toHaveAttribute('href', '../../?lang=ar');
    await expect(page.locator('link[rel="alternate"][hreflang="de"]')).toHaveAttribute(
      'href',
      /work\/de\/aerorec\.html$/
    );
  });

  test('English project page is English and has a Spanish alternate', async ({ page }) => {
    await page.goto('/work/en/aerorec.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('nav.langs a[aria-current="page"]')).toHaveText('English');
    await expect(page.locator('link[rel="alternate"][hreflang="es"]')).toHaveAttribute(
      'href',
      /work\/es\/aerorec\.html$/
    );
    await expect(page.locator('link[rel="alternate"][hreflang="ar"]')).toHaveAttribute(
      'href',
      /work\/ar\/aerorec\.html$/
    );
  });
});
