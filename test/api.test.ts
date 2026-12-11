import { test, expect } from 'vitest'
import * as api from '../src/lib/index.ts'
import { format, minify } from '../src/lib/index.ts'

test('empty input', () => {
	const actual = format(``)
	const expected = ``
	expect(actual).toEqual(expected)
})

test('handles invalid input', () => {
	const actual = format(`;`)
	const expected = ``
	expect(actual).toEqual(expected)
})

test('Vadim Makeevs example works', () => {
	const actual = format(`
	@layer what {
		@container (width > 0) {
			ul:has(:nth-child(1 of li)) {
				@media (height > 0) {
					&:hover {
						--is: this;
					}
				}
			}
		}
	}
	`)
	const expected = `@layer what {
	@container (width > 0) {
		ul:has(:nth-child(1 of li)) {
			@media (height > 0) {
				&:hover {
					--is: this;
				}
			}
		}
	}
}`
	expect(actual).toEqual(expected)
})

test('format minified Vadims example', () => {
	const actual = format(
		`@layer what{@container (width>0){@media (min-height:.001px){ul:has(:nth-child(1 of li)):hover{--is:this}}}}`,
	)

	const expected = `@layer what {
	@container (width > 0) {
		@media (min-height: 0.001px) {
			ul:has(:nth-child(1 of li)):hover {
				--is: this;
			}
		}
	}
}`
	expect(actual).toEqual(expected)
})

test('minify keeps already-minified CSS unchanged', () => {
	const input = `@layer what{@container (width>0){@media (min-height:0.001px){ul:has(:nth-child(1 of li)):hover{--is:this}}}}`
	const actual = minify(input)
	expect(actual).toEqual(input)
})

test('exports the public API', () => {
	expect(Object.keys(api).sort()).toEqual([
		'format',
		'format_atrule_prelude',
		'format_declaration',
		'format_selector',
		'format_selector_list',
		'format_value',
		'minify',
		'unquote',
	])
})
