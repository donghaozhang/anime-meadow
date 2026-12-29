import { UniformsLib, UniformsUtils, ShaderMaterial } from "three";
const status = document.querySelector("output");
async function start() {
    const { renderer, scene, preload, clearInput, audio } = await import("./bridge");
    await preload();
    const { settings } = await import("../src/settings");
    const params = new URLSearchParams(location.search);
    settings.rich = !params.has("lite");
    const { update, lateUpdate } = await import("../main");
    const { camera, listener } = await import("../src/view");
    const { wave } = await import("../src/field/wave");
    const { reveal } = await import("../src/reveal");
    // Clay uses reversed depth. WebGL's default depth increases with distance.
    const { veil } = await import("../src/fx/atmosphere");
    veil.fragmentShader = veil.fragmentShader.replace(
        "float d = texture2D(tDepth, at).r",
        "float d = 1.0 - texture2D(tDepth, at).r",
    );
    // Supply the light uniforms and shadow coordinates normally injected by Clay.
    const seen = new Set();
    scene.traverse((o) => {
        const m = o.material;
        if (!m?.isShaderMaterial) return;
        if (o.castShadow && o.geometry.attributes.aFoot) {
            // The default WebGL depth pass ignores the procedural per-tree offsets.
            const depth = "gl_FragColor=packDepthToRGBA(gl_FragCoord.z);";
            let fragmentShader = "#include <packing>\nvoid main(){" + depth + "}";
            if (o.geometry.attributes.aSpray) {
                fragmentShader =
                    m.fragmentShader
                        .split("gl_FragColor = vec4(1.0);")[0]
                        .replace(/#include <(shadow[^>]+|packing)>/g, "") +
                    depth +
                    "}}";
                fragmentShader = "#include <packing>\n" + fragmentShader;
            }
            o.customDepthMaterial = new ShaderMaterial({
                vertexShader: m.vertexShader
                    .replace(/#include <shadow[^>]+>/g, "")
                    .replace(
                        /vec3 lamplight\([^]*?\n\}/,
                        "vec3 lamplight(vec3 p, vec3 n){return vec3(0.0);}",
                    ),
                fragmentShader,
                uniforms: { ...m.uniforms },
                side: m.side,
            });
        }
        if (seen.has(m)) return;
        seen.add(m);
        if (o.isInstancedMesh) {
            m.vertexShader = m.vertexShader.replace(/\bmodelMatrix\b/g, "(modelMatrix * instanceMatrix)");
        }
        if (o.name === "Sky") {
            m.vertexShader = m.vertexShader.replace(
                "vec4(position.xy, 0.0, 1.0)",
                "vec4(position.xy, 1.0, 1.0)",
            );
        }
        m.fragmentShader = m.fragmentShader.replace(/\bcast\b/g, "castShadowMask");
        if (m.lights) {
            m.uniforms = { ...UniformsUtils.clone(UniformsLib.lights), ...m.uniforms };
            if (!m.vertexShader.includes("#include <common>"))
                m.vertexShader = "#include <common>\n" + m.vertexShader;
            if (!m.fragmentShader.includes("#include <packing>"))
                m.fragmentShader = "#include <packing>\n" + m.fragmentShader;
            m.vertexShader = m.vertexShader.replace(
                "#include <shadowmap_vertex>",
                "vec4 worldPosition = inverse(viewMatrix)*mvPosition;\n#include <shadowmap_vertex>",
            );
        }
        if (/\bcolor\b/.test(m.vertexShader) && o.geometry.attributes.color) m.vertexColors = true;
    });
    function size() {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
        renderer.setSize(innerWidth, innerHeight, false);
    }
    size();
    addEventListener("resize", size);
    let prev = 0,
        frames = 0,
        muted = false;
    const qa = params.has("qa");
    function frame(time) {
        const dt = prev === 0 ? 1 / 60 : Math.min(0.06, (time - prev) / 1000);
        prev = time;
        update(dt);
        lateUpdate(dt);
        if (!settings.rich) renderer.render(scene, camera);
        if (muted !== audio.muted) {
            muted = audio.muted;
            listener.setMasterVolume(muted ? 0 : 1);
        }
        clearInput();
        if (++frames === 1) status.hidden = true;
        if (qa)
            window.state = {
                frames,
                wave: wave.uWave.value,
                day: reveal.day,
                position: camera.position.toArray(),
                yaw: camera.rotation.y,
                muted,
            };
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}
function fail(error) {
    status.hidden = false;
    status.dataset.failed = "true";
    status.textContent = error.message || String(error);
    console.error(error);
}
addEventListener("error", (e) => fail(e.error || e.message));
start().catch(fail);
