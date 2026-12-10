import {DomParser, XPath, dom, xml} from '../lib/index.js';
import test from 'node:test';
import util from 'node:util';

test('get', t => {
  const doc = DomParser.parseFull(`\
<foo>
  <bar loo='nod'>No Never</bar>
  <bar loo='bod' load='heavy'><doo first='yes'/></bar>
  <too toad='sprocket' xmlns:c='urn:c' c:too='oot'/>
  <!-- a comment -->
  <bar/>
  <dar>
    <doo>Done</doo>
    <dod>Dope</dod>
  </dar>
  <dar>
    <doo>Nope</doo>
  </dar>
  <dar>
    <dod>Doze</dod>
  </dar>
  <bar loo="skip">baz</bar>
  <deep><yes><no>huh</no></yes></deep>
  <daz/>
</foo>`);
  t.assert.deepEqual(
    doc.get('/foo/bar[2]').map(e => e.toString()),
    ['<bar loo="bod" load="heavy"><doo first="yes"/></bar>']
  );
  t.assert.equal(doc.first('/foo/bar').toString(), '<bar loo="nod">No Never</bar>');
  t.assert.equal(doc.first('/foo/bort'), null);
  t.assert.equal(doc.first('too/@toad/text()'), 'sprocket', 'too/@toad/text()');
  t.assert.equal(doc.first('doo', doc.root.first('dar')).toString(), '<doo>Done</doo>');
  t.assert.equal(doc.first('/'), doc);
  t.assert.deepEqual(doc.get('/foo/bar/@loo/text()'), ['nod', 'bod', 'skip']);
  t.assert.equal(doc.first('/foo/bar/@loo/lo'), null);
  t.assert.throws(() => doc.first('/foo/bar/@loo/@lo'));
  t.assert.equal(doc.first('/boo'), null);
  t.assert.equal(doc.first('/foo/bar[@loo="skip"]/text()'), 'baz');
  t.assert.equal(doc.first('/foo/bar[@loo != "nod"]/text()'), '');
  t.assert.equal(doc.first('/foo/bar[text()="No Never"]').toString(), '<bar loo="nod">No Never</bar>');

  t.assert.deepEqual(doc.get('/foo/dar[doo="Done"]/dod/text()'), ['Dope']);
  t.assert.deepEqual(doc.get('/foo/dar[doo]/doo/text()'), ['Done', 'Nope']);
  t.assert.deepEqual(doc.get('*/doo/text()'), ['', 'Done', 'Nope']);
  t.assert.deepEqual(doc.get('too/@*/text()'), ['sprocket', 'oot']);
  t.assert.equal(doc.get('//bar').length, 4);
  t.assert.equal(doc.first('//bar/@*/load/text()'), 'heavy');
  t.assert.equal(doc.root.get('./dar').length, 3);
  t.assert.equal(doc.root.get('deep//no').length, 1);
  t.assert.equal(doc.root.get('deep//*').length, 2);
  t.assert.equal(doc.first('//no/..'), doc.first('//yes'));
  t.assert.equal(doc.first('//*/comment()').toString(), '<!-- a comment -->');
  t.assert.equal(doc.get('//comment()').length, 1);
  t.assert.equal(doc.get('../*')[0], doc.root);
  t.assert.equal(doc.get('//@loo').length, 3);
  t.assert.equal(doc.get('//..').length, 45);
  t.assert.equal(doc.get('bar,dar').length, 7);
});

test('inputs', t => {
  const doc = xml`<foo><bar/></foo>`;
  const xp = new XPath('/foo');
  const foo = doc.first(xp);
  t.assert.equal(foo.toString(), '<foo><bar/></foo>');
  const bar = doc.root.get(new XPath('bar'));
  t.assert.equal(bar[0].toString(), '<bar/>');
});

test('error', t => {
  t.assert.throws(() => new XPath());
  t.assert.throws(() => new XPath('/$'));
  try {
    const x = new XPath('/$');
    t.fail(x);
  } catch (e) {
    t.assert.ok(e.constructor.name, 'XPathSyntaxError');
    t.assert.equal(
      util.inspect(e),
      'Error: Syntax error in "/$": Expected end of input but "$" found.'
    );
    if (util.inspect?.styles?.regexp === 'red') {
      t.assert.equal(
        util.inspect(e, {colors: true}),
        'Error: /\u001b[31m$\u001b[39m'
      );
    } else {
      // Node 25 stylizes regexps internally
      t.assert.equal(
        util.inspect(e, {colors: true}),
        'Error: /\x1B[32m/\x1B[39m\x1B[32m/\x1B[39m'
      );
    }
  }
  t.assert.throws(() => {
    const doc = xml`<foo/>`;
    doc.get([12]);
  });

  t.assert.throws(() => {
    const doc = new dom.Document();
    doc.get('*');
  });

  t.assert.throws(() => {
    const doc = xml`<foo/>`;
    doc.get('../..');
  });

  t.assert.throws(() => {
    const doc = xml`<foo/>`;
    doc.get('/foo/unimplemented()');
  });

  t.assert.throws(() => {
    xml`<foo/>`.get('Q{foo}*');
  });

  t.assert.throws(() => {
    // Will break when child axis implemented
    xml`<foo/>`.get('child::*');
  });
  t.assert.throws(() => {
    xml`<foo/>`.get('count(/)/text()');
  });
});

test('xpath edges', t => {
  const doc = xml`<bar a="b"><!-- foo -->baz</bar>`;
  t.assert.deepEqual(doc.get('/bar/comment()/*'), []);
  t.assert.deepEqual(doc.get('/bar/@a/comment()'), []);
  t.assert.deepEqual(doc.get('/bar/@a/comment()/text()'), []);
  t.assert.throws(() => doc.get('/bar/comment()//*'));
  t.assert.equal(doc.first('/bar/text()'), 'baz');
  t.assert.equal(doc.first('/bar/text()/text()'), 'baz');
});

test('unimplemented', t => {
  const doc = xml`<bar a="b">baz</bar>`;
  t.assert.throws(() => doc.get('/bar[@a ge "c"]'));
});

test('functions', t => {
  const doc = xml`<bar><baz/><baz/></bar>`;
  t.assert.throws(() => doc.get('unimpl(/)'));
  t.assert.deepEqual(doc.get('count(baz)'), [2]);
  t.assert.deepEqual(doc.get('count(count(baz))'), [1]);
});
