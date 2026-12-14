const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync(__dirname + '/../arena.js','utf-8'), {window});
const map = window.BW_MAP;
test('Breakwater exposes the renderer factory and a bounded original arena', () => {
  assert.equal(typeof window.createArena,'function');
  assert.deepEqual([...map.bounds],[-28,-25,28,25]);
  assert.equal(map.spawns.length,2);
  assert.ok(map.blocks.length >= 18);
  for (const {x,z,w,d,h,kind} of map.blocks) {
    assert.ok(x-w/2>=-28 && x+w/2<=28 && z-d/2>=-25 && z+d/2<=25);
    assert.ok(w>0 && d>0 && h>=1 && kind);
  }
});
test('A fully connected floor gives 3+ spawns per team, lateral alleys and central crossing',()=>{
  const valid=(x,z)=> Math.abs(x)<27.6 && Math.abs(z)<24.6 && !map.blocks.some(b=>Math.abs(b.x-x)<b.w/2+.4 && Math.abs(b.z-z)<b.d/2+.4);
  const open=[[0,22]], seen=new Set();
  const id=(x,z)=>x+128*z;
  for(let n=0;n<open.length;n++){
    const [x,z]=open[n];
    if(seen.has(id(x,z)) || !valid(x,z))continue;
    seen.add(id(x,z));
    open.push([x+1,z],[x-1,z],[x,z+1],[x,z-1]);
  }
  for(const team of map.spawns){
    assert.ok(team.length>=3);
    for(const [x,z,yaw] of team){
      assert.ok(Number.isFinite(yaw));
      assert.ok(seen.has(id(x,z)), 'spawn not reached ' + [x,z]);
      assert.ok(valid(x+2*Math.sin(yaw),z-2*Math.cos(yaw)));
    }
  }
  for(const x of [-22,0,22]){
    assert.ok([x-3,x-2,x-1,x,x+1,x+2,x+3].some(c=>seen.has(id(c,0))));
  }
});

test('generated world has finite geometry, valid local textures and bounded draw complexity', async ()=>{
  const three = require('../vendor/three.min.js');
  const assets = new Set();
  const T = {...three,
    WebGLRenderer:class {
      shadowMap={};capabilities={getMaxAnisotropy:()=>4};
      setPixelRatio(){} setSize(){} render(){}
    },
    TextureLoader:class{
      load(url,done){
        assets.add(url);
        const image=new three.Texture();
        queueMicrotask(()=>done?.(image));return image;
      }
    }
  };
  const doc = {createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>null})})};
  window.THREE=T;window.document=doc;window.devicePixelRatio=1;
  const testContext = {window,THREE:T,document:doc,console};
  vm.runInNewContext(fs.readFileSync(__dirname+'/../arena.js','utf-8'),testContext);
  const arena = window.createArena({clientWidth:1440,clientHeight:900});
  assert.ok(arena.camera.isPerspectiveCamera);
  assert.equal(arena.camera.aspect,1.6);
  let geometries=0, tri=0;
  arena.scene.traverse(object=>{
    if(!object.isMesh)return;
    const g=object.geometry;
    geometries++;
    tri+=(g.index||g.attributes.position).count/3;
    for(const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite));
  });
  assert.ok(geometries>5 && geometries<80, 'draw count: '+geometries);
  assert.ok(tri>10000 && tri<320000, 'triangles: '+tri);
  assert.ok(assets.size>12);
  for (const file of assets) assert.ok(fs.statSync(__dirname+'/../'+file).size>1024, file);
  arena.render(.016,10);
  await arena.ready;
  console.log({geometries,tri,assets:assets.size});
});

test('BWPost is fallback-safe and sequences HDR scene, optional overlay, bloom and composite passes', () => {
  const three = require('../vendor/three.min.js');
  const sandbox = {THREE: three, console};
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(__dirname + '/../vendor/bw-post.js', 'utf8'), sandbox);
  const BWPost = sandbox.BWPost;
  assert.ok(BWPost && typeof BWPost.create === 'function');
  const stub = {capabilities: {isWebGL2: false}, extensions: {has: () => false}, render() {}, setRenderTarget() {}};
  assert.equal(BWPost.supported(stub), false, 'non-WebGL/absent extensions fall back');
  assert.equal(BWPost.create(stub), null);
  const targets = [], rendered = [];
  let overlays = 0;
  const renderer = {
    autoClear: true,
    capabilities: {isWebGL2: true},
    extensions: {has: name => name === 'EXT_color_buffer_float'},
    domElement: {width: 1920, height: 1080},
    setRenderTarget(target) { targets.push(target); },
    getDrawingBufferSize(v) { return v.set(1920, 1080); },
    render(scene) { rendered.push(scene); }
  };
  const post = BWPost.create(renderer, {msaa: 0});
  assert.ok(post && post.enabled && post.isBWPost);
  const scene = new three.Scene(), camera = new three.PerspectiveCamera();
  post.render(scene, camera, () => { overlays++; }, 1.25);
  assert.equal(overlays, 1, 'overlay draws into the same HDR target');
  assert.equal(targets[0] && targets[0].isRenderTarget, true, 'first pass binds the HDR scene target');
  assert.equal(targets[targets.length - 1], null, 'composite goes to the screen');
  assert.equal(targets.filter(target => target === null).length, 1);
  assert.equal(rendered[0], scene);
  assert.equal(rendered.length, 5, 'scene plus bright, blur-H, blur-V and composite');
  assert.equal(renderer.autoClear, true, 'renderer state restored');
  post.setQuality('low');
  assert.equal(post.enabled, false);
  targets.length = 0; rendered.length = 0; overlays = 0;
  post.render(scene, camera, () => { overlays++; }, 2);
  assert.deepEqual(targets, [null], 'low quality uses the direct render path');
  assert.deepEqual(rendered, [scene]);
  assert.equal(overlays, 1);
  post.setQuality('high');
  assert.equal(post.enabled, true);
  post.dispose();
});
