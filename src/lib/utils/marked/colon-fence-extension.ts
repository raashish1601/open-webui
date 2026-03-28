/**
 * Marked extension for colon-fence blocks (:::type ... :::)
 *
 * Used by newer OpenAI chat models to wrap semantically distinct content:
 *   :::writing - reusable prose (letters, articles, docs)
 *   :::code_execution - code execution output
 *   :::search_results - web search results
 *
 * The extension is generic and will tokenize any :::label block.
 */

const COLON_FENCE_OPEN_RE = /^:::\s*(\S[^\n]*)\n/;
const COLON_FENCE_START_RE = /^(?: {0,3}):::\s*\S/m;

function normalizeFenceType(label: string) {
	return label.trim().toLowerCase().replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '');
}

function findClosingFence(src: string, contentStartIndex: number) {
	let depth = 1;
	let lineStartIndex = contentStartIndex;

	while (lineStartIndex < src.length) {
		let lineEndIndex = src.indexOf('\n', lineStartIndex);
		if (lineEndIndex === -1) {
			lineEndIndex = src.length;
		}

		const line = src.slice(lineStartIndex, lineEndIndex);
		const trimmedLine = line.trim();

		if (trimmedLine === ':::') {
			depth -= 1;
			if (depth === 0) {
				return {
					closingLineStart: lineStartIndex,
					rawEndIndex: lineEndIndex < src.length ? lineEndIndex + 1 : lineEndIndex
				};
			}
		} else if (/^:::\s*\S/.test(trimmedLine)) {
			depth += 1;
		}

		lineStartIndex = lineEndIndex + 1;
	}

	return null;
}

function colonFenceTokenizer(this: any, src: string) {
	const match = COLON_FENCE_OPEN_RE.exec(src);
	if (!match) return;

	const fenceLabel = match[1].trim();
	const contentStartIndex = match[0].length;
	const closingFence = findClosingFence(src, contentStartIndex);
	if (!closingFence) return;

	const raw = src.slice(0, closingFence.rawEndIndex);
	const text = src.slice(contentStartIndex, closingFence.closingLineStart).trim();
	const tokens: any[] = [];
	this.lexer.blockTokens(text, tokens);

	return {
		type: 'colonFence',
		raw,
		fenceLabel,
		fenceType: normalizeFenceType(fenceLabel),
		text,
		tokens
	};
}

function colonFenceStart(src: string) {
	const idx = src.match(COLON_FENCE_START_RE);
	return idx ? idx.index! : -1;
}

function colonFenceRenderer(token: any) {
	return `<div class="colon-fence colon-fence-${token.fenceType}">${token.text}</div>`;
}

function colonFenceExtension() {
	return {
		name: 'colonFence',
		level: 'block' as const,
		start: colonFenceStart,
		tokenizer: colonFenceTokenizer,
		renderer: colonFenceRenderer
	};
}

export default function (options = {}) {
	return {
		extensions: [colonFenceExtension()]
	};
}
