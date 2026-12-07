import { expect, test } from "@playwright/test";

const fixtureURL = "http://127.0.0.1:4318/__test";
const googleAvatar = "https://lh3.googleusercontent.com/fixture=s96-c";
const largeGoogleAvatar = "https://lh3.googleusercontent.com/fixture=s400-c";

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 780 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "desktop-1600", width: 1600, height: 1000 },
];

async function resetFixture(request, options = {}) {
  const response = await request.post(fixtureURL, { data: options });
  expect(response.ok()).toBeTruthy();
}

async function assertNoOverflowAndNoPlaceholder(page) {
  await expect(page.getByText(/under development/i)).toHaveCount(0);
  const metrics = await page.evaluate(() => {
    const vw = window.innerWidth;
    const offenders = [];
    for (const el of document.querySelectorAll("*")) {
      const rect = el.getBoundingClientRect();
      if (rect.right > vw + 1 && el.children.length === 0) {
        offenders.push({
          tag: el.tagName,
          cls: typeof el.className === "string" ? el.className : "",
          right: Math.round(rect.right),
          text: (el.textContent || "").trim().slice(0, 40),
        });
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: vw,
      offenders: offenders.slice(0, 10),
    };
  });
  expect(metrics.scrollWidth, JSON.stringify(metrics.offenders)).toBeLessThanOrEqual(
    metrics.innerWidth,
  );
}

test.beforeEach(async ({ page, request }) => {
  await resetFixture(request);
  await page.route(googleAvatar, (route) => route.fulfill({ path: "public/PhotoProfile.png" }));
  await page.route(largeGoogleAvatar, (route) =>
    route.fulfill({ path: "public/PhotoProfile.png" }),
  );
});

for (const vp of VIEWPORTS) {
  test(`public and authenticated pages fit cleanly without horizontal overflow on ${vp.name}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });

    // 1. Landing page
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Your Personal Cooking Master" })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    // 2. Login page
    await page.goto("/login?next=%2Fgenerate-resep");
    await expect(page.getByRole("heading", { name: "Masuk ke CookWizard" })).toBeVisible();
    const loginBtn = page.getByRole("button", { name: "Lanjutkan dengan Google" });
    await expect(loginBtn).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    // Authenticate
    await loginBtn.click();
    await expect(page).toHaveURL(/\/generate-resep$/);

    // 3. Generate Resep page (and generated recipe result)
    await expect(page.getByRole("button", { name: "Buat Resep", exact: true })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    await page.getByPlaceholder("seperti: ayam, telur, tomat").fill("tempe, kecap");
    await page.getByRole("button", { name: "Buat Resep", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Tempe Kecap", exact: true })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    await page.getByRole("button", { name: "Simpan Resep" }).click();
    await expect(page.getByText("Resep Berhasil Disimpan!")).toBeVisible();

    // 4. Profile page (view, edit, and saved recipe card)
    await page.goto("/profile");
    await expect(page.getByRole("button", { name: "Edit Profil" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tempe Kecap", exact: true })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    await page.getByRole("button", { name: "Tampilkan Semua" }).click();
    await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    await page.getByRole("button", { name: "Edit Profil" }).click();
    await expect(page.getByPlaceholder("First Name")).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    // 5. My Recipe page
    await page.goto("/my-recipe");
    await expect(page.getByRole("heading", { name: "My Recipe", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tempe Kecap", exact: true })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);

    // 6. Custom 404 page
    await page.goto("/halaman-tidak-ada");
    await expect(page.getByRole("heading", { name: "Halaman Tidak Ditemukan" })).toBeVisible();
    await assertNoOverflowAndNoPlaceholder(page);
  });
}

test("mobile navigation menu toggles, closes on Escape, and navigates cleanly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const openMenu = page.getByRole("button", { name: "Buka menu navigasi" });
  await expect(openMenu).toBeVisible();
  await openMenu.click();
  const closeMenu = page.getByRole("button", { name: "Tutup menu navigasi" });
  await expect(closeMenu).toHaveAttribute("aria-expanded", "true");

  const mobileNav = page.getByRole("navigation", { name: "Navigasi seluler" });
  await expect(mobileNav).toBeVisible();
  await expect(mobileNav.getByRole("link", { name: "Login" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(mobileNav).toHaveCount(0);

  await openMenu.click();
  await mobileNav.getByRole("link", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.getByRole("button", { name: "Lanjutkan dengan Google" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "Buka menu navigasi" }).click();
  const authedNav = page.getByRole("navigation", { name: "Navigasi seluler" });
  await expect(authedNav.getByRole("link", { name: "Generate Resep" })).toBeVisible();
  await expect(authedNav.getByRole("link", { name: "My Recipe" })).toBeVisible();
  await expect(authedNav.getByRole("link", { name: "Profile" })).toBeVisible();
  await expect(authedNav.getByRole("button", { name: "Logout" })).toBeVisible();

  await authedNav.getByRole("link", { name: "Profile" }).click();
  await expect(page).toHaveURL(/\/profile$/);
});
