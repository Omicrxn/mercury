import {
	PanSession,
	VisualElementDragControls,
	addDomEvent,
	addPinchListeners,
	addPointerEvent,
	animate,
	createDragMeasureNode,
	extractEventInfo,
	frame,
	hover,
	inView,
	isElementKeyboardAccessible,
	press,
	type EventInfo,
	type PanInfo,
	type PinchInfo,
	type PinchProps,
	type Point
} from 'motion';
import { ensureProjectionNode, releaseProjectionNode } from '../layout-engine.js';
import type { MercuryNode } from '../node.js';
import { isRefObject } from './events.js';

// Mercury's take on Motion's gesture features (framer-motion, MIT, Copyright (c)
// 2018 Framer B.V.): each one listens on the element with Motion's gesture
// primitives and flips the matching `while*` state of the element's animation
// state, so Motion decides what animates.

/* eslint-disable @typescript-eslint/no-explicit-any */
type Props = Record<string, any>;
type Styled = HTMLElement | SVGElement;

export interface Feature {
	mount(): void;
	update(): void;
	unmount(): void;
}

interface FeatureDefinition {
	isEnabled: (props: Props, node: MercuryNode) => boolean;
	create: (node: MercuryNode) => Feature;
}

/**
 * Toggle `while{gesture}` and fire `on{gesture}{lifecycle}`, e.g. `onHoverStart`
 * or, with an empty lifecycle, `onTap`. A repeat fires the callback but leaves
 * `while{gesture}` active.
 */
function handleGestureEvent(
	node: MercuryNode,
	event: PointerEvent,
	gesture: 'Hover' | 'Tap',
	lifecycle: 'Start' | 'End' | 'Cancel' | '',
	isRepeat = false
) {
	const { visualElement } = node;
	const props = visualElement.getProps();
	const whileKey = `while${gesture}`;
	if (!isRepeat && props[whileKey]) {
		visualElement.animationState.setActive(whileKey, lifecycle === 'Start');
	}
	const callback = props[`on${gesture}${lifecycle}`];
	if (callback) frame.postRender(() => callback(event, extractEventInfo(event)));
}

class HoverGesture implements Feature {
	private stop?: () => void;
	constructor(private node: MercuryNode) {}

	mount() {
		this.stop = hover(this.node.element, (_element, startEvent) => {
			handleGestureEvent(this.node, startEvent, 'Hover', 'Start');
			return (endEvent) => handleGestureEvent(this.node, endEvent, 'Hover', 'End');
		});
	}

	update() {}

	unmount() {
		this.stop?.();
	}
}

class PressGesture implements Feature {
	private stop?: () => void;
	private addedTabIndex = false;
	/** `press()` reads its options on each press, so this object is updated in place. */
	private options: Record<string, unknown> = {};
	constructor(private node: MercuryNode) {}

	private handle(event: PointerEvent, lifecycle: 'Start' | '' | 'Cancel', isRepeat = false) {
		const { element } = this.node;
		if (element instanceof HTMLButtonElement && element.disabled) return;
		handleGestureEvent(this.node, event, 'Tap', lifecycle, isRepeat);

		const legacyEnd = lifecycle !== 'Start' && !isRepeat ? this.node.legacy.onTapEnd : undefined;
		if (legacyEnd) frame.postRender(() => legacyEnd(event));
	}

	mount() {
		this.update();
		this.stop = press(
			this.node.element,
			(_element, startEvent) => {
				this.handle(startEvent, 'Start');
				return {
					onComplete: (endEvent, { success }) => this.handle(endEvent, success ? '' : 'Cancel'),
					// `tap: { repeat }`: `onTap` fires on every repeat while `whileTap` holds.
					onRepeat: () => this.handle(startEvent, '', true)
				};
			},
			this.options
		);

		// Like Motion, make tappable elements reachable by keyboard (press() handles Enter).
		const { element } = this.node;
		if (!element.hasAttribute('tabindex') && !isElementKeyboardAccessible(element)) {
			element.setAttribute('tabindex', '0');
			this.addedTabIndex = true;
		}
	}

	update() {
		const { globalTapTarget, propagate, tap } = this.node.visualElement.getProps();
		const { options } = this;
		for (const key in options) delete options[key];
		Object.assign(options, tap, {
			useGlobalTarget: globalTapTarget,
			stopPropagation: propagate?.tap === false
		});
	}

	unmount() {
		this.stop?.();
		if (this.addedTabIndex) this.node.element.removeAttribute('tabindex');
	}
}

class FocusGesture implements Feature {
	private isActive = false;
	private stop?: () => void;
	constructor(private node: MercuryNode) {}

	private onFocus() {
		let isFocusVisible = false;
		// whileFocus follows :focus-visible, so it matches the browser's own focus ring.
		try {
			isFocusVisible = this.node.element.matches(':focus-visible');
		} catch {
			isFocusVisible = true;
		}
		if (!isFocusVisible) return;
		this.node.visualElement.animationState.setActive('whileFocus', true);
		this.isActive = true;
	}

	private onBlur() {
		if (!this.isActive) return;
		this.node.visualElement.animationState.setActive('whileFocus', false);
		this.isActive = false;
	}

	mount() {
		const stopFocus = addDomEvent(this.node.element, 'focus', () => this.onFocus());
		const stopBlur = addDomEvent(this.node.element, 'blur', () => this.onBlur());
		this.stop = () => {
			stopFocus();
			stopBlur();
		};
	}

	update() {}

	unmount() {
		this.stop?.();
	}
}

const viewportKey = ({ viewport = {} }: Props) => [
	viewport.root?.current,
	viewport.margin,
	viewport.amount,
	viewport.once
];

class InViewFeature implements Feature {
	private stop?: () => void;
	private hasEnteredView = false;
	private isInView = false;
	private key: unknown[] = [];
	constructor(private node: MercuryNode) {}

	private start() {
		this.stop?.();
		const props = this.node.visualElement.getProps();
		this.key = viewportKey(props);
		const { root, margin, amount = 'some' } = props.viewport ?? {};
		this.stop = inView(
			this.node.element,
			(_element, entry) => {
				this.change(true, entry);
				return (leaveEntry) => this.change(false, leaveEntry);
			},
			{ root: root?.current ?? undefined, margin, amount }
		);
	}

	private change(isIntersecting: boolean, entry: IntersectionObserverEntry) {
		if (this.isInView === isIntersecting) return;
		this.isInView = isIntersecting;

		const props = this.node.visualElement.getProps();
		// With `once`, stay in the in-view state after the first entry.
		if (props.viewport?.once && !isIntersecting && this.hasEnteredView) return;
		if (isIntersecting) this.hasEnteredView = true;

		this.node.visualElement.animationState.setActive('whileInView', isIntersecting);

		const callback = isIntersecting ? props.onViewportEnter : props.onViewportLeave;
		callback?.(entry);

		const legacyExit = this.node.legacy.scrollExit;
		if (!isIntersecting && legacyExit) {
			frame.postRender(() => animate(this.node.element, legacyExit.target, legacyExit.transition));
		}
	}

	mount() {
		this.start();
	}

	update() {
		const next = viewportKey(this.node.visualElement.getProps());
		if (next.some((value, i) => value !== this.key[i])) this.start();
	}

	unmount() {
		this.stop?.();
		this.hasEnteredView = false;
		this.isInView = false;
	}
}

class PanGesture implements Feature {
	private session?: PanSession;
	private stop?: () => void;
	constructor(private node: MercuryNode) {}

	private createHandlers() {
		const { onPanSessionStart, onPanStart, onPan, onPanEnd } = this.node.visualElement.getProps();
		const asyncHandler =
			(handler?: (event: Event, info: PanInfo) => void) =>
			(event: Event, info: PanInfo) => {
				if (handler) frame.update(() => handler(event, info), false, true);
			};
		return {
			onSessionStart: asyncHandler(onPanSessionStart),
			onStart: asyncHandler(onPanStart),
			onMove: asyncHandler(onPan),
			onEnd: (event: Event, info: PanInfo) => {
				delete this.session;
				if (onPanEnd) frame.postRender(() => onPanEnd(event, info));
			}
		};
	}

	mount() {
		const { element, visualElement } = this.node;
		this.stop = addPointerEvent(element, 'pointerdown', (event) => {
			this.session = new PanSession(event as PointerEvent, this.createHandlers(), {
				transformPagePoint: visualElement.getTransformPagePoint(),
				contextWindow: element.ownerDocument.defaultView as Window & typeof globalThis
			});
		});
	}

	update() {
		this.session?.updateHandlers(this.createHandlers());
	}

	unmount() {
		this.stop?.();
		this.session?.end();
	}
}

/**
 * Drag and pinch both set `touch-action` so touches move the element rather than
 * the page. Pinch needs every touch (`none`), so it wins; once neither wants it,
 * the element's own value comes back.
 */
const touchActions = new WeakMap<Styled, { original: string; drag?: string; pinch?: string }>();

function setTouchAction(element: Styled, owner: 'drag' | 'pinch', value: string | undefined) {
	let state = touchActions.get(element);
	if (!state) {
		if (value === undefined) return;
		touchActions.set(element, (state = { original: element.style.touchAction }));
	}
	state[owner] = value;
	const next = state.pinch ?? state.drag;
	if (next === undefined) {
		element.style.touchAction = state.original;
		touchActions.delete(element);
	} else {
		element.style.touchAction = next;
	}
}

const DRAG_STYLES = ['userSelect', 'webkitUserSelect', 'webkitTouchCallout'] as const;

const ARROW_KEYS: Record<string, Point> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 }
};

type Range = { min: number; max: number };

class DragGesture implements Feature {
	private controls: VisualElementDragControls;
	private removeGroupControls = () => {};
	private removeListeners = () => {};
	private removeKeyListener = () => {};
	private releaseMeasureNode?: () => void;
	private dragControls: unknown;
	private prevDrag: unknown;
	private savedStyles?: Record<string, string>;
	private ownsProjection = false;
	constructor(private node: MercuryNode) {
		this.controls = new VisualElementDragControls(node.visualElement);
	}

	private subscribeControls() {
		const { dragControls } = this.node.visualElement.getProps();
		if (dragControls === this.dragControls) return;
		this.removeGroupControls();
		this.removeGroupControls = () => {};
		this.dragControls = dragControls;
		if (dragControls) this.removeGroupControls = dragControls.subscribe(this.controls);
	}

	/** What Motion's `drag` prop sets on draggable elements, so touch drags don't scroll or select. */
	private applyStyles() {
		const { drag, dragListener } = this.node.visualElement.getProps();
		const element = this.node.element as Styled;
		const style = element.style as unknown as Record<string, string>;
		if (drag && dragListener !== false) {
			this.savedStyles ??= Object.fromEntries(DRAG_STYLES.map((key) => [key, style[key] ?? '']));
			for (const key of DRAG_STYLES) style[key] = 'none';
			setTouchAction(element, 'drag', drag === true ? 'none' : `pan-${drag === 'x' ? 'y' : 'x'}`);
		} else {
			this.restoreStyles();
		}
	}

	private restoreStyles() {
		setTouchAction(this.node.element as Styled, 'drag', undefined);
		if (!this.savedStyles) return;
		const style = (this.node.element as Styled).style as unknown as Record<string, string>;
		for (const key of DRAG_STYLES) style[key] = this.savedStyles[key];
		this.savedStyles = undefined;
	}

	/** The motion value drag writes to on an axis: `_dragX`/`_dragY`, or the element's `x`/`y`. */
	private axisValue(axis: 'x' | 'y', props: Props) {
		const external = props[`_drag${axis.toUpperCase()}`];
		return external ?? this.node.visualElement.getValue(axis, props.initial?.[axis] ?? 0);
	}

	/**
	 * Where arrow keys can move the element, from its live box: measuring the
	 * layout again would include the drag offset it already has.
	 */
	private keyboardRange(axis: 'x' | 'y', props: Props, offset: number): Range | undefined {
		const { dragConstraints } = props;
		if (!dragConstraints || typeof dragConstraints === 'function') return undefined;
		const area = isRefObject(dragConstraints)
			? dragConstraints.current
			: dragConstraints instanceof Element
				? dragConstraints
				: undefined;
		const [start, end] = axis === 'x' ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
		if (area) {
			const box = this.node.element.getBoundingClientRect();
			const bounds = area.getBoundingClientRect();
			// Headless drag (`_dragX`) doesn't move the element itself.
			const moved = props[`_drag${axis.toUpperCase()}`] ? 0 : offset;
			return { min: bounds[start] - box[start] + moved, max: bounds[end] - box[end] + moved };
		}
		return { min: dragConstraints[start] ?? -Infinity, max: dragConstraints[end] ?? Infinity };
	}

	/**
	 * Mercury addition: a focused draggable element moves with the arrow keys
	 * (Shift for bigger steps), within its constraints, so drag isn't pointer-only.
	 */
	private onKeyDown(event: KeyboardEvent) {
		const props = this.node.visualElement.getProps();
		const { drag, dragKeyboard = true } = props;
		const direction = ARROW_KEYS[event.key];
		if (
			!drag ||
			dragKeyboard === false ||
			!direction ||
			event.target !== this.node.element ||
			this.controls.isDragging
		) {
			return;
		}
		event.preventDefault();
		const step = (typeof dragKeyboard === 'number' ? dragKeyboard : 10) * (event.shiftKey ? 5 : 1);

		for (const axis of ['x', 'y'] as const) {
			if (!direction[axis] || (drag !== true && drag !== axis)) continue;
			const value = this.axisValue(axis, props);
			const offset = parseFloat(value.get()) || 0;
			let next = offset + direction[axis] * step;
			const range = this.keyboardRange(axis, props, offset);
			if (range) next = Math.max(Math.min(next, Math.max(range.max, offset)), Math.min(range.min, offset));
			value.stop();
			value.set(next);
		}
	}

	mount() {
		const { element, visualElement } = this.node;
		// Drag measures its constraints and layout through a projection node: the
		// layout engine's for HTML, so drag and layout animations share it, or one
		// that only measures (SVG, or when the layout engine can't make one).
		this.ownsProjection = ensureProjectionNode(element, visualElement);
		if (!visualElement.projection) {
			const [node, release] = createDragMeasureNode(visualElement, element as HTMLElement);
			node.setOptions({ alwaysMeasureLayout: true });
			this.releaseMeasureNode = release;
		}
		this.subscribeControls();
		this.removeListeners = this.controls.addListeners() || (() => {});
		this.removeKeyListener = addDomEvent(
			element,
			'keydown',
			((event: KeyboardEvent) => this.onKeyDown(event)) as EventListener,
			{ passive: false }
		);
		this.applyStyles();
		this.prevDrag = visualElement.getProps().drag;
	}

	update() {
		this.subscribeControls();
		this.applyStyles();
		// Drag turned off mid-gesture (e.g. from `onDrag`) ends it as if released.
		const { drag } = this.node.visualElement.getProps();
		if (this.prevDrag && !drag) this.controls.stop(undefined, undefined, this.prevDrag as never);
		this.prevDrag = drag;
	}

	unmount() {
		this.removeGroupControls();
		this.removeListeners();
		this.removeKeyListener();
		if (!this.controls.isDragging) this.controls.endPanSession();
		this.restoreStyles();
		this.releaseMeasureNode?.();
		if (this.ownsProjection) releaseProjectionNode(this.node.element, this.node.visualElement);
	}
}

const PINCH_VALUES = ['scale', 'rotate', 'x', 'y'] as const;

/**
 * Motion's `pinch` prop: two touches, a trackpad pinch or Safari's gesture events
 * scale (and rotate and move) the element, and `whilePinch` is active meanwhile.
 */
class PinchGesture implements Feature {
	private stop?: () => void;
	constructor(private node: MercuryNode) {}

	mount() {
		const { element, visualElement } = this.node;
		this.update();
		// The latest enabled options, read before each step of a gesture, so a
		// pinch disabled mid-way still calls its `onEnd`.
		let options: PinchProps = {};
		const call =
			(key: 'onStart' | 'onMove' | 'onEnd') =>
			(event: Event, info: PinchInfo) =>
				options[key]?.(event, info);

		this.stop = addPinchListeners(
			element,
			() =>
				PINCH_VALUES.map((key) => visualElement.getValue(key, key === 'scale' ? 1 : 0)) as never,
			() => {
				const { pinch } = visualElement.getProps();
				return pinch && (options = pinch === true ? {} : pinch);
			},
			(_element, event, info) => {
				const setActive = (isActive: boolean) =>
					visualElement.animationState.setActive('whilePinch', isActive);
				setActive(true);
				call('onStart')(event, info);
				return {
					onPinch: call('onMove'),
					onComplete: (event, info) => {
						setActive(false);
						call('onEnd')(event, info);
					}
				};
			}
		);
	}

	update() {
		const { pinch } = this.node.visualElement.getProps();
		setTouchAction(this.node.element as Styled, 'pinch', pinch ? 'none' : undefined);
	}

	unmount() {
		this.stop?.();
		setTouchAction(this.node.element as Styled, 'pinch', undefined);
	}
}

export const featureDefinitions: Record<string, FeatureDefinition> = {
	hover: {
		isEnabled: (p) => Boolean(p.whileHover || p.onHoverStart || p.onHoverEnd),
		create: (node) => new HoverGesture(node)
	},
	press: {
		isEnabled: (p, node) =>
			Boolean(p.whileTap || p.onTap || p.onTapStart || p.onTapCancel || node.legacy.onTapEnd),
		create: (node) => new PressGesture(node)
	},
	focus: {
		isEnabled: (p) => Boolean(p.whileFocus),
		create: (node) => new FocusGesture(node)
	},
	inView: {
		isEnabled: (p) => Boolean(p.whileInView || p.onViewportEnter || p.onViewportLeave),
		create: (node) => new InViewFeature(node)
	},
	pan: {
		isEnabled: (p) => Boolean(p.onPan || p.onPanStart || p.onPanEnd || p.onPanSessionStart),
		create: (node) => new PanGesture(node)
	},
	drag: {
		isEnabled: (p) => Boolean(p.drag || p.dragControls),
		create: (node) => new DragGesture(node)
	},
	pinch: {
		isEnabled: (p) => Boolean(p.pinch),
		create: (node) => new PinchGesture(node)
	}
};

export type { EventInfo };
