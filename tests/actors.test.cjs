const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = global.THREE = require('../vendor/three.min.js');
global.self = global;
global.Image = class {
  set src(url) { this.height=1; queueMicrotask(()=>this.onload()); }
};
global.createImageBitmap = async () => ({width:512,height:512});
global.document = {createElement() {
  const grad = {addColorStop() {}};
  return {getContext(){return new Proxy({createLinearGradient:()=>grad, createRadialGradient:()=>grad}, {
    get: (o,k) => o[k] || (()=>{}),
  });}};
}};
test('local actor is a licensed skinned outfit with embedded material maps', async () => {
  require('../assets/actors/model.js');
  require('../vendor/actor-gltf.js');
  const bin = Uint8Array.from(Buffer.from(global.BW_SUIT64,'base64'));
  const model=await new T.GLTFLoader().parseAsync(bin.buffer,'');
  assert.equal(model.asset.extras.license.includes('CC-BY-4.0'),true);
  const skins=[]; model.scene.traverse(o=>{if(o.isSkinnedMesh)skins.push(o);});
  assert.ok(skins.length>=10);
  assert.ok(skins.some(o=>o.material.map && o.material.normalMap));
  assert.ok(skins.some(o=>o.skeleton.bones.length>=50));
});
test('animation adapter loads five distinct rigs, switches all three emitters and restores renderer state',async()=>{
  require('../actors.js');
  const camera = new T.PerspectiveCamera(68,16/9,.04,100);
  const scene = new T.Scene();
  let view;
  const renderer={autoClear:true, clearDepth(){}, render(s,c){ view=s; assert.equal(c.aspect,camera.aspect); }};
  const actors = global.createActors({scene,camera,renderer});
  await actors.ready;
  const players=Array.from({length:6},(_,id)=>({id,team:id<3?0:1,hp:100,x:id*2,y:0,z:-6,yaw:0,pitch:0,weapon:0,ammo:30,reload:0,swap:0,ads:0,sprint:0,crouch:0,speed:0,vx:0,vy:0,vz:0,grounded:true,eye:1.63,stride:0}));
  const s={phase:'playing',time:0,players,player:players[0]};
  for(let n=0;n<3;n++) {
    players[0].weapon=n; s.time+=.016;
    for(const p of players) {
      p.speed=n*2; p.stride=n; p.crouch=n===2?1:0; p.reload=n===1?.4:0;
      actors.event({type:'shot',actor:p,target:players[4],point:[1,1,-2]},s);
    }
    actors.update(.016,s);actors.render();
    assert.ok(renderer.autoClear);
    assert.equal(view.getObjectByName(['VOLT','ECHO','NOVA'][n]).visible,true);
  }
  scene.updateMatrixWorld(true);
  const skeletons=new Set();
  scene.traverse(o=>{
    assert.ok(o.matrixWorld.elements.every(Number.isFinite));
    if(o.isSkinnedMesh)skeletons.add(o.skeleton.bones[0]);
  });
  assert.equal(skeletons.size,5);
  actors.dispose();
  assert.equal(scene.children.length,0);
});
test('loadout preview fits a landscape viewport with the correct material slots',()=>{
  require('../actors.js');
  for (const i of [0,1,2]) {
    const model=global.BW_WEAPON_MODEL(i);
    const size=new T.Box3().setFromObject(model).getSize(new T.Vector3());
    assert.ok(size.z>.49&&size.z<.83&&size.y<.43&&size.y>.17,JSON.stringify(size));
    const materials=new Set();
    model.traverse(o=>{if(o.isMesh)materials.add(o.material);});
    assert.ok(materials.size>=6);
  }
});

test('local first-person rigs are CC BY 4.0 skinned GLBs mapped to VOLT, ECHO and NOVA', async () => {
  require('../actors.js');
  const expected = [
    ['VOLT', 'assets/fps/carbine.glb', 'LICENSE-carbine.txt', 'fps animated carbine', 'fps-animated-carbine-62977bb4c53047a185b9f3a0cdf56b87'],
    ['ECHO', 'assets/fps/sniper.glb', 'LICENSE-sniper.txt', 'sniper animated', 'sniper-animated-eae1ba5b43ae4bc89b0647fb5d8a2d27'],
    ['NOVA', 'assets/fps/smg.glb', 'LICENSE-smg.txt', 'fps smg9 animated', 'fps-smg9-animated-e77e2cd81dc048b998fd4652da644eb0']
  ];
  assert.deepEqual(global.BW_FPS.tags, expected.map(row => row[0]));
  assert.deepEqual(global.BW_FPS.mapping, expected.map(([tag, file]) => ({tag, file})));
  assert.equal(global.BW_FPS.supported(), false, 'Node has no browser location/fetch for the GLB loader');
  for (const [tag, file, license, title, slug] of expected) {
    const filePath = path.join(__dirname, '..', file);
    const bytes = fs.readFileSync(filePath);
    assert.ok(bytes.length > 4_000_000, file + ' present');
    assert.equal(bytes.toString('utf8', 0, 4), 'glTF');
    const licence = fs.readFileSync(path.join(__dirname, '..', 'assets/fps', license), 'utf8');
    assert.ok(licence.includes(title), license + ' title');
    assert.ok(licence.includes('DJMaesen'), license + ' author');
    assert.ok(licence.includes('CC-BY-4.0'), license + ' licence');
    assert.ok(licence.includes(slug), license + ' source URL');
    const gltf = await new T.GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    assert.equal(gltf.animations.length, 1, tag + ' baked clip');
    assert.equal(gltf.animations[0].name, 'allanims');
    let skinned = 0, tris = 0; const materials = new Set();
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      materials.add(o.material?.name);
      if (o.isSkinnedMesh) skinned++;
      if (o.geometry) tris += (o.geometry.index || o.geometry.attributes.position).count / 3;
    });
    assert.equal(skinned, 1, tag + ' has skinned first-person arms');
    assert.ok(materials.has('arms'), tag + ' arms material');
    assert.ok(materials.size >= 3, tag + ' gun, lens and arm materials');
    assert.ok(tris > 19000 && tris < 28000, tag + ' triangle budget ' + tris);
    const chunkLength = bytes.readUInt32LE(12);
    const json = JSON.parse(bytes.toString('utf8', 20, 20 + chunkLength));
    assert.ok(json.images.every(image => !image.uri), tag + ' textures are embedded, not remote');
    assert.ok((json.buffers || []).every(buffer => !buffer.uri), tag + ' buffer is embedded');
    assert.ok(JSON.stringify(gltf.asset).includes('CC-BY-4.0'), tag + ' credit metadata');
    assert.ok(JSON.stringify(gltf.asset).includes('DJMaesen'), tag + ' author metadata');
  }
});
test('a failed first-person asset fetch keeps the procedural fallback and never rejects', async () => {
  require('../actors.js');
  const hadLocation = 'location' in global, oldLocation = global.location, oldFetch = global.fetch;
  global.BW_FPS.dispose();
  global.location = {protocol: 'http:'};
  global.fetch = async () => { throw new Error('offline'); };
  try {
    const assets = await global.BW_FPS.preload();
    assert.deepEqual(assets, [null, null, null]);
    assert.deepEqual(global.BW_FPS.assets(), [null, null, null]);
    const preview = global.BW_WEAPON_MODEL(0);
    const meshes = [];
    preview.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.ok(meshes.length > 0, 'procedural loadout preview stays available');
    assert.ok(meshes.every(o => o.material));
    const actors = global.createActors({scene: new T.Scene(), camera: new T.PerspectiveCamera(68, 16 / 9, .04, 100), renderer: {autoClear: true, clearDepth() {}, render() {}}});
    await actors.ready;
    const p = {id: 0, team: 0, hp: 100, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, weapon: 0, ammo: 30, reload: 0, swap: 0, ads: 0, sprint: 0, crouch: 0, speed: 0, vx: 0, vy: 0, vz: 0, grounded: true, eye: 1.63, stride: 0};
    actors.update(.016, {phase: 'playing', time: 0, players: [p], player: p});
    assert.deepEqual(actors.viewmodel.status(), {active: [false, false, false], visible: [false, false, false], fallbackVisible: [true, false, false]});
    actors.dispose();
  } finally {
    if (hadLocation) global.location = oldLocation; else delete global.location;
    global.fetch = oldFetch;
    global.BW_FPS.dispose();
  }
});
