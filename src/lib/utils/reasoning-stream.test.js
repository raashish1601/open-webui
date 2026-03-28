import assert from 'node:assert/strict';
import test from 'node:test';

import { appendReasoningDelta, getOpenAIReasoningContent } from './reasoning-stream.js';

test('appendReasoningDelta creates a new reasoning details block', () => {
	assert.equal(
		appendReasoningDelta('', 'First thought'),
		'<details type="reasoning" done="false">\n<summary>Thinking...</summary>\nFirst thought\n</details>\n'
	);
});

test('appendReasoningDelta appends to the current in-progress reasoning block', () => {
	const initialContent =
		'<details type="reasoning" done="false">\n<summary>Thinking...</summary>\nFirst thought\n</details>\n';

	assert.equal(
		appendReasoningDelta(initialContent, ' and more'),
		'<details type="reasoning" done="false">\n<summary>Thinking...</summary>\nFirst thought and more\n</details>\n'
	);
});

test('appendReasoningDelta starts a fresh block after completed content', () => {
	const initialContent =
		'<details type="tool_calls" done="true">\n<summary>Tool Executed</summary>\n</details>\nAnswer';

	assert.equal(
		appendReasoningDelta(initialContent, 'Next reasoning'),
		'<details type="tool_calls" done="true">\n<summary>Tool Executed</summary>\n</details>\nAnswer\n<details type="reasoning" done="false">\n<summary>Thinking...</summary>\nNext reasoning\n</details>\n'
	);
});

test('appendReasoningDelta escapes raw HTML in reasoning chunks', () => {
	assert.equal(
		appendReasoningDelta('', '1 < 2 && tool("x")'),
		'<details type="reasoning" done="false">\n<summary>Thinking...</summary>\n1 &lt; 2 &amp;&amp; tool(&quot;x&quot;)\n</details>\n'
	);
});

test('getOpenAIReasoningContent prefers reasoning_content and falls back to legacy fields', () => {
	assert.equal(
		getOpenAIReasoningContent({
			delta: { reasoning_content: 'preferred', thinking: 'ignored' }
		}),
		'preferred'
	);
	assert.equal(getOpenAIReasoningContent({ delta: { reasoning: 'legacy' } }), 'legacy');
	assert.equal(getOpenAIReasoningContent({ message: { thinking: 'fallback' } }), 'fallback');
});
