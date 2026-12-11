import { test, expect, describe } from 'vitest'
import { parse_declaration, parse_value } from '@projectwallace/css-parser'
import { format_declaration, format_value } from './value.ts'

describe('format_declaration', () => {
	test('basic property and value', () => {
		const node = parse_declaration('color: red')
		expect(format_declaration(node)).toBe('color: red')
	})

	test('minified removes space after colon', () => {
		const node = parse_declaration('color: red')
		expect(format_declaration(node, { minify: true })).toBe('color:red')
	})

	test('uppercased property is lowercased', () => {
		const node = parse_declaration('COLOR: red')
		expect(format_declaration(node)).toBe('color: red')
	})

	test('custom property preserves casing', () => {
		const node = parse_declaration('--myVar: 1')
		expect(format_declaration(node)).toBe('--myVar: 1')
	})

	test('!important', () => {
		const node = parse_declaration('color: red !IMPORTANT')
		expect(format_declaration(node)).toBe('color: red !important')
	})

	test('!important minified', () => {
		const node = parse_declaration('color: red !important')
		expect(format_declaration(node, { minify: true })).toBe('color:red!important')
	})
})

describe('format_value', () => {
	test('null returns empty string', () => {
		// oxlint-disable-next-line unicorn/no-null
		expect(format_value(null)).toBe('')
	})

	test('simple keyword', () => {
		const value = parse_value('red')
		expect(format_value(value)).toBe('red')
	})

	test('calc with + always keeps spaces', () => {
		const value = parse_value('calc(1px + 2px)')
		expect(format_value(value)).toBe('calc(1px + 2px)')
		expect(format_value(value, { minify: true })).toBe('calc(1px + 2px)')
	})

	test('calc with * uses optional space', () => {
		const value = parse_value('calc(1px * 2)')
		expect(format_value(value)).toBe('calc(1px * 2)')
		expect(format_value(value, { minify: true })).toBe('calc(1px*2)')
	})

	test.each([
		['+2px', '+2px'],
		['-2px', '-2px'],
		['-.5EM', '-0.5em'],
		['calc(1px +2px)', 'calc(1px +2px)'],
		['calc(1px -2px)', 'calc(1px -2px)'],
		['calc(1px - -2px)', 'calc(1px - -2px)'],
	])('keeps the sign of dimension %s', (input, expected) => {
		expect(format_value(parse_value(input))).toBe(expected)
	})
})
