// Rename the Planet — entry writer.
// Composes the planet's new name plus its justification into a single
// line, validates it against the competition gate (1-200 UTF-8 chars,
// one line, not only whitespace), then publishes it to entry.txt.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// Frozen naming brief: planet, its new name, and the why, kept as one
// record so the line is assembled from parts rather than pasted whole.
const RENAMING = Object.freeze({
  planet: "Earth",
  newName: "The Group Project",
  why: "one person does all the work and seven billion take the credit",
});

// Gate limits, straight from the competition rules.
const GATE = Object.freeze({ minChars: 1, maxChars: 200 });

// Stitch the parts into the entry line.
function composeRename(brief: typeof RENAMING): string {
  return `${brief.planet} is now '${brief.newName}' — ${brief.why}.`;
}

// Validate the entry against the gate: length, single line, substance.
function checkEntry(line: string): void {
  const chars = [...line].length;
  if (chars < GATE.minChars || chars > GATE.maxChars) {
    throw new Error(`entry is ${chars} chars, gate is ${GATE.minChars}-${GATE.maxChars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    throw new Error("entry must not contain control characters");
  }
}

// Short sha256 fingerprint, printed as a receipt for the run.
function fingerprint(line: string): string {
  return createHash("sha256").update(line, "utf8").digest("hex").slice(0, 16);
}

// Where the entry goes: $MAKEFUN_OUTPUT_DIR, else /output.
function locateOutput(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
}

// Publish the line, then read it back and compare byte-for-byte.
async function publishEntry(): Promise<void> {
  const line = composeRename(RENAMING);
  checkEntry(line);
  const outDir = locateOutput();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  await writeFile(target, line, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== line) {
    throw new Error("round-trip mismatch: file differs from entry");
  }
  console.log(`entry (${[...line].length} chars, sha256 ${fingerprint(line)}): ${line}`);
}

await publishEntry();
