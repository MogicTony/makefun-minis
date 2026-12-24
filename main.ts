import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Character classification table for the number part:
// 0 = invalid, 1 = digit (0-9), 2 = noise, 3 = '+', 4 = letter or '#', 5 = LF, 6 = CR
const CHAR_CLASS = new Uint8Array(256);
for (let c = 48; c <= 57; c++) CHAR_CLASS[c] = 1;
CHAR_CLASS[9] = 2;  // tab
CHAR_CLASS[32] = 2; // space
CHAR_CLASS[40] = 2; // (
CHAR_CLASS[41] = 2; // )
CHAR_CLASS[45] = 2; // -
CHAR_CLASS[46] = 2; // .
CHAR_CLASS[47] = 2; // /
CHAR_CLASS[43] = 3; // +
CHAR_CLASS[35] = 4; // #
for (let c = 65; c <= 90; c++) CHAR_CLASS[c] = 4;  // A-Z
for (let c = 97; c <= 122; c++) CHAR_CLASS[c] = 4; // a-z
CHAR_CLASS[10] = 5; // \n
CHAR_CLASS[13] = 6; // \r

// Calling code lookup table indexed by the first 3 digits after prefix stripping (000..999).
// Bit layout (16-bit unsigned):
//   bits  6..11: allowed national number length bitmask (1 << len, len in 6..11)
//   bits 12..13: calling code length (1, 2, or 3)
//   bit  14:     has trunk prefix 0 (0x4000)
//   bit  15:     national number may start with 0 (0x8000, Italy +39 only)
const CC_TABLE = new Uint16Array(1000);

const FLAG_TRUNK = 0x4000;
const FLAG_ALLOW_ZERO = 0x8000;
const MASK_LENGTHS = 0x0fc0;

function lenMask(lengths: number[]): number {
  let mask = 0;
  for (let i = 0; i < lengths.length; i++) {
    mask |= 1 << lengths[i];
  }
  return mask;
}

function registerCode(
  code: number,
  ccLen: number,
  hasTrunk: boolean,
  lengths: number[],
  allowZero: boolean = false,
): void {
  const meta =
    lenMask(lengths) |
    (ccLen << 12) |
    (hasTrunk ? FLAG_TRUNK : 0) |
    (allowZero ? FLAG_ALLOW_ZERO : 0);

  if (ccLen === 1) {
    const base = code * 100;
    for (let i = 0; i < 100; i++) CC_TABLE[base + i] = meta;
  } else if (ccLen === 2) {
    const base = code * 10;
    for (let i = 0; i < 10; i++) CC_TABLE[base + i] = meta;
  } else {
    CC_TABLE[code] = meta;
  }
}

// 1-digit calling code (1 entry)
registerCode(1, 1, false, [10]);

// 2-digit calling codes (33 entries)
registerCode(20, 2, true, [8, 9, 10]);
registerCode(27, 2, true, [9]);
registerCode(30, 2, false, [10]);
registerCode(31, 2, true, [9]);
registerCode(32, 2, true, [8, 9]);
registerCode(33, 2, true, [9]);
registerCode(34, 2, false, [9]);
registerCode(39, 2, false, [6, 7, 8, 9, 10, 11], true);
registerCode(40, 2, true, [9]);
registerCode(41, 2, true, [9]);
registerCode(44, 2, true, [9, 10]);
registerCode(45, 2, false, [8]);
registerCode(46, 2, true, [7, 8, 9]);
registerCode(47, 2, false, [8]);
registerCode(48, 2, false, [9]);
registerCode(49, 2, true, [6, 7, 8, 9, 10, 11]);
registerCode(51, 2, true, [8, 9]);
registerCode(52, 2, false, [10]);
registerCode(55, 2, true, [10, 11]);
registerCode(56, 2, false, [9]);
registerCode(60, 2, true, [8, 9, 10]);
registerCode(61, 2, true, [9]);
registerCode(64, 2, true, [8, 9, 10]);
registerCode(65, 2, false, [8]);
registerCode(66, 2, true, [8, 9]);
registerCode(81, 2, true, [9, 10]);
registerCode(82, 2, true, [8, 9, 10]);
registerCode(84, 2, true, [9, 10]);
registerCode(86, 2, true, [10, 11]);
registerCode(90, 2, true, [10]);
registerCode(91, 2, true, [10]);
registerCode(92, 2, true, [9, 10]);
registerCode(94, 2, true, [9]);

// 3-digit calling codes (12 entries)
registerCode(212, 3, true, [9]);
registerCode(234, 3, true, [8, 10]);
registerCode(254, 3, true, [9]);
registerCode(351, 3, false, [9]);
registerCode(353, 3, true, [7, 8, 9]);
registerCode(380, 3, true, [9]);
registerCode(420, 3, false, [9]);
registerCode(852, 3, false, [8]);
registerCode(886, 3, true, [8, 9]);
registerCode(966, 3, true, [9]);
registerCode(971, 3, true, [8, 9]);
registerCode(972, 3, true, [8, 9]);

function normalizeBuffer(input: Buffer): Buffer {
  const len = input.length;
  if (len === 0) {
    return Buffer.alloc(0);
  }

  let out = Buffer.allocUnsafe(Math.max(4096, len + (len >>> 1) + 64));
  let outPos = 0;

  // No valid number can contain more than 17 digits (011 + 2/3-digit CC + trunk 0 + max national len).
  const digits = new Uint8Array(18);

  let i = 0;
  while (i < len) {
    let digitCount = 0;
    let hasPlus = false;
    let invalid = false;

    // Steps 1 & 2: Scan the number part, stopping at LF, CRLF, EOF, invalid byte, or extension start.
    while (i < len) {
      const b = input[i];
      const cls = CHAR_CLASS[b];

      if (cls === 1) {
        if (digitCount < 17) {
          digits[digitCount++] = b;
          i++;
        } else {
          invalid = true;
          i++;
          while (i < len && input[i] !== 10) i++;
          if (i < len) i++;
          break;
        }
      } else if (cls === 2) {
        i++;
      } else if (cls === 5) {
        i++;
        break;
      } else if (cls === 3) {
        if (hasPlus || digitCount !== 0) {
          invalid = true;
          i++;
          while (i < len && input[i] !== 10) i++;
          if (i < len) i++;
          break;
        }
        hasPlus = true;
        i++;
      } else if (cls === 6) {
        if (i + 1 < len && input[i + 1] === 10) {
          i += 2;
          break;
        }
        invalid = true;
        i++;
        while (i < len && input[i] !== 10) i++;
        if (i < len) i++;
        break;
      } else if (cls === 4) {
        // Step 1: Validate extension tail from the first letter or '#'.
        const lower0 = b | 32;
        let matched = false;
        if (b === 35 || lower0 === 120) {
          // '#' or 'x'
          i += 1;
          matched = true;
        } else if (
          lower0 === 101 &&
          i + 2 < len &&
          (input[i + 1] | 32) === 120 &&
          (input[i + 2] | 32) === 116
        ) {
          // Starts with 'ext'
          if (i + 3 < len && input[i + 3] === 46) {
            // 'ext.'
            i += 4;
          } else if (
            i + 8 < len &&
            (input[i + 3] | 32) === 101 &&
            (input[i + 4] | 32) === 110 &&
            (input[i + 5] | 32) === 115 &&
            (input[i + 6] | 32) === 105 &&
            (input[i + 7] | 32) === 111 &&
            (input[i + 8] | 32) === 110
          ) {
            // 'extension'
            i += 9;
          } else {
            // 'ext'
            i += 3;
          }
          matched = true;
        }

        if (matched) {
          // Optional spaces or tabs after marker
          while (i < len && (input[i] === 32 || input[i] === 9)) i++;

          // 1 to 6 digits
          let extDigits = 0;
          while (i < len && input[i] >= 48 && input[i] <= 57) {
            extDigits++;
            i++;
          }

          if (extDigits >= 1 && extDigits <= 6) {
            // Optional trailing spaces or tabs
            while (i < len && (input[i] === 32 || input[i] === 9)) i++;

            if (i === len) {
              break;
            } else if (input[i] === 10) {
              i++;
              break;
            } else if (input[i] === 13 && i + 1 < len && input[i + 1] === 10) {
              i += 2;
              break;
            }
          }
        }

        invalid = true;
        while (i < len && input[i] !== 10) i++;
        if (i < len) i++;
        break;
      } else {
        // Invalid character
        invalid = true;
        i++;
        while (i < len && input[i] !== 10) i++;
        if (i < len) i++;
        break;
      }
    }

    if (outPos + 16 > out.length) {
      const grown = Buffer.allocUnsafe(out.length * 2);
      out.copy(grown, 0, 0, outPos);
      out = grown;
    }

    if (invalid || digitCount === 0) {
      out[outPos] = 73;
      out[outPos + 1] = 78;
      out[outPos + 2] = 86;
      out[outPos + 3] = 65;
      out[outPos + 4] = 76;
      out[outPos + 5] = 73;
      out[outPos + 6] = 68;
      out[outPos + 7] = 10;
      outPos += 8;
      continue;
    }

    // Step 3: International prefix
    let start = 0;
    if (!hasPlus) {
      const d0 = digits[0];
      if (d0 === 48) {
        if (digitCount >= 2 && digits[1] === 48) {
          start = 2;
        } else if (digitCount >= 3 && digits[1] === 49 && digits[2] === 49) {
          start = 3;
        } else {
          out[outPos] = 73;
          out[outPos + 1] = 78;
          out[outPos + 2] = 86;
          out[outPos + 3] = 65;
          out[outPos + 4] = 76;
          out[outPos + 5] = 73;
          out[outPos + 6] = 68;
          out[outPos + 7] = 10;
          outPos += 8;
          continue;
        }
      } else if (digitCount === 10 && d0 >= 50) {
        // Case 5: 10-digit North American number starting with 2..9
        out[outPos] = 43;
        out[outPos + 1] = 49;
        out[outPos + 2] = digits[0];
        out[outPos + 3] = digits[1];
        out[outPos + 4] = digits[2];
        out[outPos + 5] = digits[3];
        out[outPos + 6] = digits[4];
        out[outPos + 7] = digits[5];
        out[outPos + 8] = digits[6];
        out[outPos + 9] = digits[7];
        out[outPos + 10] = digits[8];
        out[outPos + 11] = digits[9];
        out[outPos + 12] = 10;
        outPos += 13;
        continue;
      }
    }

    // Steps 4, 5, 6: Calling code, trunk prefix, national number validation
    const rem = digitCount - start;
    if (rem >= 8 && rem <= 14) {
      const key =
        (digits[start] - 48) * 100 +
        (digits[start + 1] - 48) * 10 +
        (digits[start + 2] - 48);
      const meta = CC_TABLE[key];

      if (meta !== 0) {
        const ccLen = (meta >>> 12) & 3;
        let natStart = start + ccLen;
        if ((meta & FLAG_TRUNK) !== 0 && digits[natStart] === 48) {
          natStart++;
        }

        const natLen = digitCount - natStart;
        if ((((meta & MASK_LENGTHS) >>> natLen) & 1) !== 0) {
          const firstNat = digits[natStart];
          const validStart =
            ccLen === 1
              ? firstNat >= 50
              : firstNat !== 48 || (meta & FLAG_ALLOW_ZERO) !== 0;

          if (validStart) {
            // Step 7: Emit '+' + calling code + national number + '\n'
            out[outPos++] = 43;
            for (let k = 0; k < ccLen; k++) {
              out[outPos++] = digits[start + k];
            }
            for (let k = natStart; k < digitCount; k++) {
              out[outPos++] = digits[k];
            }
            out[outPos++] = 10;
            continue;
          }
        }
      }
    }

    out[outPos] = 73;
    out[outPos + 1] = 78;
    out[outPos + 2] = 86;
    out[outPos + 3] = 65;
    out[outPos + 4] = 76;
    out[outPos + 5] = 73;
    out[outPos + 6] = 68;
    out[outPos + 7] = 10;
    outPos += 8;
  }

  return out.subarray(0, outPos);
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  const entries = readdirSync(inputDir);
  const inputName = entries.find((name) => name.endsWith('.in')) ?? entries[0];
  if (!inputName) {
    return;
  }

  const input = readFileSync(`${inputDir}/${inputName}`);
  const result = normalizeBuffer(input);

  mkdirSync(outputDir, { recursive: true });
  const outputName = inputName.endsWith('.in')
    ? `${inputName.slice(0, -3)}.out`
    : `${inputName}.out`;
  writeFileSync(`${outputDir}/${outputName}`, result);
}

main();
