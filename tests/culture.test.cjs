const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadStops() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../culture.js'), 'utf8'), {window});
  return window.VF_STOPS;
}

test('Ten researched destinations, one per unique map beacon, starting at the parish', () => {
  const stops = loadStops();
  assert.equal(stops.length, 10);
  assert.equal(stops[0].id, 'santa');
  assert.deepEqual(new Set(stops.map(s => s.id)),
    new Set(['santa','bobadilla','carmen','atrio','fueros','plaza','castillo','portal','cava','tren']));
  for (const {name, icon, source, correct} of stops) {
    assert.ok(name.length >= 5 && name.length <= 42);
    assert.match(icon, /^(church|palace|music|star|leaf|train)$/);
    assert.equal(new URL(source).protocol, 'https:');
    assert.ok([0, 1, 2].includes(correct));
  }
  assert.equal(new Set(stops.map(s => s.correct)).size, 3);
});

for (const language of ['es', 'en', 'fr', 'de']) {
  test(language + ': complete, concise, independent clues and answer sets', () => {
    const stops = loadStops();
    const text = [];
    for (const stop of stops) {
      const entry = stop[language];
      const label = stop.id + '/' + language;
      const fields = {clue: 100, story: 360, question: 110, fact: 200};
      for (const [key, max] of Object.entries(fields)) {
        assert.ok(entry[key].trim().length > 8 && entry[key].length <= max, label + '/' + key);
        text.push(entry[key]);
      }
      assert.ok(entry.question.endsWith('?'), label);
      assert.equal(entry.answers.length, 3, label);
      assert.equal(new Set(entry.answers).size, 3, label);
      assert.ok(entry.answers.every(a => a && a.length <= 55), label);
      assert.equal(new Set(['es','en','fr','de'].map(l => stop[l].story)).size, 4, label);
    }
    for (const term of ['Auroros','Coro y Rondalla de Villafranca','La Villafranquesa',
      'Escuela de Jotas','Aragón','culeca','Alesves']) {
      assert.ok(text.join(' ').includes(term), 'Missing ' + term);
    }
  });
}
