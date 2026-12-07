export const isRefObject = (ref: unknown): ref is { current: Element | null } =>
	Boolean(ref) && typeof ref === 'object' && Object.prototype.hasOwnProperty.call(ref, 'current');

/** Normalizes an element or `{ current }` ref to a ref. */
export const toRef = (value: unknown): { current: Element | null } | undefined => {
	if (!value) return undefined;
	if (typeof Element !== 'undefined' && value instanceof Element) return { current: value };
	return isRefObject(value) ? value : undefined;
};
