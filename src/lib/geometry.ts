import type { ActorNodeSpec, EdgeSpec, NodeDensity } from './sceneTypes';

export interface Point {
  x: number;
  y: number;
}

export interface CubicBezier {
  p0: Point;
  p1: Point;
  p2: Point;
  p3: Point;
  pathD: string;
  midPoint: Point;
}

export function getNodeDimensions(
  density: NodeDensity = 'standard',
  hasVault = false
): {
  width: number;
  height: number;
  rx: number;
} {
  switch (density) {
    case 'micro':
      return { width: 178, height: 21, rx: 6 };
    case 'compact':
      return { width: 192, height: 34, rx: 8 };
    case 'standard':
    default:
      return { width: 212, height: hasVault ? 76 : 58, rx: 11 };
  }
}

export function getPortPoint(
  node: ActorNodeSpec,
  port: 'left' | 'right' | 'top' | 'bottom'
): Point {
  const { width, height } = getNodeDimensions(
    node.density,
    Boolean(node.vault)
  );
  const pad = 2;
  switch (port) {
    case 'left':
      return { x: node.x - width / 2 - pad, y: node.y };
    case 'right':
      return { x: node.x + width / 2 + pad, y: node.y };
    case 'top':
      return { x: node.x, y: node.y - height / 2 - pad };
    case 'bottom':
      return { x: node.x, y: node.y + height / 2 + pad };
  }
}

export function resolveEdgePorts(
  fromNode: ActorNodeSpec,
  toNode: ActorNodeSpec,
  edge: EdgeSpec
): {
  fromPort: 'left' | 'right' | 'top' | 'bottom';
  toPort: 'left' | 'right' | 'top' | 'bottom';
} {
  if (edge.fromPort && edge.toPort) {
    return { fromPort: edge.fromPort, toPort: edge.toPort };
  }
  const dx = toNode.x - fromNode.x;
  const dy = toNode.y - fromNode.y;

  let fromPort = edge.fromPort;
  let toPort = edge.toPort;

  if (!fromPort) {
    if (Math.abs(dx) >= Math.abs(dy) * 0.55) {
      fromPort = dx >= 0 ? 'right' : 'left';
    } else {
      fromPort = dy >= 0 ? 'bottom' : 'top';
    }
  }

  if (!toPort) {
    if (Math.abs(dx) >= Math.abs(dy) * 0.55) {
      toPort = dx >= 0 ? 'left' : 'right';
    } else {
      toPort = dy >= 0 ? 'top' : 'bottom';
    }
  }

  return { fromPort, toPort };
}

export function computeEdgeBezier(
  fromNode: ActorNodeSpec,
  toNode: ActorNodeSpec,
  edge: EdgeSpec
): CubicBezier {
  const { fromPort, toPort } = resolveEdgePorts(fromNode, toNode, edge);
  const p0 = getPortPoint(fromNode, fromPort);
  const p3 = getPortPoint(toNode, toPort);

  const dx = p3.x - p0.x;
  const dy = p3.y - p0.y;
  const curveOffset = edge.curveOffset ?? 0;

  let p1: Point;
  let p2: Point;

  if (
    (fromPort === 'right' || fromPort === 'left') &&
    (toPort === 'left' || toPort === 'right')
  ) {
    const tension = Math.max(48, Math.abs(dx) * 0.42);
    const dirFrom = fromPort === 'right' ? 1 : -1;
    const dirTo = toPort === 'right' ? 1 : -1;
    p1 = {
      x: p0.x + dirFrom * tension,
      y: p0.y + curveOffset,
    };
    p2 = {
      x: p3.x + dirTo * tension,
      y: p3.y + curveOffset,
    };
  } else {
    const tensionY = Math.max(44, Math.abs(dy) * 0.42);
    const dirFromY = fromPort === 'bottom' ? 1 : fromPort === 'top' ? -1 : 0;
    const dirToY = toPort === 'bottom' ? 1 : toPort === 'top' ? -1 : 0;
    const dirFromX = fromPort === 'right' ? 1 : fromPort === 'left' ? -1 : 0;
    const dirToX = toPort === 'right' ? 1 : toPort === 'left' ? -1 : 0;
    p1 = {
      x: p0.x + dirFromX * Math.max(44, Math.abs(dx) * 0.35) + curveOffset,
      y: p0.y + dirFromY * tensionY,
    };
    p2 = {
      x: p3.x + dirToX * Math.max(44, Math.abs(dx) * 0.35) + curveOffset,
      y: p3.y + dirToY * tensionY,
    };
  }

  const pathD = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;
  const midPoint = evalCubicBezier(p0, p1, p2, p3, 0.5);

  return { p0, p1, p2, p3, pathD, midPoint };
}

export function evalCubicBezier(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  t: number
): Point {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

/**
 * Distributes `count` nodes evenly in a vertical column within [minY..maxY]
 * and returns adaptive density so even 20 nodes never overlap.
 */
export function getVerticalColumnLayout(count: number): {
  ys: number[];
  density: NodeDensity;
} {
  const density: NodeDensity =
    count <= 5 ? 'standard' : count <= 10 ? 'compact' : 'micro';

  if (count <= 1) {
    return { ys: [330], density };
  }

  const minY = count <= 4 ? 145 : count <= 8 ? 105 : 84;
  const maxY = count <= 4 ? 515 : count <= 8 ? 555 : 596;
  const span = maxY - minY;
  const ys: number[] = [];
  for (let i = 0; i < count; i++) {
    ys.push(minY + (span * i) / (count - 1));
  }
  return { ys, density };
}
