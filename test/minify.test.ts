import { test, expect } from 'vitest'
import { minify } from '../src/lib/index.ts'

test('empty rule', () => {
	const actual = minify(`a {}`)
	const expected = `a{}`
	expect(actual).toEqual(expected)
})

test('simple declaration', () => {
	const actual = minify(`:root { --color: red; }`)
	const expected = `:root{--color:red}`
	expect(actual).toEqual(expected)
})

test('simple atrule', () => {
	const actual = minify(`@media (min-width: 100px) { body { color: red; } }`)
	const expected = `@media (min-width:100px){body{color:red}}`
	expect(actual).toEqual(expected)
})

test('empty atrule', () => {
	const actual = minify(`@media (min-width: 100px) {}`)
	const expected = `@media (min-width:100px){}`
	expect(actual).toEqual(expected)
})

test('formats multiline values on a single line', () => {
	const actual = minify(`
a {
  background: linear-gradient(
    red,
  10% blue,
20% green,100% yellow);
}
	`)
	const expected = `a{background:linear-gradient(red,10% blue,20% green,100% yellow)}`
	expect(actual).toEqual(expected)
})

test('correctly minifies operators', () => {
	const actual = minify(`a { width: calc(100% - 10px); height: calc(100 * 1%); }`)
	const expected = `a{width:calc(100% - 10px);height:calc(100*1%)}`
	expect(actual).toEqual(expected)
})

test('correctly minifiers modern colors', () => {
	const actual = minify(`a { color: rgb(0 0 0 / 0.1); }`)
	const expected = `a{color:rgb(0 0 0/0.1)}`
	expect(actual).toEqual(expected)
})

test('Vadim Makeevs example works', () => {
	const actual = minify(`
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
	const expected = `@layer what{@container (width>0){ul:has(:nth-child(1 of li)){@media (height>0){&:hover{--is:this}}}}}`
	expect(actual).toEqual(expected)
})

test('minified Vadims example', () => {
	const actual = minify(
		`@layer what{@container (width>0){@media (min-height:.001px){ul:has(:nth-child(1 of li)):hover{--is:this}}}}`,
	)
	const expected = `@layer what{@container (width>0){@media (min-height:0.001px){ul:has(:nth-child(1 of li)):hover{--is:this}}}}`
	expect(actual).toEqual(expected)
})

test('removes whitespace before !important', () => {
	const actual = minify(`a { color: green !important }`)
	const expected = `a{color:green!important}`
	expect(actual).toEqual(expected)
})

test('minifies complex selectors', () => {
	const actual = minify(`:is(a, b) { color: green }`)
	const expected = `:is(a,b){color:green}`
	expect(actual).toEqual(expected)
})

test('removes whitespace around non-whitespace selector combinators', () => {
	const actual = minify(`a + b {} c d {}`)
	const expected = `a+b{}c d{}`
	expect(actual).toEqual(expected)
})
