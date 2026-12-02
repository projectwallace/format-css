import { test, expect } from 'vitest'
import { format, minify } from '../src/lib/index.ts'

test('Declarations end with a semicolon (;)', () => {
	const actual = format(`
		@font-face {
			src: url('test');
			font-family: Test
		}

		css {
			property1: value1;
			property2: value2;

			& .nested {
				property1: value3;
				property2: value4
			}
		}

		@media (min-width: 1000px) {
			@layer test {
				css {
					property1: value5
				}
			}
		}
	`)
	const expected = `@font-face {
	src: url('test');
	font-family: Test;
}

css {
	property1: value1;
	property2: value2;

	& .nested {
		property1: value3;
		property2: value4;
	}
}

@media (min-width: 1000px) {
	@layer test {
		css {
			property1: value5;
		}
	}
}`

	expect(actual).toEqual(expected)
})

test('lowercases properties', () => {
	const actual = format(`a { COLOR: green }`)
	const expected = `a {
	color: green;
}`
	expect(actual).toEqual(expected)
})

test('does not lowercase custom properties', () => {
	const actual = format(`a {
		--myVar: 1;
	}`)
	const expected = `a {
	--myVar: 1;
}`
	expect(actual).toEqual(expected)
})

test('!important is added', () => {
	const actual = format(`a { color: green !important}`)
	const expected = `a {
	color: green !important;
}`
	expect(actual).toEqual(expected)
})

test('!important is lowercase', () => {
	const actual = format(`a { color: green !IMPORTANT }`)
	const expected = `a {
	color: green !important;
}`
	expect(actual).toEqual(expected)
})

test('browserhack !ie is printed', () => {
	const actual = format(`a { color: green !ie}`)
	const expected = `a {
	color: green !ie;
}`
	expect(actual).toEqual(expected)
})

test('browserhack !IE is lowercased', () => {
	const actual = format(`a { color: green !IE}`)
	const expected = `a {
	color: green !ie;
}`
	expect(actual).toEqual(expected)
})

test('keeps the = operator in legacy alpha() filter', () => {
	const actual = format(`a { filter: alpha(opacity=80); }`)
	const expected = `a {
	filter: alpha(opacity=80);
}`
	expect(actual).toEqual(expected)
})

test('keeps the = operator in legacy alpha() filter when minifying', () => {
	expect(minify(`a { filter: alpha(opacity=80); }`)).toEqual(`a{filter:alpha(opacity=80)}`)
})
