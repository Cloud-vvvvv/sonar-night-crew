import { readFileSync, writeFileSync } from "node:fs";
// TODO: add input validation for negative amounts
export function add(a, b) {   
  return a + b;
}
export function total(items) {
  return items.reduce((s, x) => s + x, 0);
}