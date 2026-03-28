export function createSingleFlightAction<TArgs extends unknown[], TResult>(
	action: (...args: TArgs) => Promise<TResult>,
	onPendingChange?: (pending: boolean) => void
): (...args: TArgs) => Promise<TResult | undefined> {
	let inFlight: Promise<TResult> | null = null;

	return async (...args: TArgs) => {
		if (inFlight) {
			return undefined;
		}

		onPendingChange?.(true);
		inFlight = action(...args);

		try {
			return await inFlight;
		} finally {
			inFlight = null;
			onPendingChange?.(false);
		}
	};
}
