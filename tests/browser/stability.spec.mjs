import { expect, test } from "@playwright/test";

const fixtureURL = "http://127.0.0.1:4318/__test";
const googleAvatar = "https://lh3.googleusercontent.com/fixture=s96-c";
const largeGoogleAvatar = "https://lh3.googleusercontent.com/fixture=s400-c";

async function resetFixture(request, options = {}) {
  const response = await request.post(fixtureURL, { data: options });
  expect(response.ok()).toBeTruthy();
}

async function fixtureState(request) {
  const response = await request.get(fixtureURL);
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function login(page) {
  await page.goto("/generate-resep");
  await expect(page).toHaveURL(/\/login\?next=%2Fgenerate-resep$/);
  await page.getByRole("button", { name: "Lanjutkan dengan Google" }).click();
  await expect(page).toHaveURL(/\/generate-resep$/);
  await expect(page.getByRole("button", { name: "Buat Resep", exact: true })).toBeVisible();
}

async function generate(page) {
  await page.getByPlaceholder("seperti: ayam, telur, tomat").fill("tempe, kecap");
  await page.getByRole("button", { name: "Buat Resep", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Tempe Kecap", exact: true })).toBeVisible();
}

test.beforeEach(async ({ page, request }) => {
  await resetFixture(request);
  await page.route(googleAvatar, (route) => route.fulfill({ path: "public/PhotoProfile.png" }));
  await page.route(largeGoogleAvatar, (route) =>
    route.fulfill({ path: "public/PhotoProfile.png" }),
  );
});

test("first Google sign-in creates a profile and allows recipe saves without editing it", async ({
  page,
  request,
}) => {
  await login(page);
  await generate(page);
  const save = page.getByRole("button", { name: "Simpan Resep" });
  await save.click();
  await expect(page.getByText("Resep Berhasil Disimpan!")).toBeVisible();
  await save.click();
  await expect.poll(async () => (await fixtureState(request)).saveCalls).toBe(2);
  await expect(save).toBeEnabled();
  expect(await fixtureState(request)).toMatchObject({
    recipes: 1,
    profile: { first_name: "Cook", last_name: "Wizard", username: "cook-wizard", bio: "" },
  });

  await page.goto("/my-recipe");
  await expect(page.getByRole("heading", { name: "Tempe Kecap", exact: true })).toHaveCount(1);
  await expect(page.getByText("1 papan tempe", { exact: true })).toBeVisible();
  await expect(page.getByText("2 sdm kecap", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Tampilkan Semua" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: /^Tambahkan kecap\.$/ })).toBeVisible();
});

test("a username collision opens profile completion with the Google name and avatar", async ({
  page,
  request,
}) => {
  await resetFixture(request, { usernameTaken: true });
  await page.goto("/generate-resep");
  await page.getByRole("button", { name: "Lanjutkan dengan Google" }).click();
  await expect(page).toHaveURL(/\/profile\?next=%2Fgenerate-resep$/);
  await expect(page.getByPlaceholder("First Name")).toHaveValue("Cook");
  await expect(page.getByLabel("Last Name")).toHaveValue("Wizard");
  await expect(page.getByLabel("Username")).toHaveValue("");
  await expect(page.getByLabel("Deskripsi")).toHaveValue("");
  const avatar = page.getByRole("img", { name: "Avatar" });
  await expect(avatar).toHaveAttribute("src", largeGoogleAvatar);
  expect(
    await avatar.evaluate((image) => {
      const radius = getComputedStyle(image).borderTopLeftRadius;
      return radius.endsWith("%")
        ? Number.parseFloat(radius) >= 50
        : Number.parseFloat(radius) >= image.width / 2;
    }),
  ).toBe(true);
  expect(await fixtureState(request)).toMatchObject({ profile: { username: null } });

  const blocked = await page.request.post("/api/v1/ai", { data: { bahan: "tempe, kecap" } });
  expect(blocked.status()).toBe(403);
  expect(await fixtureState(request)).toMatchObject({ generationCalls: 0, quotaCalls: 0 });

  await page.getByLabel("Username").fill("cook-wizard");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Username sudah digunakan.")).toBeVisible();
  await page.getByLabel("Username").fill("chef-wizard");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page).toHaveURL(/\/generate-resep$/);
  await generate(page);
  expect(await fixtureState(request)).toMatchObject({
    profile: { username: "chef-wizard", bio: "" },
  });

  await page.unroute(largeGoogleAvatar);
  await page.route(largeGoogleAvatar, (route) => route.abort());
  await page.goto("/profile");
  await expect(avatar).toHaveAttribute("src", googleAvatar);

  await page.unroute(googleAvatar);
  await page.route(googleAvatar, (route) => route.abort());
  await page.goto("/profile");
  await expect(page.getByRole("img", { name: "Avatar" })).toHaveAttribute(
    "src",
    "/PhotoProfile.png",
  );
});

test("an expired Google session returns the user to login", async ({ page, context, request }) => {
  await login(page);
  const cookie = (await context.cookies()).find(({ name }) => /^sb-.*-auth-token$/.test(name));
  expect(cookie?.value).toMatch(/^base64-/);
  const session = JSON.parse(Buffer.from(cookie.value.slice(7), "base64url").toString());
  const [header, payload, signature] = session.access_token.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  claims.exp = Math.floor(Date.now() / 1000) - 60;
  session.expires_at = claims.exp;
  session.access_token = [
    header,
    Buffer.from(JSON.stringify(claims)).toString("base64url"),
    signature,
  ].join(".");
  await context.addCookies([
    {
      ...cookie,
      value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
    },
  ]);

  await page.getByPlaceholder("seperti: ayam, telur, tomat").fill("tempe, kecap");
  const response = page.waitForResponse((response) => response.url().endsWith("/api/v1/ai"));
  await page.getByRole("button", { name: "Buat Resep", exact: true }).click();
  expect((await response).status()).toBe(401);
  await expect(page).toHaveURL(/\/login\?next=%2Fgenerate-resep$/);
  expect((await fixtureState(request)).refreshCalls).toBeGreaterThan(0);
});

test("empty collections and database read failures have different messages", async ({
  page,
  request,
}) => {
  await login(page);
  await page.goto("/my-recipe");
  await expect(page.getByText("Kamu belum menyimpan resep.")).toBeVisible();

  await resetFixture(request, { recipeReadFails: true, profileReadFails: true });
  await page.reload();
  await expect(
    page.getByRole("alert").filter({ hasText: "Resep belum bisa dimuat." }),
  ).toBeVisible();
  await expect(page.getByText("Kamu belum menyimpan resep.")).toHaveCount(0);

  await page.goto("/profile");
  await expect(
    page.getByRole("alert").filter({ hasText: "Profil belum bisa dimuat." }),
  ).toBeVisible();
  await expect(
    page.getByRole("alert").filter({ hasText: "Resep belum bisa dimuat." }),
  ).toBeVisible();
});

test("blank input and exhausted quota skip Gemini", async ({ page, request }) => {
  await login(page);
  await resetFixture(request, { retryAfter: 75 });
  const api = (bahan) => page.request.post("/api/v1/ai", { data: { bahan } });
  expect((await api("   ")).status()).toBe(400);
  expect(await fixtureState(request)).toMatchObject({ generationCalls: 0, quotaCalls: 0 });

  const limited = await api("tempe, kecap");
  expect(limited.status()).toBe(429);
  expect(limited.headers()["retry-after"]).toBe("75");
  expect(await fixtureState(request)).toMatchObject({ generationCalls: 0, quotaCalls: 1 });
});

test("clarification and quota feedback preserve the current input and clear the previous draft", async ({
  page,
  request,
}) => {
  await login(page);
  await generate(page);
  await resetFixture(request, {
    generationResult: { status: "clarification", question: "Bumbu apa saja yang tersedia?" },
  });

  const input = page.getByPlaceholder("seperti: ayam, telur, tomat");
  const submit = page.getByRole("button", { name: "Buat Resep", exact: true });
  await input.fill("bumbu dapur");
  await submit.click();
  await expect(page.getByText("Bumbu apa saja yang tersedia?")).toBeVisible();
  await expect(input).toHaveValue("bumbu dapur");
  await expect(page.getByRole("button", { name: "Simpan Resep" })).toHaveCount(0);

  await resetFixture(request, { retryAfter: 75 });
  await input.fill("2 telur, 1 tomat, tanpa minyak");
  await submit.click();
  await expect(
    page.getByText("Batas pembuatan resep tercapai. Coba lagi dalam 2 menit."),
  ).toBeVisible();
  await expect(input).toHaveValue("2 telur, 1 tomat, tanpa minyak");
  await expect(page.getByRole("button", { name: "Simpan Resep" })).toHaveCount(0);
});

test("generation shows progress while waiting and keeps input when the server returns an unexpected error", async ({
  page,
}) => {
  await login(page);
  await generate(page);
  let finishRequest;
  const pending = new Promise((resolve) => {
    finishRequest = resolve;
  });
  await page.route("**/api/v1/ai", async (route) => {
    await pending;
    await route.fulfill({ status: 502, contentType: "text/html", body: "Bad Gateway" });
  });
  const input = page.getByPlaceholder("seperti: ayam, telur, tomat");
  await input.fill("tahu, wortel");
  await page.getByRole("button", { name: "Buat Resep", exact: true }).click();
  try {
    await expect(page.getByRole("button", { name: "Sedang membuat resep…" })).toBeDisabled();
    await expect(
      page.getByText("Kami sedang membuat resep dari bahanmu.", { exact: false }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Simpan Resep" })).toHaveCount(0);
  } finally {
    finishRequest();
  }
  await expect(
    page.getByText("Layanan resep sedang bermasalah. Coba lagi sebentar lagi."),
  ).toBeVisible();
  await expect(input).toHaveValue("tahu, wortel");
  await page.getByRole("button", { name: "Edit daftar bahan" }).click();
  await expect(input).toBeFocused();
  await expect(page.getByRole("button", { name: "Buat Resep", exact: true })).toBeEnabled();
});

test("generation enforces available ingredients, known restrictions, and explicit quantities", async ({
  page,
  request,
}) => {
  await login(page);
  const bahan = "2 telur, 1 tomat, tanpa minyak";
  const api = (input) => page.request.post("/api/v1/ai", { data: { bahan: input } });
  const recipe = {
    dishTitle: "Telur Tomat",
    desc: "Telur matang dengan tomat.",
    ingredients: [
      { name: "telur", amount: 2, unit: "butir" },
      { name: "tomat", amount: 1, unit: "buah" },
    ],
    steps: ["Iris {2}.", "Masak {1} dan {2} hingga telur matang di wajan antilengket."],
  };
  const useRecipe = (value) =>
    resetFixture(request, { generationResult: { status: "recipe", recipe: value } });

  await useRecipe(recipe);
  const success = await api(bahan);
  expect(success.status()).toBe(200);
  expect(await success.json()).toMatchObject({
    status: "recipe",
    data: {
      recipe: {
        ingredients: ["2 butir telur", "1 buah tomat"],
        recipe: ["Iris tomat.", recipe.steps[1].replace("{1}", "telur").replace("{2}", "tomat")],
      },
    },
  });
  expect(await fixtureState(request)).toMatchObject({ generationInput: { bahan } });

  const withBoilingWater = {
    ...recipe,
    steps: ["Rebus {1} dalam air hingga matang.", "Iris {2} dan sajikan bersama {1}."],
  };
  await useRecipe(withBoilingWater);
  expect((await api(bahan)).status()).toBe(200);
  expect((await api(`${bahan}, tanpa air`)).status()).toBe(502);

  await useRecipe({
    ...recipe,
    ingredients: [...recipe.ingredients, { name: "air", amount: 300, unit: "ml" }],
    steps: ["Didihkan {3}. Masak {1} hingga matang, lalu tambahkan {2}."],
  });
  expect((await api(bahan)).status()).toBe(200);
  expect((await api(`${bahan}, air bersih 200 ml`)).status()).toBe(502);

  await useRecipe({ ...recipe, steps: ["Iris {2}.", "Masak {1} dan {2} dengan sedikit minyak."] });
  expect((await api(bahan)).status()).toBe(502);

  await useRecipe({
    ...recipe,
    ingredients: [{ ...recipe.ingredients[0], amount: 3 }, recipe.ingredients[1]],
  });
  const overStock = await api(bahan);
  expect(overStock.status()).toBe(502);
  expect(await overStock.json()).not.toHaveProperty("data");

  await useRecipe({ ...recipe, steps: [...recipe.steps, "Tambahkan saus tiram."] });
  expect((await api(bahan)).status()).toBe(502);

  await useRecipe({ ...recipe, steps: ["Iris {2}.", "Masak 3 butir {1} hingga matang."] });
  expect((await api(bahan)).status()).toBe(502);

  await useRecipe({
    dishTitle: "Tempe Kecap",
    desc: "Tempe kecap.",
    ingredients: [{ name: "tempe", amount: 1, unit: "papan" }],
    steps: ["Panggang {1}."],
  });
  const conflict = await api("tempe, kecap, alergi kedelai");
  expect(await conflict.json()).toMatchObject({ status: "blocked" });
  const singleIngredient = await api("tempe");
  expect(await singleIngredient.json()).toMatchObject({ status: "recipe" });
  const singleIngredientWithRestriction = await api("tempe, tanpa kecap");
  expect(await singleIngredientWithRestriction.json()).toMatchObject({ status: "recipe" });
});

test("unsafe food and incomplete generation offer no draft to save", async ({ page, request }) => {
  await login(page);
  const input = page.getByPlaceholder("seperti: ayam, telur, tomat");
  const bahan = "nasi sisa yang dibiarkan semalaman di meja";
  await input.fill(bahan);
  await page.getByRole("button", { name: "Buat Resep", exact: true }).click();
  await expect(page.getByText(/Ada bahan yang berisiko/)).toBeVisible();
  await expect(input).toHaveValue(bahan);
  await expect(page.getByRole("button", { name: "Simpan Resep" })).toHaveCount(0);
  expect(await fixtureState(request)).toMatchObject({ generationCalls: 0, quotaCalls: 0 });

  await resetFixture(request, {
    generationResult: {
      status: "recipe",
      recipe: {
        dishTitle: "Ayam",
        desc: "Hasil tiruan untuk pengujian.",
        ingredients: [{ name: "ayam", amount: 1, unit: "potong" }],
        steps: ["Sajikan {1} mentah."],
      },
    },
  });
  const unsafeOutput = await page.request.post("/api/v1/ai", { data: { bahan: "ayam mentah" } });
  expect(await unsafeOutput.json()).toEqual({
    status: "blocked",
    message: "Cara memasak pada hasil ini berisiko. Coba buat ulang resep.",
  });

  await resetFixture(request, { generationFinishReason: "MAX_TOKENS" });
  const incomplete = await page.request.post("/api/v1/ai", { data: { bahan: "tempe, kecap" } });
  expect(incomplete.status()).toBe(502);
  expect(await incomplete.json()).toEqual({ error: "Pembuatan resep belum selesai. Coba lagi." });
});

test("Gemini timeout returns a recoverable error without retrying the upstream call", async ({
  page,
  request,
}) => {
  await login(page);
  await resetFixture(request, { timeoutGeneration: true });
  const response = await page.request.post("/api/v1/ai", {
    data: { bahan: "tempe, kecap" },
    timeout: 35_000,
  });
  expect(response.status()).toBe(502);
  expect(await response.json()).toEqual({
    error: "Gemini sedang tidak merespons. Coba lagi sebentar.",
  });
  expect(await fixtureState(request)).toMatchObject({ generationCalls: 1, quotaCalls: 1 });
});

test("profile edit and recipe delete each announce one toast", async ({ page }) => {
  await login(page);
  await generate(page);
  await page.getByRole("button", { name: "Simpan Resep" }).click();
  await expect(page.getByText("Resep Berhasil Disimpan!")).toBeVisible();
  await page.goto("/profile");
  await page.getByRole("button", { name: "Edit Profil" }).click();
  await page.getByPlaceholder("First Name").fill("Chef");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  const saved = page.getByRole("status").filter({ hasText: "Profile Berhasil Diupdate!" });
  await expect(saved).toHaveCount(1);
  await expect(saved).toBeVisible();

  await page.getByRole("button", { name: "Tampilkan Semua" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const deleted = page.getByRole("status").filter({ hasText: "Resep Berhasil Dihapus!" });
  await expect(deleted).toHaveCount(1);
  await expect(deleted).toBeVisible();
  await expect(page.getByText("Kamu belum menyimpan resep.")).toBeVisible();
});
