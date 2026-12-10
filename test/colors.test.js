import {PUNCTUATION, TEXT, color, xmlEscape} from '../lib/colors.js';
import test from 'node:test';

test('colors', t => {
  t.assert.equal(color('foo', 'fofoooffooo'), 'foo');
  t.assert.equal(color('foo', 'fofoooffooo', {colors: true}), 'foo');
  t.assert.equal(color('foo', TEXT, {colors: true}), '\x1B[35mfoo\x1B[39m');
  t.assert.equal(color('<a', PUNCTUATION, {colors: true, html: true}), "<span style='font-weight:bold'>&lt;a</span>");
  t.assert.equal(color('.', TEXT, {colors: true, html: true}), "<span style='color:magenta'>.</span>");
  t.assert.equal(color('.', 'fofoooffooo', {colors: true, html: true}), '.');
});

test('xmlEscape', t => {
  t.assert.equal(xmlEscape('\'"', true), '&apos;&quot;');
});
