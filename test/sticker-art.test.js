import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url));
const script=read('stickers.js').toString();
const {splitFrames,cleanOutline}=vm.runInNewContext(
  script.slice(script.indexOf('function cleanOutline'),script.indexOf('const active='))+';({splitFrames,cleanOutline})',{Blob});

test('Shisa GIF has independent frames with intact dimensions and timing',async()=>{
  for(const [name,count] of [['shisa',61]]){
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

test('Shisa outline cleanup softens green edges but protects mane, ink and fur',()=>{
  const pixels=new Uint8ClampedArray(5*5*4);
  for(const i of [7,11,12,13,17]) pixels.set([255,245,220,255],i*4);
  pixels.set([120,124,96,255],28);
  pixels.set([241,158,110,255],44);
  pixels.set([10,9,3,255],52);
  cleanOutline(pixels,5);
  assert.ok(pixels[31]>0 && pixels[31]<128);
  assert.deepEqual([...pixels.slice(44,56)],[241,158,110,255,255,245,220,255,10,9,3,255]);
  assert.equal(pixels[3],0);
});

test('only the middle picker remains, with individual profile pictures and six resting faces',()=>{
  for (const page of ['queue.html','index.html']){
    const html=read(page).toString();
    assert.doesNotMatch(html,/href="#settings"/);
    assert.equal((html.match(/data-theme-pick=/g)||[]).length,6);
    for(const id of ['usagi','chiikawa','hachiware','rakko','kurimanju','shisa']){
      const role=['chiikawa','hachiware'].includes(id)?'avatar':'face';
      assert.ok(html.includes('data-still-src="/'+id+'-'+role+'.png"'));
      assert.equal(read(id+'-'+role+'.png').toString('ascii',1,4),'PNG');
      assert.match(html,new RegExp('data-theme-pick="'+id+'"[^>]*><img src="/'+id+'-profile[.]jpg"'));
      assert.equal(read(id+'-profile.jpg').readUInt16BE(0),0xffd8);
    }
    assert.doesNotMatch(html,/data-alt-src|usagi-hop[.]gif|chiikawa-camp[.]gif/);
    for(const gif of ['chiikawa-dance','hachiware-step','usagi-spin']){
      const figure=html.split('class="dance-friend dance-'+gif.split('-')[0]+'"')[1].split('</figure>')[0];
      assert.ok(figure.includes('data-animated-src="/'+gif+'.gif"'));
      assert.ok(figure.includes('href="/'+gif+'.gif"'));
      assert.equal(read(gif+'.gif').toString('ascii',0,3),'GIF');
    }
  }
});
