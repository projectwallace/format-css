import {
	parse_atrule_prelude,
	tokenize,
	TOKEN_COMMA,
	TOKEN_EOF,
	TOKEN_FUNCTION,
	TOKEN_RIGHT_PAREN,
	TOKEN_WHITESPACE,
	str_equals,
	str_starts_with,
	is_function,
	is_url,
	is_raw,
	is_selector_list,
	is_media_query,
	is_container_query,
	is_media_feature,
	is_feature_range,
	is_supports_query,
	is_prelude_operator,
	is_prelude_selectorlist,
	is_supports_declaration,
	type Atrule,
	type AtrulePrelude,
	type CSSNode,
	type FeatureRange,
	type Function,
	type MediaFeature,
	type Raw,
	type SupportsQuery,
} from '@projectwallace/css-parser'
import { SPACE, EMPTY_STRING, print_identifier, print_url, type FormatOptions } from './utils.ts'
import { print_list, format_declaration } from './value.ts'
import { format_selector_list } from './selector.ts'

/** Wraps in parentheses only if the source did: features inside `if(media(...))` have none */
function print_parenthesized(node: FeatureRange | MediaFeature, inner: string): string {
	return str_starts_with('(', node.text) ? '(' + inner + ')' : inner
}

/** Prints `(200px < width < 1000px)`; the feature name is one of the children, in source order */
function print_feature_range(node: FeatureRange, optional_space: string): string {
	const parts = node.map((child) =>
		is_prelude_operator(child) ? optional_space + child.text + optional_space : child.text,
	)
	return print_parenthesized(node, parts.join(EMPTY_STRING))
}

/** Prints `(min-width: 768px)` or the boolean form `(hover)` */
function print_media_feature(node: MediaFeature, optional_space: string): string {
	const property = print_identifier(node.property)
	if (node.value === null) {
		return print_parenthesized(node, property)
	}
	return print_parenthesized(
		node,
		property + ':' + optional_space + print_list(node, optional_space),
	)
}

/** Prints a single declaration or `and`/`or`/`not`-joined nested conditions */
function print_condition(node: SupportsQuery | Function, minify: boolean): string {
	const first = node.first_child
	if (first === null) {
		return node.value ?? EMPTY_STRING
	}
	if (is_supports_declaration(first)) {
		return format_declaration(first.first_child, { minify })
	}
	return print_prelude_children(node, minify ? EMPTY_STRING : SPACE, minify)
}

/** Prints a `@supports` condition group, e.g. `((a: b) and (c: d))` */
function print_supports_query(node: SupportsQuery, minify: boolean): string {
	const condition = print_condition(node, minify)
	// Inside `supports(...)` (@import) the query has no parentheses of its own
	return node.text.startsWith('(') ? '(' + condition + ')' : condition
}

/** Prints `style()`, `selector()`, `media()` (in `if()`), and @import's `layer()` and `supports()` */
export function print_prelude_function(node: Function, minify: boolean): string {
	const name = print_identifier(node.name)
	// A function whose arguments the parser did not model, e.g. `layer(foo)` in `@media`
	if (!node.has_children) {
		return node.text
	}
	// `selector(...)` takes a selector list, not a declaration.
	if (str_equals('selector', name) && node.has_children && is_selector_list(node.first_child)) {
		return name + '(' + format_selector_list(node.first_child, { minify }) + ')'
	}
	if (str_equals('layer', name)) {
		return name + '(' + print_prelude_children(node, EMPTY_STRING, minify) + ')'
	}
	if (str_equals('style', name) || str_equals('supports', name)) {
		return name + '(' + print_condition(node, minify) + ')'
	}
	if (str_equals('media', name)) {
		return name + '(' + print_prelude_children(node, minify ? EMPTY_STRING : SPACE, minify) + ')'
	}
	return node.text
}

/** A query inside a query is a parenthesized group, the `((a) and (b))` in `not ((a) and (b))` */
function is_query_group(node: CSSNode): boolean {
	const parent = node.parent
	return parent !== null && (is_media_query(parent) || is_container_query(parent))
}

/** Prints one prelude child; unmodelled nodes fall back to their text */
function print_prelude_component(node: CSSNode, optional_space: string, minify: boolean): string {
	if (is_raw(node)) {
		return print_opaque_prelude(node.text, minify)
	}
	if (is_media_query(node) || is_container_query(node)) {
		const query = print_prelude_children(node, optional_space, minify)
		if (is_query_group(node)) {
			return '(' + query + ')'
		}
		return query
	}
	if (is_media_feature(node)) {
		return print_media_feature(node, optional_space)
	}
	if (is_feature_range(node)) {
		return print_feature_range(node, optional_space)
	}
	if (is_supports_query(node)) {
		return print_supports_query(node, minify)
	}
	if (is_prelude_selectorlist(node)) {
		// `@scope ()` has no selector to format
		const selectors = node.has_children ? format_selector_list(node.first_child, { minify }) : ''
		return '(' + selectors + ')'
	}
	if (is_function(node)) {
		return print_prelude_function(node, minify)
	}
	if (is_url(node)) {
		return print_url(node)
	}
	return node.text
}

/** Joins prelude components: a comma for same-type siblings, otherwise a space */
function print_prelude_children(
	nodes: Iterable<CSSNode>,
	optional_space: string,
	minify: boolean,
): string {
	const parts: string[] = []
	for (const child of nodes) {
		parts.push(print_prelude_component(child, optional_space, minify))
		if (child.has_next) {
			// adjacent functions (`layer(a) supports(b)` in @import) are not a comma-separated list
			const is_list = child.type === child.next_sibling.type && !is_function(child)
			parts.push(is_list ? ',' + optional_space : SPACE)
		}
	}
	return parts.join(EMPTY_STRING)
}

/** Collapses whitespace and normalizes commas, leaving strings, urls, colons and `<>` alone */
export function print_opaque_prelude(text: string, minify: boolean): string {
	const parts: string[] = []
	let pending_space = false
	let in_url = false
	tokenize(text, (type, start, end) => {
		if (type === TOKEN_EOF) {
			return
		}
		const raw = text.slice(start, end)
		if (in_url) {
			// An unquoted url() is tokenized piece by piece: copy it verbatim up to the closing paren
			parts.push(raw)
			in_url = type !== TOKEN_RIGHT_PAREN
		} else if (type === TOKEN_WHITESPACE) {
			pending_space = parts.length > 0 && !(minify && parts.at(-1) === ',')
		} else if (type === TOKEN_COMMA) {
			parts.push(',')
			pending_space = !minify
		} else {
			if (pending_space) {
				parts.push(SPACE)
			}
			pending_space = false
			parts.push(raw)
			in_url = type === TOKEN_FUNCTION && str_equals('url(', raw)
		}
	})
	return parts.join(EMPTY_STRING)
}

/**
 * False if the parser did not consume the whole `start`-`end` range, which printing would then silently drop.
 * It stops early at `(a)and(b)` and splits `not(a)` or `foo(a)` into broken queries.
 */
function is_fully_parsed(nodes: Iterable<CSSNode>, start: number, end: number): boolean {
	let last_end = start
	let is_complete = true
	for (const child of nodes) {
		last_end = child.end
		if (is_media_query(child) || is_container_query(child)) {
			// The parentheses of a group are not covered by its children
			const group_end = is_query_group(child) ? child.end - 1 : child.end
			is_complete &&= is_fully_parsed(child, child.start, group_end)
		}
	}
	return is_complete && last_end >= end
}

/**
 * Prints an at-rule's prelude from its parsed children. Preludes the parser leaves
 * Raw (@page, @document, unknown at-rules, ...) or only partly parses only get
 * whitespace and commas normalized.
 */
export function print_atrule_prelude(node: Atrule, minify: boolean): string {
	const prelude: AtrulePrelude | Raw | null = node.prelude
	if (prelude === null) {
		return EMPTY_STRING
	}
	if (
		is_raw(prelude) ||
		!prelude.has_children ||
		!is_fully_parsed(prelude, prelude.start, prelude.end)
	) {
		return print_opaque_prelude(prelude.text, minify)
	}
	return print_prelude_children(prelude, minify ? EMPTY_STRING : SPACE, minify)
}

/**
 * Formats a prelude string by parsing it as the prelude of an at-rule called `name`
 * (default `media`) and printing the result.
 */
export function format_atrule_prelude(
	prelude: string,
	{ minify = false, name = 'media' }: Pick<FormatOptions, 'minify'> & { name?: string } = {},
): string {
	// Trimmed, because the parser includes trailing whitespace in the range of the last node
	const text = prelude.trim()
	const nodes = parse_atrule_prelude(name, text)
	// An empty prelude has no nodes
	if (!is_fully_parsed(nodes, 0, text.length)) {
		return print_opaque_prelude(text, minify)
	}
	return print_prelude_children(nodes, minify ? EMPTY_STRING : SPACE, minify)
}
