// Linear-time parsing of named imports: import { a, b as c } from "...";
// Deliberately no regular expressions here. The previous regex form was
// flagged by SonarQube S8786 (super-linear backtracking on crafted input,
// e.g. many unterminated "import {" fragments), so this scans with
// indexOf and always advances past what it has consumed.
const isSpace = (c) => c === " " || c === "\t" || c === "\n" || c === "\r";
const isIdent = (c) =>
  c !== undefined && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z") ||
    (c >= "0" && c <= "9") || c === "_" || c === "$");

function skipSpace(text, pos) {
  while (pos < text.length && isSpace(text[pos])) pos++;
  return pos;
}

// Returns [{ start, end, names, source }] where source includes its quotes
// and end is just past the optional trailing semicolon.
export function parseNamedImports(text) {
  const out = [];
  let i = 0;
  while (i < text.length) {
    const idx = text.indexOf("import", i);
    if (idx === -1) break;
    i = idx + "import".length;
    if (isIdent(text[idx - 1])) continue;
    let pos = skipSpace(text, i);
    if (text[pos] !== "{") continue;
    const close = text.indexOf("}", pos + 1);
    if (close === -1) break;
    const names = text.slice(pos + 1, close);
    // Whatever happens next, never rescan inside these braces.
    i = close + 1;
    if (!names) continue;
    pos = skipSpace(text, close + 1);
    if (!text.startsWith("from", pos)) continue;
    pos = skipSpace(text, pos + "from".length);
    const quote = text[pos];
    if (quote !== '"' && quote !== "'") continue;
    const endQuote = text.indexOf(quote, pos + 1);
    if (endQuote === -1) break;
    const source = text.slice(pos, endQuote + 1);
    if (endQuote === pos + 1 || source.includes(quote === '"' ? "'" : '"')) continue;
    let end = endQuote + 1;
    if (text[end] === ";") end++;
    out.push({ start: idx, end, names, source });
    i = end;
  }
  return out;
}

// Local binding name of one import specifier: "a as b" -> "b", "a" -> "a".
export function localName(specifier) {
  const parts = specifier.trim().split(/\s+/).filter(Boolean);
  return parts.at(-1) ?? "";
}

// Whole-word occurrences of name in text, counted by scanning (no regex).
export function countWord(text, name) {
  if (!name) return 0;
  let count = 0, i = 0;
  while (i < text.length) {
    const idx = text.indexOf(name, i);
    if (idx === -1) break;
    if (!isIdent(text[idx - 1]) && !isIdent(text[idx + name.length])) count++;
    i = idx + name.length;
  }
  return count;
}

// Strip trailing spaces/tabs only (a trailing "\r" is left untouched,
// matching the behaviour this replaced).
export function stripTrailingWs(line) {
  let end = line.length;
  while (end > 0 && (line[end - 1] === " " || line[end - 1] === "\t")) end--;
  return end === line.length ? line : line.slice(0, end);
}
export const hasTrailingWs = (line) =>
  line.endsWith(" ") || line.endsWith("\t");
