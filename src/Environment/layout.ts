import { Box3, Vector3 } from "three";
// x, z, width, depth, height
export const layout = {
  desk: [-1.34, -3.39, 3.34, 1.11, 0.96],
  chair: [-0.86, -2.17, 0.79, 0.8, 1.38],
  shelf: [3.49, -2.37, 0.99, 2.89, 2.9],
  crate: [2.56, -1.06, 0.92, 0.84, 0.84],
  cabinet: [-3.56, -1.48, 0.88, 1.53, 1.04],
  plant: [-3.5, -3.4, 0.77, 0.77, 1.92],
  pile: [-3.45, 0.05, 1.06, 1.23, 1.2],
  rack: [3.57, 2.77, 0.87, 1.96, 1.18],
};
export const obstacles = Object.values(layout).map(
  ([x, z, w, d, h]) =>
    new Box3(
      new Vector3(x - w / 2, 0, z - d / 2),
      new Vector3(x + w / 2, h, z + d / 2),
    ),
);
export const room = new Box3(new Vector3(-4, 0, -4), new Vector3(4, 3.8, 4));
// Shared collision and interaction bounds for the delivery next to the door.
export const drop = new Box3(
  new Vector3(0.88, 0, -3.66),
  new Vector3(1.92, 0.79, -2.7),
);

// Keep the standing space above the work mat separate from the lamp and screen.
export const towerBounds = new Box3(
  new Vector3(-1.91, 0.95, -3.42),
  new Vector3(-1.35, 1.185, -2.92),
);
export const deskProps = [
  new Box3(new Vector3(-2.13, 0.96, -3.79), new Vector3(-0.69, 2, -3.64)),
  new Box3(new Vector3(-2.92, 0.96, -3.78), new Vector3(-2.2, 2.13, -3.37)),
];
obstacles.push(...deskProps);
