import {
	tokenize,
	TOKEN_WHITESPACE,
	TOKEN_COMMENT,
	TOKEN_EOF,
	TOKEN_LEFT_BRACE,
	TOKEN_RIGHT_BRACE,
	TOKEN_SEMICOLON,
	TOKEN_LEFT_PAREN,
	TOKEN_RIGHT_PAREN,
	TOKEN_FUNCTION,
	TOKEN_COLON,
	TOKEN_COMMA,
	TOKEN_DELIM,
	TOKEN_AT_KEYWORD,
	TOKEN_LEFT_BRACKET,
	TOKEN_RIGHT_BRACKET,
} from '@projectwallace/css-parser'

type Tok = { type: number; text: string }
type Kind = 'selector' | 'atrule' | 'declaration'

const OPENERS = new Set([TOKEN_LEFT_PAREN, TOKEN_FUNCTION, TOKEN_LEFT_BRACKET])

/** Should whitespace between `prev` and `next` survive? */
function keep_space(prev: Tok, next: Tok, kind: Kind, depth: number): boolean {
	if (OPENERS.has(prev.type) || next.type === TOKEN_RIGHT_PAREN || next.type === TOKEN_RIGHT_BRACKET) return false
	if (prev.type === TOKEN_COMMA || next.type === TOKEN_COMMA) return false
	const p = prev.text
	const n = next.text
	// calc() needs spaces around + and -; everything else (`*`, `/`, `>`, `~`...) can hug
	if (prev.type === TOKEN_DELIM && (p === '+' || p === '-') && kind !== 'selector') return true
	if (next.type === TOKEN_DELIM && (n === '+' || n === '-') && kind !== 'selector') return true
	if (kind === 'selector' && (p === '&' || n === '&')) return true
	if (prev.type === TOKEN_DELIM || next.type === TOKEN_DELIM) {
		// `a > b`, `a ~ b`, `a + b`, `1*2`, `0 0 0/0.1`
		return false
	}
	if (kind === 'selector') {
		// `a :hover` != `a:hover`; `a [x]` != `a[x]`: whitespace is a descendant combinator
		return true
	}
	if (kind === 'declaration' && depth === 0 && (prev.type === TOKEN_COLON || next.type === TOKEN_COLON)) return false
	if (kind === 'atrule' && (prev.type === TOKEN_COLON || next.type === TOKEN_COLON)) return false
	if (prev.type === TOKEN_RIGHT_PAREN && next.type !== TOKEN_RIGHT_PAREN) return true
	return true
}

function print(tokens: Tok[], kind: Kind): string {
	let out = ''
	let depth = 0
	let prev: Tok | undefined
	let pending_space = false
	for (const t of tokens) {
		if (t.type === TOKEN_WHITESPACE) {
			pending_space = prev !== undefined
			continue
		}
		if (prev && pending_space && keep_space(prev, t, kind, depth)) out += ' '
		// `!important` hugs the value
		pending_space = false
		if (OPENERS.has(t.type)) depth++
		else if (t.type === TOKEN_RIGHT_PAREN || t.type === TOKEN_RIGHT_BRACKET) depth--
		out += t.text
		prev = t
	}
	return out
}

function classify(buf: Tok[], terminator: number): Kind {
	const first = buf.find((t) => t.type !== TOKEN_WHITESPACE)
	if (first?.type === TOKEN_AT_KEYWORD) return 'atrule'
	return terminator === TOKEN_LEFT_BRACE ? 'selector' : 'declaration'
}

export function minify_tokens(css: string): string {
	let out = ''
	let buf: Tok[] = []
	let paren = 0
	// a statement ends at `{`, `;` or `}` outside parens; we only know if it was
	// a selector or a declaration once we see which one ended it
	const flush = (terminator: number) => {
		if (buf.every((t) => t.type === TOKEN_WHITESPACE)) {
			buf = []
			return
		}
		out += print(buf, classify(buf, terminator))
		buf = []
	}
	tokenize(css, (type, start, end) => {
		if (type === TOKEN_COMMENT || type === TOKEN_EOF) return
		const text = css.slice(start, end)
		if (OPENERS.has(type)) paren++
		else if (type === TOKEN_RIGHT_PAREN || type === TOKEN_RIGHT_BRACKET) paren--
		if (paren <= 0 && (type === TOKEN_LEFT_BRACE || type === TOKEN_SEMICOLON || type === TOKEN_RIGHT_BRACE)) {
			flush(type)
			if (type === TOKEN_SEMICOLON && (out === '' || out.endsWith(';') || out.endsWith('{'))) return
			if (type === TOKEN_RIGHT_BRACE && out.endsWith(';')) out = out.slice(0, -1)
			out += text
			return
		}
		buf.push({ type, text })
	})
	flush(TOKEN_SEMICOLON)
	return out
}
