// Fit the tabletop between the header and the controls, including the near rim.
export function boardFrame(width, height, overhead) {
  const aspect = width / height;
  const elevation = overhead ? 1.569 : 0.99;
  const sin = Math.sin(elevation),
    cos = Math.cos(elevation);
  const half = Math.tan(Math.PI / 10);
  const compact = aspect < 1.13;
  const clearance = (height <= 580 ? 52 : 70) / height;
  const margin = Math.max(
    0.102,
    clearance,
    compact ? 0.15 : aspect < 1.36 ? 0.115 : 0,
  );
  const range = (1 - 2 * margin) * half;
  const offset = overhead ? 0 : 0.58;
  const near = 4.2 - offset;
  const distance = Math.max(
    // Front rank and far end, including the tops of the far pieces.
    near * cos + (near * sin + 0.25 * cos) / range - 0.25 * sin,
    (4 + offset) * -cos +
      1.12 * sin +
      ((4 + offset) * sin + 1.12 * cos) / range,
    // At narrow aspect ratios the width determines the camera distance.
    near * cos + 4.4 / (aspect * half),
  );
  return { elevation, offset, distance };
}
