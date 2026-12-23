import { access, cp, mkdir, readFile, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const dist = path.join(root, "dist");

type EntryCandidate = {
  format: "esm" | "iife";
  outfile: string;
  source: string;
};

const entryCandidates: EntryCandidate[] = [
  { format: "esm", outfile: "background.js", source: "src/background.ts" },
  { format: "iife", outfile: "content.js", source: "src/content.ts" },
  { format: "iife", outfile: "options.js", source: "src/options.ts" },
  { format: "iife", outfile: "popup.js", source: "src/popup.ts" },
];

const staticPaths = ["manifest.json", "icons", "rules", "styles"];

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function copyIfExists(relativePath: string): Promise<void> {
  const source = path.join(root, relativePath);

  if (await pathExists(source)) {
    await cp(source, path.join(dist, relativePath), { recursive: true });
  }
}

function collectManifestFiles(manifest: Record<string, unknown>): string[] {
  const files = new Set<string>();
  const background = manifest.background as { service_worker?: string } | undefined;
  const action = manifest.action as { default_popup?: string } | undefined;
  const contentScripts = manifest.content_scripts as
    | Array<{ css?: string[]; js?: string[] }>
    | undefined;
  const declarativeNetRequest = manifest.declarative_net_request as
    | { rule_resources?: Array<{ path?: string }> }
    | undefined;
  const icons = manifest.icons as Record<string, string> | undefined;

  if (background?.service_worker) files.add(background.service_worker);
  if (action?.default_popup) files.add(action.default_popup);

  for (const contentScript of contentScripts ?? []) {
    for (const file of [...(contentScript.js ?? []), ...(contentScript.css ?? [])]) {
      files.add(file);
    }
  }

  for (const ruleResource of declarativeNetRequest?.rule_resources ?? []) {
    if (ruleResource.path) files.add(ruleResource.path);
  }

  for (const icon of Object.values(icons ?? {})) {
    files.add(icon);
  }

  return [...files];
}

async function validateBuild(): Promise<void> {
  const manifest = JSON.parse(await readFile(path.join(dist, "manifest.json"), "utf8")) as Record<
    string,
    unknown
  >;

  if (manifest.manifest_version !== 3) {
    throw new Error("manifest.json must use manifest_version 3");
  }

  for (const file of collectManifestFiles(manifest)) {
    if (!(await pathExists(path.join(dist, file)))) {
      throw new Error(`manifest references missing file ${file}`);
    }
  }
}

async function directorySize(directory: string): Promise<number> {
  const entries = await readdir(directory);
  const sizes = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(directory, entry);
      const entryStat = await stat(fullPath);
      return entryStat.isDirectory() ? directorySize(fullPath) : entryStat.size;
    }),
  );

  return sizes.reduce((total, size) => total + size, 0);
}

export async function buildExtension(): Promise<void> {
  await rm(dist, { force: true, recursive: true });
  await mkdir(dist, { recursive: true });

  for (const relativePath of staticPaths) {
    await copyIfExists(relativePath);
  }

  for (const entry of entryCandidates) {
    const entryPath = path.join(root, entry.source);

    if (!(await pathExists(entryPath))) {
      continue;
    }

    await build({
      bundle: true,
      entryPoints: [entryPath],
      format: entry.format,
      legalComments: "none",
      logLevel: "info",
      outfile: path.join(dist, entry.outfile),
      platform: "browser",
      sourcemap: true,
      target: ["chrome120"],
    });
  }

  await validateBuild();
  console.log(`Built dist/ (${await directorySize(dist)} bytes)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  buildExtension().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
