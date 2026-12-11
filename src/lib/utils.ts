import { is_custom, str_starts_with, type Url } from '@projectwallace/css-parser'

export const SPACE = ' '
export const EMPTY_STRING = ''

export type FormatOptions = {
	/** Whether to minify the CSS or keep it formatted */
	minify?: boolean
	/** Tell the formatter to use N spaces instead of tabs  */
	tab_size?: number
}

const UNQUOTE_RE = /(?:^['"])|(?:['"]$)/g

export function unquote(str: string): string {
	return str.replaceAll(UNQUOTE_RE, EMPTY_STRING)
}

/** Lowercases a CSS identifier, except a custom-ident starting with `--`,
 * which must keep its case as written. */
export function print_identifier(name: string): string {
	return is_custom(name) ? name : name.toLowerCase()
}

/** Lowercases a leading `url(`; an @import specifier can also be a bare string */
export function print_url(node: Url): string {
	return str_starts_with('url(', node.text) ? 'url(' + node.text.slice(4) : node.text
}

export function print_string(str: string): string {
	const inner = unquote(str)
	const quote = inner.includes('"') ? "'" : '"'
	return quote + inner + quote
}

/** Indentation string for a given nesting depth, honoring `tab_size`. Undefined
 * `tab_size` means real tab characters — there's no numeric size to default to. */
export function print_indent(size: number, tab_size?: number): string {
	if (tab_size !== undefined) {
		return SPACE.repeat(tab_size * size)
	}
	return '\t'.repeat(size)
}
