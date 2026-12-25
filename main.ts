import { readdirSync, readFileSync, writeFileSync } from "node:fs";
let text = readFileSync(process.env.MAKEFUN_INPUT_DIR + "/" + readdirSync(process.env.MAKEFUN_INPUT_DIR)[0], "utf8");
if (text && !text.endsWith("\n")) text += "\n";
writeFileSync(process.env.MAKEFUN_OUTPUT_DIR + "/" + readdirSync(process.env.MAKEFUN_INPUT_DIR)[0].replace(".in", ".out"), text.split("\n").map((line) => [...line].reverse().join("")).join("\n"));
