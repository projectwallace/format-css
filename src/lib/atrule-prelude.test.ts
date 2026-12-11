import { test, expect, describe } from 'vitest'
import { parse, type Atrule } from '@projectwallace/css-parser'
import { format_atrule_prelude, print_atrule_prelude } from './atrule-prelude.ts'

describe('format_atrule_prelude', () => {
	test('adds space after colon', () => {
		expect(format_atrule_prelude('(min-height:.001px)')).toBe('(min-height: .001px)')
	})

	test('adds space after comma', () => {
		expect(format_atrule_prelude('screen,print')).toBe('screen, print')
	})

	test('does not add space after colon inside selector()', () => {
		expect(format_atrule_prelude('selector(:hover)')).toBe('selector(:hover)')
	})

	test('adds space around > comparison operator', () => {
		expect(format_atrule_prelude('(width>0)')).toBe('(width > 0)')
	})

	test('adds space around >= operator', () => {
		expect(format_atrule_prelude('(width>=300px)')).toBe('(width >= 300px)')
	})

	test('removes space around >= when minified', () => {
		expect(format_atrule_prelude('(width >= 300px)', { minify: true })).toBe('(width>=300px)')
	})

	test('collapses multiple spaces', () => {
		expect(format_atrule_prelude('screen  and  print')).toBe('screen and print')
	})

	test('adds space between ) and following word', () => {
		expect(format_atrule_prelude('(width > 0)and(height > 0)')).toBe('(width > 0) and (height > 0)')
	})

	test('adds space between media keyword "and" and opening parenthesis', () => {
		expect(format_atrule_prelude('(width > 0)and(height > 0)', { minify: true })).toBe(
			'(width>0) and (height>0)',
		)
	})

	test('adds space between media keyword "not" and opening parenthesis', () => {
		expect(format_atrule_prelude('not(color)')).toBe('not (color)')
		expect(format_atrule_prelude('not(color)', { minify: true })).toBe('not (color)')
	})

	test('adds space between media keyword "or" and opening parenthesis', () => {
		expect(format_atrule_prelude('(width > 0)or(height > 0)')).toBe('(width > 0) or (height > 0)')
	})

	test('lowercases function names', () => {
		expect(format_atrule_prelude('LAYER(default)')).toBe('layer(default)')
		expect(format_atrule_prelude('SUPPORTS(display: grid)')).toBe('supports(display: grid)')
	})

	test('calc with + always keeps spaces', () => {
		expect(format_atrule_prelude('calc(1px+2px)')).toBe('calc(1px + 2px)')
		expect(format_atrule_prelude('calc(1px+2px)', { minify: true })).toBe('calc(1px + 2px)')
	})

	test('calc with * uses optional space', () => {
		expect(format_atrule_prelude('calc(1px*2)')).toBe('calc(1px * 2)')
		expect(format_atrule_prelude('calc(1px*2)', { minify: true })).toBe('calc(1px*2)')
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

		test('keeps a prelude the parser cannot fully parse as-is', () => {
			expect(print('@media (min-width:768px)and(max-width:1024px){}')).toBe(
				'(min-width:768px)and(max-width:1024px)',
			)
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
