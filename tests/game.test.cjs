const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
global.window = {};
require('../culture.js');
const { restore, answer, copy, steering, nearby, returnOrigin } = require('../game.js');
const route = window.VF_STOPS;
const id = route[0].id;
test('a fresh run starts at Santa, retries are free and completed stops never score twice', () => {
  const save = restore({},route);
  assert.equal(save.target,id);
  assert.equal(answer(save,route,0),false);
  assert.deepEqual(save.done,[]);
  assert.equal(answer(save,route,1),true);
  assert.deepEqual(save.done,[id]);
  assert.equal(save.target,route[1].id);
  save.target=id;
  assert.equal(answer(save,route,1),false);
  assert.deepEqual(save.done,[id]);
});
test('manual map order returns to unvisited stops, then completes once', () => {
  const save = restore({},route);
  save.target = route.at(-1).id;
  answer(save,route,route.at(-1).correct);
  assert.equal(save.target,id);
  for (const stop of route.slice(0,-1)) assert.ok(answer(save,route,stop.correct));
  assert.equal(save.target,null);
  assert.equal(save.done.length,route.length);
  assert.deepEqual(restore(save,route),save);
});
test('stale or broken progress gets a playable checkpoint', () => {
  const save=restore({done:['oops',id,id],target:id,pose:{x:'5',z:null}},route);
  assert.deepEqual(save.done,[id]);
  assert.equal(save.target,route[1].id);
  assert.equal(save.pose,null);
  assert.equal(restore(null,route).target,id);
  const pose={x:0,z:3,yaw:1};
  assert.deepEqual(restore({pose},route).pose,pose);
});
test('all four menu and game translations exist', () => {
  for (const key of Object.keys(copy)) {
    assert.equal(copy[key].length,4,key);
    assert.ok(copy[key].every(s=>s.length>0),key);
  }
  assert.equal(copy.play[0], 'Jugar');
  assert.equal(copy.subtitle[3], 'Die Rallye');
});
test('guidance uses the next waypoint and trigger requires physical proximity', () => {
  const p={x:0,z:0,yaw:0};
  assert.equal(steering(p,[[0,0],[4,0],[4,-10]],[4,-10]),Math.PI/2);
  assert.equal(steering({...p,yaw:Math.PI/2},[],[6,0]),0);
  assert.ok(nearby(p,[0,3]));
  assert.ok(!nearby(p,[0,12]));
});

test('every literal overlay the tour can open has its own four-language label', () => {
  // show() starts with t(type); a missing key throws before the panel renders,
  // which is how the quiz was completely blocked despite the unit helpers passing.
  const source = fs.readFileSync(path.join(__dirname, '../game.js'), 'utf8');
  const types = new Set([...source.matchAll(/\bshow\(\s*'([a-z]+)'/g)].map(m => m[1]));
  assert.ok(types.has('quiz'), 'quiz overlay still opened by the tour');
  for (const type of types) {
    assert.ok(copy[type], 'missing overlay copy: ' + type);
    assert.equal(copy[type].length, 4, type);
    assert.ok(copy[type].every(text => text.length > 0), type);
  }
});

test('reviewing a solved stop from the map keeps the finish/pause return origin', () => {
  // Regression: finish -> Map -> solved stop -> Back -> Back lost the origin
  // and closed onto the world instead of returning to the finish panel.
  let origin = returnOrigin('finish', 'map', '');
  assert.equal(origin, 'finish');
  origin = returnOrigin('map', 'visited', origin);
  assert.equal(origin, 'finish');
  origin = returnOrigin('visited', 'map', origin);
  assert.equal(origin, 'finish');
  assert.equal(returnOrigin('finish', 'home', origin), 'finish');
  // Pause has the same path.
  let paused = returnOrigin('pause', 'map', '');
  paused = returnOrigin('visited', 'map', paused);
  assert.equal(paused, 'pause');
  paused = returnOrigin('pause', 'map', paused);
  assert.equal(paused, 'pause');
  // Opening the map during normal play must not inherit a stale origin.
  assert.equal(returnOrigin('', 'map', 'finish'), '');
  assert.equal(returnOrigin('map', 'map', 'finish'), '');
  assert.equal(returnOrigin('visited', 'map', ''), '');
});
