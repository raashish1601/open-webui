const IN_PROGRESS_REASONING_OPEN = '<details type="reasoning" done="false">';
const DETAILS_CLOSE = '</details>';

const escapeHtml = (value) =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');

export const getOpenAIReasoningContent = (choice = {}) =>
	choice?.delta?.reasoning_content ??
	choice?.delta?.reasoning ??
	choice?.delta?.thinking ??
	choice?.message?.reasoning_content ??
	choice?.message?.reasoning ??
	choice?.message?.thinking ??
	'';

export const appendReasoningDelta = (content = '', reasoningDelta = '') => {
	const baseContent = content ?? '';

	if (!reasoningDelta) {
		return baseContent;
	}

	const escapedDelta = escapeHtml(reasoningDelta);
	const openIndex = baseContent.lastIndexOf(IN_PROGRESS_REASONING_OPEN);
	const closeIndex = baseContent.lastIndexOf(DETAILS_CLOSE);

	if (openIndex !== -1 && closeIndex > openIndex) {
		const trailingContent = baseContent.slice(closeIndex + DETAILS_CLOSE.length);
		if (trailingContent.trim() === '') {
			const contentBeforeClose = baseContent.slice(0, closeIndex);
			const trimmedContentBeforeClose = contentBeforeClose.endsWith('\n')
				? contentBeforeClose.slice(0, -1)
				: contentBeforeClose;
			return `${trimmedContentBeforeClose}${escapedDelta}\n${baseContent.slice(closeIndex)}`;
		}
	}

	const separator = baseContent && !baseContent.endsWith('\n') ? '\n' : '';
	return `${baseContent}${separator}${IN_PROGRESS_REASONING_OPEN}
<summary>Thinking...</summary>
${escapedDelta}
</details>
`;
};
