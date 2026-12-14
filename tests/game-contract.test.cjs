const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

test('menu, stage and overlay expose unique controls before controller boots', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../yincana.html'),'utf8');
  for (const id of ['home','play','playLabel','map','mapLabel','credits','creditsLabel',
    'help','helpLabel','fullscreen','sound','language','langLabel','country','subtitle','game','overlay']) {
    assert.equal(html.match(new RegExp('\\bid=["\x27]' + id + '["\x27]', 'g'))?.length, 1, id);
  }
  for (const script of ['game','world','culture','navigation','map-data','audio']) {
    assert.ok(html.includes(script+'.js'), script);
    assert.ok(html.indexOf(script+'.js') <= html.indexOf('game.js'), script);
  }
});
