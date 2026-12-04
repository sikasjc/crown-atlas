const knots = [
  [-58,-8], [-49,-10], [-40,-8], [-32,-13], [-24,-10], [-18,-13], [-11,-10],
  [-4,-13], [3,-11], [9,-16], [15,-20], [22,-18], [28,-21], [34,-25],
  [40,-21], [47,-26], [53,-22], [60,-25], [70,-28], [90,-33]
];
const source = knots[0][0], spacing = .5;
const centers = [];
for (let i = 1; i < knots.length; i++) {
  const [z0,x0] = knots[i-1], [z1,x1] = knots[i];
  const prev = knots[Math.max(0,i-2)], next = knots[Math.min(i+1,knots.length-1)];
  const tangent0 = (x1-prev[1])/(z1-prev[0])*(z1-z0);
  const tangent1 = (next[1]-x0)/(next[0]-z0)*(z1-z0);
  for (let z = z0; z < z1; z += spacing) {
    const t = (z-z0)/(z1-z0);
    centers.push(x0 + (x1-x0)*t*t*(3-2*t) + tangent0*t*(1-t)**2 - tangent1*t*t*(1-t));
  }
}
centers.push(knots.at(-1)[1]);

export function riverX(z) {
  const u = Math.max(0,Math.min(centers.length-1,(z-source)/spacing)), i = Math.floor(u);
  return centers[i] + ((centers[i+1] ?? centers[i])-centers[i])*(u-i);
}
export function riverWidth(z) { return .38 + Math.max(0,Math.min(1,(z+55)/113))*2.56; }
export function riverBank(z,side) { return riverX(z) + side*.55*riverWidth(z); }
export function inRiver(x,z) {
  const center = riverX(z), radius = .55*riverWidth(z);
  return z > source && z < 96 && x > center-radius && x < center+radius;
}

export function alongBank(from,dx,dz) {
  const side = from.x >= riverX(from.z) ? 1 : -1;
  const slope = (riverBank(from.z+.05,side)-riverBank(from.z-.05,side))/.1;
  const along = (dx*slope+dz)/(1+slope*slope);
  if (Math.abs(along)<1e-9) return null;
  // Stop at the next bend so even a party exactly on the shore follows its edge.
  const section = from.z/spacing;
  const z = along>0 ? Math.min(from.z+along,(Math.floor(section)+1)*spacing)
                    : Math.max(from.z+along,(Math.ceil(section)-1)*spacing);
  const clearance = Math.max(1e-9,side*(from.x-riverBank(from.z,side)));
  return {x:riverBank(z,side)+side*clearance,z};
}

const widest = .55*riverWidth(Infinity), west = Math.min(...centers)-widest, east = Math.max(...centers)+widest;
export function riverPassage(a,b,bridgeCovers) {
  if (Math.max(a.z,b.z)<=source || Math.max(a.x,b.x)<west || Math.min(a.x,b.x)>east) return true;
  if (a.z>b.z) [a,b]=[b,a];
  const dx = b.x-a.x, dz = b.z-a.z;
  let z = Math.max(a.z,source), x = dz ? a.x+dx*((z-a.z)/dz) : a.x;
  let left = x-riverBank(z,-1), right = riverBank(z,1)-x;
  for (;;) {
    const nextZ = Math.min(b.z,(Math.floor(z/spacing)+1)*spacing);
    const nextX = nextZ===b.z ? b.x : a.x+dx*((nextZ-a.z)/dz);
    const nextLeft = nextX-riverBank(nextZ,-1), nextRight = riverBank(nextZ,1)-nextX;
    // Between adjacent cross-sections both banks are straight. Intersect their two
    // water-side intervals so a path grazing a bend cannot slip between point samples.
    if (Math.max(left,nextLeft)>0 && Math.max(right,nextRight)>0) {
      const enter = Math.max(left<0 ? left/(left-nextLeft) : 0, right<0 ? right/(right-nextRight) : 0);
      const exit = Math.min(nextLeft<0 ? left/(left-nextLeft) : 1, nextRight<0 ? right/(right-nextRight) : 1);
      if (enter<exit && !bridgeCovers(x+(nextX-x)*enter,z+(nextZ-z)*enter,x+(nextX-x)*exit,z+(nextZ-z)*exit)) return false;
    }
    if (nextZ===b.z) return true;
    x=nextX; z=nextZ; left=nextLeft; right=nextRight;
  }
}
