import { test } from "node:test";
import assert from "node:assert";
import { add, total } from "../src/math.mjs";
test("add", () => assert.equal(add(2, 3), 5));
test("total", () => assert.equal(total([1, 2, 3]), 6));
