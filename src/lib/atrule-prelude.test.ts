import { test, expect, describe } from 'vitest'
import { parse, type Atrule } from '@projectwallace/css-parser'
import { format_atrule_prelude, print_atrule_prelude } from './atrule-prelude.ts'

describe('format_atrule_prelude', () => {
	test('formats as an @media prelude by default', () => {
		expect(format_atrule_prelude('(min-height:.001px)')).toBe('(min-height: 0.001px)')
		expect(format_atrule_prelude('screen,print')).toBe('screen, print')
		expect(format_atrule_prelude('screen  and  print')).toBe('screen and print')
	})

	test('adds space around comparison operators', () => {
		expect(format_atrule_prelude('(width>0)')).toBe('(width > 0)')
		expect(format_atrule_prelude('(width>=300px)')).toBe('(width >= 300px)')
	})

	test('removes optional whitespace when minified', () => {
		expect(format_atrule_prelude('(width >= 300px)', { minify: true })).toBe('(width>=300px)')
		expect(format_atrule_prelude('(width > 0) and (height > 0)', { minify: true })).toBe(
			'(width>0) and (height>0)',
		)
	})

	test('adds space between ) and a following keyword', () => {
		expect(format_atrule_prelude('(width > 0)and (height > 0)')).toBe(
			'(width > 0) and (height > 0)',
		)
		expect(format_atrule_prelude('(width > 0)or (height > 0)')).toBe('(width > 0) or (height > 0)')
	})

	test('calc() in a feature value', () => {
		expect(format_atrule_prelude('(min-width:calc(1px + 2px))')).toBe(
			'(min-width: calc(1px + 2px))',
		)
		expect(format_atrule_prelude('(min-width:calc(1px*2))')).toBe('(min-width: calc(1px * 2))')
		expect(format_atrule_prelude('(min-width:calc(1px*2))', { minify: true })).toBe(
			'(min-width:calc(1px*2))',
		)
	})

	test('uses the grammar of the at-rule given as `name`', () => {
		expect(format_atrule_prelude('selector(:hover)', { name: 'supports' })).toBe('selector(:hover)')
		expect(
			format_atrule_prelude('url(a.css) LAYER(a.b) SUPPORTS(display:grid)', { name: 'import' }),
		).toBe('url(a.css) layer(a.b) supports(display: grid)')
		expect(format_atrule_prelude('(.a)to (.b)', { name: 'scope' })).toBe('(.a) to (.b)')
		expect(format_atrule_prelude('a,b', { name: 'layer', minify: true })).toBe('a,b')
	})

	test('normalizes whitespace and commas in a prelude the parser leaves raw', () => {
		expect(format_atrule_prelude(':first ,  :left', { name: 'page' })).toBe(':first, :left')
		expect(format_atrule_prelude(':first ,  :left', { name: 'page', minify: true })).toBe(
			':first,:left',
		)
		expect(format_atrule_prelude('foo   bar ,baz', { name: 'unknown' })).toBe('foo bar, baz')
		expect(
			format_atrule_prelude('url(http://x.com/a,b)  ,  domain( "a,b.com" )', { name: 'document' }),
		).toBe('url(http://x.com/a,b), domain( "a,b.com" )')
	})

	test('returns an empty string for an empty prelude', () => {
		expect(format_atrule_prelude('')).toBe('')
	})

	test('keeps the parentheses of nested conditions', () => {
		expect(format_atrule_prelude('not ((a:1) or (b:2))')).toBe('not ((a: 1) or (b: 2))')
		expect(format_atrule_prelude('not ((a:1) or (b:2))', { minify: true })).toBe(
			'not ((a:1) or (b:2))',
		)
	})

	test('ignores surrounding whitespace', () => {
		expect(format_atrule_prelude('  (width>0)  ')).toBe('(width > 0)')
	})

	test('keeps functions and input that does not fit the grammar instead of dropping any of it', () => {
		expect(format_atrule_prelude('(width > 0)and(height > 0)')).toBe('(width > 0) and(height > 0)')
		expect(format_atrule_prelude('not(color)')).toBe('not(color)')
		expect(format_atrule_prelude('LAYER(default)')).toBe('LAYER(default)')
		expect(format_atrule_prelude('screen; a { color: red }')).toBe('screen; a { color: red }')
	})
})

describe('print_atrule_prelude', () => {
	function print(css: string, minify = false): string {
		return print_atrule_prelude(parse(css).first_child as Atrule, minify)
	}

	test('returns an empty string without a prelude', () => {
		expect(print('@font-face {}')).toBe('')
	})

	describe('@media', () => {
		test.each([
			['(min-width:768px)and (max-width:1024px)', '(min-width: 768px) and (max-width: 1024px)'],
			['screen,print', 'screen, print'],
			['only   screen', 'only screen'],
			['not (color)', 'not (color)'],
			['(hover)', '(hover)'],
			['(MIN-WIDTH:100px)', '(min-width: 100px)'],
			['(--Foo:1)', '(--Foo: 1)'],
			['(min-height:.001px)', '(min-height: 0.001px)'],
			['(width>=300px)', '(width >= 300px)'],
			['(200px<width<1000px)', '(200px < width < 1000px)'],
			['(min-width:calc(1px + 2px * 3))', '(min-width: calc(1px + 2px * 3))'],
			['(a:1) and foo(bar)', '(a: 1) and foo(bar)'],
		])('format %s', (prelude, expected) => {
			expect(print(`@media ${prelude}{}`)).toBe(expected)
		})

		test.each([
			['(min-width: 768px) and (max-width: 1024px)', '(min-width:768px) and (max-width:1024px)'],
			['screen , print', 'screen,print'],
			['(width >= 300px)', '(width>=300px)'],
			['(200px < width < 1000px)', '(200px<width<1000px)'],
			['screen or print', 'screen or print'],
		])('minify %s', (prelude, expected) => {
			expect(print(`@media ${prelude}{}`, true)).toBe(expected)
		})

		test('keeps `and(` after a feature as a function', () => {
			expect(print('@media (min-width:768px)and(max-width:1024px){}')).toBe(
				'(min-width: 768px) and(max-width:1024px)',
			)
		})

		test.each([
			'not(color)',
			'LAYER(default)',
			'layer(foo)',
			'media(color)',
			'screen and not(color)',
			'screen, foo(bar)',
		])('keeps %s as-is: functions are not formatted', (prelude) => {
			expect(print(`@media ${prelude}{}`)).toBe(prelude)
		})

		test.each([
			['((min-width:100px) and (max-width:200px))', '((min-width: 100px) and (max-width: 200px))'],
			['not ((a:1) or (b:2))', 'not ((a: 1) or (b: 2))'],
			['(a:1) and ((b:2) or (c:3))', '(a: 1) and ((b: 2) or (c: 3))'],
			['(((a:1) and (b:2)) or (c:3))', '(((a: 1) and (b: 2)) or (c: 3))'],
			['(not (a:1))', '(not (a: 1))'],
			['((width>1px) and (height<2px))', '((width > 1px) and (height < 2px))'],
			// whitespace before the closing parenthesis is not modelled, so this is kept as written
			['((a:1) and (b:2) )', '((a:1) and (b:2) )'],
		])('formats nested condition in %s', (prelude, expected) => {
			expect(print(`@media ${prelude}{}`)).toBe(expected)
			expect(print(`@container ${prelude}{}`)).toBe(expected)
		})

		test('drops comments', () => {
			expect(print('@media all /*0*/ (/*1*/foo/*2*/:/*3*/1/*4*/) {}')).toBe('all (foo: 1)')
		})
	})

	describe('@container', () => {
		test('named container with range and style()', () => {
			expect(print('@container sidebar (width>400px) and STYLE(--x:1){}')).toBe(
				'sidebar (width > 400px) and style(--x: 1)',
			)
		})

		test('nested style() group', () => {
			expect(print('@container style((--a:1) and (--b:2)){}')).toBe('style((--a: 1) and (--b: 2))')
		})

		test('minify', () => {
			expect(print('@container sidebar (min-width: 400px) and (width > 100px){}', true)).toBe(
				'sidebar (min-width:400px) and (width>100px)',
			)
		})
	})

	describe('@supports', () => {
		test.each([
			['not (display:grid)', 'not (display: grid)'],
			['((a:1) and (b:2))', '((a: 1) and (b: 2))'],
			['(((a:1) and (b:2)) or (c:3))', '(((a: 1) and (b: 2)) or (c: 3))'],
			['(BACKGROUND:linear-gradient(red,blue))', '(background: linear-gradient(red, blue))'],
			['selector([popover]:open)', 'selector([popover]:open)'],
			['SELECTOR(:hover) and (display:grid)', 'selector(:hover) and (display: grid)'],
		])('format %s', (prelude, expected) => {
			expect(print(`@supports ${prelude}{}`)).toBe(expected)
		})

		test('minify', () => {
			expect(print('@supports ((display: grid) and (display: flex)){}', true)).toBe(
				'((display:grid) and (display:flex))',
			)
		})
	})

	describe('@layer', () => {
		test.each([
			['a,b', 'a, b'],
			['base.normalize', 'base.normalize'],
			['a.b , c.d.e', 'a.b, c.d.e'],
		])('format %s', (prelude, expected) => {
			expect(print(`@layer ${prelude};`)).toBe(expected)
		})

		test('minify', () => {
			expect(print('@layer a, b;', true)).toBe('a,b')
		})
	})

	describe('@scope', () => {
		test.each([
			['(.a) to (.b)', '(.a) to (.b)'],
			['(  .a>.b ) to (.c  ,.d)', '(.a > .b) to (.c, .d)'],
			['(.A:HOVER,.b+.c)', '(.A:hover, .b + .c)'],
			['to (  .b )', 'to (.b)'],
			['( )', '()'],
		])('format %s', (prelude, expected) => {
			expect(print(`@scope ${prelude}{}`)).toBe(expected)
		})

		test('minify', () => {
			expect(print('@scope (  .a > .b ) to (.c  ,  .d) {}', true)).toBe('(.a>.b) to (.c,.d)')
		})

		test('keeps invalid selectors as written instead of dropping them', () => {
			expect(print('@scope (a:1) {}')).toBe('(a:1)')
			expect(print('@scope (.a) to (.b:1) {}')).toBe('(.a) to (.b:1)')
		})
	})

	describe('@import', () => {
		test.each([
			[
				'url("a.css") layer(base) supports(display:grid) screen',
				'url("a.css") layer(base) supports(display: grid) screen',
			],
			[
				'url(a.css) LAYER(a.b) SUPPORTS(display:grid) screen',
				'url(a.css) layer(a.b) supports(display: grid) screen',
			],
			['url(a.css) layer supports(display:grid)', 'url(a.css) layer supports(display: grid)'],
			['url(http://x.com/a.css) screen', 'url(http://x.com/a.css) screen'],
			['"http://x.com/a,b:c.css" screen', '"http://x.com/a,b:c.css" screen'],
			['"a.css" supports(not (display:grid))', '"a.css" supports(not (display: grid))'],
			[
				'"a.css" supports(selector(:hover) and (display:grid))',
				'"a.css" supports(selector(:hover) and (display: grid))',
			],
		])('format %s', (prelude, expected) => {
			expect(print(`@import ${prelude};`)).toBe(expected)
		})

		test('minify', () => {
			expect(print('@import url("a.css") layer(base) supports(display: grid) screen;', true)).toBe(
				'url("a.css") layer(base) supports(display:grid) screen',
			)
		})
	})

	describe('@namespace', () => {
		test.each([
			['svg   URL(http://www.w3.org/2000/svg) ', 'svg url(http://www.w3.org/2000/svg)'],
			['svg "http://www.w3.org/2000/svg"', 'svg "http://www.w3.org/2000/svg"'],
			['url(http://x.com/a,b)', 'url(http://x.com/a,b)'],
		])('format %s', (prelude, expected) => {
			expect(print(`@namespace ${prelude};`)).toBe(expected)
		})
	})

	describe('opaque preludes', () => {
		test.each([
			['@page   :first ,  :left  {}', ':first, :left'],
			['@page :first {}', ':first'],
			[
				'@document url(http://x.com/a,b)  ,  domain( "a,b.com" ) {}',
				'url(http://x.com/a,b), domain( "a,b.com" )',
			],
			['@custom-selector :--heading h1 , h2 ,h3;', ':--heading h1, h2, h3'],
			[
				'@function --f(--a <length>,--b <number>:1) returns <length> {}',
				'--f(--a <length>, --b <number>:1) returns <length>',
			],
			['@font-feature-values Font One{}', 'Font One'],
			['@unknown-custom   foo   bar{}', 'foo bar'],
		])('format %s', (css, expected) => {
			expect(print(css)).toBe(expected)
		})

		test('minify removes the space after commas', () => {
			expect(print('@custom-selector :--heading h1 , h2 ,h3;', true)).toBe(':--heading h1,h2,h3')
			expect(print('@document url(http://x.com/a,b)  ,  domain( "a,b.com" ) {}', true)).toBe(
				'url(http://x.com/a,b),domain( "a,b.com" )',
			)
		})
	})
})
