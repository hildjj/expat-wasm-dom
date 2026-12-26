import {NS, dom} from '../lib/index.js';
import test from 'node:test';
import util from 'node:util';

test('Element', t => {
  const e = new dom.Element('foo');
  t.assert.ok(e);
  t.assert.equal(e.toString(), '<foo/>');
  const attr = e.setAttribute('a', 'b');
  t.assert.equal(attr.toString(), ' a="b"');
  t.assert.equal(e.toString(), '<foo a="b"/>');
  t.assert.equal(e.attr('a'), 'b');
  e.setAttribute('a', 'c');
  t.assert.equal(e.toString(), '<foo a="c"/>');
  e.setAttribute({local: 'b', prefix: 'c', ns: 'urn:c'}, 'd');
  t.assert.equal(e.toString(), '<foo a="c" c:b="d"/>');
  t.assert.equal(e.document, null);
  t.assert.equal(e.first('/'), null);
  e.removeAttribute('a');
  t.assert.equal(e.toString(), '<foo c:b="d"/>');
  e.removeAttribute({local: 'unknown', ns: 'urn:c'});
  t.assert.equal(e.toString(), '<foo c:b="d"/>');
  e.removeAttribute({local: 'b', ns: 'urn:unknown'});
  t.assert.equal(e.toString(), '<foo c:b="d"/>');
  e.removeAttribute({local: 'b', ns: 'urn:c'});
  t.assert.equal(e.toString(), '<foo/>');
  e.removeAttribute({local: 'unknown', ns: 'urn:c'});
  t.assert.equal(e.toString(), '<foo/>');
  t.assert.ok(!e.hasSignificantText());

  const f = new dom.Element('foo', [['a', 'b']]);
  t.assert.equal(f.toString(), '<foo a="b"/>');
  const txt = f.add(new dom.Text('hi!'));
  t.assert.equal(txt.toString(), 'hi!');
  t.assert.ok(f.hasSignificantText());
  t.assert.ok(!f.hasElement());
  t.assert.equal(f.toString({depth: 0}), '<foo a="b">...</foo>');
  t.assert.notEqual(f.toString({depth: 0, colors: true}), '<foo a="b">...</foo>');
  t.assert.equal(util.inspect(f, {depth: 0}), '{Element <foo a="b">...</foo>}');
  t.assert.notEqual(util.inspect(f, {depth: 0, colors: true}), '{Element <foo a="b">...</foo>}');

  const bar = f.add(new dom.Element('bar'));
  t.assert.ok(f.hasElement());
  t.assert.equal(f.element({local: 'bar'}), bar);
  const baz = f.add(new dom.Element({local: 'baz', ns: 'boo'}));
  t.assert.equal(f.element({local: 'baz'}), baz);
  t.assert.equal(f.element({local: 'baz', ns: 'boo'}), baz);

  const attns = f.el('baz', {}, {b: 'boo'});
  t.assert.equal(attns.toString(), '<baz xmlns:b="boo"/>');
  const att = attns.setAttribute('b:blu', 3);
  t.assert.deepEqual(att.name, {local: 'blu', ns: 'boo', prefix: 'b'});
  t.assert.equal(att.value, '3');
  t.assert.throws(() => attns.setAttribute('c:unk', NaN), {message: 'Unknown prefix: "c"'});
});

test('escape', t => {
  const e = new dom.Element({local: 'foo', ns: 'urn:foo', prefix: 'f'}, [
    [{local: 'a'}, '"\''],
    [{ns: 'urn:foo', local: 'b', prefix: 'f'}, 'no'],
  ], [['f', 'urn:foo']]);
  e.add(new dom.Text('&<>'));
  const txt = '<f:foo xmlns:f="urn:foo" a="&quot;&apos;" f:b="no">&amp;&lt;></f:foo>';
  t.assert.equal(e.toString(), txt);
  t.assert.equal(util.inspect(e), `{Element ${txt}}`);
  t.assert.equal(e.text(), '&<>');
  // Iterator
  const children = [...e];
  t.assert.equal(children.length, 1);
  t.assert.ok(children[0] instanceof dom.Text);
  e.add(new dom.Element('bar').add(new dom.Element('baz')).parent);
  const baz = e.first('bar/baz');
  t.assert.equal([...e.descendants()].length, 3);
  t.assert.ok(baz.text('nope') instanceof dom.Text);
  const cmt = e.add(new dom.Comment('haha'));
  t.assert.equal(cmt.toString(), '<!--haha-->');
  t.assert.equal(cmt.toString({removeComments: true}), '');
  const cdata = e.add(new dom.CdataSection().add(new dom.Text('nod')).parent);
  t.assert.equal(cdata.toString(), '<![CDATA[nod]]>');
  t.assert.equal([...e.descendants()].length, 7);
  t.assert.equal(e.text(), '&<>nopenod');
});

test('Node', t => {
  const d = new dom.Node();
  t.assert.equal(d.toString(), '');
});

test('ParentNode', t => {
  const p = new dom.ParentNode();
  t.assert.throws(() => p.text('foo'));
  t.assert.equal(p.toString({depth: null}), '');

  // Coalescing text nodes
  const e = new dom.Element('baz');
  e.add(new dom.Text('foo'));
  e.add(new dom.Text('bar'));
  t.assert.equal(e.text(), 'foobar');
  t.assert.equal(e.children.length, 1);
});

test('Document', t => {
  const doc = new dom.Document();
  t.assert.deepEqual(doc.first('/'), doc);
  doc.add(new dom.Element('foo'));
  t.assert.throws(() => doc.el('bar'), {message: 'Aready has docuemnt root'});
  t.assert.throws(() => doc.txt('boo'), {message: 'Non-whitespace child of document'});
  t.assert.throws(() => doc.cdata('ha'), {message: 'Invalid document child: CdataSection'});
  t.assert.throws(() => doc.add(), {message: 'Empty node list'});

  t.assert.deepEqual(doc.get('/'), [doc]);
  t.assert.deepEqual(doc.first('/'), doc);
  t.assert.deepEqual(doc.first('/', doc), doc);
  t.assert.deepEqual(doc.first('/', doc.root), doc);
  t.assert.deepEqual(doc.first('/', null), doc);

  const d = new dom.Document();
  const boo = d.el('boo');
  boo.el('a');
  boo.txt('b');
  boo.cdata('meh');
  boo.comment('muh');
  t.assert.equal(d.toString(), '<boo><a/>b<![CDATA[meh]]><!--muh--></boo>');

  const d2 = new dom.Document();
  const res = d2.add(
    new dom.ProcessingInstruction('html', undefined, d2),
    new dom.Text('\n')
  );
  t.assert.ok(Array.isArray(res));
  t.assert.equal(res.length, 2);
  const txt = d2.add(
    new dom.Text(' \n '),
    new dom.Text(' \r\n '),
    new dom.Text(' \t\f\v ')

    // XML 1.1 adds #x85 and #x2028, but we only do 1.0r5.
    // new dom.Text(' \x85 ')
  );
  t.assert.equal(txt.length, 1);
});

test('Attribute', t => {
  const a = new dom.Attribute('foo', 'bar');
  t.assert.equal(a.text(), 'bar');
  t.assert.equal(a.text('boo'), a);
  t.assert.equal(a.text(), 'boo');
});

test('Text', t => {
  const txt = new dom.Text('some text');
  t.assert.equal(txt.text(), 'some text');
  t.assert.equal(txt.text('bar'), txt);
  t.assert.equal(txt.text(), 'bar');
});

test('DoctypeDecl', t => {
  let d = new dom.DoctypeDecl('foo', 's', 'p');
  t.assert.equal(d.toString(), '<!DOCTYPE foo PUBLIC "p" "s">');
  d = new dom.DoctypeDecl('foo', 's');
  t.assert.equal(d.toString(), '<!DOCTYPE foo SYSTEM "s">');
});

test('AttlistDecl', t => {
  const a = new dom.AttlistDecl('foo');
  t.assert.throws(() => a.add(
    new dom.AttlistDecl('bar'),
    new dom.AttlistDecl('baz')
  ), {message: 'Add AttlistDecl one at a time.'});
});

test('EntityDecl', t => {
  let e = new dom.EntityDecl('foo', false, 'bar');
  t.assert.equal(e.toString(), '<!ENTITY foo "bar">');
  e = new dom.EntityDecl('chap1', false, null, null, 'chap1.xml');
  t.assert.equal(e.toString(), '<!ENTITY chap1 SYSTEM "chap1.xml">');
  e = new dom.EntityDecl('foo', null, null, null, null, 'pub');
  t.assert.equal(e.toString(), '<!ENTITY foo PUBLIC "pub">');
});

test('NotationDecl', t => {
  const n = new dom.NotationDecl('foo', null, 'sys');
  t.assert.equal(n.toString(), '<!NOTATION foo SYSTEM "sys">');
});

test('ElementDecl', t => {
  const e = new dom.ElementDecl('foo', {
    name: 'bar',
    type: dom.XML_CTYPE_MIXED,
    quant: dom.XML_CQUANT_REP,
    children: [
      {type: dom.XML_CTYPE_ANY, quant: dom.XML_CQUANT_NONE},
    ],
  });
  t.assert.equal(e.toString(), '<!ELEMENT foo (#PCDATA | ANY)*>');
  t.assert.throws(() => {
    new dom.ElementDecl('foo', {
      name: 'bar',
      type: -1,
      quant: dom.XML_CQUANT_REP,
    }).toString();
  });
  t.assert.throws(() => {
    new dom.ElementDecl('foo', {
      name: 'bar',
      type: dom.XML_CTYPE_EMPTY,
      quant: -1,
    }).toString();
  });
});

test('html', t => {
  const doc = dom.Document.html();
  const img = doc.root.add(new dom.Element('img', {
    autoplay: '',
  }));
  t.assert.ok(img.document);
  t.assert.ok(img.html);
  const a = img.setAttribute('autoplay', 'foo');
  t.assert.ok(a);
  t.assert.ok(a.html);
  t.assert.equal(doc.toString(), '<!DOCTYPE html><html><img autoplay></html>');
  img.add(new dom.Element('br'));
  t.assert.throws(() => doc.toString());
});

test('compare attributes', t => {
  const col = new Intl.Collator();
  const foo = new dom.Attribute('foo', 'bar');
  const bar = new dom.Attribute('boo', 'bar');
  const foo_a = new dom.Attribute({ns: 'urn:a', local: 'foo', prefix: 'a'}, 'bar');
  const foo_b = new dom.Attribute({ns: 'urn:b', local: 'foo', prefix: 'b'}, 'bar');

  t.assert.equal(dom.Attribute.compare(foo, bar, col), 1);
  t.assert.equal(dom.Attribute.compare(bar, foo, col), -1);
  t.assert.equal(dom.Attribute.compare(foo, foo, col), 0);
  t.assert.equal(dom.Attribute.compare(foo, foo_a, col), 1);
  t.assert.equal(dom.Attribute.compare(foo_a, foo, col), -1);
  t.assert.equal(dom.Attribute.compare(foo_a, foo_a, col), 0);
  t.assert.equal(dom.Attribute.compare(foo_a, foo_b, col), -1);
});

test('Namespace', t => {
  t.assert.throws(() => new dom.Namespace(), {message: 'Invalid namespace pieces, no "ns"'});
  t.assert.throws(() => new dom.Namespace('foo'), {message: 'Invalid namespace pieces, no "ns"'});
  const doc = new dom.Document();
  const ns = new dom.Namespace({prefix: 'b', ns: 'bbb'}, doc);
  t.assert.equal(ns.document, doc);
  t.assert.equal(ns.uri, 'bbb');
  t.assert.equal(ns.prefix, 'b');
  t.assert.ok(ns.equal(ns));
  t.assert.ok(ns.equal(new dom.Namespace({prefix: 'b', ns: 'bbb'})));
});

test('compare ns', t => {
  const col = new Intl.Collator();
  const foo = new dom.Namespace('foo', 'urn:b');
  const bar = new dom.Namespace('boo', 'urn:a');
  const baz = new dom.Namespace('', 'urn:c');

  t.assert.equal(dom.Namespace.compare(foo, bar, col), 1);
  t.assert.equal(dom.Namespace.compare(bar, foo, col), -1);
  t.assert.equal(dom.Namespace.compare(foo, foo, col), 0);
  t.assert.equal(dom.Namespace.compare(foo, baz, col), 1);
  t.assert.equal(dom.Namespace.compare(baz, foo, col), -1);
});

test('toString compressed', t => {
  const d = new dom.Document();
  const foo = d.add(new dom.Element('foo'));
  foo.text('\n\na\n\n');
  const str = d.toString({compressed: true, colors: false});
  t.assert.equal(str, '<foo>a</foo>');
});

test('pendingNS', t => {
  const e = new dom.Element({local: 'svg', ns: NS.SVG});
  t.assert.equal(e.toString(), '<svg xmlns="https://www.w3.org/2000/svg"/>');
  const rect = new dom.Element({local: 'rect', ns: NS.SVG});
  t.assert.equal(rect.toString(), '<rect xmlns="https://www.w3.org/2000/svg"/>');
  e.add(rect);
  t.assert.equal(rect.toString(), '<rect/>');

  const d = new dom.Document();
  d.add(e);
  // After fixup, diffferent path.
  t.assert.equal(e.toString(), '<svg xmlns="https://www.w3.org/2000/svg"><rect/></svg>');
  const circle = new dom.Element({local: 'circle', ns: NS.SVG});
  t.assert.equal(circle.toString(), '<circle xmlns="https://www.w3.org/2000/svg"/>');
  e.add(circle);
  t.assert.equal(e.toString(), '<svg xmlns="https://www.w3.org/2000/svg"><rect/><circle/></svg>');
  t.assert.deepEqual(e.pendingNS, []);
  t.assert.deepEqual(circle.pendingNS, []);

  const a = new dom.Element('foo', [[{local: 'b', ns: 'aaa', prefix: 'a'}, 'c']]);
  t.assert.equal(a.toString(), '<foo xmlns:a="aaa" a:b="c"/>');
  e.add(a);
  t.assert.deepEqual(a.pendingNS, []);
  t.assert.equal(a.toString(), '<foo xmlns:a="aaa" a:b="c"/>');
});

test('affordances', t => {
  const d = new dom.Document();
  const bar = d.el('f:foo', {'f:bar': 'baz'}, {f: 'fff'})
    .el('f:bar', {'f:baz': 'boo'});

  bar.el('f:bob', {}, []);
  t.assert.equal(d.toString(), '<f:foo xmlns:f="fff" f:bar="baz"><f:bar f:baz="boo"><f:bob/></f:bar></f:foo>');

  t.assert.throws(
    () => d.root.el('a:b:c'),
    {message: 'Invalid name, too many colons: "a:b:c"'}
  );
  t.assert.throws(
    () => d.root.el('a:b'),
    {message: 'Unknown prefix: "a"'}
  );
  t.assert.throws(
    () => d.root.el('b', {'a:c': 'd'}),
    {message: 'Unknown prefix: "a"'}
  );
  d.root.delete(bar);
  t.assert.throws(() => d.root.delete(bar), {message: 'Node not found'});
});

test('default namespace affordances', t => {
  const d = new dom.Document();
  d.el('foo', {}, {'': 'foo'}).el('bar', {boo: 'babs'});
  t.assert.deepEqual(d.root.name, {local: 'foo', ns: 'foo'});
  t.assert.deepEqual(d.root.children[0].name, {local: 'bar', ns: 'foo'});
  t.assert.deepEqual(d.root.children[0].att[0].name, {local: 'boo'});
});

test('pretty', t => {
  const d = new dom.Document();
  d.add(new dom.Element('foo', {
    a0123456789001234567890012345678900123456789001234567890: '1',
    b0123456789001234567890012345678900123456789001234567890: '2',
  }));

  t.assert.throws(() => d.toString({pretty: true}), {message: 'Pretty printing not supported yet.'});
  t.assert.throws(() => d.root.toString({pretty: true}), {message: 'Pretty printing not supported yet.'});
});
