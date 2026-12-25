// JSONL object filter.
//
// Reads the one <id>.in file in the input directory and writes <id>.out in
// the output directory (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR when set,
// else /input and /output). A line ends at an LF byte and nowhere else, so
// a CR before an LF is part of its line and is kept with it. Lines that
// parse, per RFC 8259, as a single JSON object are written with their
// original bytes unchanged, each followed by one LF; every other line
// (arrays, strings, numbers, true/false/null, malformed JSON, blank lines)
// is dropped. The answer file is always written, even when it is empty.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const CR = 0x0d;
const TAB = 0x09;
const SPACE = 0x20;
const OPEN_BRACE = 0x7b; // {

const inputDir: string = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inputName: string =
  readdirSync(inputDir).find((name) => name.endsWith(".in")) ?? "";
const outputName: string = inputName.replace(/\.in$/, ".out");

// Work on the raw bytes: kept lines are copied out exactly as read, never
// decoded and re-encoded, so CRs, surrounding spaces/tabs and multi-byte
// characters survive untouched.
const data: Buffer = readFileSync(join(inputDir, inputName));
const lf: Buffer = Buffer.from([LF]);
const kept: Buffer[] = [];

let start = 0;
while (start < data.length) {
  const end = data.indexOf(LF, start);
  const lineEnd = end === -1 ? data.length : end; // last line may lack LF
  const line: Buffer = data.subarray(start, lineEnd);
  start = end === -1 ? data.length : end + 1;

  // Cheap pre-filter: an object line's first byte that is not JSON white
  // space (space, tab, CR; LF cannot occur inside a line) must be '{'.
  // Anything else -- '[', '"', a digit, a letter, a form feed, a no-break
  // space, or nothing at all -- cannot be an object, so skip the parse.
  let i = 0;
  while (i < line.length && (line[i] === SPACE || line[i] === TAB || line[i] === CR)) i++;
  if (i >= line.length || line[i] !== OPEN_BRACE) continue;

  // JSON.parse takes exactly what the RFC 8259 grammar takes: it rejects
  // trailing commas, single quotes, bad numbers, raw control characters in
  // strings and extra values after the object, while accepting duplicate
  // keys, "__proto__" keys, huge numbers and lone-surrogate escapes.
  let value: unknown;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    continue; // malformed JSON
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    kept.push(line, lf);
  }
}

// One write of the concatenated answer; Buffer.concat([]) is empty, so a
// file with no passing line (including a 0-byte input) still gets its
// empty answer file.
writeFileSync(join(outputDir, outputName), Buffer.concat(kept));
