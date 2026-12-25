// Whitespace Squeezer: squeeze every run of spaces/tabs inside a line to
// one space, and drop runs at the start or end of a line. Only space
// (0x20) and tab (0x09) are blanks and only LF (0x0a) ends a line; every
// other byte is content and is copied unchanged, so the work is done on
// raw bytes and multi-byte UTF-8 sequences pass through untouched.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const name = readdirSync(inputDir)[0];
const buffer = readFileSync(inputDir + "/" + name);
const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.length);

// One pass, in place. The output is never longer than the input (a run
// of blanks becomes at most one space, everything else copies
// one-for-one), and the write position never passes the read position,
// so writing back into the same buffer cannot clobber unread input and
// no second buffer is allocated.
//
// State of the current line:
//   0 = nothing written yet on this line (leading blanks are dropped)
//   1 = inside the line's content
//   2 = one space has been written for a run of blanks after content.
//       It stays if more content follows on the line; before an LF or
//       at end of file the write position steps back over it, so a
//       trailing run leaves nothing. Writing it at once keeps the
//       common content byte free of any pending-space check.
let out = 0;
let state = 0;
let i = 0;
const length = bytes.length;

while (i < length) {
  const b = bytes[i++];
  if (b > 32) {
    // Ordinary byte (includes every byte of a multi-byte character).
    bytes[out++] = b;
    state = 1;
  } else if (b === 32 || b === 9) {
    if (state === 1) {
      bytes[out++] = 32;
      state = 2;
    }
  } else if (b === 10) {
    if (state === 2) out--;
    bytes[out++] = 10;
    state = 0;
  } else {
    // Other control bytes (vertical tab, form feed, ...) are content.
    bytes[out++] = b;
    state = 1;
  }
}
if (state === 2) out--;

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outputDir + "/" + outName, buffer.subarray(0, out));
