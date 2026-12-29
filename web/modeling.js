import { BoxGeometry, Mesh, ExtrudeGeometry, Shape } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import fontJson from "three/examples/fonts/helvetiker_regular.typeface.json";
const font = new FontLoader().parse(fontJson);
export const units = () => {},
    remove = () => {};
export function box(name, w, d, h) {
    return { name, w, d, h, mesh: new Mesh(new BoxGeometry(w, h, d).translate(0, h / 2, 0)) };
}
export function chamfer({ name, w, d, h }, r) {
    return { name, mesh: new Mesh(new RoundedBoxGeometry(w, h, d, 1, r).translate(0, h / 2, 0)) };
}
export const poly = (points) => new Shape(points);
export const text = (word, size) => font.generateShapes(word, size);
export function extrude(name, shape, depth) {
    const geo = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 });
    if (name === "Label") geo.center().translate(0, 0, depth / 2);
    return { name, mesh: new Mesh(geo.rotateX(-Math.PI / 2)) };
}
