import { test, expect, describe } from 'vitest'
import { unquote } from './utils.ts'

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
