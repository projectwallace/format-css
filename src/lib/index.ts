import {
	parse,
	is_selector_list,
	is_declaration,
	is_rule,
	is_atrule,
	type Block,
	type Rule,
	type Atrule,
	type StyleSheet,
	type SelectorList,
} from '@projectwallace/css-parser'
import { SPACE, EMPTY_STRING, print_identifier, print_indent, type FormatOptions } from './utils.ts'
import { format_declaration } from './value.ts'
import { print_selector } from './selector.ts'
import { format_atrule_prelude } from './atrule-prelude.ts'

export { unquote, type FormatOptions } from './utils.ts'
export { format_value, format_declaration } from './value.ts'
export { format_selector, format_selector_list } from './selector.ts'
export { format_atrule_prelude } from './atrule-prelude.ts'

/**
 * Format a string of CSS using some simple rules
 */
export function format(
	css: string,
	{ minify = false, tab_size = undefined }: FormatOptions = Object.create(null),
): string {
	if (tab_size !== undefined) {
		const normalized = Number(tab_size)
		// An invalid tab_size (non-numeric, fractional, NaN, Infinity, < 1) falls
		// back to the default tab indentation instead of throwing.
		tab_size = Number.isInteger(normalized) && normalized >= 1 ? normalized : undefined
	}

	const NEWLINE = minify ? EMPTY_STRING : '\n'
	const OPTIONAL_SPACE = minify ? EMPTY_STRING : SPACE
	const LAST_SEMICOLON = minify ? EMPTY_STRING : ';'

	// First pass: collect all comments
	const comments: number[] = []
	const ast = parse(css, {
		parse_atrule_preludes: false,
		on_comment: minify
			? undefined
			: ({ start, end }) => {
					comments.push(start, end)
				},
	})

	let depth = 0

	function indent(size: number) {
		return minify ? EMPTY_STRING : print_indent(size, tab_size)
	}

	/**
	 * Get and format comments from the CSS string within a range
	 * @param after After which offset to look for comments
	 * @param before Before which offset to look for comments
	 * @param level Indentation level (uses current depth if not specified)
	 * @returns The formatted comment string, or empty string if no comment found
	 */
	function get_comment(after?: number, before?: number, level: number = depth): string {
		if (minify || after === undefined || before === undefined) {
			return EMPTY_STRING
		}

		let buffer = EMPTY_STRING
		for (let i = 0; i < comments.length; i += 2) {
			const start = comments[i]
			if (start === undefined || start < after) {
				continue
			}
			const end = comments[i + 1]
			if (end === undefined || end > before) {
				break
			}

			if (buffer.length > 0) {
				buffer += NEWLINE + indent(level)
			}
			buffer += css.slice(start, end)
		}
		return buffer
	}

	/** Prints a rule's selector list one selector per line, e.g. `.a,\n.b {`. */
	function print_rule_selectors(node: SelectorList): string {
		const lines: string[] = []
		let prev_end: number | undefined
		node.for_each((selector) => {
			if (prev_end !== undefined) {
				const comment = get_comment(prev_end, selector.start)
				if (comment) {
					lines.push(indent(depth) + comment)
				}
			}

			let printed = print_selector(selector, OPTIONAL_SPACE)
			if (selector.has_next) {
				printed += ','
			}
			lines.push(indent(depth) + printed)
			prev_end = selector.end
		})
		return lines.join(NEWLINE)
	}

	function print_block(node: Block): string {
		const lines = []
		depth++

		const comment_before_first = get_comment(node.start, node.first_child?.start ?? node.end)
		if (comment_before_first) {
			lines.push(indent(depth) + comment_before_first)
		}

		let prev_end: number | undefined

		node.for_each((child) => {
			if (prev_end !== undefined) {
				const comment = get_comment(prev_end, child.start)
				if (comment) {
					lines.push(indent(depth) + comment)
				}
			}

			if (is_declaration(child)) {
				const is_last = !child.has_next || !is_declaration(child.next_sibling)
				const declaration = format_declaration(child, { minify, tab_size }, depth)
				const semi = is_last ? LAST_SEMICOLON : ';'
				lines.push(indent(depth) + declaration + semi)
			} else if (is_rule(child)) {
				if (prev_end !== undefined && lines.length > 0) {
					lines.push(EMPTY_STRING)
				}
				lines.push(print_rule(child))
			} else if (is_atrule(child)) {
				if (prev_end !== undefined && lines.length > 0) {
					lines.push(EMPTY_STRING)
				}
				lines.push(indent(depth) + print_atrule(child))
			}

			prev_end = child.end
		})

		const comment_after_last = get_comment(prev_end, node.end)
		if (comment_after_last) {
			lines.push(indent(depth) + comment_after_last)
		}

		depth--
		lines.push(indent(depth) + '}')
		return lines.join(NEWLINE)
	}

	function print_rule(node: Rule): string {
		const block_has_content =
			node.block && (node.block.has_children || get_comment(node.block.start, node.block.end))
		const lines = []

		{
			// Malformed/unknown preludes are not parsed as a selector list (Raw or
			// missing), so print their text as-is behind the indentation instead.
			let list =
				node.has_prelude && is_selector_list(node.prelude)
					? print_rule_selectors(node.prelude)
					: indent(depth) + (node.prelude?.text.trim().replaceAll(/\s+/g, SPACE) ?? EMPTY_STRING)
			// An empty selector list prints no selector lines, so the indentation that
			// print_rule_selectors would normally add per-selector is added here.
			if (list === EMPTY_STRING) {
				list = indent(depth)
			}

			const comment = get_comment(node.first_child?.end, node.block?.start)
			if (comment) {
				list += NEWLINE + indent(depth) + comment
			}

			list += OPTIONAL_SPACE + '{'
			if (!block_has_content) {
				list += '}'
			}
			lines.push(list)
		}

		if (block_has_content) {
			lines.push(print_block(node.block!))
		}

		return lines.join(NEWLINE)
	}

	function print_atrule(node: Atrule): string {
		let name = '@' + print_identifier(node.name!)
		if (node.prelude) {
			name += SPACE + format_atrule_prelude(node.prelude.text, { minify })
		}

		const block_has_content =
			node.has_block && (!node.block.is_empty || !!get_comment(node.block.start, node.block.end))
		if (node.has_block) {
			name += OPTIONAL_SPACE + '{'
			if (!block_has_content) {
				name += '}'
			}
		} else {
			name += ';'
		}

		if (block_has_content) {
			return name + NEWLINE + print_block(node.block!)
		}
		return name
	}

	function print_stylesheet(node: StyleSheet): string {
		const lines = []

		if (node.child_count === 0) {
			return get_comment(0, node.end, 0)
		}

		if (node.has_children) {
			const comment_before_first = get_comment(0, node.first_child!.start, 0)
			if (comment_before_first) {
				lines.push(comment_before_first)
			}
		}

		let prev_end: number | undefined

		node.for_each((child) => {
			if (prev_end !== undefined) {
				const comment = get_comment(prev_end, child.start, 0)
				if (comment) {
					lines.push(comment)
				}
			}

			if (is_rule(child)) {
				lines.push(print_rule(child))
			} else if (is_atrule(child)) {
				lines.push(print_atrule(child))
			}

			prev_end = child.end

			if (child.has_next) {
				const next_has_comment =
					child.next_sibling && get_comment(child.end, child.next_sibling.start, 0)
				if (!next_has_comment) {
					lines.push(EMPTY_STRING)
				}
			}
		})

		const comment_after_last = get_comment(prev_end, node.end, 0)
		if (comment_after_last) {
			lines.push(comment_after_last)
		}

		return lines.join(NEWLINE)
	}

	return print_stylesheet(ast).trimEnd()
}

/**
 * Minify a string of CSS
 * @param {string} css The original CSS
 * @returns {string} The minified CSS
 */
export function minify(css: string): string {
	return format(css, { minify: true })
}
