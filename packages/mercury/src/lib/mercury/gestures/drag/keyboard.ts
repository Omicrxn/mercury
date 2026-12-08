import { addDomEvent, type Point, type VisualElementDragControls } from 'motion';
import type { MercuryNode } from '../../node.js';
import { isRefObject } from '../../utils.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Props = Record<string, any>;

const ARROW_KEYS: Record<string, Point> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 }
};

/** The motion value drag writes to on an axis: `_dragX`/`_dragY`, or the element's `x`/`y`. */
function axisValue(node: MercuryNode, axis: 'x' | 'y', props: Props) {
	const external = props[`_drag${axis.toUpperCase()}`];
	return external ?? node.visualElement.getValue(axis, props.initial?.[axis] ?? 0);
}

/**
 * Where arrow keys can move the element, from its live box: measuring the
 * layout again would include the drag offset it already has.
 */
function keyboardRange(node: MercuryNode, axis: 'x' | 'y', props: Props, offset: number) {
	const { dragConstraints } = props;
	if (!dragConstraints || typeof dragConstraints === 'function') return undefined;
	const [start, end] = axis === 'x' ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
	if (!isRefObject(dragConstraints)) {
		return { min: dragConstraints[start] ?? -Infinity, max: dragConstraints[end] ?? Infinity };
	}
	const area = dragConstraints.current;
	if (!area) return undefined;
	const box = node.element.getBoundingClientRect();
	const bounds = area.getBoundingClientRect();
	// Headless drag (`_dragX`) doesn't move the element itself.
	const moved = props[`_drag${axis.toUpperCase()}`] ? 0 : offset;
	return { min: bounds[start] - box[start] + moved, max: bounds[end] - box[end] + moved };
}

/**
 * Mercury addition: a focused draggable element moves with the arrow keys
 * (Shift for bigger steps), within its constraints, so drag isn't pointer-only.
 */
export function addKeyboardDrag(node: MercuryNode, controls: VisualElementDragControls) {
	const onKeyDown = (event: KeyboardEvent) => {
		const props = node.visualElement.getProps();
		const { drag, dragKeyboard = true } = props;
		const direction = ARROW_KEYS[event.key];
		if (
			!drag ||
			dragKeyboard === false ||
			!direction ||
			event.target !== node.element ||
			controls.isDragging
		) {
			return;
		}
		event.preventDefault();
		const step = (typeof dragKeyboard === 'number' ? dragKeyboard : 10) * (event.shiftKey ? 5 : 1);

		for (const axis of ['x', 'y'] as const) {
			if (!direction[axis] || (drag !== true && drag !== axis)) continue;
			const value = axisValue(node, axis, props);
			const offset = parseFloat(value.get()) || 0;
			let next = offset + direction[axis] * step;
			const range = keyboardRange(node, axis, props, offset);
			if (range)
				next = Math.max(Math.min(next, Math.max(range.max, offset)), Math.min(range.min, offset));
			value.stop();
			value.set(next);
		}
	};
	return addDomEvent(node.element, 'keydown', onKeyDown as EventListener, { passive: false });
}
