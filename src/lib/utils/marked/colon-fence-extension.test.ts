import { describe, expect, it } from 'vitest';
import { Marked, type Token } from 'marked';

import colonFenceExtension from './colon-fence-extension';

const createMarked = () => {
	const marked = new Marked();
	marked.use(colonFenceExtension());
	return marked;
};

const withoutSpaceTokens = (tokens: Token[]) => tokens.filter((token) => token.type !== 'space');

describe('colonFenceExtension', () => {
	it('keeps nested colon fences inside the outer block content', () => {
		const marked = createMarked();
		const content = [
			'Intro paragraph.',
			'',
			':::writing',
			'Outer before.',
			'',
			':::writing',
			'Inner example.',
			':::',
			'',
			'Outer after.',
			':::',
			'',
			'Outro paragraph.'
		].join('\n');

		const tokens = withoutSpaceTokens(marked.lexer(content) as Token[]);
		const fenceToken = tokens[1] as Token & {
			raw: string;
			text: string;
			tokens: Token[];
		};

		expect(tokens.map((token) => token.type)).toEqual(['paragraph', 'colonFence', 'paragraph']);
		expect(fenceToken.raw).toContain('Outer after.\n:::');
		expect(fenceToken.text).toContain('Outer after.');
		expect(fenceToken.tokens.some((token) => token.type === 'colonFence')).toBe(true);
		expect((tokens[2] as Token & { text: string }).text).toBe('Outro paragraph.');
	});

	it('supports spaced fence labels', () => {
		const marked = createMarked();
		const tokens = withoutSpaceTokens(marked.lexer(':::writing block\nReusable prose\n:::') as Token[]);
		const fenceToken = tokens[0] as Token & {
			fenceLabel: string;
			fenceType: string;
			tokens: Token[];
		};

		expect(tokens).toHaveLength(1);
		expect(fenceToken.type).toBe('colonFence');
		expect(fenceToken.fenceLabel).toBe('writing block');
		expect(fenceToken.fenceType).toBe('writing_block');
		expect(fenceToken.tokens.map((token) => token.type)).toEqual(['paragraph']);
	});
});
