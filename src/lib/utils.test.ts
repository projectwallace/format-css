import { test, expect, describe } from 'vitest'
import { unquote, print_identifier, print_string, print_indent } from './utils.ts'

describe('unquote', () => {
	test('removes double quotes', () => {
		expect(unquote('"hello"')).toBe('hello')
	})

	test('removes single quotes', () => {
		expect(unquote("'hello'")).toBe('hello')
	})

	test('no-op when no quotes', () => {
		expect(unquote('bare')).toBe('bare')
	})

	test('removes only surrounding quotes, not inner ones', () => {
		expect(unquote('"it\'s"')).toBe("it's")
	})
})

describe('print_identifier', () => {
	test('lowercases an identifier', () => {
		expect(print_identifier('COLOR')).toBe('color')
	})

	test('lowercases a vendor-prefixed identifier', () => {
		expect(print_identifier('-WEBKIT-Foo')).toBe('-webkit-foo')
	})

	test('keeps the casing of a custom property', () => {
		expect(print_identifier('--MyVar')).toBe('--MyVar')
	})
})

describe('print_string', () => {
	test('wraps a double-quoted string in double quotes', () => {
		expect(print_string('"hello"')).toBe('"hello"')
	})

	test('converts single quotes to double quotes', () => {
		expect(print_string("'hello'")).toBe('"hello"')
	})

	test('adds quotes to an unquoted string', () => {
		expect(print_string('hello')).toBe('"hello"')
	})

	test('keeps a single quote inside double quotes', () => {
		expect(print_string('"it\'s"')).toBe('"it\'s"')
	})

	test('uses single quotes when the content contains a double quote', () => {
		const input = `'say "hi"'`
		expect(print_string(input)).toBe(input)
	})
})

describe('print_indent', () => {
	test('uses tabs by default', () => {
		expect(print_indent(2)).toBe('\t\t')
	})

	test('uses N spaces per level when tab_size is set', () => {
		expect(print_indent(1, 2)).toBe('  ')
		expect(print_indent(2, 4)).toBe(' '.repeat(8))
	})

	test('returns an empty string at depth 0', () => {
		expect(print_indent(0)).toBe('')
		expect(print_indent(0, 4)).toBe('')
	})
})
