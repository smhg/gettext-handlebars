# gettext-handlebars [![ci](https://github.com/smhg/gettext-handlebars/actions/workflows/ci.yml/badge.svg)](https://github.com/smhg/gettext-handlebars/actions/workflows/ci.yml)

Extract translatable strings from [Handlebars](http://handlebarsjs.com/) template strings.

It can be used stand-alone or through [xgettext-template](https://github.com/gmarty/xgettext).

### API

#### new Parser(keywordSpec)
Creates a new parser.
The `keywordSpec` parameter is optional, with the default being:
```javascript
{
  _: {
    msgid: 0
  },
  gettext: {
    msgid: 0
  },
  dgettext: {
    msgid: 1
  },
  dcgettext: {
    msgid: 1
  },
  ngettext: {
    msgid: 0,
    msgid_plural: 1
  },
  dngettext: {
    msgid: 1,
    msgid_plural: 2
  },
  pgettext: {
    msgctxt: 0,
    msgid: 1
  },
  dpgettext: {
    msgctxt: 1,
    msgid: 2
  }
}
```
Each keyword (key) requires an object with argument positions. The `msgid` position is required. `msgid_plural` and `msgctxt` are optional.
For example `gettext: {msgid: 0}` indicates that the Handlebars expression looks like `{{gettext "string"}}`.

#### .parse(template, [options])
Parses the `template` string for Handlebars expressions using the keywordspec.
The optional `options` object supports:
- `addComments`: `boolean | string` (default: `false`). When `true`, extracts adjacent preceding Handlebars comments (`{{! ... }}` and `{{!-- ... --}}`) into each message's `comment` array. When a non-empty string is provided (matching GNU `xgettext --add-comments`), only comments starting with that prefix are extracted.

It returns an object with this structure:
```javascript
{
  msgid1: {
    line: [1, 3]
  },
  msgid2: {
    line: [2],
    plural: 'msgid_plural'
  },
  context\u0004msgid2: {
    line: [4],
    comment: ['Translator note']
  }
}
```

### Development

#### Install
```shell
git clone git@github.com:smhg/gettext-handlebars.git
npm i
```

#### Test
```shell
npm run lint
npm test
```
