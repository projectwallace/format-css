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
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('format with quoted string keeps the // intact', () => {
		expect(format(`@namespace svg "http://www.w3.org/2000/svg";`)).toEqual(
			`@namespace svg "http://www.w3.org/2000/svg";`,
		)
	})
	test('minify with url()', () => {
		expect(minify(`@namespace svg url(http://www.w3.org/2000/svg);`)).toEqual(
			`@namespace svg url(http://www.w3.org/2000/svg);`,
		)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('format with unquoted url() keeps the // intact', () => {
		expect(format(`@namespace svg url(http://www.w3.org/2000/svg);`)).toEqual(
			`@namespace svg url(http://www.w3.org/2000/svg);`,
		)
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
	test('minify with pseudo-class', () => {
		expect(minify(`@page :first{margin:1in}`)).toEqual(`@page :first{margin:1in}`)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('format keeps pseudo-class attached to the colon', () => {
		expect(format(`@page :first{margin:1in}`)).toEqual(`@page :first {\n\tmargin: 1in;\n}`)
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

describe('@container', () => {
	test('named container', () => {
		expect(format(`@container sidebar (min-width:400px){a{color:red}}`)).toEqual(
			`@container sidebar (min-width: 400px) {
	a {
		color: red;
	}
}`,
		)
	})
	test('range syntax and style()', () => {
		expect(format(`@container (width>400px) and style(--x:1){a{color:red}}`)).toEqual(
			`@container (width > 400px) and style(--x: 1) {
	a {
		color: red;
	}
}`,
		)
	})
	test('minify', () => {
		expect(
			minify(`@container sidebar (min-width: 400px) and (width > 100px){a{color:red}}`),
		).toEqual(`@container sidebar (min-width:400px) and (width>100px){a{color:red}}`)
	})
	test('nested in rule', () => {
		expect(format(`a{@container (min-width:1px){b:c}}`)).toEqual(`a {
	@container (min-width: 1px) {
		b: c;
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
	test('minify', () => {
		expect(minify(`@scope (.a) to (.b) { img { border: 1px solid black } }`)).toEqual(
			`@scope (.a) to (.b){img{border:1px solid black}}`,
		)
	})
	test('empty', () => {
		expect(format(`@scope (.a){}`)).toEqual(`@scope (.a) {}`)
	})
	test('formats the selectors in root and limit', () => {
		expect(format(`@scope (  .a>.b ) to (.c  ,.d) {}`)).toEqual(`@scope (.a > .b) to (.c, .d) {}`)
		expect(format(`@scope (.A:HOVER,.b+.c) to (  .d  ) {}`)).toEqual(
			`@scope (.A:hover, .b + .c) to (.d) {}`,
		)
	})
	test('minifies the selectors in root and limit', () => {
		expect(minify(`@scope (  .a > .b ) to (.c  ,  .d) {}`)).toEqual(`@scope (.a>.b) to (.c,.d){}`)
	})
	test('limit without root', () => {
		expect(format(`@scope to (  .b ) {}`)).toEqual(`@scope to (.b) {}`)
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
	test('statement with list', () => {
		expect(format(`@layer a,b;`)).toEqual(`@layer a, b;`)
		expect(minify(`@layer a, b;`)).toEqual(`@layer a,b;`)
	})
	test('block', () => {
		expect(format(`@layer a{b{c:d}}`)).toEqual(`@layer a {\n\tb {\n\t\tc: d;\n\t}\n}`)
	})
})

describe('@supports', () => {
	test('not', () => {
		expect(format(`@supports not (display:grid){a{b:c}}`)).toEqual(
			`@supports not (display: grid) {\n\ta {\n\t\tb: c;\n\t}\n}`,
		)
	})
	test('minify', () => {
		expect(minify(`@supports not (display: grid){a{b:c}}`)).toEqual(
			`@supports not (display:grid){a{b:c}}`,
		)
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
	test('collapses whitespace in prelude, with block', () => {
		expect(format(`@unknown-custom   foo   bar{a{b:c}}`)).toEqual(
			`@unknown-custom foo bar {\n\ta {\n\t\tb: c;\n\t}\n}`,
		)
		expect(minify(`@unknown-custom   foo   bar{a{b:c}}`)).toEqual(`@unknown-custom foo bar{a{b:c}}`)
	})
	test('@mixin', () => {
		expect(format(`@mixin foo{a:b}`)).toEqual(`@mixin foo {\n\ta: b;\n}`)
	})
	test('@nest', () => {
		expect(format(`@nest .a &{b:c}`)).toEqual(`@nest .a & {\n\tb: c;\n}`)
	})
	test('@custom-media', () => {
		expect(format(`@custom-media --small (max-width:30em);`)).toEqual(
			`@custom-media --small (max-width: 30em);`,
		)
		expect(minify(`@custom-media --small (max-width: 30em);`)).toEqual(
			`@custom-media --small (max-width:30em);`,
		)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('@custom-selector keeps :--name together', () => {
		expect(format(`@custom-selector :--heading h1,h2,h3;`)).toEqual(
			`@custom-selector :--heading h1, h2, h3;`,
		)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('@function signature', () => {
		expect(format(`@function --f(--a <length>) returns <length>{result:var(--a)}`)).toEqual(
			`@function --f(--a <length>) returns <length> {\n\tresult: var(--a);\n}`,
		)
	})
	// oxlint-disable-next-line vitest/no-disabled-tests
	test('@document with unquoted url() keeps the // intact', () => {
		expect(format(`@document url(http://x){a{b:c}}`)).toEqual(
			`@document url(http://x) {\n\ta {\n\t\tb: c;\n\t}\n}`,
		)
	})
})

describe('strings and urls in preludes are left untouched', () => {
	test('@import with unquoted url()', () => {
		expect(format(`@import url(http://x.com/a.css) screen;`)).toEqual(
			`@import url(http://x.com/a.css) screen;`,
		)
	})
	test('@import with quoted string', () => {
		expect(format(`@import "http://x.com/a,b:c.css" screen;`)).toEqual(
			`@import "http://x.com/a,b:c.css" screen;`,
		)
	})
	test('@namespace with commas in url', () => {
		expect(format(`@namespace url(http://x.com/a,b);`)).toEqual(`@namespace url(http://x.com/a,b);`)
	})
	test('@custom-selector comma list, minified', () => {
		expect(minify(`@custom-selector :--heading h1 , h2 ,h3;`)).toEqual(
			`@custom-selector :--heading h1,h2,h3;`,
		)
	})
	test('@page with selector list', () => {
		expect(format(`@page :first,:left{margin:0}`)).toEqual(`@page :first, :left {\n\tmargin: 0;\n}`)
	})
	test('@function with multiple params', () => {
		expect(format(`@function --f(--a <length>,--b <number>:1) returns <length>{result:1}`)).toEqual(
			`@function --f(--a <length>, --b <number>:1) returns <length> {\n\tresult: 1;\n}`,
		)
	})
})

describe('@import functional notation', () => {
	test('lowercases layer() and supports()', () => {
		expect(format(`@import url(a.css) LAYER(a.b) SUPPORTS(display:grid) screen;`)).toEqual(
			`@import url(a.css) layer(a.b) supports(display: grid) screen;`,
		)
	})
	test('bare layer keyword followed by supports()', () => {
		expect(format(`@import url(a.css) layer supports(display:grid);`)).toEqual(
			`@import url(a.css) layer supports(display: grid);`,
		)
	})
	test('nested boolean group in supports()', () => {
		expect(format(`@import "a.css" supports((display:grid) and (display:flex)) screen;`)).toEqual(
			`@import "a.css" supports((display: grid) and (display: flex)) screen;`,
		)
		expect(minify(`@import "a.css" supports((display:grid) and (display:flex)) screen;`)).toEqual(
			`@import "a.css" supports((display:grid) and (display:flex)) screen;`,
		)
	})
	test('not inside supports()', () => {
		expect(format(`@import "a.css" supports(not (display:grid));`)).toEqual(
			`@import "a.css" supports(not (display: grid));`,
		)
	})
	test('selector() combined with a declaration inside supports()', () => {
		expect(format(`@import "a.css" supports(selector(:hover) and (display:grid));`)).toEqual(
			`@import "a.css" supports(selector(:hover) and (display: grid));`,
		)
	})
	test('dotted layer() name', () => {
		expect(format(`@import "a.css" layer(a.b.c);`)).toEqual(`@import "a.css" layer(a.b.c);`)
	})
})

describe('nested conditions in @supports and @container style()', () => {
	test('@supports nested group', () => {
		expect(format(`@supports ((display:grid)   and   (display:flex)) {}`)).toEqual(
			`@supports ((display: grid) and (display: flex)) {}`,
		)
		expect(minify(`@supports ((display: grid) and (display: flex)) {}`)).toEqual(
			`@supports ((display:grid) and (display:flex)){}`,
		)
	})
	test('@supports not with nested or-group', () => {
		expect(format(`@supports not ((a:1) or (b:2)) {}`)).toEqual(
			`@supports not ((a: 1) or (b: 2)) {}`,
		)
	})
	test('@supports three levels deep', () => {
		expect(format(`@supports (((a:1) and (b:2)) or (c:3)) {}`)).toEqual(
			`@supports (((a: 1) and (b: 2)) or (c: 3)) {}`,
		)
	})
	test('@container style() with nested and-group', () => {
		expect(format(`@container STYLE((--a:1) and (--b:2)) {}`)).toEqual(
			`@container style((--a: 1) and (--b: 2)) {}`,
		)
	})
	test('@container named style(not ...)', () => {
		expect(format(`@container name style(not (--a:1)) {}`)).toEqual(
			`@container name style(not (--a: 1)) {}`,
		)
	})
})

describe('@scope empty parentheses', () => {
	test('keeps empty root', () => {
		expect(format(`@scope ( ) {}`)).toEqual(`@scope () {}`)
	})
})

describe('plain-text preludes (@page, @document, @custom-selector, @function)', () => {
	test('commas inside unquoted url() and strings are kept', () => {
		expect(format(`@document url(http://x.com/a,b)  ,  domain( "a,b.com" ) {}`)).toEqual(
			`@document url(http://x.com/a,b), domain( "a,b.com" ) {}`,
		)
		expect(minify(`@document url(http://x.com/a,b)  ,  domain( "a,b.com" ) {}`)).toEqual(
			`@document url(http://x.com/a,b),domain( "a,b.com" ){}`,
		)
	})
	test('collapses whitespace around commas', () => {
		expect(format(`@page   :first ,  :left  {}`)).toEqual(`@page :first, :left {}`)
		expect(minify(`@page   :first ,  :left  {}`)).toEqual(`@page :first,:left{}`)
	})
	test('@namespace is printed from its parsed children', () => {
		expect(format(`@namespace   svg   URL(http://www.w3.org/2000/svg) ;`)).toEqual(
			`@namespace svg url(http://www.w3.org/2000/svg);`,
		)
	})
})
