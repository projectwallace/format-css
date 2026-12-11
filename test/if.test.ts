import { test, expect } from 'vitest'
import { format, minify } from '../src/lib/index.ts'

test('formats if() with one condition per line, per issue #219', () => {
	const actual = format(`test {
		color: if(media(print): black; supports(display: grid): green; else: red);
	}`)
	const expected = `test {
	color: if(
		media(print): black;
		supports(display: grid): green;
		else: red;
	);
}`
	expect(actual).toEqual(expected)
})

test('honors tab_size for if() branches', () => {
	const actual = format(`a { color: if(media(print): black; else: red); }`, { tab_size: 2 })
	const expected = `a {
  color: if(
    media(print): black;
    else: red;
  );
}`
	expect(actual).toEqual(expected)
})

test('minifies if() onto a single line', () => {
	const actual = minify(`a { color: if( media(print) : black ; else : red ) ; }`)
	expect(actual).toBe('a{color:if(media(print):black;else:red)}')
})

test('lowercases if() and its condition function names', () => {
	const actual = format(`a { color: IF(MEDIA(print): black; ELSE: red); }`)
	const expected = `a {
	color: if(
		media(print): black;
		else: red;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats style() and compound supports() conditions', () => {
	const actual = format(
		`a { color: if(style(--x: 1): red; supports((display:grid) and (color:red)): blue; else: black); }`,
	)
	const expected = `a {
	color: if(
		style(--x: 1): red;
		supports((display: grid) and (color: red)): blue;
		else: black;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats compound media() conditions', () => {
	const actual = format(
		`a { color: if(media((min-width:100px) and (max-width:200px)): green; media(not (hover)): red); }`,
	)
	const expected = `a {
	color: if(
		media((min-width: 100px) and (max-width: 200px)): green;
		media(not (hover)): red;
	);
}`
	expect(actual).toEqual(expected)
})

test('minifies compound media() conditions', () => {
	const actual = minify(`a { color: if(media( (min-width: 100px)  and  (hover) ): green); }`)
	expect(actual).toBe('a{color:if(media((min-width:100px) and (hover)):green)}')
})

test('formats media() range conditions', () => {
	const actual = format(`a { color: if(media(400px<=width<=700px): green; else: black); }`)
	const expected = `a {
	color: if(
		media(400px <= width <= 700px): green;
		else: black;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats nested if() with correct indentation', () => {
	const actual = format(
		`a { color: if(media(print): if(supports(display:grid): green; else: yellow); else: red); }`,
	)
	const expected = `a {
	color: if(
		media(print): if(
			supports(display: grid): green;
			else: yellow;
		);
		else: red;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats an if() branch with an empty value', () => {
	const actual = format(`a { --x: if(style(--y: 1):; else: 1); }`)
	const expected = `a {
	--x: if(
		style(--y: 1):;
		else: 1;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats an if() without an else', () => {
	const actual = format(`a { --x: if(style(--y: 1):1 }`)
	const expected = `a {
	--x: if(
		style(--y: 1): 1;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats an if() without a condition, only an else', () => {
	const actual = format(`a { --x: if(else:1) }`)
	const expected = `a {
	--x: if(
		else: 1;
	);
}`
	expect(actual).toEqual(expected)
})

test('formats an if() with multiple else', () => {
	const actual = format(`
		div {
			background-image: if(
				style(--scheme: ice): linear-gradient(#caf0f8, white, #caf0f8);
				else: url("debug.png");
				style(--scheme: fire): linear-gradient(#ffc971, white, #ffc971);
				else: none
			);
		}
	`)
	const expected = `div {
	background-image: if(
		style(--scheme: ice): linear-gradient(#caf0f8, white, #caf0f8);
		else: url("debug.png");
		style(--scheme: fire): linear-gradient(#ffc971, white, #ffc971);
		else: none;
	);
}`
	expect(actual).toBe(expected)
})

test('formats an empty if()', () => {
	const actual = format(`a { --x: if(); }`)
	const expected = `a {
	--x: if();
}`
	expect(actual).toEqual(expected)
})

test('formats operators', () => {
	const actual = format(`
		div {
			background-color: if(
				style((--scheme: dark) or (--scheme: very-dark)): black;
			);

			background-color: if(
				style((--scheme: dark) and (--contrast: hi)): black;
			);

			background-color: if(
				not style(--scheme: light): black;
			);
		}
	`)
	const expected = `div {
	background-color: if(
		style((--scheme: dark) or (--scheme: very-dark)): black;
	);
	background-color: if(
		style((--scheme: dark) and (--contrast: hi)): black;
	);
	background-color: if(
		not style(--scheme: light): black;
	);
}`
	expect(actual).toBe(expected)
})
