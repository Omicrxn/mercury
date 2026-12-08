interface ScopeState {
	count: number;
	listeners: Set<() => void>;
}

const scopes = new WeakMap<Element, ScopeState>();

/** Parent element used to coordinate enter/exit timing within a slot. */
export const getPresenceScope = (element: Element): Element =>
	element.parentElement ?? document.documentElement;

const getScopeState = (scope: Element): ScopeState => {
	const state = scopes.get(scope) ?? { count: 0, listeners: new Set<() => void>() };
	scopes.set(scope, state);
	return state;
};

/** Whether a wait-mode exit is still running in this scope. */
export const hasPendingWaitExit = (element: Element): boolean =>
	(scopes.get(getPresenceScope(element))?.count ?? 0) > 0;

/** Register a wait-mode exit so subsequent enters in the same scope defer. */
export const registerWaitExit = (element: Element): void => {
	getScopeState(getPresenceScope(element)).count += 1;
};

/** Call when a wait-mode exit animation finishes or is cancelled. */
export const completeWaitExit = (element: Element): void => {
	const scope = getPresenceScope(element);
	const state = scopes.get(scope);
	if (!state) return;

	state.count -= 1;

	if (state.count > 0) return;

	const listeners = [...state.listeners];
	scopes.delete(scope);
	for (const listener of listeners) listener();
};

/**
 * Run `fn` once any active wait-mode exit in this scope has finished.
 * Waits one macrotask so out:presence can register in the same commit.
 */
export const runAfterPendingExit = (element: Element, fn: () => void): void => {
	setTimeout(() => {
		if (!hasPendingWaitExit(element)) {
			fn();
			return;
		}
		getScopeState(getPresenceScope(element)).listeners.add(fn);
	}, 0);
};

/**
 * Elements added to the page since the last frame. Svelte inserts an element's
 * replacement before its exit starts, so `popLayout` leaves these out when it measures
 * where the exiting element sat: Motion's PopChild measures before React commits.
 */
const inserted = new Set<Node>();
let observer: MutationObserver | undefined;

function collect(records: MutationRecord[]) {
	if (inserted.size === 0) requestAnimationFrame(() => inserted.clear());
	for (const record of records) record.addedNodes.forEach((node) => inserted.add(node));
}

/** Start recording insertions. Called as soon as Mercury is used, before any exit. */
export function trackInsertions() {
	if (observer || typeof MutationObserver === 'undefined') return;
	observer = new MutationObserver(collect);
	observer.observe(document, { childList: true, subtree: true });
}

/** Whether the node was added to the page since the last frame. */
export function isNewlyInserted(node: Node): boolean {
	if (observer) collect(observer.takeRecords());
	return inserted.has(node);
}
