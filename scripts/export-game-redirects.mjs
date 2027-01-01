import { mkdir, readFile, writeFile } from "node:fs/promises";

// GitHub Pages serves the static export without a redirect configuration.
const replacements = new Map([
  ["cms-4", "cms-259"],
  ["cms-5", "cms-257"],
  ["cms-7", "cms-258"],
  ["cms-32", "cms-170"],
]);

for (const [oldId, currentId] of replacements) {
  const target = new URL(`../out/games/${currentId}/index.html`, import.meta.url);
  const page = await readFile(target, "utf8");
  if (!page.includes("Report a Correction")) throw new Error(`Invalid game destination: ${currentId}`);

  const folder = new URL(`../out/games/${oldId}/`, import.meta.url);
  const href = `../${currentId}/`;
  await mkdir(folder, { recursive: true });
  // Fail the build if an import ever republishes the retired ID.
  await writeFile(new URL("index.html", folder), `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=${href}">
  <link rel="canonical" href="${href}">
  <title>Game moved · North County Varsity</title>
</head>
<body><a href="${href}">View the final score and game details</a></body>
</html>
`, { flag: "wx" });
}
