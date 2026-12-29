import { createServer } from "node:http";
import { createReadStream, readdirSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const types = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".txt": "text/plain; charset=utf-8",
    ".glb": "model/gltf-binary",
    ".wav": "audio/wav",
    ".png": "image/png",
};

// Serve only built files, never the checkout or node_modules.
export async function serve(port = 0) {
    const files = new Map();
    for (const entry of readdirSync("dist", { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !types[extname(entry.name)]) continue;
        const file = join(entry.parentPath, entry.name);
        files.set("/" + relative("dist", file).replaceAll("\\", "/"), file);
    }
    const server = createServer((req, res) => {
        const path = req.url.split("?")[0];
        const file = files.get(path === "/" ? "/index.html" : path);
        if (!file || !["GET", "HEAD"].includes(req.method)) {
            res.writeHead(404).end();
            return;
        }
        res.setHeader("Content-Type", types[extname(file)]);
        res.setHeader("Cache-Control", "no-store");
        if (req.method === "HEAD") return res.end();
        createReadStream(file)
            .on("error", () => res.destroy())
            .pipe(res);
    });
    await new Promise((ready, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", ready);
    });
    return { server, url: "http://127.0.0.1:" + server.address().port + "/" };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const open = process.argv.includes("--open") && process.platform === "darwin";
    const { url } = await serve(Number(process.env.PORT ?? (open ? 0 : 8654)));
    console.log("Anime Meadow: " + url + " (Ctrl+C to stop)");
    if (open) spawn("open", [url]);
}
