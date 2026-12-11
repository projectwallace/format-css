import { test, expect } from 'vitest'
import { format, minify } from '../src/lib/index.ts'

test('A single selector is rendered without a trailing comma', () => {
	const actual = format('a {}')
	const expected = 'a {}'
	expect(actual).toEqual(expected)
})

test('Multiple selectors are placed on a new line, separated by commas', () => {
	const actual = format(`
		selector1,
			selector1a,
			selector1b,
				selector1aa,
		selector2,

		selector3 {
		}
	`)
	const expected = `selector1,
selector1a,
selector1b,
selector1aa,
selector2,
selector3 {}`

	expect(actual).toEqual(expected)
})

test('formats multiline selectors on a single line', () => {
	const actual = format(`
a.b
 .c .d
   .e .f {
color: green }
	`)
	const expected = `a.b .c .d .e .f {
	color: green;
}`
	expect(actual).toEqual(expected)
})

test('formats simple selector combinators', () => {
	const actual = format(`
		a>b,
		a>b~c  d,
		.article-content ol li>* {}
	`)
	const expected = `a > b,
a > b ~ c d,
.article-content ol li > * {}`
	expect(actual).toEqual(expected)
})

test('lowercases type selectors', () => {
	const actual = format(`
		A,
		B,
		C {}
	`)
	const expected = `a,
b,
c {}`
	expect(actual).toEqual(expected)
})

test('formats nested selector combinators', () => {
	const fixtures = [
		[`:where(a+b) {}`, `:where(a + b) {}`],
		[`:where(:is(ol,ul)) {}`, `:where(:is(ol, ul)) {}`],
		[`li:nth-of-type(1) {}`, `li:nth-of-type(1) {}`],
		[`li:nth-of-type(2n) {}`, `li:nth-of-type(2n) {}`],
	]

	for (const [css, expected] of fixtures) {
		const actual = format(css)
		expect(actual).toEqual(expected)
	}
})

test('formats pseudo selectors', () => {
	const css = `
		a::before,
		a::after,
		b:before,
		b:after,
		c::first-letter,
		d:first-letter,
		e::first-line,
		f:first-line {}
		`
	const expected = `a::before,
a::after,
b::before,
b::after,
c::first-letter,
d::first-letter,
e::first-line,
f::first-line {}`

	const actual = format(css)
	expect(actual).toEqual(expected)
})

test('formats pseudo elements with odd casing', () => {
	const css = `
		a::Before,
		a::After,
		b:Before,
		b:After,
		c:After,
		d::First-letter,
		e:First-Letter,
		f:First-Line {}
		`
	const expected = `a::before,
a::after,
b::before,
b::after,
c::after,
d::first-letter,
e::first-letter,
f::first-line {}`

	const actual = format(css)
	expect(actual).toEqual(expected)
})

test.each([
	[`li:nth-child(3n-2) {}`, `li:nth-child(3n -2) {}`],
	[`li:nth-child(0n+1) {}`, `li:nth-child(0n + 1) {}`],
	[`li:nth-child(even of .noted) {}`, `li:nth-child(even of .noted) {}`],
	[`li:nth-child(2n of .noted) {}`, `li:nth-child(2n of .noted) {}`],
	[`li:nth-child(-n + 3 of .noted) {}`, `li:nth-child(-n + 3 of .noted) {}`],
	[`li:nth-child(-n+3 of li.important) {}`, `li:nth-child(-n + 3 of li.important) {}`],
	[`p:nth-child(n+8):nth-child(-n+15) {}`, `p:nth-child(n + 8):nth-child(-n + 15) {}`],
])('formats nth selector: %s', (css, expected) => {
	const actual = format(css)
	expect(actual).toEqual(expected)
})

test.each([
	[`li:nth-child(3n-2) {}`, `li:nth-child(3n-2){}`],
	[`li:nth-child(0n+1) {}`, `li:nth-child(0n+1){}`],
	[`li:nth-child(even of .noted) {}`, `li:nth-child(even of .noted){}`],
	[`li:nth-child(2n of .noted) {}`, `li:nth-child(2n of .noted){}`],
	[`li:nth-child(-n + 3 of .noted) {}`, `li:nth-child(-n+3 of .noted){}`],
	[`li:nth-child(-n+3 of li.important) {}`, `li:nth-child(-n+3 of li.important){}`],
	[`p:nth-child(n+8):nth-child(-n+15) {}`, `p:nth-child(n+8):nth-child(-n+15){}`],
])('minifies nth selector: %s', (css, expected) => {
	const actual = format(css, { minify: true })
	expect(actual).toEqual(expected)
})

test('formats multiline selectors', () => {
	const actual = format(`
		a:is(
			a,
			b,
			c
		) {}
	`)
	const expected = `a:is(a, b, c) {}`
	expect(actual).toEqual(expected)
})

test('format nesting selectors', () => {
	const actual = format(`
		& a {}
		b & c {}
	`)
	const expected = `& a {}

b & c {}`
	expect(actual).toEqual(expected)
})

test('prints all possible attribute selectors', () => {
	const actual = format(`
		[title="test"],
		[title|="test"],
		[title^="test"],
		[title*="test"],
		[title$="test"],
		[title~="test"] {}
	`)
	const expected = `[title="test"],
[title|="test"],
[title^="test"],
[title*="test"],
[title$="test"],
[title~="test"] {}`
	expect(actual).toEqual(expected)
})

test('forces attribute selectors to have quoted values', () => {
	const actual = format(`
		[title=foo],
		[title="bar"],
		[title='baz'] {}
	`)
	const expected = `[title="foo"],
[title="bar"],
[title="baz"] {}`
	expect(actual).toEqual(expected)
})

test('lowercases attribute selector names', () => {
	const actual = format(`[HREF] {}`)
	const expected = `[href] {}`
	expect(actual).toEqual(expected)
})

test('lowercases attribute selector name but keeps the value as-is', () => {
	const actual = format(`[HREF=Some-Value] {}`)
	const expected = `[href="Some-Value"] {}`
	expect(actual).toEqual(expected)
})

test('adds a space before attribute selector flags', () => {
	const actual = format(`
		[title="foo" i],
		[title="baz"i],
		[title=foo S] {}
	`)
	const expected = `[title="foo" i],
[title="baz" i],
[title="foo" s] {}`
	expect(actual).toEqual(expected)
})

test('formats :lang correctly', () => {
	const actual = format(`:lang("nl","de", en-US),li:nth-child() {}`)
	const expected = `:lang("nl", "de", "en-US"),
li:nth-child() {}`
	expect(actual).toEqual(expected)
})

test(`formats ::highlight and ::highlight(Name) correctly`, () => {
	const actual = format(`::highlight,::highlight(Name),::highlight(my-thing) {}`)
	const expected = `::highlight,
::highlight(Name),
::highlight(my-thing) {}`
	expect(actual).toEqual(expected)
})

test('formats keyframes selectors (50%) correctly', () => {
	const actual = format(
		`@keyframes Toastify__bounceInUp { 0% {animation-timing-function: cubic-bezier(.215, .61, .355, 1);} 50% {} 80%,to {} }`,
	)
	const expected = `@keyframes Toastify__bounceInUp {
	0% {
		animation-timing-function: cubic-bezier(.215, .61, .355, 1);
	}

	50% {}

	80%,
	to {}
}`
	expect(actual).toBe(expected)
})

test('formats unknown pseudos correctly', () => {
	const actual = format(`
		::foo-bar,
		:unkown-thing(),
		:unnowkn(kjsa.asddk,asd) {}
	`)
	const expected = `::foo-bar,
:unkown-thing(),
:unnowkn(kjsa.asddk, asd) {}`
	expect(actual).toEqual(expected)
})

test('handles syntax errors', () => {
	const actual = format(`
		test,
		@test {}
	`)
	const expected = `test, @test {}`
	expect(actual).toEqual(expected)
})

test('keeps invalid selectors as written instead of dropping them', () => {
	expect(format('a:1,   b {}')).toEqual('a:1, b {}')
	expect(format('a:hover, b:1 { color: red }')).toEqual('a:hover, b:1 {\n\tcolor: red;\n}')
	expect(format('@media x { a:1 { color: red } }')).toEqual(
		'@media x {\n\ta:1 {\n\t\tcolor: red;\n\t}\n}',
	)
	expect(format('a:1,   b {}', { minify: true })).toEqual('a:1,b{}')
	expect(format('a:is(b:1) {}')).toEqual('a:is(b:1) {}')
	expect(format('a:not(b:1, c) {}')).toEqual('a:not(b:1, c) {}')
})

test.each([
	[`ns|div {}`, `ns|div {}`],
	[`NS|div {}`, `ns|div {}`],
	[`*|div {}`, `*|div {}`],
	[`|div {}`, `|div {}`],
	[`ns|* {}`, `ns|* {}`],
	[`*|* {}`, `*|* {}`],
	[`|* {}`, `|* {}`],
	[`ns|div, ns|span {}`, `ns|div,\nns|span {}`],
])('formats namespace selectors: %s', (css, expected) => {
	const actual = format(css)
	expect(actual).toEqual(expected)
})

test('whitespace before a comma does not leave a trailing combinator', () => {
	const actual = format('a > b , c {}')
	const expected = 'a > b,\nc {}'
	expect(actual).toEqual(expected)
})

test('formats :lang() with multiple identifiers', () => {
	const actual = format(`:lang(en,nl),a:lang(en-US , nl){}`)
	const expected = `:lang("en", "nl"),
a:lang("en-US", "nl") {}`
	expect(actual).toEqual(expected)
})

test('formats single-argument :lang()', () => {
	expect(format(`:lang(en){}`)).toEqual(`:lang("en") {}`)
})

test('formats unknown pseudo with a single identifier argument', () => {
	expect(format(`:unknown(foo.bar){}`)).toEqual(`:unknown(foo.bar) {}`)
})

test('minifies :lang() with multiple arguments', () => {
	expect(minify(`:lang(en, nl) { color: red }`)).toEqual(`:lang("en","nl"){color:red}`)
})

test('minifies unknown pseudo with multiple arguments', () => {
	expect(minify(`:unknown(a.b, c) {}`)).toEqual(`:unknown(a.b,c){}`)
})
