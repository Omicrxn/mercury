<script lang="ts">
	import { mercury } from '$lib/index.js';
	import { motionValue, transformValue } from 'motion';

	let enabled = $state(true);
	// Headless drag: the drag writes to `dialX`, which rotates the dial instead of moving it.
	const dialX = motionValue(0);
	const rotate = transformValue(() => dialX.get() * 2);
</script>

<div class="flex w-full max-w-[400px] flex-col items-center gap-4">
	<h2 class="text-xl font-bold">Drag SVG</h2>
	<p class="text-sm text-slate-600">
		SVG shapes drag too. Dragging past the middle turns drag off mid-gesture.
	</p>
	<svg viewBox="0 0 400 200" class="w-full rounded-md border-2 border-blue-500">
		<circle
			data-testid="svg-handle"
			cx="100"
			cy="100"
			r="30"
			class="fill-blue-200 stroke-slate-500"
			{@attach mercury({
				drag: enabled,
				dragMomentum: false,
				onDrag: (_event, info) => {
					if (info.offset.x > 150) enabled = false;
				}
			})}
		/>
	</svg>
	<div
		data-testid="dial"
		class="flex size-20 items-center justify-center rounded-full border-2 border-slate-500 bg-blue-200 text-xs"
		{@attach mercury({ drag: 'x', _dragX: dialX, dragMomentum: false, style: { rotate } })}
	>
		<span class="h-8 w-1 -translate-y-4 rounded bg-slate-700"></span>
	</div>
	<button
		type="button"
		data-testid="reset"
		class="min-h-11 rounded-md border border-slate-500 px-3 text-sm"
		onclick={() => (enabled = true)}>Enable drag ({enabled ? 'on' : 'off'})</button
	>
</div>
