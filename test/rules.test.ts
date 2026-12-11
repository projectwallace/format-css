import { test, expect } from 'vitest'
import { format } from '../src/lib/index.ts'

test('AtRules and Rules start on a new line', () => {
	const actual = format(`
		selector { property: value; }
		@media (min-width: 1000px) {
			selector { property: value; }
		}
		selector { property: value; }
		@layer test {
			selector { property: value; }
		}
	`)
	const expected = `selector {
	property: value;
}

@media (min-width: 1000px) {
	selector {
		property: value;
	}
}

selector {
	property: value;
}

@layer test {
	selector {
		property: value;
	}
}`

	expect(actual).toEqual(expected)
})

test('An empty line is rendered in between Rules', () => {
	const actual = format(`
		rule1 { property: value }
		rule2 { property: value }
	`)
	const expected = `rule1 {
	property: value;
}

rule2 {
	property: value;
}`
	expect(actual).toEqual(expected)
})

test('single empty line after a rule, before atrule', () => {
	const actual = format(`
		rule1 { property: value }
		@media (min-width: 1000px) {
			rule2 { property: value }
		}
	`)
	const expected = `rule1 {
	property: value;
}

@media (min-width: 1000px) {
	rule2 {
		property: value;
	}
}`
	expect(actual).toEqual(expected)
})

test('newline between last declaration and nested ruleset', () => {
	const actual = format(`
		test {
			property1: value1;
			& > item {
				property2: value2;
				& + another {
					property3: value3;
				}
			}
		}
	`)
	const expected = `test {
	property1: value1;

	& > item {
		property2: value2;

		& + another {
			property3: value3;
		}
	}
}`
	expect(actual).toEqual(expected)
})

test('newline between last declaration and nested atrule', () => {
	const actual = format(`
		test {
			property1: value1;
			@media all {
				property2: value2;
			}
		}
	`)
	const expected = `test {
	property1: value1;

	@media all {
		property2: value2;
	}
}`
	expect(actual).toEqual(expected)
})

test('no trailing newline on empty nested rule', () => {
	const actual = format(`
		@layer test {
			empty {}
		}
	`)
	const expected = `@layer test {
	empty {}
}`
	expect(actual).toEqual(expected)
})

test('formats nested rules with selectors starting with', () => {
	const actual = format(`
		selector {
			& > item {
				property: value;
			}
		}
	`)
	const expected = `selector {
	& > item {
		property: value;
	}
}`
	expect(actual).toEqual(expected)
})

test('newlines between declarations, nested rules and more declarations', () => {
	const actual = format(`a { font: 0/0; & b { color: red; } color: green;}`)
	const expected = `a {
	font: 0/0;

	& b {
		color: red;
	}
	color: green;
}`
	expect(actual).toEqual(expected)
})

test('formats nested rules with a selector starting with &', () => {
	const actual = format(`
		selector {
			& a { color: red; }
		}
	`)
	const expected = `selector {
	& a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('keeps the braces of rules without a selector', () => {
	expect(format('{}')).toEqual(' {}')
	expect(format('{ color: red }')).toEqual(' {\n\tcolor: red;\n}')
	expect(format('a { {} }')).toEqual('a {\n\t {}\n}')
	expect(format('{ color: red }', { minify: true })).toEqual('{color:red}')
})

test('formats unknown stuff in curly braces', () => {
	const actual = format(`
		selector {
			{ color: red; }
		}
	`)
	const expected = `selector {
	 {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('Relaxed nesting: formats nested rules with a selector with a &', () => {
	const actual = format(`
		selector {
			a & { color:red }
		}
	`)
	const expected = `selector {
	a & {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('Relaxed nesting: formats nested rules with a selector with a &', () => {
	const actual = format(`
		selector {
			a & { color:red }
		}
	`)
	const expected = `selector {
	a & {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('Relaxed nesting: formats nested rules with a selector without a &', () => {
	const actual = format(`
		selector {
			a { color:red }
		}
	`)
	const expected = `selector {
	a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('Relaxed nesting: formats nested rules with a selector starting with a selector combinator', () => {
	const actual = format(`
		selector {
			> a { color:red }
			~ a { color:red }
			+ a { color:red }
		}
	`)
	const expected = `selector {
	> a {
		color: red;
	}

	~ a {
		color: red;
	}

	+ a {
		color: red;
	}
}`
	expect(actual).toEqual(expected)
})

test('handles syntax errors: unclosed block', () => {
	const actual = format(`a { mumblejumble`)
	const expected = 'a {}'
	expect(actual).toEqual(expected)
})

test('handles syntax errors: premature closed block', () => {
	const actual = format(`a { mumblejumble: }`)
	const expected = 'a {\n\tmumblejumble: ;\n}'
	expect(actual).toEqual(expected)
})
