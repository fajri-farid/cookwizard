import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";

const appOrigin = "http://127.0.0.1:4317";
const fixtureOrigin = "http://127.0.0.1:4318";
const user = {
  id: "10000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: "cook@example.test",
  app_metadata: { provider: "google", providers: ["google"] },
  user_metadata: {
    full_name: "Cook Wizard",
    picture: "https://lh3.googleusercontent.com/fixture=s96-c",
  },
  created_at: "2026-01-01T00:00:00Z",
};
const defaultGeneration = {
  status: "recipe",
  recipe: {
    dishTitle: "Tempe Kecap",
    desc: "Tempe tumis dengan kecap.",
    ingredients: [
      { name: "tempe", amount: 1, unit: "papan" },
      { name: "kecap", amount: 2, unit: "sdm" },
    ],
    steps: ["Tumis {1} di wajan antilengket.", "Tambahkan {2}."],
  },
};

const recipes = new Map();
let profile = null;
let usernameTaken = false;
let recipeReadFails = false;
let profileReadFails = false;
let retryAfter = 0;
let timeoutGeneration = false;
let generationResult = defaultGeneration;
let generationFinishReason = "STOP";
let generationInput = null;
let generationCalls = 0;
let quotaCalls = 0;
let refreshCalls = 0;
let saveCalls = 0;
let token = "";

function sessionToken() {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return [
    encode({ alg: "HS256", typ: "JWT" }),
    encode({
      sub: user.id,
      aud: user.aud,
      role: user.role,
      iat: now,
      exp: now + 3600,
      app_metadata: user.app_metadata,
      user_metadata: user.user_metadata,
    }),
    "fixture",
  ].join(".");
}

function json(response, status, value) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(value));
}

async function body(request) {
  let value = "";
  for await (const chunk of request) value += chunk;
  return JSON.parse(value);
}

async function handle(request, response) {
  const { pathname, searchParams } = new URL(request.url, fixtureOrigin);
  const method = request.method;
  const unavailable = { code: "XX000", message: "Fixture unavailable" };

  if (pathname === "/__test") {
    if (method === "POST") {
      const options = await body(request);
      recipes.clear();
      profile = null;
      usernameTaken = options.usernameTaken ?? false;
      recipeReadFails = options.recipeReadFails ?? false;
      profileReadFails = options.profileReadFails ?? false;
      retryAfter = options.retryAfter ?? 0;
      timeoutGeneration = options.timeoutGeneration ?? false;
      generationResult = options.generationResult ?? defaultGeneration;
      generationFinishReason = options.generationFinishReason ?? "STOP";
      generationInput = null;
      generationCalls = quotaCalls = refreshCalls = saveCalls = 0;
    }
    return json(response, 200, {
      recipes: recipes.size,
      profile,
      generationCalls,
      generationInput,
      quotaCalls,
      refreshCalls,
      saveCalls,
    });
  }

  if (pathname === "/auth/v1/authorize") {
    const callback = new URL(searchParams.get("redirect_to"));
    if (
      searchParams.get("provider") !== "google" ||
      !searchParams.get("code_challenge") ||
      callback.href !== `${appOrigin}/auth/callback`
    ) {
      return json(response, 400, { message: "Expected Google OAuth with PKCE" });
    }
    callback.searchParams.set("code", "fixture-code");
    response.writeHead(302, { Location: callback.href }).end();
    return;
  }

  if (pathname === "/auth/v1/token") {
    if (searchParams.get("grant_type") === "refresh_token") {
      refreshCalls++;
      return json(response, 400, { code: "refresh_token_not_found", message: "Session expired" });
    }
    const { auth_code, code_verifier } = await body(request);
    if (auth_code !== "fixture-code" || !code_verifier) {
      return json(response, 400, { code: "bad_code_verifier", message: "Missing PKCE verifier" });
    }
    token = sessionToken();
    return json(response, 200, {
      access_token: token,
      refresh_token: "fixture-refresh",
      token_type: "bearer",
      expires_in: 3600,
      user,
    });
  }
  if (pathname.endsWith(":generateContent")) {
    generationCalls++;
    const payload = await body(request);
    generationInput = JSON.parse(payload.contents[0].parts[0].text);
    if (!payload.generationConfig?.responseJsonSchema?.properties?.result?.anyOf) {
      return json(response, 400, { error: { message: "Expected structured recipe response" } });
    }
    if (timeoutGeneration) {
      // Leave the response open so the real SDK must abort at its configured deadline.
      return;
    }
    return json(response, 200, {
      candidates: [
        {
          finishReason: generationFinishReason,
          content: {
            role: "model",
            parts: [{ text: JSON.stringify({ result: generationResult }) }],
          },
        },
      ],
    });
  }
  if (!token || request.headers.authorization !== `Bearer ${token}`) {
    return json(response, 401, { code: "bad_jwt", message: "Fixture session required" });
  }

  if (pathname === "/auth/v1/user") return json(response, 200, user);
  if (pathname === "/rest/v1/rpc/consume_recipe_generation") {
    quotaCalls++;
    return json(response, 200, retryAfter);
  }
  if (pathname === "/rest/v1/recipes") {
    const id = searchParams.get("id")?.slice(3);
    if (method === "POST") {
      saveCalls++;
      const item = await body(request);
      if (recipes.has(item.id)) return json(response, 409, { code: "23505", message: "Duplicate" });
      recipes.set(item.id, item);
      return json(response, 201, null);
    }
    if (method === "DELETE") return json(response, 200, recipes.delete(id) ? [{ id }] : []);
    if (recipeReadFails) return json(response, 500, unavailable);
    return json(response, 200, id ? [recipes.get(id)].filter(Boolean) : [...recipes.values()]);
  }
  if (pathname === "/rest/v1/profiles") {
    if (method === "POST") {
      const candidate = await body(request);
      if (profile && request.headers.prefer?.includes("resolution=ignore-duplicates")) {
        return json(response, 201, null);
      }
      if (usernameTaken && candidate.username === "cook-wizard") {
        return json(response, 409, { code: "23505", message: "Username already exists" });
      }
      profile = { bio: "", ...profile, ...candidate };
      return json(response, 201, null);
    }
    if (profileReadFails) return json(response, 500, unavailable);
    return json(response, 200, profile ? [profile] : []);
  }
  return json(response, 404, { message: "Unrecognized fixture endpoint" });
}

const fixture = createServer((request, response) => {
  handle(request, response).catch((error) => {
    console.error(error);
    if (!response.headersSent) json(response, 500, { message: "Fixture failed" });
  });
});
fixture.listen(4318, "127.0.0.1");
await once(fixture, "listening");

const next = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", "4317"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SUPABASE_URL: fixtureOrigin,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
      APP_ORIGIN: appOrigin,
      GEMINI_API_KEY: "fixture-key",
      GEMINI_MODEL: "gemini-3.5-flash-lite",
      GOOGLE_GENAI_USE_VERTEXAI: "false",
      GOOGLE_GEMINI_BASE_URL: fixtureOrigin,
    },
  },
);

const stop = () => {
  next.kill();
  fixture.close();
  fixture.closeAllConnections();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
const [exitCode] = await once(next, "exit");
stop();
process.exitCode = exitCode ?? 0;
