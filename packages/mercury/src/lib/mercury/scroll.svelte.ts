import {
	bindAccelerate,
	cancelFrame,
	frame,
	motionValue,
	scroll,
	supportsScrollTimeline,
	type AnimationPlaybackControlsWithThen,
	type MotionValue
} from 'motion';
import type { ElementRef } from './animation-interface.js';

type Getter<T> = T | (() => T);

export interface ScrollValuesOptions {
	/** The scrollable element to track. Defaults to the page. */
	container?: Getter<ElementRef>;
	/** Track this element's progress through the container instead of the container's scroll. */
	target?: Getter<ElementRef>;
	axis?: 'x' | 'y';
	/** Motion's scroll offsets, e.g. `['start end', 'end start']`. */
	offset?: NonNullable<Parameters<typeof scroll>[1]>['offset'];
}

export interface ScrollValues {
	scrollX: MotionValue<number>;
	scrollY: MotionValue<number>;
	scrollXProgress: MotionValue<number>;
	scrollYProgress: MotionValue<number>;
	/**
	 * The maximum scroll offset of each axis, so the distance from the end of the
	 * container is `scrollYLength.get() - scrollY.get()`.
	 */
	scrollXLength: MotionValue<number>;
	scrollYLength: MotionValue<number>;
}

const resolve = (value: Getter<ElementRef>): Element | null | undefined => {
	const ref = typeof value === 'function' ? value() : value;
	if (!ref) return undefined;
	return ref instanceof Element ? ref : ref.current;
};

/**
 * Like Motion's `useScroll()`: where the browser has `ScrollTimeline`, a progress
 * value rendered with `mercury({ style })` is played by the browser, off the main
 * thread, instead of being set on every scroll event. Only for a container's own
 * scroll: tracking a `target` or custom `offset` stays in JS.
 */
function accelerate(axis: 'x' | 'y', options: ScrollValuesOptions) {
	if (typeof window === 'undefined' || options.target || options.offset) return undefined;
	if (!supportsScrollTimeline()) return undefined;
	return {
		bind: bindAccelerate,
		factory: (animation: AnimationPlaybackControlsWithThen) => {
			let cleanup: VoidFunction | undefined;
			// Wait for a bound container before attaching, rather than tracking the page.
			const start = () => {
				const container = options.container ? resolve(options.container) : undefined;
				if (options.container && !container) {
					frame.read(start);
					return;
				}
				cleanup = scroll(animation, { axis, container: (container ?? undefined) as HTMLElement });
			};
			start();
			return () => {
				cancelFrame(start);
				cleanup?.();
			};
		},
		times: [0, 1],
		keyframes: [0, 1],
		ease: (v: number) => v,
		duration: 1
	};
}

/**
 * Motion's `useScroll()`: motion values for scroll position and progress, to pass to
 * `mercury({ style })` or derive from with Motion's `transformValue` / `mapValue` /
 * `springValue`. Call it in a component's `<script>`; it stops tracking when the
 * component is destroyed. `container` and `target` accept getters, so they can point
 * at elements bound with `bind:this`.
 */
export function scrollValues(options: ScrollValuesOptions = {}): ScrollValues {
	const values: ScrollValues = {
		scrollX: motionValue(0),
		scrollY: motionValue(0),
		scrollXProgress: motionValue(0),
		scrollYProgress: motionValue(0),
		scrollXLength: motionValue(0),
		scrollYLength: motionValue(0)
	};
	values.scrollXProgress.accelerate = accelerate('x', options);
	values.scrollYProgress.accelerate = accelerate('y', options);

	$effect(() => {
		const container = options.container ? resolve(options.container) : undefined;
		const target = options.target ? resolve(options.target) : undefined;
		// Wait for bound elements.
		if ((options.container && !container) || (options.target && !target)) return;

		return scroll(
			(_progress, { x, y }) => {
				values.scrollX.set(x.current);
				values.scrollXProgress.set(x.progress);
				values.scrollXLength.set(x.scrollLength);
				values.scrollY.set(y.current);
				values.scrollYProgress.set(y.progress);
				values.scrollYLength.set(y.scrollLength);
			},
			{
				container: (container ?? undefined) as HTMLElement | undefined,
				target: target ?? undefined,
				axis: options.axis,
				offset: options.offset
			}
		);
	});

	return values;
}
