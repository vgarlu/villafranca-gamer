const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
test('Breakwater primary menu boots its local scripts and exposes all required control mounts',()=>{
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'),'utf8');
  for (const id of ['screen','battle','lobby','deploy','armory','settings','controls','difficulty','hud','modal']) {
    assert.equal(html.match(new RegExp('\\bid=["\x27]' + id + '["\x27]', 'g'))?.length, 1, id);
  }
  for (const script of ['vendor/three.min.js','arena.js','sound.js','actors.js','match.js','ui.js']) {
    assert.ok(html.includes(script), script);
    assert.ok(html.indexOf(script)<=html.indexOf('ui.js'),script);
  }
});
