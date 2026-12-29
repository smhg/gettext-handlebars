'use strict';

const Parser = require('..');
const { promisify } = require('util');
const readFile = promisify(require('fs').readFile);
const { throws, ok, deepStrictEqual, strictEqual } = require('assert');
const path = require('path');

async function readFixture (file) {
  return readFile(path.join(__dirname, `/fixtures/${file}`), { encoding: 'utf8' });
}

describe('Parser', function () {
  describe('#()', function () {
    it('should have default keyword spec when none is passed', function () {
      ok(Object.keys((new Parser()).keywordSpec.gettext).length > 0);
    });

    it('should convert old spec formats', function () {
      deepStrictEqual((new Parser({ _: [0] })).keywordSpec, { _: { msgid: 0 } });
      deepStrictEqual((new Parser({ n_: [0, 1] })).keywordSpec, { n_: { msgid: 0, msgid_plural: 1 } });

      let spec = new Parser({ n_: [2, 1] }).keywordSpec.n_;
      strictEqual(Object.keys(spec).length, 2);
      strictEqual(spec.msgid_plural, 1);
      strictEqual(spec.msgid, 2);

      spec = new Parser({ n_: [1, 2] }).keywordSpec.n_;
      strictEqual(Object.keys(spec).length, 2);
      strictEqual(spec.msgid, 1);
      strictEqual(spec.msgid_plural, 2);

      spec = new Parser({ ngettext: ['msgid', 'msgid_plural'] }).keywordSpec.ngettext;
      strictEqual(Object.keys(spec).length, 2);
      strictEqual(spec.msgid, 0);
      strictEqual(spec.msgid_plural, 1);
    });
  });

  describe('#parse()', function () {
    it('should return results', async () => {
      const data = await readFixture('template.hbs');

      const result = (new Parser()).parse(data);

      strictEqual(typeof result, 'object');
      ok('inside block' in result);
      ok('inside block inverse' in result);
      strictEqual(Object.keys(result).length, 8);
      strictEqual(result['Image description'].line.length, 2);
    });

    it('should return plural results', async () => {
      const data = await readFixture('plural.hbs');

      const result = (new Parser()).parse(data);

      strictEqual(Object.keys(result).length, 2);
      strictEqual(result.default.plural, 'defaults');
    });

    it('should throw an error if there are mismatched plurals', async () => {
      const data = await readFixture('mismatched-plurals.hbs');

      throws(function () { new Parser().parse(data); }, Error);
    });

    it('should recognize subexpressions', async () => {
      const data = await readFixture('subexpression.hbs');

      const result = (new Parser()).parse(data);

      ok('subexpression' in result);
      ok('%s subexpression' in result);
      strictEqual(result['%s subexpression'].plural, '%s subexpressions');
      ok('%s %s subexpression' in result);
      strictEqual(result['%s %s subexpression'].plural, '%s %s subexpressions');
      ok('second' in result);
      ok('regular' in result);
      ok('%s %s other' in result);
      ok('nested %s' in result);
      ok('dummy_hash_text' in result);
      ok('dummy_hash_text_only' in result);
      ok('subexpression_from_from_partial' in result);
      strictEqual(10, Object.keys(result).length);
    });
  });

  it('should support skipping parameters', async () => {
    const data = await readFixture('skip-params.hbs');

    const result = new Parser({ _: [1, 2] }).parse(data);

    strictEqual(result.msgid.msgid, 'msgid');
    strictEqual(result.msgid.msgid_plural, 'plural');
  });

  it('should support extracting contexts', async () => {
    const data = await readFixture('contexts.hbs');

    const result = (new Parser({
      pgettext: {
        msgctxt: 0,
        msgid: 1
      },
      npgettext: {
        msgctxt: 0,
        msgid: 1,
        msgid_plural: 2
      }
    })).parse(data);

    let key = Parser.messageToKey('msgid', 'first context');
    ok(key in result);
    strictEqual(result[key].msgctxt, 'first context');

    key = Parser.messageToKey('msgid', 'second context');
    ok(key in result);
    strictEqual(result[key].msgctxt, 'second context');

    key = Parser.messageToKey('file', 'first context');
    ok(key in result);
    strictEqual(result[key].msgctxt, 'first context');
    strictEqual(result[key].msgid_plural, 'files');
    strictEqual(result[key].plural, 'files');

    key = Parser.messageToKey('file', 'second context');
    ok(key in result);
    strictEqual(result[key].msgctxt, 'second context');
    strictEqual(result[key].msgid_plural, 'files');
    strictEqual(result[key].plural, 'files');

    strictEqual(4, Object.keys(result).length);
  });

  it('should support being called without `new`', async () => {
    const data = await readFixture('template.hbs');

    const result = Parser().parse(data);

    ok('inside block' in result);
  });

  it('should support inline partials', async () => {
    const data = await readFixture('inline-partial.hbs');

    const result = Parser().parse(data);

    ok('inside inline content' in result);
  });

  it('should support inline partials inside layout', async () => {
    const data = await readFixture('inline-partial-layout.hbs');

    const result = Parser().parse(data);

    ok('inside inline content' in result);
  });

  it('should support partial blocks', async () => {
    const data = await readFixture('partial-block.hbs');

    const result = Parser().parse(data);

    ok('inside partial block' in result);
  });

  describe('comments', function () {
    it('should not extract comments by default', async () => {
      const data = await readFixture('comments.hbs');

      const result = Parser().parse(data);

      strictEqual(result['Simple message'].comment, undefined);
      strictEqual(result['Hello %s'].comment, undefined);
    });

    it('should extract adjacent comments when addComments is true', async () => {
      const data = await readFixture('comments.hbs');

      const result = Parser().parse(data, { addComments: true });

      deepStrictEqual(result['Simple message'].comment, ['Simple comment']);
      deepStrictEqual(result['Block message'].comment, ['Block\ncomment']);
      deepStrictEqual(result['Multi comment message'].comment, ['First line', 'Second line']);
      deepStrictEqual(result['Inline message'].comment, ['Inline comment']);
      deepStrictEqual(result['Wrapped message'].comment, ['Wrapping element comment']);
      strictEqual(result['Uncommented message'].comment, undefined);
      deepStrictEqual(result['Hello %s'].comment, ['TRANSLATORS: Keep %s intact']);
      deepStrictEqual(result['Untagged message'].comment, ['Ignored untagged comment']);
      deepStrictEqual(result['Inside block message'].comment, ['Inside block comment']);
      deepStrictEqual(result.Duplicate.comment, ['Duplicate first', 'Duplicate second']);
    });

    it('should extract only matching comments when addComments is a tag string', async () => {
      const data = await readFixture('comments.hbs');

      const result = Parser().parse(data, { addComments: 'TRANSLATORS:' });

      deepStrictEqual(result['Hello %s'].comment, ['TRANSLATORS: Keep %s intact']);
      strictEqual(result['Simple message'].comment, undefined);
      strictEqual(result['Untagged message'].comment, undefined);
    });
  });
});
