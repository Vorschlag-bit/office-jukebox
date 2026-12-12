import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url));
const script=read('stickers.js').toString();
const {splitFrames,clearMatte}=vm.runInNewContext(
  script.slice(script.indexOf('function clearMatte'),script.indexOf('const active='))+';({splitFrames,clearMatte})',{Blob});

test('bundled opaque GIFs use compositable frames with intact dimensions and timing',async()=>{
  for(const [name,count] of [['usagi',9],['hachiware',140]]){
    const {width,height,frames}=splitFrames(read(name+'-dance.gif'));
    assert.equal(frames.length,count);
    for(const {data,delay} of frames){
      const bytes=Buffer.from(await data.arrayBuffer());
      assert.equal(bytes.readUInt16LE(6),width);
      assert.equal(bytes.readUInt16LE(8),height);
      assert.equal(bytes.at(-1),59);
      assert.ok(delay>0);
    }
  }
});

test('matte removal keeps enclosed white fur and dark outlines',()=>{
  const pixels=new Uint8ClampedArray(5*5*4).fill(255);
  for(const i of [7,11,13,17]) pixels.fill(0,i*4,i*4+3);
  clearMatte(pixels,5);
  for(let i=0;i<25;i++)assert.equal(pixels[4*i+3],[7,11,12,13,17].includes(i)?255:0);
});

test('only the middle picker remains, with full bodies and six resting faces',()=>{
  for (const page of ['queue.html','index.html']){
    const html=read(page).toString();
    assert.doesNotMatch(html,/href="#settings"/);
    assert.equal((html.match(/data-theme-pick=/g)||[]).length,6);
    for(const id of ['usagi','chiikawa','hachiware','rakko','kurimanju','shisa']){
      const role=['chiikawa','hachiware'].includes(id)?'avatar':'face';
      assert.ok(html.includes('data-still-src="/'+id+'-'+role+'.png"'));
      assert.equal(read(id+'-'+role+'.png').toString('ascii',1,4),'PNG');
      if(id==='usagi'){
        assert.match(html,/data-theme-pick="usagi"[^>]*><img src="\/usagi-pick[.]webp"/);
        continue;
      }
      const body=['kurimanju','shisa'].includes(id)?'avatar':'body';
      assert.match(html,new RegExp('data-theme-pick="'+id+'"[^>]*><img src="/'+id+'-'+body+'[.]png"'));
    }
  }
});
