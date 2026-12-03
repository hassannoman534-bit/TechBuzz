import { TREE_GAP_X, TREE_GAP_Y, TREE_SIZES, type TeamMember } from "./team.config";

export type LaidOutNode = {
  member: TeamMember;
  depth: number;
  /** index among siblings — drives the reveal stagger */
  siblingIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type LaidOutEdge = {
  id: string;
  parentId: string;
  childId: string;
  /** depth of the CHILD — picks the hue */
  depth: number;
  /** cubic bezier, in stage coordinates */
  d: string;
};

export type TreeLayout = {
  nodes: LaidOutNode[];
  edges: LaidOutEdge[];
  width: number;
  height: number;
  mode: "tree" | "rail";
};

type Indexed = {
  byId: Map<string, TeamMember>;
  kids: Map<string, TeamMember[]>;
  root: TeamMember;
};

function buildIndex(members: TeamMember[]): Indexed {
  const byId = new Map(members.map((m) => [m.id, m]));
  const kids = new Map<string, TeamMember[]>();
  for (const m of members) {
    if (!m.parent) continue;
    const arr = kids.get(m.parent) ?? [];
    arr.push(m);
    kids.set(m.parent, arr);
  }
  const root = members.find((m) => !m.parent);
  if (!root) throw new Error("tree-layout: no root member (parent: null)");
  return { byId, kids, root };
}

/**
 * One bezier per parent→child pair.
 *
 * Deliberately NOT an orthogonal bus: routing every child of a parent through a
 * shared horizontal segment stacks N lines on the same pixels, which is what made
 * the first build read as a flowchart. A fan of individual curves can never be
 * collinear with a sibling, and because every child of a tier sits on one row the
 * curves stay inside the gap band and never cross a card.
 */
function fanCurve(
  parent: { x: number; y: number },
  child: { x: number; y: number },
): string {
  const dy = child.y - parent.y;
  return `M${parent.x} ${parent.y} C ${parent.x} ${parent.y + dy * 0.55}, ${child.x} ${
    child.y - dy * 0.45
  }, ${child.x} ${child.y}`;
}

type Measured = { w: number; blocksW: number; children: { member: TeamMember; m: Measured }[] };

/**
 * A-shaped tree: one row per tier, parents centred over their children, cards
 * tapering with depth.
 *
 * `scale` shrinks the LAYOUT NUMBERS. It must never be applied as a CSS transform
 * on the stage: a scaled ancestor breaks Framer Motion's layout projection, which
 * is what made shared-layout portraits fly in from the right when the spotlight closed.
 */
export function layoutTree(members: TeamMember[], scale = 1): TreeLayout {
  const { kids, root } = buildIndex(members);
  const nodes: LaidOutNode[] = [];
  const edges: LaidOutEdge[] = [];

  const sizeAt = (d: number): [number, number] => {
    const [w, h] = TREE_SIZES[Math.min(d, TREE_SIZES.length - 1)];
    return [Math.round(w * scale), Math.round(h * scale)];
  };
  const gapXAt = (d: number) =>
    Math.max(9, Math.round(TREE_GAP_X[Math.min(d, TREE_GAP_X.length - 1)] * scale));
  const gapY = Math.max(54, Math.round(TREE_GAP_Y * scale));

  const measure = (m: TeamMember, depth: number): Measured => {
    const [w] = sizeAt(depth);
    const children = (kids.get(m.id) ?? []).map((c) => ({ member: c, m: measure(c, depth + 1) }));
    const blocksW =
      children.reduce((s, c) => s + c.m.w, 0) + gapXAt(depth + 1) * Math.max(0, children.length - 1);
    return { w: Math.max(w, blocksW), blocksW, children };
  };

  const place = (
    m: TeamMember,
    meas: Measured,
    depth: number,
    siblingIndex: number,
    x: number,
    y: number,
  ): LaidOutNode => {
    const [w, h] = sizeAt(depth);
    const node: LaidOutNode = {
      member: m,
      depth,
      siblingIndex,
      x: x + (meas.w - w) / 2,
      y,
      w,
      h,
    };
    nodes.push(node);

    const from = { x: node.x + w / 2, y: y + h };
    const childY = y + h + gapY;
    let cx = x + (meas.w - meas.blocksW) / 2;

    meas.children.forEach((c, i) => {
      const child = place(c.member, c.m, depth + 1, i, cx, childY);
      edges.push({
        id: `${m.id}->${c.member.id}`,
        parentId: m.id,
        childId: c.member.id,
        depth: depth + 1,
        d: fanCurve(from, { x: child.x + child.w / 2, y: child.y }),
      });
      cx += c.m.w + gapXAt(depth + 1);
    });

    return node;
  };

  const measured = measure(root, 0);
  place(root, measured, 0, 0, 0, 0);
  const height = Math.max(...nodes.map((n) => n.y + n.h));
  return { nodes, edges, width: measured.w, height, mode: "tree" };
}

/**
 * Narrow screens: indented outline with rail connectors. A tier of 8+ siblings
 * cannot fit a phone at any usable card size, so depth reads as indentation.
 */
export function layoutRail(members: TeamMember[], available: number): TreeLayout {
  const { kids, root } = buildIndex(members);
  const nodes: LaidOutNode[] = [];
  const edges: LaidOutEdge[] = [];

  const w = Math.min(104, Math.round(available * 0.3));
  const h = Math.round(w * 1.25);
  const indent = Math.round(w * 0.34);
  const gapY = 16;
  const rail = 14;
  let y = 0;

  const walk = (m: TeamMember, depth: number, siblingIndex: number) => {
    const x = depth * indent;
    nodes.push({ member: m, depth, siblingIndex, x, y, w, h });
    const top = y;
    y += h + gapY;

    (kids.get(m.id) ?? []).forEach((c, i) => {
      const childMidY = y + h / 2;
      const rx = x + rail;
      edges.push({
        id: `${m.id}->${c.id}`,
        parentId: m.id,
        childId: c.id,
        depth: depth + 1,
        d: `M${rx} ${top + h} C ${rx} ${childMidY - 10}, ${rx} ${childMidY}, ${x + indent} ${childMidY}`,
      });
      walk(c, depth + 1, i);
    });
  };

  walk(root, 0, 0);
  const height = Math.max(...nodes.map((n) => n.y + n.h));
  const width = Math.max(...nodes.map((n) => n.x + n.w));
  return { nodes, edges, width, height, mode: "rail" };
}

/**
 * Fits the tree to `available` by shrinking the layout numbers, never by transform.
 * Falls back to the rail layout below `railBelow`.
 */
export function fitLayout(
  members: TeamMember[],
  available: number,
  railBelow = 780,
  minScale = 0.55,
): TreeLayout {
  if (available > 0 && available < railBelow) return layoutRail(members, available);

  let scale = 1;
  let out = layoutTree(members, scale);
  for (let pass = 0; pass < 24 && out.width > available && scale > minScale; pass++) {
    scale = Math.max(minScale, scale * Math.min(0.97, available / out.width));
    out = layoutTree(members, scale);
  }

  /*
    The shrink stops at minScale, below which the cards are too small to read a
    name off. Between railBelow and the narrowest width a minScale tree fits in,
    there is a band where the fitted tree is still wider than its container — at
    the current sizes, roster and gaps that is a ~14px-wide band of viewports,
    overflowing by up to 12px, which is a horizontal page scrollbar.

    Widening the container is not available and a transform is forbidden, so the
    tree hands over to the rail instead. Keyed off the measurement rather than a
    second hardcoded breakpoint, so it stays correct if the sizes, the gaps, the
    roster shape or minScale ever move.
  */
  if (available > 0 && out.width > available) return layoutRail(members, available);

  return out;
}
