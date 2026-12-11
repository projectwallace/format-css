import { test, expect, describe } from 'vitest'
import { parse_selector, parse_selector_list } from '@projectwallace/css-parser'
import { format_selector, format_selector_list } from './selector.ts'

describe('format_selector', () => {
	describe('type selector', () => {
		test('type selector', () => {
			const node = parse_selector('div')
			expect(format_selector(node)).toBe('div')
		})

		test('lowercases the name', () => {
			const node = parse_selector('DIV')
			expect(format_selector(node)).toBe('div')
		})

		test.each([
			['svg|a', 'svg|a'],
			['SVG|A', 'svg|a'],
			['*|a', '*|a'],
			['|a', '|a'],
			['svg|*', 'svg|*'],
		])('namespaced selector %s', (input, expected) => {
			const node = parse_selector(input)
			expect(format_selector(node)).toBe(expected)
		})
	})

	describe('class selector', () => {
		test('class selector', () => {
			const node = parse_selector('.foo')
			expect(format_selector(node)).toBe('.foo')
		})

		test('does not lowercase the name', () => {
			const node = parse_selector('.FooBar')
			expect(format_selector(node)).toBe('.FooBar')
		})
	})

	describe('combinator', () => {
		test.each(['>', '~', '+'])('"%s" gets spaces by default', (combinator) => {
			const node = parse_selector(`div${combinator}span`)
			expect(format_selector(node)).toBe(`div ${combinator} span`)
		})

		test.each(['>', '~', '+'])('"%s" removes spaces when minified', (combinator) => {
			const node = parse_selector(`div ${combinator} span`)
			expect(format_selector(node, { minify: true })).toBe(`div${combinator}span`)
		})

		test('descendant combinator (whitespace) collapses to a single space', () => {
			const node = parse_selector('div    span')
			expect(format_selector(node)).toBe('div span')
		})

		test('descendant combinator keeps a single space when minified', () => {
			const node = parse_selector('div    span')
			expect(format_selector(node, { minify: true })).toBe('div span')
		})
	})

	describe('pseudo-class', () => {
		test('pseudo-class', () => {
			const node = parse_selector('a:hover')
			expect(format_selector(node)).toBe('a:hover')
		})

		test('lowercases the name', () => {
			const node = parse_selector('a:HOVER')
			expect(format_selector(node)).toBe('a:hover')
		})
	})

	describe('pseudo-element', () => {
		test('pseudo-element', () => {
			const node = parse_selector('p::first-line')
			expect(format_selector(node)).toBe('p::first-line')
		})

		test('lowercases the name', () => {
			const node = parse_selector('p::FIRST-LINE')
			expect(format_selector(node)).toBe('p::first-line')
		})

		test.each(['before', 'after', 'first-line', 'first-letter'])(
			'legacy single-colon :%s is printed with two colons',
			(name) => {
				const node = parse_selector(`a:${name}`)
				expect(format_selector(node)).toBe(`a::${name}`)
			},
		)

		test('keeps the casing of a ::highlight() custom-ident argument', () => {
			const node = parse_selector('::HIGHLIGHT(Foo)')
			expect(format_selector(node)).toBe('::highlight(Foo)')
		})
	})
})

describe('format_selector_list', () => {
	test('selector list', () => {
		const node = parse_selector_list('div, span')
		expect(format_selector_list(node)).toBe('div, span')
	})

	test('selector list minified', () => {
		const node = parse_selector_list('div, span')
		expect(format_selector_list(node, { minify: true })).toBe('div,span')
	})
})
