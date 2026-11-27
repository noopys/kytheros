#!/usr/bin/env node
// Write /workspace/kytheros/daily-sets/YYYY-MM-DD.json for one puzzle day.
// Default: the next puzzle that goes live (the following midnight PT).
// Usage: node scripts/write-daily-set.mjs [YYYY-MM-DD]
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dateForPuzzle, nextRollover, puzzleNumber, puzzleNumbersForIso } from '../src/core.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2];

let day;
let date;
if (arg) {
  const nums = puzzleNumbersForIso(arg);
  if (!nums.length) {
    console.error(`No puzzle falls on ${arg}`);
    process.exit(1);
  }
  day = nums[nums.length - 1];
  date = arg;
} else {
  day = puzzleNumber(new Date(nextRollover()));
  date = dateForPuzzle(day);
}

const bankPath = join(root, 'worker', 'questions.json');
const bank = JSON.parse(await readFile(bankPath, 'utf8'));
if (!Array.isArray(bank) || day < 1 || day > bank.length) {
  console.error(`Day ${day} (${date}) is outside the bank (1–${bank?.length ?? 0})`);
  process.exit(1);
}

const fields = ['q', 'a', 'unit', 'icon', 'src', 'fact'];
const set = bank[day - 1].map((q) => {
  const out = {};
  for (const k of fields) out[k] = q[k] ?? (k === 'unit' ? '' : q[k]);
  return out;
});
if (set.length !== 6) {
  console.error(`Day ${day} has ${set.length} questions, expected 6`);
  process.exit(1);
}

const dir = join(root, 'daily-sets');
await mkdir(dir, { recursive: true });
const outPath = join(dir, `${date}.json`);
await writeFile(outPath, JSON.stringify(set, null, 2) + '\n');
console.log(`Wrote ${outPath}`);
console.log(`Day ${day} Q1: ${set[0].q}`);
