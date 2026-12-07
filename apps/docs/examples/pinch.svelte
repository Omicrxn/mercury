<script lang="ts">
	import { mercury } from '@omicrxn/mercury';

	let area = $state<HTMLElement>();
	let lastScale = $state(1);
</script>

<div class="flex w-full max-w-[400px] flex-col items-center gap-4">
	<h2 class="text-xl font-bold">Pinch</h2>
	<p class="text-sm text-muted-foreground">
		Pinch with two fingers or a trackpad to scale and rotate the card, and drag it around.
	</p>
	<div
		bind:this={area}
		class="flex h-72 w-full items-center justify-center overflow-hidden rounded-md border-2 border-dashed border-demo-stroke"
	>
		{#if area}
			<div
				data-testid="pinchable"
				class="flex size-28 items-center justify-center rounded-xl border border-demo-stroke bg-demo-fill text-sm font-medium text-demo-fill-foreground select-none"
				{@attach mercury({
					drag: true,
					dragConstraints: area,
					pinch: {
						scale: { min: 0.75, max: 2.5 },
						rotate: { snap: 15 },
						onEnd: (_event, info) => (lastScale = info.scale)
					},
					whilePinch: { boxShadow: '0 12px 32px rgba(0, 0, 0, 0.25)' }
				})}
			>
				×<span data-testid="pinch-scale">{lastScale.toFixed(2)}</span>
			</div>
		{/if}
	</div>
</div>
