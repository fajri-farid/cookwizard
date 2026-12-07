import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const alice = "10000000-0000-4000-8000-000000000001";
const bob = "10000000-0000-4000-8000-000000000002";
const recipe = "10000000-0000-4000-8000-000000000003";

test("database restricts private profile data, recipes, and Gemini quota to the correct account", async () => {
  const db = new PGlite();
  try {
    // Reproduce the auth contract Supabase supplies when PostgREST runs a query.
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      grant usage on schema auth to anon, authenticated;
      create table auth.users (id uuid primary key);
      create function auth.jwt() returns jsonb language sql stable as $$
        select nullif(current_setting('request.jwt.claims', true), '')::jsonb
      $$;
      create function auth.uid() returns uuid language sql stable as $$
        select (auth.jwt()->>'sub')::uuid
      $$;
    `);
    await db.query("insert into auth.users values ($1), ($2)", [alice, bob]);
    await db.exec(
      await readFile(
        new URL("../supabase/migrations/20261207000000_cookwizard_v2.sql", import.meta.url),
        "utf8",
      ),
    );

    async function as(role, id, provider = "google") {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claims', $1, false)", [
        JSON.stringify(id ? { sub: id, app_metadata: { provider } } : {}),
      ]);
      await db.exec(role === "anon" ? "set role anon" : "set role authenticated");
    }

    await as("authenticated", alice);
    await db.query(
      "insert into public.recipes (id, title, description, ingredients, steps) values ($1, 'Tahu', 'Sederhana', array['Tahu'], array['Masak'])",
      [recipe],
    );
    await db.query(
      "insert into public.profiles (id, display_name, first_name, last_name, username) values ($1, 'Alice Test', 'Alice', 'Test', 'alice')",
      [alice],
    );
    assert.deepEqual(
      (await db.query("select first_name,last_name,username from public.profiles")).rows,
      [{ first_name: "Alice", last_name: "Test", username: "alice" }],
    );
    assert.deepEqual((await db.query("select author_id from public.recipes")).rows, [
      { author_id: alice },
    ]);

    await as("anon");
    await assert.rejects(db.query("select id from public.recipes"), { code: "42501" });
    await assert.rejects(db.query("select author_id from public.recipes"), { code: "42501" });
    await assert.rejects(db.query("select public.consume_recipe_generation()"), { code: "42501" });

    await as("authenticated", alice, "email");
    assert.deepEqual((await db.query("select id from public.recipes")).rows, []);
    await assert.rejects(db.query("select public.consume_recipe_generation()"), { code: "42501" });

    await as("authenticated", bob);
    assert.deepEqual((await db.query("select id from public.recipes")).rows, []);
    assert.deepEqual((await db.query("select id from public.profiles")).rows, []);
    assert.equal(
      (
        await db.query(
          "update public.profiles set display_name = 'Bob' where id = $1 returning id",
          [alice],
        )
      ).rows.length,
      0,
    );
    await assert.rejects(
      db.query("insert into public.profiles (id, display_name) values ($1, 'Bob')", [alice]),
      { code: "42501" },
    );
    await assert.rejects(
      db.query(
        "insert into public.recipes (author_id, title, description, ingredients, steps) values ($1, 'Tahu', 'Sederhana', array['Tahu'], array['Masak'])",
        [alice],
      ),
      { code: "42501" },
    );

    assert.equal(
      (await db.query("delete from public.recipes where id = $1 returning id", [recipe])).rows
        .length,
      0,
    );

    await as("authenticated", alice);
    const consume = async () =>
      (await db.query("select public.consume_recipe_generation() as delay")).rows[0].delay;
    for (let attempt = 0; attempt < 10; attempt++) assert.equal(await consume(), 0);
    const delay = await consume();
    assert.ok(delay >= 1 && delay <= 3600);

    await as("authenticated", bob);
    assert.equal(await consume(), 0);

    await as("authenticated", alice);
    assert.equal(
      (await db.query("delete from public.recipes where id = $1 returning id", [recipe])).rows
        .length,
      1,
    );
    await as("anon");
    await assert.rejects(db.query("select id from public.recipes"), { code: "42501" });
  } finally {
    await db.close();
  }
});
