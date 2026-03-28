import { describe, expect, it, vi } from 'vitest';

import { createSingleFlightAction } from './create-single-flight-action';

describe('createSingleFlightAction', () => {
	it('runs only one concurrent invocation at a time', async () => {
		let resolveAction!: (value: string) => void;
		const action = vi.fn(
			() =>
				new Promise<string>((resolve) => {
					resolveAction = resolve;
				})
		);

		const singleFlightAction = createSingleFlightAction(action);

		const firstCall = singleFlightAction('chat-1');
		const secondCall = singleFlightAction('chat-1');

		expect(action).toHaveBeenCalledTimes(1);
		expect(secondCall).resolves.toBeUndefined();

		resolveAction('deleted');

		await expect(firstCall).resolves.toBe('deleted');
	});

	it('notifies when pending state changes', async () => {
		const pendingChanges: boolean[] = [];
		const singleFlightAction = createSingleFlightAction(
			async () => 'ok',
			(pending) => pendingChanges.push(pending)
		);

		await expect(singleFlightAction()).resolves.toBe('ok');

		expect(pendingChanges).toEqual([true, false]);
	});
});
