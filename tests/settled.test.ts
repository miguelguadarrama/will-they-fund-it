import assert from "node:assert/strict";
import { test } from "node:test";
import { settled } from "../lib/settled.ts";

/** Like the promises React streams to the browser: `then` works but returns nothing. */
function streamed<T>(finish: (resolve: (value: T) => void, reject: (reason: Error) => void) => void): Promise<T> {
  return Object.create(Promise.prototype, {
    then: { value: (resolve: (value: T) => void, reject: (reason: Error) => void) => { setTimeout(finish, 5, resolve, reject); } },
  });
}

test("waits for streamed answers instead of giving up", async () => {
  assert.equal(await settled(streamed((resolve) => resolve("read"))), "read");
  assert.equal(await settled(streamed((_, reject) => reject(new Error("lost connection")))), null);
});

test("handles ordinary promises and missing parts", async () => {
  assert.equal(await settled(Promise.resolve("read")), "read");
  assert.equal(await settled(Promise.reject(new Error("failed"))), null);
  assert.equal(await settled(undefined), null);
});
