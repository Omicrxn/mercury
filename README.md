# Mercury

Mercury is an animation library for Svelte 5. It brings [Motion](https://motion.dev/) to Svelte in a way that fits how Svelte works.

Motion sets a high bar for animation in React. Porting its patterns to Svelte often leads to wrapper components, odd edge cases and extra code. Mercury avoids that by running Motion's own engine behind Svelte attachments and transitions.

## What it does

- **Attachments, not components.** You add animations to an element with `{@attach mercury({ ... })}`. There's no `<motion.div>` to wrap your markup in.
- **Motion's props.** `initial`, `animate`, `exit`, variants, `while*` gestures, drag, pinch and layout work as Motion documents them, so Motion's docs apply.
- **Enter and exit animations.** `transition:presence` plays an element's exit before Svelte removes it, like Motion's `AnimatePresence`.
- **Layout animations.** Elements animate to a new size and position, and elements that share a `layoutId` morph into each other.
- **The rest of Motion.** Import `animate()`, timeline sequences, motion values, effects, [easing functions](https://motion.dev/docs/easing-functions) and utilities from `motion`. They work on the same elements Mercury animates.

## Philosophy

Mercury should feel like Svelte. It builds on Svelte's reactivity, attachments and transitions instead of copying patterns from other frameworks. The goals are:

- **Predictable.** Animations run on Motion's motion values, transitions and layout projection, so they behave the same way Motion's do.
- **Easy to adopt.** You can add it to existing components and layouts without restructuring them.
- **Fast.** It adds little on top of Motion and keeps the UI responsive.

## Documentation

- [Docs](https://mercury.uialchemy.com/docs)
- [Getting Started](https://mercury.uialchemy.com/docs/getting-started)
- [Coming from Motion](https://mercury.uialchemy.com/docs/api/coming-from-motion)
- [Motion functions](https://mercury.uialchemy.com/docs/api/motion-functions)
- [Examples](https://mercury.uialchemy.com/docs/examples)

## Installation

```bash
npm install @omicrxn/mercury motion
# or
pnpm add @omicrxn/mercury motion
# or
yarn add @omicrxn/mercury motion
```

Mercury needs Svelte 5.29 or later and Motion 15.

## Usage

```svelte
<script lang="ts">
	import { mercury } from '@omicrxn/mercury';
</script>

<div
	class="h-16 w-16 rounded-md bg-blue-300"
	{@attach mercury({
		initial: { opacity: 0 },
		animate: { opacity: 1, scale: 1.5 },
		whileHover: { scale: 1.6 },
		transition: { ease: 'circInOut', duration: 1 }
	})}
></div>
```

## Acknowledgments

Thanks to the creators and maintainers of [Svelte](https://svelte.dev/) and [Motion](https://motion.dev/), and to [@Char2sGu](https://github.com/Char2sGu) for helping bring layout projection into the library.

## License

MIT
