import { test, expect, describe } from 'vitest'
import { parse_selector, parse_selector_list } from '@projectwallace/css-parser'
import { format_selector, format_selector_list } from './selector.ts'

describe('format_selector', () => {
	test('type selector', () => {
		const node = parse_selector('div')
		expect(format_selector(node)).toBe('div')
	})

	test('class selector', () => {
		const node = parse_selector('.foo')
		expect(format_selector(node)).toBe('.foo')
	})

	test('combinator keeps spaces by default', () => {
		const node = parse_selector('div > span')
		expect(format_selector(node)).toBe('div > span')
	})

	test('combinator removes spaces when minified', () => {
		const node = parse_selector('div > span')
		expect(format_selector(node, { minify: true })).toBe('div>span')
	})

	test('selector list', () => {
		const node = parse_selector_list('div, span')
		expect(format_selector_list(node)).toBe('div, span')
	})

	test('selector list minified', () => {
		const node = parse_selector_list('div, span')
		expect(format_selector_list(node, { minify: true })).toBe('div,span')
	})

	test('pseudo-class', () => {
		const node = parse_selector('a:hover')
		expect(format_selector(node)).toBe('a:hover')
	})
})
