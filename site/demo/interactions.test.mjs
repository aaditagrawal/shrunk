import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { createElement } from 'react';
import { act, create } from 'react-test-renderer';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());
const { CopyButton } = await server.ssrLoadModule('/src/components/ui/copy-button.tsx');
const { SpotlightNavbar } = await server.ssrLoadModule('/src/components/ui/spotlight-navbar.tsx');
const { default: LiveDemo } = await server.ssrLoadModule('/src/components/live-demo.tsx');

async function mount(t, component, props) {
  let tree;
  await act(async () => { tree = create(createElement(component, props)); });
  t.after(() => act(() => tree.unmount()));
  return tree.root;
}

test('copy waits for the write, reports denial and lets the user retry', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const first = Promise.withResolvers();
  const writeText = t.mock.fn(async () => {});
  writeText.mock.mockImplementationOnce(() => first.promise);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  t.after(() => { delete navigator.clipboard; });
  const root = await mount(t, CopyButton, { code: 'cargo build' });
  const button = root.findByType('button');
  const copied = () => root.findAllByProps({ className: 'text-emerald-400' }).length > 0;
  act(() => { button.props.onClick(); });
  assert.deepEqual(writeText.mock.calls[0].arguments, ['cargo build']);
  assert.equal(copied(), false);
  assert.equal(button.props.disabled, true);
  await act(async () => { first.reject(new Error('denied')); });
  assert.equal(copied(), false);
  assert.equal(button.props.disabled, false);
  assert.deepEqual(root.findByProps({ role: 'status' }).children, ['Copy failed']);
  await act(async () => { await button.props.onClick(); });
  assert.equal(copied(), true);
  act(() => t.mock.timers.tick(2000));
  assert.equal(copied(), false);
});

test('copy handles a missing browser clipboard', async t => {
  const root = await mount(t, CopyButton, { code: 'cargo build' });
  await act(async () => { await root.findByType('button').props.onClick(); });
  assert.deepEqual(root.findByProps({ role: 'status' }).children, ['Copy failed']);
});

test('plain links keep native navigation unless a callback handles the click', async t => {
  const items = [{ label: 'Run', href: '/run' }, { label: 'Live', href: '#live' }];
  const plain = await mount(t, SpotlightNavbar, { items });
  const preventDefault = t.mock.fn();
  plain.findAllByType('a')[0].props.onClick({ preventDefault });
  assert.equal(preventDefault.mock.callCount(), 0);

  const onItemClick = t.mock.fn();
  const custom = await mount(t, SpotlightNavbar, { items, onItemClick });
  const [run, live] = custom.findAllByType('a');
  run.props.onClick({ preventDefault, ctrlKey: true });
  live.props.onClick({ preventDefault });
  run.props.onClick({ preventDefault });
  assert.equal(preventDefault.mock.callCount(), 1);
  assert.deepEqual(onItemClick.mock.calls.map(call => call.arguments), [[items[0], 0]]);
});

const now = Date.parse('2026-01-03T12:00:00Z');
const snapshot = { points: [], rawBytes: 0, compressedBytes: 0, count: 0, updatedAt: null, codec: null, stale: true };

test('a reading expires just after ten minutes, even during a refresh', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now });
  const refresh = Promise.withResolvers();
  const fetch = t.mock.method(globalThis, 'fetch', () => refresh.promise);
  fetch.mock.mockImplementationOnce(async () => Response.json({
    ...snapshot, points: [{ ts: now - 599_000, value: 2e-7 }], count: 1, rawBytes: 16, compressedBytes: 74, stale: false,
  }));
  const root = await mount(t, LiveDemo);
  const status = () => root.findByProps({ role: 'status' }).children.at(-1);
  act(() => root.findByType('button').props.onClick());
  act(() => t.mock.timers.tick(1000));
  assert.equal(status(), 'Live observations');
  act(() => t.mock.timers.tick(1));
  assert.equal(status(), 'Delayed data');
  assert.equal(fetch.mock.callCount(), 2);
  await act(async () => { refresh.resolve(Response.json({ ...snapshot, points: [{ ts: now, value: 1 }], stale: false })); });
  assert.equal(status(), 'Live observations');
});

test('a failed poll after an empty snapshot shows unavailable until recovery', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(snapshot));
  const root = await mount(t, LiveDemo);
  const status = () => root.findByProps({ role: 'status' }).children.at(-1);
  assert.equal(status(), 'Waiting for observations');
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  await act(async () => t.mock.timers.tick(60_000));
  assert.equal(status(), 'Unavailable');
  assert.equal(root.findByProps({ className: 'live-empty' }).findByType('p').children[0], 'The measurement service could not be reached.');
  await act(async () => t.mock.timers.tick(60_000));
  assert.equal(status(), 'Waiting for observations');
});
