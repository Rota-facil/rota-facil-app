#!/usr/bin/env bun

declare const Bun: {
  readonly argv: string[];
  file(path: string): { text(): Promise<string> };
};

type Options = {
  readonly threshold: number;
  readonly lcovFiles: string[];
};

function parseOptions(args: string[]): Options {
  let threshold = 85;
  const lcovFiles: string[] = [];

  for (const arg of args) {
    if (arg.startsWith("--threshold=")) {
      threshold = Number(arg.slice("--threshold=".length));
      continue;
    }

    if (arg.startsWith("--lcov=")) {
      lcovFiles.push(arg.slice("--lcov=".length));
    }
  }

  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    throw new Error("--threshold deve estar entre 0 e 100.");
  }

  if (lcovFiles.length === 0) {
    throw new Error("Informe ao menos um arquivo com --lcov=caminho/lcov.info.");
  }

  return { lcovFiles, threshold };
}

async function readLineHits(path: string): Promise<Map<string, Map<number, number>>> {
  const content = await Bun.file(path).text();

  if (!content.trim()) {
    throw new Error(`Arquivo LCOV vazio ou inexistente: ${path}`);
  }

  const result = new Map<string, Map<number, number>>();
  let currentFile: Map<number, number> | null = null;
  let currentSource = "";

  for (const line of content.split("\n")) {
    if (line.startsWith("SF:")) {
      currentSource = line.slice(3);
      currentFile = result.get(currentSource) ?? new Map<number, number>();
      result.set(currentSource, currentFile);
      continue;
    }

    if (!currentFile || !line.startsWith("DA:")) {
      continue;
    }

    const [lineNumber, hits] = line.slice(3).split(",").map(Number);

    if (Number.isInteger(lineNumber) && Number.isFinite(hits)) {
      currentFile.set(lineNumber, Math.max(currentFile.get(lineNumber) ?? 0, hits));
    }
  }

  return result;
}

async function mergeLineHits(lcovFiles: string[]): Promise<Map<string, Map<number, number>>> {
  const merged = new Map<string, Map<number, number>>();

  for (const path of lcovFiles) {
    for (const [source, lines] of await readLineHits(path)) {
      const target = merged.get(source) ?? new Map<number, number>();
      merged.set(source, target);

      for (const [lineNumber, hits] of lines) {
        target.set(lineNumber, Math.max(target.get(lineNumber) ?? 0, hits));
      }
    }
  }

  return merged;
}

async function main() {
  const options = parseOptions(Bun.argv.slice(2));
  const merged = await mergeLineHits(options.lcovFiles);
  let totalLines = 0;
  let coveredLines = 0;

  for (const lines of merged.values()) {
    totalLines += lines.size;
    coveredLines += [...lines.values()].filter((hits) => hits > 0).length;
  }

  const coverage = totalLines === 0 ? 0 : (coveredLines / totalLines) * 100;
  console.log(
    `Union coverage: ${coveredLines}/${totalLines} linhas (${coverage.toFixed(2)}%). ` +
      `Mínimo exigido: ${options.threshold.toFixed(2)}%.`,
  );

  if (coverage < options.threshold) {
    process.exit(1);
  }
}

try {
  await main();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
