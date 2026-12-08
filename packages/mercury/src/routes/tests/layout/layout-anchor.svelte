<script lang="ts">
	import { layout, mercury } from '$lib/index.js';

	let wide = $state(false);
	const group = layout(() => wide);

	const parent = { layout: true, transition: { duration: 0.8, ease: 'easeInOut' as const } };
	const buttonClass =
		'rounded-md border border-slate-500 bg-blue-200 px-4 py-2 text-sm font-medium text-slate-800';
</script>

<div class="flex min-h-80 flex-col justify-center gap-8 p-8">
	<div {@attach group} class="mx-auto flex w-full max-w-2xl flex-col gap-6">
		<div class="flex flex-col gap-1">
			<h2 class="text-xl font-bold">Layout Anchor</h2>
			<p class="text-sm text-slate-600">
				Each card grows from its left edge, with a dot centred inside. Anchored to the card's
				centre, the dot stays centred while the card animates; anchored to the top-left corner (the
				default), it runs ahead of the card.
			</p>
		</div>

		{#each [{ label: 'Top-left (default)', anchor: undefined }, { label: 'Centre', anchor: { x: 0.5, y: 0.5 } }] as row (row.label)}
			<div class="flex flex-col items-start gap-2">
				<span class="text-sm text-slate-600">{row.label}</span>
				<div
					data-testid="card"
					class="flex h-16 items-center justify-center rounded-md border border-slate-500 bg-blue-200"
					style:width={wide ? '360px' : '120px'}
					{@attach mercury(parent)}
				>
					<div
						data-testid="dot"
						class="size-6 rounded-full bg-slate-700"
						{@attach mercury({
							layout: 'position',
							layoutAnchor: row.anchor,
							transition: { duration: 0.3 }
						})}
					></div>
				</div>
			</div>
		{/each}

		<button type="button" class={buttonClass} onclick={() => (wide = !wide)}>
			{wide ? 'Narrow' : 'Widen'}
		</button>
	</div>
</div>
