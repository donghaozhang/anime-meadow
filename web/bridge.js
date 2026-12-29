import { Scene, WebGLRenderer, TextureLoader, AudioLoader, AudioContext } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export const renderer = new WebGLRenderer({
    canvas: document.querySelector("canvas"),
    powerPreference: "high-performance",
});
renderer.bloom = {};
export const scene = new Scene();
export const task = { wait: () => Promise.resolve() };
const cache = new Map();
export const assets = { texture: (p) => cache.get(p), gltf: (p) => cache.get(p), audio: (p) => cache.get(p) };
export async function preload() {
    const loaders = { glb: new GLTFLoader(), png: new TextureLoader(), wav: new AudioLoader() };
    await Promise.all(
        ASSET_PATHS.map(async (f) => {
            const key = "assets/" + f;
            cache.set(key, await loaders[f.split(".").pop()].loadAsync(key));
        }),
    );
    const { default: bake } = await import("../models/arena");
    cache.set("assets/models/arena.glb", { scene: await bake() });
}
const ctx = AudioContext.getContext();
export const audio = {
    muted: false,
    playOneShot(buffer, level) {
        if (this.muted || ctx.state !== "running") return;
        const sound = ctx.createBufferSource(),
            gain = ctx.createGain();
        gain.gain.value = level;
        sound.buffer = buffer;
        sound.connect(gain).connect(ctx.destination);
        sound.onended = () => {
            sound.disconnect();
            gain.disconnect();
        };
        sound.start();
    },
};
const keys = new Set(),
    pressed = new Set(),
    buttons = new Set();
const pointer = { movementX: 0, movementY: 0, wheelDeltaY: 0, isDown: (b) => buttons.has(b) };
export const input = {
    pointer,
    keyboard: { isDown: (k) => keys.has(k), justPressed: (k) => pressed.has(k) },
};
const unlock = () => {
    if (ctx.state === "suspended") ctx.resume();
};
addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    unlock();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => {
    keys.clear();
    buttons.clear();
    clearInput();
});
addEventListener("contextmenu", (e) => e.preventDefault());
let x, y;
addEventListener("pointerdown", (e) => {
    unlock();
    buttons.add(e.button);
    x = e.clientX;
    y = e.clientY;
    e.target.setPointerCapture(e.pointerId);
});
addEventListener("pointermove", (e) => {
    if (!buttons.size) return;
    pointer.movementX += e.clientX - x;
    pointer.movementY += e.clientY - y;
    x = e.clientX;
    y = e.clientY;
});
addEventListener("pointerup", (e) => buttons.delete(e.button));
addEventListener("pointercancel", () => buttons.clear());
addEventListener("wheel", (e) => (pointer.wheelDeltaY += e.deltaY));
export function clearInput() {
    pressed.clear();
    pointer.movementX = pointer.movementY = pointer.wheelDeltaY = 0;
}
