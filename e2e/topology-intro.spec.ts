import { test, expect } from '@playwright/test';

test.describe('Topology Intro @desktop', () => {
  // 1. Fresh session shows intro overlay
  test('fresh session shows intro overlay', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
  });

  test('continuous scrolling advances and reverses with the cursor parked over Scroll', async ({ page }) => {
    await page.goto('/');
    const intro = page.getByTestId('intro-overlay');
    const heading = intro.getByRole('heading');
    await expect(heading).toContainText(/biology/i);
    await intro.getByRole('button', { name: 'Scroll' }).hover();

    async function scrollToChapter(delta: number, chapter: RegExp) {
      await expect.poll(async () => {
        await page.mouse.wheel(0, delta);
        return heading.textContent();
      }, { intervals: [40] }).toMatch(chapter);
    }

    await scrollToChapter(100, /computation/i);
    await scrollToChapter(100, /maya/i);
    await scrollToChapter(100, /brahman/i);
    await scrollToChapter(-100, /maya/i);
    await scrollToChapter(-100, /computation/i);
    await scrollToChapter(-100, /biology/i);
  });

  test('the last chapter hands off to the home page and releases scrolling', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /4 of 4: Brahman/i }).click();
    await page.getByRole('button', { name: 'Enter site' }).click();
    await expect(page.getByTestId('intro-overlay')).toHaveCount(0);
    await expect(page.getByTestId('dna-rail')).toBeVisible();
    await page.mouse.wheel(0, 450);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  // 2. Skip button exits intro
  test('skip button exits intro', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    await page.locator('[data-testid="skip-intro"]').click();
    // Wait for CSS transition (600ms) + buffer
    await page.waitForTimeout(800);
    await expect(page.locator('[data-testid="intro-overlay"]')).toHaveCount(0);
    await expect(page.locator('#hero')).toBeVisible();
  });

  // 3. Session persistence — intro not shown on reload
  test('intro not shown after session mark', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    await page.locator('[data-testid="skip-intro"]').click();
    await page.waitForTimeout(800);
    // Reload — intro should NOT appear
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toHaveCount(0);
    await expect(page.locator('#hero')).toBeVisible();
  });

  // 4. Replay link re-triggers intro
  test('replay link re-triggers intro', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    await page.locator('[data-testid="skip-intro"]').click();
    await page.waitForTimeout(800);
    await expect(page.locator('[data-testid="intro-overlay"]')).toHaveCount(0);
    // Click the Intro replay button in nav
    await page.locator('nav >> text=Intro').click();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
  });

  // 5. DNA helix hidden during intro
  test('DNA helix hidden during intro', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    const dnaRail = page.locator('[data-testid="dna-rail"]');
    await expect(dnaRail).toHaveCSS('visibility', /hidden/i);
  });

  // 6. DNA helix visible after intro exits
  test('DNA helix visible after intro exits', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    await page.locator('[data-testid="skip-intro"]').click();
    await page.waitForTimeout(800);
    await expect(page.locator('[data-testid="dna-rail"]')).toBeVisible();
  });

  // 7. No #topology section on home page
  test('no topology section on home page', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await expect(page.locator('[data-testid="intro-overlay"]')).toBeVisible({
      timeout: 10000,
    });
    await page.locator('[data-testid="skip-intro"]').click();
    await page.waitForTimeout(800);
    await expect(page.locator('#topology')).toHaveCount(0);
    await expect(page.locator('#contact')).toBeVisible();
  });
});

test.describe('Topology Intro @reduced-motion', () => {
  // 8. Reduced-motion bypass — no intro shown
  test('reduced-motion bypasses intro', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    // Intro should NOT appear for reduced-motion users
    await expect(page.locator('[data-testid="intro-overlay"]')).toHaveCount(0);
    await expect(page.locator('#hero')).toBeVisible();
  });
});
