import { copyFile, mkdir, readFile, readdir, stat } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import path from "node:path";
import yazl from "yazl";
import { buildExtension, dist, root } from "./build.ts";

async function listFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory);
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(directory, entry);
      const entryStat = await stat(fullPath);
      return entryStat.isDirectory() ? listFiles(fullPath) : [fullPath];
    }),
  );

  return files.flat().sort();
}

async function zipDirectory(sourceDirectory: string, outputPath: string): Promise<void> {
  await mkdir(path.dirname(outputPath), { recursive: true });

  const zipfile = new yazl.ZipFile();

  for (const file of await listFiles(sourceDirectory)) {
    const relativePath = path.relative(sourceDirectory, file).split(path.sep).join("/");
    zipfile.addFile(file, relativePath);
  }

  const output = createWriteStream(outputPath);
  zipfile.outputStream.pipe(output);

  await new Promise<void>((resolve, reject) => {
    output.on("close", resolve);
    output.on("error", reject);
    zipfile.outputStream.on("error", reject);
    zipfile.end();
  });
}

async function packageExtension(): Promise<void> {
  await buildExtension();

  const { version = "0.0.0" } = JSON.parse(
    await readFile(path.join(root, "manifest.json"), "utf8"),
  ) as { version?: string };
  const packagesRoot = path.join(root, "packages");
  const versionedArtifact = path.join(packagesRoot, `yt-block-${version}.zip`);
  const latestArtifact = path.join(packagesRoot, "yt-block.zip");

  await zipDirectory(dist, versionedArtifact);
  await copyFile(versionedArtifact, latestArtifact);

  console.log(`Packaged ${path.relative(root, versionedArtifact)}`);
}

packageExtension().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
