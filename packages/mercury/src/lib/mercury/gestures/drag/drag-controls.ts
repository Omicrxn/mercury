import type { DragControlOptions, VisualElementDragControls } from 'motion';

/**
 * Lets another element start a drag, e.g. a handle: pass the controls to the
 * draggable element's `dragControls` and call `controls.start(event)` from the
 * handle's `onpointerdown`. Motion's `useDragControls()`.
 */
export class DragControls {
	private componentControls = new Set<VisualElementDragControls>();

	/** @internal */
	subscribe(controls: VisualElementDragControls) {
		this.componentControls.add(controls);
		return () => {
			this.componentControls.delete(controls);
		};
	}

	start(event: PointerEvent, options?: DragControlOptions) {
		this.componentControls.forEach((controls) => controls.start(event, options));
	}

	cancel() {
		this.componentControls.forEach((controls) => controls.cancel());
	}

	stop() {
		this.componentControls.forEach((controls) => controls.stop());
	}
}

export const createDragControls = () => new DragControls();
