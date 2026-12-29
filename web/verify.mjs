import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { PNG } from "pngjs";
import { serve } from "./serve.mjs";

mkdirSync("shots", { recursive: true });

async function verify(browser, url, mode) {
    const portrait = mode === "portrait";
    const viewport = portrait ? { width: 390, height: 844 } : { width: 1200, height: 675 };
    const page = await browser.newPage({ viewport, hasTouch: portrait });
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("console", (msg) => {
        if (msg.type() === "error") failures.push(msg.text());
    });
    page.on("response", (res) => {
        if (res.status() >= 400) failures.push(res.url());
    });
    page.setDefaultTimeout(90000);
    const state = () => page.evaluate(() => window.state);

    async function shot(name) {
        const image = PNG.sync.read(await page.screenshot({ path: "shots/" + mode + "-" + name + ".png" }));
        assert.equal(image.width, viewport.width);
        assert.equal(image.height, viewport.height);
        const colors = new Set();
        let grass = 0,
            samples = 0;
        for (let i = 0; i < image.data.length; i += 148) {
            const [r, g, b] = image.data.subarray(i, i + 3);
            colors.add(image.data.readUInt32BE(i));
            if (g > r + 12 && g > b + 12 && g > 70) grass++;
            samples++;
        }
        console.log(mode, name, colors.size, "colors,", Math.round((100 * grass) / samples) + "% green");
        assert(colors.size > 100, "Blank frame: " + name);
        assert.equal(failures.length, 0, failures.join("\n"));
        return grass / samples;
    }

    try {
        await page.goto(url + "?qa" + (mode === "lite" ? "&lite" : ""), { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => window.state || document.querySelector("output").dataset.failed);
        assert(await state(), failures.join("\n"));
        await shot("start");
        await page.waitForFunction(() => window.state.wave > 1);
        await shot("reveal");
        await page.waitForFunction(() => window.state.day === 1);
        // Blue sky alone can contain thousands of colors if depth conventions are wrong.
        assert((await shot("meadow")) > 0.06, "Missing meadow");
        const yaw = (await state()).yaw;
        await page.mouse.move(160, 300);
        await page.mouse.down();
        await page.mouse.move(285, 265, { steps: 8 });
        await page.waitForFunction((y) => Math.abs(window.state.yaw - y) > 0.15, yaw);
        await page.mouse.up();
        const z = (await state()).position[2];
        await page.keyboard.down("w");
        await page.waitForFunction((before) => Math.abs(window.state.position[2] - before) > 0.9, z);
        await page.keyboard.up("w");
        await page.keyboard.press("m");
        await page.waitForFunction(() => window.state.muted);
        assert((await shot("walk")) > 0.06, "No visible foliage after walking");
        await page.keyboard.press("Space");
        await page.waitForFunction(() => window.state.day === 0 && window.state.wave < 0);
        assert((await shot("reset")) < 0.06, "Did not return to the graybox");
    } finally {
        await page.close();
    }
}

const { server, url } = await serve();
let browser;
try {
    browser = await chromium.launch({ channel: "chrome", headless: true });
    for (const mode of ["desktop", "portrait", "lite"]) await verify(browser, url, mode);
} finally {
    server.close();
    await browser?.close();
}
