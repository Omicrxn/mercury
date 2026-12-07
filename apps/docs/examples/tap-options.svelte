<script lang="ts">
	import { mercury } from '@omicrxn/mercury';

	let likes = $state(0);
	let held = $state(0);
	let count = $state(0);

	const pressed = { scale: 0.94, transition: { type: 'spring' as const, stiffness: 600, damping: 30 } };
	const buttonClass =
		'rounded-md border border-demo-stroke bg-demo-fill px-4 py-2 text-sm font-medium text-demo-fill-foreground select-none';
</script>

<div class="flex min-h-80 flex-col justify-center gap-8 p-8">
	<div class="mx-auto flex w-full max-w-2xl flex-col gap-6">
		<div class="flex flex-col gap-1">
			<h2 class="text-xl font-bold">Tap Options</h2>
			<p class="text-sm text-muted-foreground">
				Double tap, long press and a stepper that repeats while held.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-6">
			<button
				type="button"
				data-testid="double"
				class={buttonClass}
				{@attach mercury({ tap: { count: 2 }, whileTap: pressed, onTap: () => likes++ })}
			>
				Double tap · <span data-testid="double-value">{likes}</span>
			</button>

			<button
				type="button"
				data-testid="hold"
				class={buttonClass}
				{@attach mercury({ tap: { hold: 0.5 }, whileTap: pressed, onTap: () => held++ })}
			>
				Hold 0.5s · <span data-testid="hold-value">{held}</span>
			</button>

			<button
				type="button"
				data-testid="repeat"
				class={buttonClass}
				{@attach mercury({ tap: { repeat: 0.1 }, whileTap: pressed, onTap: () => count++ })}
			>
				Hold to count · <span data-testid="repeat-value">{count}</span>
			</button>
		</div>
	</div>
</div>
