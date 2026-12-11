import { describe, test, expect } from 'vitest'
import { format } from '../src/lib/index.ts'

describe('comments', () => {
	test('only comment', () => {
		const actual = format(`/* comment */`)
		const expected = `/* comment */`
		expect(actual).toEqual(expected)
	})

	test('bang comment before rule', () => {
		const actual = format(`
	/*! comment */
	selector {}
	`)
		const expected = `/*! comment */
selector {}`
		expect(actual).toEqual(expected)
	})

	test('before selectors', () => {
		const actual = format(`
		/* comment */
	selector1,
	selector2 {
		property: value;
	}
	`)
		const expected = `/* comment */
selector1,
selector2 {
	property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('before nested selectors', () => {
		const actual = format(`
		a {
			/* comment */
			& nested1,
			& nested2 {
				property: value;
			}
		}
	`)
		const expected = `a {
	/* comment */
	& nested1,
	& nested2 {
		property: value;
	}
}`
		expect(actual).toEqual(expected)
	})

	test('after selectors', () => {
		const actual = format(`
	selector1,
	selector2
	/* comment */ {
		property: value;
	}
	`)
		const expected = `selector1,
selector2
/* comment */ {
	property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('in between selectors', () => {
		const actual = format(`
	selector1,
	/* comment */
	selector2 {
		property: value;
	}
	`)
		const expected = `selector1,
/* comment */
selector2 {
	property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('in between nested selectors', () => {
		const actual = format(`
		a {
			& nested1,
			/* comment */
			& nested2 {
				property: value;
			}
		}
	`)
		const expected = `a {
	& nested1,
	/* comment */
	& nested2 {
		property: value;
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as first child in rule', () => {
		const actual = format(`
	selector {
		/* comment */
		property: value;
	}
	`)
		const expected = `selector {
	/* comment */
	property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('as last child in rule', () => {
		const actual = format(`
	selector {
		property: value;
		/* comment */
	}
	`)
		const expected = `selector {
	property: value;
	/* comment */
}`
		expect(actual).toEqual(expected)
	})

	test('as last child in nested rule', () => {
		const actual = format(`
	a {
		& selector {
			property: value;
			/* comment */
		}
	}
	`)
		const expected = `a {
	& selector {
		property: value;
		/* comment */
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as only child in rule', () => {
		const actual = format(`
	selector {
		/* comment */
	}
	`)
		const expected = `selector {
	/* comment */
}`
		expect(actual).toEqual(expected)
	})

	test('as only child in nested rule', () => {
		const actual = format(`a {
	& selector {
		/* comment */
	}
}`)
		const expected = `a {
	& selector {
		/* comment */
	}
}`
		expect(actual).toEqual(expected)
	})

	test('in between declarations', () => {
		const actual = format(`
	selector {
		property: value;
		/* comment */
		property: value;
	}
	`)
		const expected = `selector {
	property: value;
	/* comment */
	property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('in between nested declarations', () => {
		const actual = format(`
	a {
		& selector {
			property: value;
			/* comment */
			property: value;
		}
	}
	`)
		const expected = `a {
	& selector {
		property: value;
		/* comment */
		property: value;
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as first child in atrule', () => {
		const actual = format(`
	@media (min-width: 1000px) {
		/* comment */
		selector {
			property: value;
		}
	}
	`)
		const expected = `@media (min-width: 1000px) {
	/* comment */
	selector {
		property: value;
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as first child in nested atrule', () => {
		const actual = format(`
	@media all {
		@media (min-width: 1000px) {
			/* comment */
			selector {
				property: value;
			}
		}
	}
	`)
		const expected = `@media all {
	@media (min-width: 1000px) {
		/* comment */
		selector {
			property: value;
		}
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as last child in atrule', () => {
		const actual = format(`
	@media (min-width: 1000px) {
		selector {
			property: value;
		}
		/* comment */
	}
	`)
		const expected = `@media (min-width: 1000px) {
	selector {
		property: value;
	}
	/* comment */
}`
		expect(actual).toEqual(expected)
	})

	test('as last child in nested atrule', () => {
		const actual = format(`
	@media all {
		@media (min-width: 1000px) {
			selector {
				property: value;
			}
			/* comment */
		}
	}
	`)
		const expected = `@media all {
	@media (min-width: 1000px) {
		selector {
			property: value;
		}
		/* comment */
	}
}`
		expect(actual).toEqual(expected)
	})

	test('as only child in atrule', () => {
		const actual = format(`
	@media (min-width: 1000px) {
		/* comment */
	}
	`)
		const expected = `@media (min-width: 1000px) {
	/* comment */
}`
		expect(actual).toEqual(expected)
	})

	test('as only child in nested atrule', () => {
		const actual = format(`
	@media all {
		@media (min-width: 1000px) {
			/* comment */
		}
	}
	`)
		const expected = `@media all {
	@media (min-width: 1000px) {
		/* comment */
	}
}`
		expect(actual).toEqual(expected)
	})

	test('in between rules and atrules', () => {
		const actual = format(`
	/* comment 1 */
	selector {}
	/* comment 2 */
	@media (min-width: 1000px) {
		/* comment 3 */
		selector {}
		/* comment 4 */
	}
	/* comment 5 */
	`)
		const expected = `/* comment 1 */
selector {}
/* comment 2 */
@media (min-width: 1000px) {
	/* comment 3 */
	selector {}
	/* comment 4 */
}
/* comment 5 */`
		expect(actual).toEqual(expected)
	})

	test('comment before rule and atrule should not be separated by newline', () => {
		const actual = format(`
	/* comment 1 */
	selector {}

	/* comment 2 */
	@media (min-width: 1000px) {
		/* comment 3 */

		selector {}
		/* comment 4 */
	}
	`)
		const expected = `/* comment 1 */
selector {}
/* comment 2 */
@media (min-width: 1000px) {
	/* comment 3 */
	selector {}
	/* comment 4 */
}`
		expect(actual).toEqual(expected)
	})

	test('a declaration after multiple comments starts on a new line', () => {
		const actual = format(`
	selector {
		/* comment 1 */
		/* comment 2 */
		--custom-property: value;

		/* comment 3 */
		/* comment 4 */
		--custom-property: value;

		/* comment 5 */
		/* comment 6 */
		--custom-property: value;
	}
	`)
		const expected = `selector {
	/* comment 1 */
	/* comment 2 */
	--custom-property: value;
	/* comment 3 */
	/* comment 4 */
	--custom-property: value;
	/* comment 5 */
	/* comment 6 */
	--custom-property: value;
}`
		expect(actual).toEqual(expected)
	})

	test('multiple comments in between rules and atrules', () => {
		const actual = format(`
	/* comment 1 */
	/* comment 1.1 */
	selector {}
	/* comment 2 */
	/* comment 2.1 */
	@media (min-width: 1000px) {
		/* comment 3 */
		/* comment 3.1 */
		selector {}
		/* comment 4 */
		/* comment 4.1 */
	}
	/* comment 5 */
	/* comment 5.1 */
	`)
		const expected = `/* comment 1 */
/* comment 1.1 */
selector {}
/* comment 2 */
/* comment 2.1 */
@media (min-width: 1000px) {
	/* comment 3 */
	/* comment 3.1 */
	selector {}
	/* comment 4 */
	/* comment 4.1 */
}
/* comment 5 */
/* comment 5.1 */`
		expect(actual).toEqual(expected)
	})

	test('puts every comment on a new line', () => {
		const actual = format(`
		x {
			/*--font-family: inherit;*/ /*--font-style: normal;*/
		--border-top-color: var(--root-color--support);
	}
`)
		const expected = `x {
	/*--font-family: inherit;*/
	/*--font-style: normal;*/
	--border-top-color: var(--root-color--support);
}`
		expect(actual).toEqual(expected)
	})

	// Comments inside at-rule preludes are dropped by the structured prelude
	// printer (see print_atrule_prelude in src/lib/atrule-prelude.ts) — accepted
	// tradeoff, not a bug.
	test('in @media prelude (dropped)', () => {
		// from CSSTree https://github.com/csstree/csstree/blob/ba6dfd8bb0e33055c05f13803d04825d98dd2d8d/fixtures/ast/mediaQuery/MediaQuery.json#L147
		const actual = format('@media all /*0*/ (/*1*/foo/*2*/:/*3*/1/*4*/) {}')
		const expected = '@media all (foo: 1) {}'
		expect(actual).toEqual(expected)
	})

	test('in @supports prelude (dropped)', () => {
		// from CSSTree https://github.com/csstree/csstree/blob/ba6dfd8bb0e33055c05f13803d04825d98dd2d8d/fixtures/ast/atrule/atrule/supports.json#L119
		const actual = format('@supports not /*0*/(/*1*/flex :/*3*/1/*4*/)/*5*/{}')
		const expected = '@supports not (flex: 1) {}'
		expect(actual).toEqual(expected)
	})

	test('skip in @import prelude before specifier', () => {
		const actual = format('@import /*test*/"foo";')
		const expected = '@import "foo";'
		expect(actual).toEqual(expected)
	})

	test('skip in @import prelude after specifier', () => {
		const actual = format('@import "foo"/*test*/;')
		const expected = '@import "foo";'
		expect(actual).toEqual(expected)
	})

	test('skip in selector combinator', () => {
		const actual = format(`
		a/*test*/ /*test*/b,
		a/*test*/+/*test*/b {}
	`)
		const expected = `a /*test*/ /*test*/ b,
a + b {}`
		expect(actual).toEqual(expected)
	})

	test('in attribute selector', () => {
		const actual = format(`[/*test*/a='b' i/*test*/] {}`)
		const expected = `[a="b" i] {}`
		expect(actual).toEqual(expected)
	})

	test('skip in var() with fallback', () => {
		const actual = format(`a { prop: var( /* 1 */ --name /* 2 */ , /* 3 */ 1 /* 4 */ ) }`)
		const expected = `a {
	prop: var(--name, 1);
}`
		expect(actual).toEqual(expected)
	})

	test('skip in custom property declaration (space toggle)', () => {
		const actual = format(`a { --test: /*test*/; }`)
		const expected = `a {
	--test: ;
}`
		expect(actual).toEqual(expected)
	})

	test('before value', () => {
		const actual = format(`a { prop: /*test*/value; }`)
		const expected = `a {
	prop: value;
}`
		expect(actual).toEqual(expected)
	})

	test('after value', () => {
		const actual = format(`a {
		prop: value/*test*/;
	}`)
		const expected = `a {
	prop: value;
}`
		expect(actual).toEqual(expected)
	})

	test('skip in value functions', () => {
		const actual = format(`
		a {
			background-image: linear-gradient(/* comment */red, green);
			background-image: linear-gradient(red/* comment */, green);
			background-image: linear-gradient(red, green/* comment */);
			background-image: linear-gradient(red, green)/* comment */
		}
	`)
		const expected = `a {
	background-image: linear-gradient(red, green);
	background-image: linear-gradient(red, green);
	background-image: linear-gradient(red, green);
	background-image: linear-gradient(red, green);
	/* comment */
}`
		expect(actual).toEqual(expected)
	})

	test('strips comments in minification mode', () => {
		const actual = format(
			`
	/* comment 1 */
	selector {}
	/* comment 2 */
	@media (min-width: 1000px) {
		/* comment 3 */
		selector {}
		/* comment 4 */
	}
	/* comment 5 */
	`,
			{ minify: true },
		)
		const expected = `selector{}@media (min-width:1000px){selector{}}`
		expect(actual).toEqual(expected)
	})
})
