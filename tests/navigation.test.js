const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../map-data');
require('../navigation');
const M=window.VF_MAP, N=window.VF_NAV;
const point = ({x,z}) => [x,z];
function clear(path, buildings) {
  // Sample the complete route against nearby polygons, independently of the router's raster.
  const footprints = buildings.map(({points:p}) => {
    const X=p.map(a=>a[0]), Z=p.map(a=>a[1]);
    return {p,l:Math.min(...X),r:Math.max(...X),t:Math.min(...Z),b:Math.max(...Z)};
  });
  for(let i=1;i<path.length;i++){
    const [u,v]=path[i-1], [a,b]=path[i];
    const near=footprints.filter(f=>f.r>=Math.min(u,a)-1&&f.l<=Math.max(u,a)+1&&f.b>=Math.min(v,b)-1&&f.t<=Math.max(v,b)+1);
    const n=Math.ceil(Math.hypot(u-a,v-b)*4);
    for(let j=0;j<=n;j++){
      const x=u+(a-u)*j/n, z=v+(b-v)*j/n;
      for(const {p} of near) {
        let inside=false;
        for(let k=0,h=p.length-1;k<p.length;h=k++){
          const [px,pz]=p[k], [qx,qz]=p[h];
          if((pz>z)!==(qz>z)&&x<(qx-px)*(z-pz)/(qz-pz)+px) inside=!inside;
          const dx=qx-px, dz=qz-pz, s=Math.max(0,Math.min(1,((x-px)*dx+(z-pz)*dz)/(dx*dx+dz*dz)));
          if((px+s*dx-x)**2+(pz+s*dz-z)**2<.34**2) assert.fail('route grazes wall at '+[x,z]);
        }
        assert.ok(!inside,'route inside building at '+[x,z]);
      }
    }
  }
}
test('spawn can navigate every checkpoint and back without cutting through buildings',()=>{
  const start=N.spawn(M);
  assert.ok(Math.abs(start.yaw)<.5 && start.z>35);
  let from=point(start);
  for(const target of [...Object.values(M.pois),point(start)]) {
    const path=N.route(M,from,target);
    assert.ok(path.length>1, 'target '+target);
    assert.deepEqual(path[0],from);
    assert.deepEqual(path.at(-1),target);
    clear(path,M.buildings);
    from=target;
  }
});
test('route detours around a wall, supports fractional starts and rejects unreachable goals',()=>{
  const m={bounds:{left:-15,top:-15,right:15,bottom:15},roads:[],buildings:[{points:[[-1,-6],[1,-6],[1,6],[-1,6]]}]};
  const path=N.route(m,[-4.8,.3],[5,0]);
  assert.ok(path.some(([,z])=>Math.abs(z)>6));
  clear(path,m.buildings);
  assert.deepEqual(N.route(m,[5,0],[0,0]),[]);
});
test('movement uses the same collision engine as the 3D view',()=>{
  window.VF_WORLD = {obstacles:()=>({}),movement:(_,start)=>({...start,step(dt,input){ this.z-=dt*input.forward; }})};
  const start=N.spawn(M), end=N.move(M,start,.05,{forward:1});
  assert.equal(end.z,start.z-.05);
});
test('full map on a phone keeps ten numbered controls apart and in bounds',()=>{
  const context = new Proxy({measureText:s=>({width:s.length*6})},{get:(t,k)=>t[k]||(()=>{})});
  const canvas = {clientWidth:325,clientHeight:350, getContext:()=>context};
  const pose=N.spawn(M), trail=N.route(M,point(pose),M.pois.santa);
  const controls=N.draw(canvas,M,pose,'santa',[],trail,'full');
  assert.equal(Object.keys(controls).length,10);
  for(const [id,[x,y]] of Object.entries(controls)){
    assert.ok(x>=14&&x<=311&&y>=14&&y<=336,id);
    for(const [other,[u,v]] of Object.entries(controls)) if(id!==other) assert.ok(Math.hypot(x-u,y-v)>=29,id+' vs '+other);
  }
  N.draw(canvas,M,pose,'santa',[],trail,'mini');
  N.draw(canvas,M,pose,'santa',[],trail,'play');
});
test('holding forward immediately reaches Santa, unobstructed and without steering',()=>{
  const {x,z,yaw}=N.spawn(M);
  const [a,b]=M.pois.santa;
  const d=Math.hypot(a-x,b-z);
  const end=[x+Math.sin(yaw)*d,z-Math.cos(yaw)*d];
  assert.ok(Math.hypot(end[0]-a,end[1]-b)<.01);
  clear([[x,z],end],M.buildings);
  assert.deepEqual(N.route(M,[x,z],[a,b]),[[x,z],[a,b]]);
});
test('streets keep their cost when they run close to buildings',()=>{
  // Regression: the proximity penalty used to clobber road cells (10 → 22), so
  // routed paths avoided the mapped streets the grid is supposed to favour.
  const m={bounds:{left:-5,top:-5,right:7,bottom:8},
    roads:[{points:[[-5,2],[7,2]],width:2}],
    buildings:[{points:[[-5,5],[5,5],[5,7],[-5,7]]}]};
  const g=N.grid(m);
  // (6,2) sits 3.16 m from the building corner: a street cell in the penalty band.
  assert.equal(g.cost[g.idx(6,2)],10,'street cell inside the proximity band');
  assert.equal(g.cost[g.idx(6,4)],22,'open ground near the wall is still penalised');
  const path=N.route(m,[-4,2],[6,2]);
  assert.ok(path.length>1,'street route still resolves');
  clear(path,m.buildings);
});
test('spawn degrades when the santa anchor is missing',()=>{
  const m={bounds:{left:0,top:0,right:10,bottom:10},pois:{carmen:[8,4]},roads:[],buildings:[]};
  const s=N.spawn(m);
  assert.ok(Number.isFinite(s.yaw)&&Number.isFinite(s.x)&&Number.isFinite(s.z));
  assert.deepEqual(N.spawn({bounds:m.bounds,pois:{},roads:[],buildings:[]}),{x:1,z:50,yaw:0});
});
