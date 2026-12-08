<script lang="ts">
	import { presence } from '$lib/index.js';

	const all = [1, 2, 3, 4];
	let centred = $state([...all]);
	let badged = $state([...all]);
	let pair = $state([...all]);
	let rtl = $state([...all]);

	const exit = {
		opacity: 0,
		scale: 0.8,
		mode: 'popLayout' as const,
		transition: { duration: 0.6 }
	};
	const buttonClass =
		'rounded-md border border-slate-500 bg-blue-200 px-3 py-1.5 text-sm font-medium text-slate-800';
	const chipClass =
		'flex size-12 items-center justify-center rounded-md border border-slate-500 bg-white font-semibold';
</script>

<div class="mx-auto flex max-w-2xl flex-col gap-10 p-8">
	<div class="flex flex-col gap-1">
		<h2 class="text-xl font-bold">Pop Layout</h2>
		<p class="text-sm text-slate-600">
			Each removed chip fades out exactly where it was while the others close the gap.
		</p>
	</div>

	<section class="flex flex-col gap-3">
		<h3 class="font-semibold">Centred container that shrinks</h3>
		<div class="flex justify-center">
			<div data-testid="centred" class="flex gap-2 rounded-lg bg-slate-100 p-2">
				{#each centred as item (item)}
					<div class={chipClass} data-id={item} out:presence={exit}>{item}</div>
				{/each}
			</div>
		</div>
		<div class="flex gap-2">
			<button type="button" class={buttonClass} onclick={() => (centred = centred.slice(1))}>
				Remove first
			</button>
			<button type="button" class={buttonClass} onclick={() => (centred = [...all])}>Reset</button>
		</div>
	</section>

	<section class="flex flex-col gap-3">
		<h3 class="font-semibold">Badge positioned by the card</h3>
		<div class="relative rounded-lg bg-slate-100 p-8">
			<span
				data-testid="badge"
				class="rounded bg-slate-700 px-2 text-xs text-white"
				style="position: absolute; top: 8px; left: 8px">badge</span
			>
			<div class="flex gap-2">
				{#each badged as item (item)}
					<div class={chipClass} data-id={item} out:presence={exit}>{item}</div>
				{/each}
				<span
					data-testid="inner-badge"
					class="rounded bg-slate-700 px-2 text-xs text-white"
					style="position: absolute; right: 8px; bottom: 8px">also</span
				>
			</div>
		</div>
		<div class="flex gap-2">
			<button
				type="button"
				class={buttonClass}
				onclick={() => (badged = badged.filter((i) => i !== 2))}
			>
				Remove 2
			</button>
			<button type="button" class={buttonClass} onclick={() => (badged = [...all])}>Reset</button>
		</div>
	</section>

	<section class="flex flex-col gap-3">
		<h3 class="font-semibold">Two leave at once</h3>
		<div data-testid="pair" class="flex justify-center gap-2 rounded-lg bg-slate-100 p-2">
			{#each pair as item (item)}
				<div class={chipClass} data-id={item} out:presence={exit}>{item}</div>
			{/each}
		</div>
		<div class="flex gap-2">
			<button
				type="button"
				class={buttonClass}
				onclick={() => (pair = pair.filter((i) => i !== 2 && i !== 3))}
			>
				Remove 2 and 3
			</button>
			<button type="button" class={buttonClass} onclick={() => (pair = [...all])}>Reset</button>
		</div>
	</section>

	<section class="flex flex-col gap-3">
		<h3 class="font-semibold">Right to left, anchored to the end</h3>
		<div dir="rtl" class="flex justify-start">
			<div data-testid="rtl" class="flex gap-2 rounded-lg bg-slate-100 p-2">
				{#each rtl as item (item)}
					<div class={chipClass} data-id={item} out:presence={{ ...exit, anchorX: 'right' }}>
						{item}
					</div>
				{/each}
			</div>
		</div>
		<div class="flex gap-2">
			<button type="button" class={buttonClass} onclick={() => (rtl = rtl.slice(1))}>
				Remove first
			</button>
			<button type="button" class={buttonClass} onclick={() => (rtl = [...all])}>Reset</button>
		</div>
	</section>
</div>
