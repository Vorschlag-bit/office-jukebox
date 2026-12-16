import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';

async function submit(query, responses) {
  const nodes = new Map(), calls = [];
  const node = () => ({
    children: [], value: '', dataset: {}, querySelectorAll() { return []; },
    addEventListener() {}, replaceChildren() { this.children = []; },
    append(...children) { this.children.push(...children); }, setAttribute() {}
  });
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, node());
    return nodes.get(id);
  };
  const document = { getElementById: get, createElement: node, addEventListener() {}, dispatchEvent() {} };
  const fetch = async (url, options) => {
    if (url.endsWith('/session')) return Response.json({ csrfToken: 'test', searchEnabled: true });
    calls.push(JSON.parse(options.body));
    const response = responses.shift();
    if (response instanceof Error) throw response;
    return response;
  };
  vm.runInNewContext(readFileSync(new URL('../public/requests.js', import.meta.url), 'utf8'), {
    document, fetch, crypto, CustomEvent, AbortSignal, window: {}, mountSharedVolume() {},
    setTimeout: callback => callback()
  });
  await setImmediate();
  get('public-query').value = query;
  get('public-request-form').onsubmit({ preventDefault() {} });
  await setImmediate();
  assert.equal(get('public-submit').disabled, false);
  return { calls, get };
}

test('queue search retries a dropped connection or YouTube network error with the same ID', async () => {
  for (const failure of [new TypeError('offline'), Response.json({ error: 'NETWORK' }, { status: 502 })]) {
    const { calls, get } = await submit('재즈', [failure, Response.json({ choices: [{ title: '곡' }] })]);
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(get('public-choices').children.length, 1);
    assert.equal(get('public-results').hidden, false);
  }
});

test('search retries stop after one attempt and skip rate limits, rendering errors and submissions', async () => {
  const offline = new TypeError('offline');
  const failed = await submit('재즈', [offline, offline]);
  assert.equal(failed.calls.length, 2);
  assert.match(failed.get('public-feedback').textContent, /서버/);
  const broken = await submit('재즈', [Response.json({})]);
  assert.match(broken.get('public-feedback').textContent, /표시/);
  assert.equal(broken.calls.length, 1);
  assert.equal((await submit('재즈', [Response.json({ error: 'SEARCH_LIMIT' }, { status: 429 })])).calls.length, 1);
  assert.equal((await submit('https://youtu.be/dQw4w9WgXcQ', [offline])).calls.length, 1);
});
