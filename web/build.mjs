import { build } from "esbuild";
import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";

// Bake the arena in the browser. Do not pick up a native Clay bake or local files.
const assets = readdirSync("../assets", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith(".") && /\.(png|glb|wav)$/.test(entry.name))
    .map((entry) => relative("../assets", resolve(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((file) => file !== "models/arena.glb")
    .sort();

await build({
    entryPoints: ["host.js"],
    format: "esm",
    outfile: "dist/app.js",
    bundle: true,
    // Upstream imports "three" from outside web/. Keep one instance for all modules.
    nodePaths: [resolve("node_modules")],
    tsconfigRaw: {},
    define: { ASSET_PATHS: JSON.stringify(assets) },
    alias: { "clay/modeling": "./modeling.js", clay: "./bridge.js" },
    minify: true,
    legalComments: "eof",
});
for (const file of assets) {
    const target = "dist/assets/" + file;
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync("../assets/" + file, target);
}
copyFileSync("index.html", "dist/index.html");
copyFileSync("../LICENSE", "dist/LICENSE.txt");
copyFileSync("node_modules/three/LICENSE", "dist/LICENSE-three.txt");
copyFileSync("node_modules/three/examples/fonts/LICENSE", "dist/LICENSE-font.txt");
