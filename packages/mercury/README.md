# Mercury

**Mercury** is [Motion](https://motion.dev/) for Svelte 5. It runs Motion's own engine (animation state, variants, gestures, drag, pinch and layout projection) behind Svelte **attachments** and **transitions**. You use Motion's props in Svelte, with no wrapper components.

## Documentation

- [Introduction](https://mercury.uialchemy.com/docs)
- [Getting Started](https://mercury.uialchemy.com/docs/getting-started)
- [Coming from Motion](https://mercury.uialchemy.com/docs/api/coming-from-motion)
- [Motion functions](https://mercury.uialchemy.com/docs/api/motion-functions)
- [Examples](https://mercury.uialchemy.com/docs/examples)

## Mental model

| motion/react                                          | Mercury                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `<motion.div initial animate exit whileHover drag …>` | `<div {@attach mercury({ initial, animate, exit, whileHover, drag, … })}>`           |
| `<AnimatePresence>`                                   | `transition:presence` on the element                                                 |
| `layout` / `layoutId`                                 | `mercury({ layout, layoutId })` or `layout.props(id?)`, in a `layout(trigger)` group |
| `<MotionConfig>`                                      | `{@attach motionConfig({ … })}`                                                      |
| `useScroll()`                                         | `scrollValues()`                                                                     |
| `useDragControls()`                                   | `createDragControls()`                                                               |

## Features

- **Motion's props:** `initial`, `animate`, `exit`, `transition` (springs, keyframes, per-value transitions) and `transitionEnd`.
- **Variants:** named states that pass down to children, with `staggerChildren`, `delayChildren` and `when`.
- **Gestures:** `whileHover`, `whileTap` (double tap, long press and repeat through `tap`), `whileFocus`, `whileInView` with `viewport`, pan, `pinch` with `whilePinch`, and Motion's full drag gesture (constraints, elasticity, momentum, snap to origin and drag controls). A focused draggable element also moves with the arrow keys.
- **Presence animations:** enter and exit with `transition:presence`, including `mode` (`sync`, `wait`, `popLayout`), `anchorX`, `anchorY`, `custom` and `onExitComplete`.
- **Layout animations:** Motion's layout engine animates size and position changes, and shared `layoutId` elements morph into each other.
- **Motion values:** render motion values with `style`, and get scroll-linked values from `scrollValues()`.
- **Reduced motion:** follows the user's `prefers-reduced-motion` setting. `motionConfig` can override it for `mercury()` elements.

## Requirements

- Svelte 5.29 or later
- Motion 15 (peer dependency)

## Installation

```bash
npm install @omicrxn/mercury motion
# or
pnpm add @omicrxn/mercury motion
```

## Usage

### Animate

```svelte
<script lang="ts">
	import { mercury } from '@omicrxn/mercury';
	let open = $state(false);
</script>

<div
	{@attach mercury({
		initial: { opacity: 0 },
		animate: { opacity: 1, scale: open ? 1.5 : 1 },
		whileHover: { scale: 1.1 },
		whileTap: { scale: 0.95 },
		transition: { type: 'spring', bounce: 0.25 }
	})}
></div>
```

An attachment re-runs when the state it reads changes. Each run updates the element's Motion node, like a React re-render. Only the values that changed animate, and gestures in progress keep going.

### Variants

```svelte
<ul {@attach mercury({ initial: 'closed', animate: open ? 'open' : 'closed', variants: list })}>
	{#each items as item (item.id)}
		<li {@attach mercury({ variants: listItem })}>{item.label}</li>
	{/each}
</ul>
```

### Enter / exit

```svelte
<script lang="ts">
	import { mercury, presence } from '@omicrxn/mercury';
	let show = $state(true);
</script>

{#if show}
	<div
		transition:presence
		{@attach mercury({
			initial: { opacity: 0, y: 25 },
			animate: { opacity: 1, y: 0 },
			exit: { opacity: 0, y: 25 }
		})}
	>
		Hello
	</div>
{/if}
```

You can also skip the attachment. Then the element animates from `initial` to its CSS styles, and from its CSS styles to `exit`: `transition:presence={{ initial: { opacity: 0 }, exit: { opacity: 0 } }}`.

### Layout animations

```svelte
<script lang="ts">
	import { layout, mercury } from '@omicrxn/mercury';

	let justify = $state('start');
	layout(() => justify, { transition: { duration: 0.4 } });
</script>

<div class="flex" style="justify-content: {justify};">
	<div {@attach mercury({ layout: true })} class="h-16 w-16 rounded-md bg-blue-300"></div>
</div>
```

`layout(trigger)` says which state changes the layout, like Motion's `layoutDependency`. Elements with `layout` or `layoutId` (or `layout.props()`) animate to their new size and position. Two elements with the same `layoutId` morph into each other. Attach the group with `{@attach}` to limit it to a container, or wrap a one-off change in `layout.animate(() => { ... })`.

### Drag

```svelte
<div bind:this={container}>
	<div
		{@attach mercury({ drag: true, dragConstraints: container, whileDrag: { scale: 1.1 } })}
	></div>
</div>
```

## API

| Export               | Description                                                                                                     |
| -------------------- | --------------------------------------------------------------------------------------------------------------- |
| `mercury`            | Attachment taking Motion's component props                                                                      |
| `presence`           | Svelte transition that works like Motion's `AnimatePresence`, for one element                                   |
| `layout`             | Layout animations: `layout(trigger, options)`, `layout.props(id?, options?)`, `layout.animate(update, options)` |
| `motionConfig`       | Attachment that works like Motion's `MotionConfig`, for the elements inside                                     |
| `scrollValues`       | Scroll position and progress as motion values, like Motion's `useScroll()`                                      |
| `createDragControls` | Start a drag from another element, like Motion's `useDragControls()`                                            |
| `GooeyEffect`        | SVG "gooey" filter component                                                                                    |

Import everything else from `motion`: `animate()` and timeline sequences, motion values, effects, `stagger`, easing functions and utilities. They work on the same elements Mercury animates. See [Motion functions](https://mercury.uialchemy.com/docs/api/motion-functions).

## Acknowledgments

Thanks to the creators and maintainers of [Svelte](https://svelte.dev/) and [Motion](https://motion.dev/). Mercury's gesture features follow Motion's (MIT). Thanks also to [@Char2sGu](https://github.com/Char2sGu) for helping bring layout projection into the library.

## License

MIT
