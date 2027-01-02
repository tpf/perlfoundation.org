const { test, expect } = require('@playwright/test');

// Desktop mega-menu — the accessibility contract from review pass 2.
test.describe('Desktop mega-menu', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('top-level nav items are real links (JS-less fallback)', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await expect(about).toHaveJSProperty('tagName', 'A');
    await expect(about).toHaveAttribute('href', '/about.html');
  });

  test('nav item points aria-controls at its own column, not a shared id', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await expect(about).toHaveAttribute('aria-controls', 'megamenu-about');
    const hasHaspopup = await about.evaluate((el) => el.hasAttribute('aria-haspopup'));
    expect(hasHaspopup).toBe(false);
  });

  test('focusing a nav item does NOT open the menu (keyboard reachability)', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await about.focus();
    await expect(about).toBeFocused();
    await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
  });

  test('activating a nav item opens its section and moves focus into the column', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await about.focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('.site-header')).toHaveClass(/is-open/);
    await expect(page.locator('#megamenu-about')).toHaveClass(/is-shown/);
    await expect(about).toHaveAttribute('aria-expanded', 'true');

    const focusInColumn = await page.evaluate(() => {
      const col = document.querySelector('#megamenu-about');
      return col.contains(document.activeElement) && document.activeElement.tagName === 'A';
    });
    expect(focusInColumn).toBe(true);
  });

  test('Escape closes the menu and restores focus to the trigger', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await about.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.site-header')).toHaveClass(/is-open/);

    await page.keyboard.press('Escape');
    await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
    await expect(about).toBeFocused();
  });

  test('clicking outside closes the menu', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    // Open via keyboard: a real mouse click would navigate away.
    await about.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.site-header')).toHaveClass(/is-open/);

    // A heading in the main content is outside the header and not a link.
    await page.locator('main#main h1, main#main h2').first().click();
    await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
  });

  // Enter on an open item reaches the same click handler, so it must toggle, not navigate.
  test('Enter on an open nav item closes the menu without navigating', async ({ page }) => {
    const about = page.locator('.site-header__navitem[data-section="about"]');
    await about.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.site-header')).toHaveClass(/is-open/);

    // The first Enter moved focus into the panel.
    await about.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
    await expect(about).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(/\/$/);
  });

  // Hover already opened the panel, so the click must follow the link (#64).
  test('a mouse click on a section item navigates, even from another open section', async ({ page }) => {
    const sponsors = page.locator('.site-header__navitem[data-section="sponsors"]');
    await sponsors.hover();
    await expect(sponsors).toHaveAttribute('aria-expanded', 'true');

    await page.locator('.site-header__navitem[data-section="about"]').click();
    await expect(page).toHaveURL(/\/about\.html$/);
  });

  test.describe('with touch', () => {
    test.use({ hasTouch: true });

    test('the first tap opens a section and the second follows its link', async ({ page }) => {
      const about = page.locator('.site-header__navitem[data-section="about"]');
      await about.tap();
      await expect(about).toHaveAttribute('aria-expanded', 'true');
      // Only the toggle path moves focus, so this fails if the tap navigated.
      await expect(page.locator('#megamenu-about a').first()).toBeFocused();
      await expect(page).toHaveURL(/\/$/);

      await about.tap();
      await expect(page).toHaveURL(/\/about\.html$/);
    });
  });
});

// /download is a plain top-level link (menu params.topnav), not a section.
test.describe('Desktop /download link', () => {
  const download = '.site-header__bar .site-header__navitem[href="/download.html"]';

  test('is a plain link that navigates', async ({ page }) => {
    await page.goto('/');
    const link = page.locator(download);
    await expect(link).not.toHaveAttribute('data-section');
    await expect(link).not.toHaveAttribute('aria-expanded');
    await expect(link).not.toHaveAttribute('aria-current');

    await link.click();
    await expect(page).toHaveURL(/\/download\.html$/);
  });

  // Every non-section child of the nav closes an open panel, by pointer and
  // by keyboard focus; otherwise the panel stays up inside the bar.
  const closers = [
    ['/download', download],
    ['search', '.site-header__bar .site-header__search'],
    ['Donate', '.site-header__bar .site-header__donate'],
  ];
  for (const [name, sel] of closers) {
    test(`hovering ${name} closes an open section panel`, async ({ page }) => {
      await page.goto('/');
      const sponsors = page.locator('.site-header__navitem[data-section="sponsors"]');
      await sponsors.hover();
      await expect(page.locator('.site-header')).toHaveClass(/is-open/);

      await page.locator(sel).hover();
      await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
      await expect(sponsors).toHaveAttribute('aria-expanded', 'false');
      await expect(page.locator('.megamenu__col.is-shown')).toHaveCount(0);
    });

    test(`focusing ${name} closes a section opened by keyboard`, async ({ page }) => {
      await page.goto('/');
      const sponsors = page.locator('.site-header__navitem[data-section="sponsors"]');
      await sponsors.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('.site-header')).toHaveClass(/is-open/);

      await page.locator(sel).focus();
      await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
      await expect(sponsors).toHaveAttribute('aria-expanded', 'false');
    });
  }

  test('Shift+Tab from the panel onto the bar closes it', async ({ page }) => {
    await page.goto('/');
    const sponsors = page.locator('.site-header__navitem[data-section="sponsors"]');
    await sponsors.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#megamenu-sponsors a').first()).toBeFocused();

    // The panel follows Donate in DOM order, so Shift+Tab lands on Donate.
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('.site-header__bar .site-header__donate')).toBeFocused();
    await expect(page.locator('.site-header')).not.toHaveClass(/is-open/);
  });

  test('is marked current on the download page, header and breadcrumb', async ({ page }) => {
    await page.goto('/download.html');
    const link = page.locator(download);
    await expect(link).toHaveClass(/is-active/);
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.site-header__navitem[data-section="about"]')).not.toHaveClass(/is-active/);
    await expect(page.locator('nav.breadcrumb')).toHaveText(/~\s*\/\s*download/);
  });

  // 1201px is one above the mobile breakpoint (max-width: 1200px in custom.css).
  test('the bar does not overflow at the narrowest desktop width', async ({ page }) => {
    await page.setViewportSize({ width: 1201, height: 800 });
    await page.goto('/');
    const fits = await page.evaluate(() => {
      const bar = document.querySelector('.site-header__bar');
      return bar.scrollWidth <= bar.clientWidth;
    });
    expect(fits).toBe(true);
  });
});

// Hugo renders an alias as a meta-refresh stub to the absolute baseURL, so an
// internal link to one bounces local builds to production.
test.describe('Internal links', () => {
  for (const path of ['/how-do-sponsors-benefit.html', '/grants.html']) {
    test(`header, breadcrumb, body and footer links on ${path} do not point at alias redirects`, async ({ page, request }) => {
      await page.goto(path);
      // The header always has links; make sure the body still contributes some.
      await expect(page.locator('main a[href]').first()).toBeAttached();
      const { origin } = new URL(page.url());
      const hrefs = await page
        .locator('.site-header a[href], nav.breadcrumb a[href], main a[href], footer a[href]')
        .evaluateAll((links) => links.map((a) => a.href));
      // Same-origin only: drops off-site links, and mailto:/tel: (origin "null").
      const internal = [...new Set(
        hrefs.filter((h) => new URL(h).origin === origin).map((h) => h.split('#')[0]),
      )];

      const offenders = [];
      for (const href of internal) {
        const body = await (await request.get(href)).text();
        if (/http-equiv=["']?refresh/i.test(body)) offenders.push(href);
      }
      expect(offenders, `alias links on ${path}`).toEqual([]);
    });
  }
});
