const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');

test('the two modes link to one another',()=>{
  assert.match(read('index.html'),/<a\b[^>]*href=["'](?:\.\/)?yincana\.html["']/i);
  assert.match(read('yincana.html'),/<a\b[^>]*href=["'](?:\.\/)?index\.html["']/i);
});

for(const name of ['index.html','yincana.html']){
  test(name+' can load every local script, stylesheet and preloaded asset',()=>{
    const resources=[...read(name).matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)]
      .map(m=>m[1].split(/[?#]/)[0]).filter(url=>url&&!/^(?:https?:|data:|\/\/)/i.test(url));
    assert.ok(resources.length>1);
    assert.deepEqual(resources.filter(url=>!fs.existsSync(path.resolve(root,url)) || !fs.statSync(path.resolve(root,url)).size),[]);
  });
}

test('the programmer handoff contains the four requested reference domains',()=>{
  const urls=read('MVP.md').match(/https?:\/\/[^\s)>"\]]+/g)||[];
  const hosts=new Set(urls.map(url=>new URL(url).hostname.replace(/^www\./,'')));
  for(const domain of ['vivevillafranca.es','tudelahoy.com','expedia.com','tripadvisor.com']){
    assert.ok(hosts.has(domain),'missing link to '+domain);
  }
});

test('both games declare a local favicon so the browser makes no missing-file request',()=>{
  for(const name of ['index.html','yincana.html']){
    const icon=read(name).match(/<link\b[^>]*\brel=["'](?:shortcut )?icon["'][^>]*\bhref=["']([^"']+)["']/i);
    assert.ok(icon,name+' has an icon link');
    assert.ok(!/^(?:https?:)?\/\//i.test(icon[1]),name+' icon is local');
    const file=path.resolve(root,icon[1]);
    assert.ok(fs.existsSync(file)&&fs.statSync(file).size>0,name+' icon exists');
  }
});
