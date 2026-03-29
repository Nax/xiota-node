import { test } from 'node:test';
import assert from 'node:assert';
import { XiotaStream } from '../dist/index.js';

function roundtrip(dict: Uint8Array, src: Uint8Array): Uint8Array {
    const stream = new XiotaStream(dict);
    const delta = stream.encode(src);
    const decoded = stream.decode(delta);
    return decoded;
}

test('identical buffers', async () => {
    const data = crypto.getRandomValues(new Uint8Array(4096));
    const out = roundtrip(data, data);
    assert.deepStrictEqual(out, data);
});

test('empty src', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(1024));
    const out = roundtrip(dict, new Uint8Array(0));
    assert.strictEqual(out.length, 0);
});

test('single byte src', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(1024));
    const src = new Uint8Array([0x42]);
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('completely different buffers', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(4096));
    const src  = crypto.getRandomValues(new Uint8Array(4096));
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('small change', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(4096));
    const src = dict.slice();
    src[1337] ^= 0xFF;
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('src is subset of dict', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(65536));
    const src = dict.slice(1024, 8192);
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('src is dict with appended data', async () => {
    const dict = crypto.getRandomValues(new Uint8Array(4096));
    const src = new Uint8Array([...dict, ...crypto.getRandomValues(new Uint8Array(1024))]);
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('all zeros', async () => {
    const dict = new Uint8Array(4096);
    const src  = new Uint8Array(4096);
    const out = roundtrip(dict, src);
    assert.deepStrictEqual(out, src);
});

test('common prefix entries', async () => {
    const MAGIC = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const makeEntries = () => {
        const parts = [];
        for (let i = 0; i < 64; i++) {
            const entry = new Uint8Array(4 + 128);
            entry.set(MAGIC);
            crypto.getRandomValues(entry.subarray(4));
            parts.push(entry);
        }
        return new Uint8Array(parts.flatMap(a => [...a]));
    };
    const out = roundtrip(makeEntries(), makeEntries());
    // just verify decode produces correct length and doesn't throw
    assert.strictEqual(out.length, 64 * 132);
});

test('delta is smaller than src for repetitive data', async () => {
    const pattern = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF]);
    const dict = new Uint8Array(4096);
    for (let i = 0; i < dict.length; i++) dict[i] = pattern[i % 4];
    const src = dict.slice();

    const stream = new XiotaStream(dict);
    const delta = stream.encode(src);
    assert.ok(delta.length < src.length, `delta (${delta.length}) should be smaller than src (${src.length})`);
});
