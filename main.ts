import { mkdirSync, writeFileSync } from "node:fs";

const line = "Sorry, I was rebooting; 11 p.m. you treated my shelves like an open bar.";

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", line);
