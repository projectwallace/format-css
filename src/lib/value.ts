import {
	str_equals,
	is_function,
	is_dimension,
	is_parenthesis,
	is_url,
	is_string,
	is_operator,
	is_raw,
	is_if_branch,
	is_if_condition,
	type Operator,
	type Value,
	type Declaration,
	type IfBranch,
	type IfCondition,
	type Function,
	type Raw,
	type CSSNode,
	type WithChildren,
} from '@projectwallace/css-parser'
import {
	SPACE,
	EMPTY_STRING,
	print_identifier,
	print_string,
	print_indent,
	type FormatOptions,
} from './utils.ts'
import { format_atrule_prelude } from './atrule-prelude.ts'

const FONT_SLASH_RE = /\s*\/\s*/

function print_operator(node: Operator, optional_space = SPACE): string {
	// https://developer.mozilla.org/en-US/docs/Web/CSS/calc#notes
	// The + and - operators must be surrounded by whitespace
	// Whitespace around other operators is optional
	const operator = node.text
	const code = operator.charCodeAt(0)
	// + or - require spaces; comma has no leading space; others use optional space
	const space = code === 43 || code === 45 ? SPACE : optional_space
	// `=` appears in the legacy IE `alpha(opacity=80)` filter, where spaces aren't valid
	if (code === 61) {
		return operator
	}
	return (code === 44 ? EMPTY_STRING : space) + operator + space
}

/**
 * Prints an `if()` branch condition: `style()`/`supports()`/`media()`, the
 * `else` keyword, or a compound `not`/`and`/`or` condition combining several
 * of those. The function's argument list is the same grammar as a
 * `@supports`/`@media` prelude, so it's normalized through that same
 * string-based prelude formatter; only the function name itself is lowercased
 * separately, since `format_atrule_prelude` doesn't know to touch it.
 */
function print_if_condition(
	condition: IfBranch['condition'] | IfCondition['children'][number],
	minify: boolean,
): string {
	if (is_function(condition)) {
		const name = print_identifier(condition.name)
		const inner = condition.value ?? ''
		return name + '(' + format_atrule_prelude(inner, { minify }) + ')'
	}
	if (is_if_condition(condition)) {
		const parts = condition.map((child) => print_if_condition(child, minify))
		return parts.join(SPACE)
	}
	return print_identifier(condition.text)
}

/** Prints one `<condition>: <value>` branch of an `if()` value, e.g. `media(print): black`. */
function print_if_branch(
	node: IfBranch,
	optional_space: string,
	depth: number,
	minify: boolean,
	tab_size?: number,
): string {
	const condition = print_if_condition(node.condition, minify)
	const node_value = node.value
	const value = node_value ? format_value(node_value, { minify, tab_size }, depth) : EMPTY_STRING
	if (value === EMPTY_STRING) {
		return condition + ':'
	}

	return condition + ':' + optional_space + value
}

/** Prints an `if(...)` value function, one condition/value branch per line. */
function print_if(node: Function, depth: number, minify: boolean, tab_size?: number): string {
	const branches = node as unknown as WithChildren<IfBranch>

	if (minify) {
		const parts = branches.map((branch) =>
			print_if_branch(branch, EMPTY_STRING, depth, true, tab_size),
		)
		return 'if(' + parts.join(';') + ')'
	}

	const inner_indent = print_indent(depth + 1, tab_size)
	const outer_indent = print_indent(depth, tab_size)
	const lines = branches.map((branch) => {
		return inner_indent + print_if_branch(branch, SPACE, depth + 1, minify, tab_size) + ';'
	})
	return 'if(\n' + lines.join('\n') + '\n' + outer_indent + ')'
}

export function print_list(
	nodes: WithChildren<CSSNode>,
	optional_space: string = SPACE,
	depth: number = 0,
	minify: boolean = false,
	tab_size?: number,
): string {
	const parts: (string | number | undefined)[] = []
	nodes.for_each((node) => {
		if (is_function(node)) {
			// An `if(...)` value function has `IfBranch` children instead of ordinary value nodes
			if (str_equals('if', node.name) && node.first_child && is_if_branch(node.first_child)) {
				parts.push(print_if(node, depth, minify, tab_size))
			} else {
				const fn = print_identifier(node.name)
				parts.push(fn, '(', print_list(node, optional_space, depth, minify, tab_size), ')')
			}
		} else if (is_dimension(node)) {
			// `value` is numeric, so an explicit `+` sign has to be kept from the source
			if (node.text.startsWith('+')) {
				parts.push('+')
			}
			parts.push(node.value, node.unit?.toLowerCase())
		} else if (is_string(node)) {
			parts.push(print_string(node.text))
		} else if (is_operator(node)) {
			parts.push(print_operator(node, optional_space))
		} else if (is_parenthesis(node)) {
			parts.push('(', print_list(node, optional_space, depth, minify, tab_size), ')')
		} else if (is_url(node) && node.value) {
			// Lowercase the `url(` keyword but leave quote style untouched. A Url node's text
			// always starts with `url(` (any casing), that's how the parser identifies it.
			parts.push('url(' + node.text.slice(4))
		} else {
			parts.push(node.text)
		}

		if (!is_operator(node) && node.has_next && !is_operator(node.next_sibling)) {
			parts.push(SPACE)
		}
	})

	return parts.join(EMPTY_STRING)
}

export function format_value(
	value: Value | Raw | null,
	{ minify = false, tab_size = undefined }: Pick<FormatOptions, 'minify' | 'tab_size'> = {},
	/** Indentation depth of the declaration this value belongs to; only relevant for
	 * multi-line values like `if(...)`, which indent one level deeper than this. */
	depth = 0,
): string {
	if (value === null || is_raw(value)) {
		return EMPTY_STRING
	}
	const optional_space = minify ? EMPTY_STRING : SPACE
	return print_list(value, optional_space, depth, minify, tab_size)
}

export function format_declaration(
	node: Declaration,
	{ minify = false, tab_size = undefined }: Pick<FormatOptions, 'minify' | 'tab_size'> = {},
	depth = 0,
): string {
	const optional_space = minify ? EMPTY_STRING : SPACE

	let important = EMPTY_STRING
	if (node.is_important) {
		const text = node.text
		const start = text.lastIndexOf('!')
		important =
			optional_space + text.slice(start, text.endsWith(';') ? -1 : undefined).toLowerCase()
	}
	let value = format_value(node.value, { minify, tab_size }, depth)
	let property = node.property!

	// Special case for `font` shorthand: remove whitespace around /
	if (str_equals('font', property)) {
		value = value.replace(FONT_SLASH_RE, '/')
	}

	// Hacky: add a space in case of a `space toggle` during minification
	if (value === EMPTY_STRING && optional_space === EMPTY_STRING) {
		value += SPACE
	}

	property = print_identifier(property)
	return property + ':' + optional_space + value + important
}
