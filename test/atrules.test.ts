import { test, expect } from 'vitest'
import { format, minify } from '../src/lib/index.ts'

test('AtRules start on a new line', () => {
	const actual = format(`
		@media (min-width: 1000px) {
			selector { property: value; }
		}
		@layer test {
			selector { property: value; }
		}
	`)
	const expected = `@media (min-width: 1000px) {
	selector {
		property: value;
	}
}

@layer test {
	selector {
		property: value;
	}
}`

	expect(actual).toEqual(expected)
})

test('Atrule blocks are surrounded by {} with correct spacing and indentation', () => {
	const actual = format(`
		@media (min-width:1000px){selector{property:value1}}

		@media (min-width:1000px)
		{
			selector
			{
				property:value2
			}
}`)
	const expected = `@media (min-width: 1000px) {
	selector {
		property: value1;
	}
}

@media (min-width: 1000px) {
	selector {
		property: value2;
	}
}`

	expect(actual).toEqual(expected)
})

test('adds whitespace between prelude and {', () => {
	const actual = format(`@media all{}`)
	const expected = `@media all {}`
	expect(actual).toEqual(expected)
})

test('collapses whitespaces in prelude', () => {
	const actual = format(`@media all   and   (min-width: 1000px) {}`)
	const expected = `@media all and (min-width: 1000px) {}`
	expect(actual).toEqual(expected)
})

test('removes newlines in prelude', () => {
	const actual = format(`@media
		all,
		screen,
		print,
		(min-width: 1000px) {}`)
	const expected = `@media all, screen, print, (min-width: 1000px) {}`
	expect(actual).toEqual(expected)
})

test('adds whitespace to @media (min-width:1000px)', () => {
	const actual = format(`@media (min-width:1000px) {}`)
	const expected = `@media (min-width: 1000px) {}`
	expect(actual).toEqual(expected)
})

test('removes excess whitespace around min-width : 1000px', () => {
	const actual = format(`@media (min-width : 1000px) {}`)
	const expected = `@media (min-width: 1000px) {}`
	expect(actual).toEqual(expected)
})

test('formats @layer with excess whitespace', () => {
	const actual = format(`@layer    test;`)
	const expected = `@layer test;`
	expect(actual).toEqual(expected)
})

test('adds whitespace to @layer tbody,thead', () => {
	const actual = format(`@layer tbody,thead;`)
	const expected = `@layer tbody, thead;`
	expect(actual).toEqual(expected)
})

test('adds whitespace to @supports (display:grid)', () => {
	const actual = format(`@supports (display:grid){}`)
	const expected = `@supports (display: grid) {}`
	expect(actual).toEqual(expected)
})

test('@media prelude formatting', () => {
	const fixtures = [
		[`@media all and (transform-3d) {}`, `@media all and (transform-3d) {}`],
		[
			`@media only screen and (min-width: 1024px)and (max-width: 1439px), only screen and (min-width: 768px)and (max-width: 1023px) {}`,
			`@media only screen and (min-width: 1024px) and (max-width: 1439px), only screen and (min-width: 768px) and (max-width: 1023px) {}`,
		],
		[
			`@media (min-width: 1024px)or (max-width: 1439px) {}`,
			`@media (min-width: 1024px) or (max-width: 1439px) {}`,
		],
		[`@media (width>=44rem)or (width<=33rem) {}`, `@media (width >= 44rem) or (width <= 33rem) {}`],
		[
			`@media all and (transform-3d), (-webkit-transform-3d) {}`,
			`@media all and (transform-3d), (-webkit-transform-3d) {}`,
		],
		[`@media screen or print {}`, `@media screen or print {}`],
		[`@media (update: slow) or (hover: none) {}`, `@media (update: slow) or (hover: none) {}`],
		[`@media (update: slow)or (hover: none) {}`, `@media (update: slow) or (hover: none) {}`],
		[
			`@media all and (-moz-images-in-menus:0) and (min-resolution:.001dpcm) {}`,
			`@media all and (-moz-images-in-menus: 0) and (min-resolution: 0.001dpcm) {}`,
		],
		[
			`@media all and (-webkit-min-device-pixel-ratio: 10000),not all and (-webkit-min-device-pixel-ratio: 0) {}`,
			`@media all and (-webkit-min-device-pixel-ratio: 10000), not all and (-webkit-min-device-pixel-ratio: 0) {}`,
		],
	]

	for (const [css, expected] of fixtures) {
		const actual = format(css)
		expect(actual).toEqual(expected)
	}
})

test('lowercases functions inside atrule preludes', () => {
	const actual = format(`
@import URL("style.css") LAYER(test) SUPPORTS(display:grid);
@supports SELECTOR([popover]:open) {}
`)
	const expected = `@import url("style.css") layer(test) supports(display: grid);

@supports selector([popover]:open) {}`
	expect(actual).toEqual(expected)
})

test('formats @scope', () => {
	const actual = format(`
		@scope (.light-scheme) {}
		@scope (.media-object) to (.content > *) {}
`)
	const expected = `@scope (.light-scheme) {}

@scope (.media-object) to (.content > *) {}`
	expect(actual).toEqual(expected)
})

test('calc() inside @media', () => {
	const actual = format(`
		@media (min-width: calc(1px*1)) {}
		@media (min-width: calc(2px* 2)) {}
		@media (min-width: calc(3px *3)) {}
		@media (min-width: calc(4px * 4)) {}
		@media (min-width: calc(5px  *  5)) {}
	`)
	const expected = `@media (min-width: calc(1px * 1)) {}

@media (min-width: calc(2px * 2)) {}

@media (min-width: calc(3px * 3)) {}

@media (min-width: calc(4px * 4)) {}

@media (min-width: calc(5px * 5)) {}`
	expect(actual).toEqual(expected)
})

test('minify: calc(*) inside @media', () => {
	const actual = minify(`@media (min-width: calc(1px*1)) {}`)
	const expected = `@media (min-width:calc(1px*1)){}`
	expect(actual).toEqual(expected)
})

test('minify: calc(+) inside @media', () => {
	const actual = minify(`@media (min-width: calc(1px + 1em)) {}`)
	const expected = `@media (min-width:calc(1px + 1em)){}`
	expect(actual).toEqual(expected)
})

test('minify: calc(-) inside @media', () => {
	const actual = minify(`@media (min-width: calc(1em - 1px)) {}`)
	const expected = `@media (min-width:calc(1em - 1px)){}`
	expect(actual).toEqual(expected)
})

test('@import prelude formatting', () => {
	const fixtures = [
		['@import url("fineprint.css") print;', '@import url("fineprint.css") print;'],
		['@import url("style.css") layer;', '@import url("style.css") layer;'],
		[
			'@import url("style.css") layer(test.first) supports(display:grid);',
			'@import url("style.css") layer(test.first) supports(display: grid);',
		],
	]

	for (const [css, expected] of fixtures) {
		const actual = format(css)
		expect(actual).toEqual(expected)
	}
})

test('@supports prelude formatting', () => {
	const fixtures = [
		[`@supports (display:grid){}`, `@supports (display: grid) {}`],
		[`@supports (-webkit-appearance: none) {}`, `@supports (-webkit-appearance: none) {}`],
		['@supports selector([popover]:open) {}', '@supports selector([popover]:open) {}'],
	]

	for (const [css, expected] of fixtures) {
		const actual = format(css)
		expect(actual).toEqual(expected)
	}
})

test('@layer prelude formatting', () => {
	const fixtures = [
		[`@layer    test;`, `@layer test;`],
		[`@layer tbody,thead;`, `@layer tbody, thead;`],
	]

	for (const [css, expected] of fixtures) {
		const actual = format(css)
		expect(actual).toEqual(expected)
	}
})

test('minify: @layer prelude formatting', () => {
	const fixtures = [
		[`@layer    test;`, `@layer test;`],
		[`@layer tbody,thead;`, `@layer tbody,thead;`],
	]

	for (const [css, expected] of fixtures) {
		const actual = minify(css)
		expect(actual).toEqual(expected)
	}
})

test('single empty line after a rule, before atrule', () => {
	const actual = format(`
		rule1 { property: value }
		@media (min-width: 1000px) {
			rule2 { property: value }
		}
	`)
	const expected = `rule1 {
	property: value;
}

@media (min-width: 1000px) {
	rule2 {
		property: value;
	}
}`
	expect(actual).toEqual(expected)
})

test('single empty line in between atrules', () => {
	const actual = format(`
		@layer test1;
		@media (min-width: 1000px) {
			rule2 { property: value }
		}
	`)
	const expected = `@layer test1;

@media (min-width: 1000px) {
	rule2 {
		property: value;
	}
}`
	expect(actual).toEqual(expected)
})

test('newline between last declaration and nested atrule', () => {
	const actual = format(`
		test {
			property1: value1;
			@media all {
				property2: value2;
			}
		}
	`)
	const expected = `test {
	property1: value1;

	@media all {
		property2: value2;
	}
}`
	expect(actual).toEqual(expected)
})

test('lowercases the atrule name', () => {
	const actual = format(`@LAYER test {}`)
	const expected = `@layer test {}`
	expect(actual).toEqual(expected)
})

test('does not lowercase the atrule value', () => {
	const actual = format('@keyframes TEST {}')
	const expected = '@keyframes TEST {}'
	expect(actual).toEqual(expected)
})

test('Atrules w/o Block are terminated with a semicolon', () => {
	const actual = format(`
		@layer test;
		@import url('test');
	`)
	const expected = `@layer test;

@import url('test');`
	expect(actual).toEqual(expected)
})

test('Empty atrule braces are placed on the same line', () => {
	const actual = format(`@media all {

	}

	@supports (display: grid) {}`)
	const expected = `@media all {}

@supports (display: grid) {}`
	expect(actual).toEqual(expected)
})

test('new-fangled comparators (width > 1000px)', () => {
	const actual = format(`
		@container (width>1000px) {}
		@media (width>1000px) {}
		@media (width<=1000px) {}
		@media (200px<width<1000px) {}
	`)
	const expected = `@container (width > 1000px) {}

@media (width > 1000px) {}

@media (width <= 1000px) {}

@media (200px < width < 1000px) {}`
	expect(actual).toEqual(expected)
})

test('minify: new-fangled comparators (width > 1000px)', () => {
	const actual = minify(`@container (width>1000px) {}`)
	const expected = `@container (width>1000px){}`
	expect(actual).toEqual(expected)
})

test('lowercases the media/container feature name', () => {
	const actual = format(`@media (MIN-WIDTH: 100px) {}`)
	const expected = `@media (min-width: 100px) {}`
	expect(actual).toEqual(expected)
})

test('preserves casing of a custom-property media feature name', () => {
	const actual = format(`@media (--Foo: 1) {}`)
	const expected = `@media (--Foo: 1) {}`
	expect(actual).toEqual(expected)
})

test('minify: keeps necessary whitespace between keywords', () => {
	const actual = minify(`@media screen or print {}`)
	const expected = `@media screen or print{}`
	expect(actual).toEqual(expected)
})

test('minify: keeps necessary whitespace in @media all and screen', () => {
	const actual = minify(`@media all and screen {}`)
	const expected = `@media all and screen{}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "and" keyword and following media feature', () => {
	const actual = minify(`@media screen and (min-width: 100px) {}`)
	const expected = `@media screen and (min-width:100px){}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "and" keywords with adjacent media features', () => {
	const actual = minify(`@media (min-width: 100px) and (max-width: 200px) {}`)
	const expected = `@media (min-width:100px) and (max-width:200px){}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "not" keyword and media feature', () => {
	const actual = minify(`@media not (color) {}`)
	const expected = `@media not (color){}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "not" keyword and media type', () => {
	const actual = minify(`@media not screen {}`)
	const expected = `@media not screen{}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "only" keyword and media type', () => {
	const actual = minify(`@media only screen {}`)
	const expected = `@media only screen{}`
	expect(actual).toEqual(expected)
})

test('minify: keeps whitespace between "or" keyword and media feature', () => {
	const actual = minify(`@media (min-width: 100px) or (max-width: 200px) {}`)
	const expected = `@media (min-width:100px) or (max-width:200px){}`
	expect(actual).toEqual(expected)
})

test('lowercases @container style() function name', () => {
	const actual = format(`@container STYLE(--foo: bar) { a { color: red; } }`)
	const expected = `@container style(--foo: bar) {
	a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('preserves function calls inside @container style() condition values', () => {
	const actual = format(`@container style(--foo: env(safe-area-inset-top)) {}`)
	const expected = `@container style(--foo: env(safe-area-inset-top)) {}`
	expect(actual).toEqual(expected)
})

test('does not corrupt a nested @container style() boolean group', () => {
	const actual = format(`@container style((--a: 1) and (--b: 2)) {}`)
	const expected = `@container style((--a: 1) and (--b: 2)) {}`
	expect(actual).toEqual(expected)
})

test('formats multiple style() conditions joined by and/or', () => {
	const actual = format(`@container  name   style(--theme:dark)  and style(--size:large) {}`)
	const expected = `@container name style(--theme: dark) and style(--size: large) {}`
	expect(actual).toEqual(expected)
})

test('preserves function calls inside media feature values', () => {
	const actual = format(`@media (MIN-WIDTH:env(safe-area-inset-top)) {}`)
	const expected = `@media (min-width: env(safe-area-inset-top)) {}`
	expect(actual).toEqual(expected)
})

test('preserves function calls inside @supports condition values', () => {
	const actual = format(`@supports (BACKGROUND:linear-gradient(red,blue)) {}`)
	const expected = `@supports (background: linear-gradient(red, blue)) {}`
	expect(actual).toEqual(expected)
})

test('preserves multi-operator calc() inside a media feature', () => {
	const actual = format(`@media (min-width: calc(1px + 2px * 3)) {}`)
	const expected = `@media (min-width: calc(1px + 2px * 3)) {}`
	expect(actual).toEqual(expected)
})

test('preserves dotted @layer names', () => {
	const actual = format(`@layer base.normalize { a { color: red; } }`)
	const expected = `@layer base.normalize {
	a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('preserves multiple dotted, comma-separated @layer names', () => {
	const actual = format(`@layer a.b, c.d.e;`)
	const expected = `@layer a.b, c.d.e;`
	expect(actual).toEqual(expected)
})

test('formats @import with a dotted layer() name', () => {
	const actual = format(`@import url("a.css") layer(a.b.c);`)
	const expected = `@import url("a.css") layer(a.b.c);`
	expect(actual).toEqual(expected)
})

test('does not lose the prelude of an at-rule the prelude parser does not recognize', () => {
	const actual = format(`@starting-style { a { color: red; } }`)
	const expected = `@starting-style {
	a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('does not lose an unrecognizable @page pseudo-class prelude', () => {
	const actual = format(`@page :first {}`)
	const expected = `@page :first {}`
	expect(actual).toEqual(expected)
})

test('does not corrupt a nested @supports boolean group', () => {
	const actual = format(`@supports ((display: grid) and (display: flex)) {}`)
	const expected = `@supports ((display: grid) and (display: flex)) {}`
	expect(actual).toEqual(expected)
})

test('does not duplicate the "only"/"not" media-query prefix', () => {
	const actual = format(`
		@media only screen {}
		@media not screen {}
		@media not (color) {}
		@media not all and (monochrome) {}
	`)
	const expected = `@media only screen {}

@media not screen {}

@media not (color) {}

@media not all and (monochrome) {}`
	expect(actual).toEqual(expected)
})

test('formats @supports selector() as a selector list, not a declaration', () => {
	const actual = format(`
		@supports selector([popover]:open) {}
		@supports SELECTOR(:hover) {}
		@supports selector(:hover) and (display: grid) {}
	`)
	const expected = `@supports selector([popover]:open) {}

@supports selector(:hover) {}

@supports selector(:hover) and (display: grid) {}`
	expect(actual).toEqual(expected)
})

// oxlint-disable-next-line vitest/no-disabled-tests
test.skip('preserves comments', () => {
	const actual = format(`
		@media /* comment */ all {}
		@media all /* comment */ {}
		@media (min-width: 1000px /* comment */) {}
		@media (/* comment */ min-width: 1000px) {}
		@layer /* comment */ {}
	`)
	const expected = `@media /* comment */ all {}

@media all /* comment */ {}

@media (min-width: 1000px /* comment */) {}

@media (/* comment */ min-width: 1000px) {}

@layer /* comment */ {}
`
	expect(actual).toEqual(expected)
})
