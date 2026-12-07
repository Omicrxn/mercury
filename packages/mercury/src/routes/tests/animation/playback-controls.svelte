<script lang="ts">
	import { mercury, motionConfig, type AnimationInstance } from '$lib/index.js';

	let animation = $state<AnimationInstance>();
	let status = $state('idle');

	const buttonClass =
		'min-h-11 rounded-md border border-slate-500 bg-blue-200 px-4 text-sm font-medium text-slate-800';
</script>

<div class="flex w-full max-w-md flex-col gap-6">
	<h2 class="text-xl font-bold">Playback Controls</h2>

	<div class="h-16 w-full rounded-md border border-dashed border-slate-500 p-2">
		<div
			data-testid="track"
			class="size-12 rounded-md border border-slate-500 bg-blue-200"
			{@attach mercury({
				animate: { x: 300 },
				transition: { duration: 1.2, ease: 'linear' },
				instance: (instance) => {
					animation = instance;
					status = 'running';
					instance.finished.then(() => (status = 'finished'));
				}
			})}
		></div>
	</div>

	<div class="flex items-center gap-3">
		<button type="button" class={buttonClass} onclick={() => animation?.pause()}>Pause</button>
		<button type="button" class={buttonClass} onclick={() => animation?.play()}>Play</button>
		<span class="text-sm" data-testid="status">{status}</span>
		<span class="text-sm" data-testid="completed">{animation?.completed ? 'completed' : ''}</span>
	</div>

	<p class="text-sm text-slate-600">With <code>skipAnimations</code>, this one is already there:</p>
	<div {@attach motionConfig({ skipAnimations: true })}>
		<div
			data-testid="skipped"
			class="size-12 rounded-md border border-slate-500 bg-blue-200"
			{@attach mercury({ animate: { x: 300 }, transition: { duration: 2 } })}
		></div>
	</div>
</div>
