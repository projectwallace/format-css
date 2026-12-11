import { test, expect, describe } from 'vitest'
import { format, minify } from '../src/lib/index.ts'

describe('@charset', () => {
	test('format', () => {
		expect(format(`@charset "utf-8";`)).toEqual(`@charset "utf-8";`)
	})
	test('minify', () => {
		expect(minify(`@charset "utf-8";`)).toEqual(`@charset "utf-8";`)
	})
})

describe('@import', () => {
	const css = `@import url("a.css") layer(base) supports(display:grid) screen;`
	test('format', () => {
		expect(format(css)).toEqual(`@import url("a.css") layer(base) supports(display: grid) screen;`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(`@import url("a.css") layer(base) supports(display:grid) screen;`)
	})
})

describe('@namespace', () => {
	test('default namespace', () => {
		expect(format(`@namespace url(x);`)).toEqual(`@namespace url(x);`)
	})
})

describe('@font-face', () => {
	const css = `@font-face{font-family:Foo;src:url(a.woff2) format("woff2")}`
	test('format', () => {
		expect(format(css)).toEqual(`@font-face {
	font-family: Foo;
	src: url(a.woff2) format("woff2");
}`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(`@font-face{font-family:Foo;src:url(a.woff2) format("woff2")}`)
	})
	test('empty', () => {
		expect(format(`@font-face{}`)).toEqual(`@font-face {}`)
		expect(minify(`@font-face{}`)).toEqual(`@font-face{}`)
	})
	test('uppercase name is lowercased', () => {
		expect(format(`@FONT-FACE{a:b}`)).toEqual(`@font-face {\n\ta: b;\n}`)
	})
})

describe('@font-palette-values', () => {
	const css = `@font-palette-values --identifier{font-family:Bixa;override-colors:0 red}`
	test('format', () => {
		expect(format(css)).toEqual(`@font-palette-values --identifier {
	font-family: Bixa;
	override-colors: 0 red;
}`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(css)
	})
})

describe('@font-feature-values', () => {
	test('prelude is kept', () => {
		expect(format(`@font-feature-values Font One{}`)).toEqual(`@font-feature-values Font One {}`)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('preserves nested @styleset block', () => {
		expect(format(`@font-feature-values Font One{@styleset{nice-style:12}}`)).toEqual(
			`@font-feature-values Font One {
	@styleset {
		nice-style: 12;
	}
}`,
		)
	})
})

describe('@keyframes', () => {
	const css = `@keyframes foo{from{opacity:0}50%{opacity:.5}to{opacity:1}}`
	test('format', () => {
		expect(format(css)).toEqual(`@keyframes foo {
	from {
		opacity: 0;
	}

	50% {
		opacity: .5;
	}

	to {
		opacity: 1;
	}
}`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(css)
	})
	test('vendor-prefixed', () => {
		expect(format(`@-webkit-keyframes foo{from{opacity:0}to{opacity:1}}`)).toEqual(
			`@-webkit-keyframes foo {
	from {
		opacity: 0;
	}

	to {
		opacity: 1;
	}
}`,
		)
	})
	test('empty', () => {
		expect(format(`@keyframes foo{}`)).toEqual(`@keyframes foo {}`)
	})
})

describe('@counter-style', () => {
	const css = `@counter-style thumbs{system:cyclic;symbols:"👍";suffix:" "}`
	test('format', () => {
		expect(format(css)).toEqual(`@counter-style thumbs {
	system: cyclic;
	symbols: "👍";
	suffix: " ";
}`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(css)
	})
})

describe('@property', () => {
	const css = `@property --x{syntax:'<length>';inherits:false;initial-value:0px}`
	test('format', () => {
		expect(format(css)).toEqual(`@property --x {
	syntax: "<length>";
	inherits: false;
	initial-value: 0px;
}`)
	})
	test('minify', () => {
		expect(minify(css)).toEqual(`@property --x{syntax:"<length>";inherits:false;initial-value:0px}`)
	})
})

describe('@page', () => {
	test('without selector', () => {
		expect(format(`@page{margin:1in}`)).toEqual(`@page {\n\tmargin: 1in;\n}`)
	})
	test('nested in @media', () => {
		expect(format(`@media print{@page{margin:0}}`)).toEqual(`@media print {
	@page {
		margin: 0;
	}
}`)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('preserves margin at-rules', () => {
		expect(format(`@page{margin:1in;@top-left{content:"x"}}`)).toEqual(`@page {
	margin: 1in;

	@top-left {
		content: "x";
	}
}`)
	})
})

describe('@scope', () => {
	test('with root and limit', () => {
		expect(format(`@scope (.a) to (.b){img{border:1px solid black}}`)).toEqual(
			`@scope (.a) to (.b) {
	img {
		border: 1px solid black;
	}
}`,
		)
	})
	test('without prelude', () => {
		expect(format(`@scope{a{b:c}}`)).toEqual(`@scope {\n\ta {\n\t\tb: c;\n\t}\n}`)
	})
})

describe('@starting-style', () => {
	test('top-level', () => {
		expect(format(`@starting-style{a{opacity:0}}`)).toEqual(
			`@starting-style {\n\ta {\n\t\topacity: 0;\n\t}\n}`,
		)
	})
	test('nested inside a rule', () => {
		expect(format(`a{@starting-style{opacity:0}}`)).toEqual(
			`a {\n\t@starting-style {\n\t\topacity: 0;\n\t}\n}`,
		)
	})
	test('minify', () => {
		expect(minify(`@starting-style { a { opacity: 0 } }`)).toEqual(`@starting-style{a{opacity:0}}`)
	})
})

describe('@view-transition', () => {
	test('format', () => {
		expect(format(`@view-transition{navigation:auto}`)).toEqual(
			`@view-transition {\n\tnavigation: auto;\n}`,
		)
	})
	test('minify', () => {
		expect(minify(`@view-transition { navigation: auto }`)).toEqual(
			`@view-transition{navigation:auto}`,
		)
	})
})

describe('@position-try', () => {
	test('format', () => {
		expect(format(`@position-try --x{top:anchor(bottom)}`)).toEqual(
			`@position-try --x {\n\ttop: anchor(bottom);\n}`,
		)
	})
	test('minify', () => {
		expect(minify(`@position-try --x { top: anchor(bottom) }`)).toEqual(
			`@position-try --x{top:anchor(bottom)}`,
		)
	})
})

describe('@color-profile', () => {
	test('format', () => {
		expect(format(`@color-profile --swop{src:url(a.icc)}`)).toEqual(
			`@color-profile --swop {\n\tsrc: url(a.icc);\n}`,
		)
	})
})

describe('@layer', () => {
	test('block', () => {
		expect(format(`@layer a{b{c:d}}`)).toEqual(`@layer a {\n\tb {\n\t\tc: d;\n\t}\n}`)
	})
})

describe('nesting of atrules', () => {
	test('@media in @media', () => {
		expect(format(`@media screen{@media (min-width:1px){a{b:c}}}`)).toEqual(`@media screen {
	@media (min-width: 1px) {
		a {
			b: c;
		}
	}
}`)
	})
	test('multiple different atrules inside a rule', () => {
		expect(format(`a{@media print{e:f} @starting-style{g:h}}`)).toEqual(`a {
	@media print {
		e: f;
	}

	@starting-style {
		g: h;
	}
}`)
	})
	test('minify', () => {
		expect(minify(`a{@media print{e:f} @starting-style{g:h}}`)).toEqual(
			`a{@media print{e:f}@starting-style{g:h}}`,
		)
	})
})

describe('unknown / custom atrules', () => {
	test('without block', () => {
		expect(format(`@unknown-custom foo bar;`)).toEqual(`@unknown-custom foo bar;`)
		expect(minify(`@unknown-custom foo bar;`)).toEqual(`@unknown-custom foo bar;`)
	})
})
