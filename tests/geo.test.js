// Run with node --test tests/geo.test.js. The geo extract is pure static data.
const test = require("node:test");
const assert = require("node:assert/strict");
const sandbox = { window: {} };
require("node:vm").runInNewContext(
  require("node:fs").readFileSync(require("node:path").join(__dirname, "../map-data.js"), "utf8"),
  sandbox
);
const { origin, place, pois, buildings, roads } = sandbox.window.VF_MAP;
test("Villafranca landmarks and traversable geometry are present", () => {
  assert.equal(origin[0], 42.27907);
  assert.equal(origin[1], -1.75074);
  assert.equal(JSON.stringify(place), JSON.stringify({
    name: "Villafranca",
    nameEu: "Alesbes",
    coordinates: [42.2774311, -1.7471458],
    plusCode: "8CJW77G3+X4",
    osmNode: 5293442742,
    geonames: 6359801,
    wikidata: "Q1912688",
  }));
  assert.ok(roads.length >= 80);
  assert.ok(buildings.length >= 40);
  for (const id of ["santa","bobadilla","plaza","portal","carmen"]) {
    assert.ok(buildings.find(b => b.landmark === id), id);
  }
  for (const {points, height, width} of [...roads, ...buildings]) {
    assert.ok(height > 0 || width > 0);
    assert.ok(points.length >= (height ? 3 : 2));
    assert.ok(points.every(p => p.length === 2 && p.every(Number.isFinite)));
    if (height) assert.notDeepEqual(points[0], points[points.length - 1]);
  }
  assert.deepEqual(Object.keys(pois).sort(),
    ["atrio","bobadilla","carmen","castillo","cava","fueros","plaza","portal","santa","tren"]);
});
test("all ten discovery points connect over free ground with 0.75 m clearance", () => {
  // Conservative flood on a metre grid: walls block cells up to 75cm beyond the footprint.
  const width = 740, depth = 640;
  const cells = new Uint8Array(width * depth);
  const index = (x,z) => (Math.round(z)+320)*width + Math.round(x)+180;
  for (const {points:p} of buildings) {
    const xs = p.map(a=>a[0]), zs = p.map(a=>a[1]);
    for (let x = Math.max(-180, Math.floor(Math.min(...xs))); x <= Math.min(559, Math.ceil(Math.max(...xs))); x++) {
      for (let z = Math.max(-320, Math.floor(Math.min(...zs))); z <= Math.min(319, Math.ceil(Math.max(...zs))); z++) {
        let inside = false;
        for (let i=0, j=p.length-1; i<p.length; j=i++) {
          const [a,b] = p[i], dx = p[j][0]-a, dz = p[j][1]-b;
          const t = Math.max(0, Math.min(1, ((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
          if ((x-a-t*dx)**2 + (z-b-t*dz)**2 < 0.75**2) { inside = true; break; }
          if ((b>z) !== (p[j][1]>z) && x < a+dx*(z-b)/dz) inside = !inside;
        }
        if (inside) cells[index(x,z)] = 1;
      }
    }
  }
  const q = [index(...pois.santa)];
  assert.equal(cells[q[0]], 0, "santa");
  cells[q[0]]=2;
  for (let i=0;i<q.length;i++) {
    const c=q[i];
    if (!(c%width) || c%width === width-1) continue;
    for (const next of [c-1,c+1,c-width,c+width]) if (cells[next]===0) {
      cells[next]=2; q.push(next);
    }
  }
  for (const [id,point] of Object.entries(pois)) assert.equal(cells[index(...point)],2,id);
});
