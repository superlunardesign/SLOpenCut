import lottie, { type AnimationItem } from "lottie-web";
import {
	VisualNode,
	type ResolvedVisualSourceNodeState,
	type VisualNodeParams,
} from "./visual-node";

export interface LottieNodeParams extends VisualNodeParams {
	animationId: string;
	animationData: Record<string, unknown>;
	intrinsicWidth: number;
	intrinsicHeight: number;
}

interface CachedLottieSource {
	animation: AnimationItem;
	canvas: HTMLCanvasElement;
	width: number;
	height: number;
	totalDuration: number;
}

const lottieSourceCache = new Map<string, Promise<CachedLottieSource>>();

export function loadLottieSource({
	animationId,
	animationData,
	intrinsicWidth,
	intrinsicHeight,
}: {
	animationId: string;
	animationData: Record<string, unknown>;
	intrinsicWidth: number;
	intrinsicHeight: number;
}): Promise<CachedLottieSource> {
	const cached = lottieSourceCache.get(animationId);
	if (cached) return cached;

	const promise = new Promise<CachedLottieSource>((resolve, reject) => {
		const container = document.createElement("div");
		container.style.width = `${intrinsicWidth}px`;
		container.style.height = `${intrinsicHeight}px`;
		container.style.position = "absolute";
		container.style.left = "-9999px";
		container.style.top = "-9999px";
		document.body.appendChild(container);

		const animation = lottie.loadAnimation({
			container,
			renderer: "canvas",
			loop: false,
			autoplay: false,
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			animationData: animationData as any,
			rendererSettings: {
				clearCanvas: true,
				progressiveLoad: false,
			},
		});

		animation.addEventListener("DOMLoaded", () => {
			const canvas = container.querySelector(
				"canvas",
			) as HTMLCanvasElement | null;
			if (!canvas) {
				reject(new Error("Lottie canvas not found"));
				return;
			}
			const totalDuration = animation.totalFrames / animation.frameRate;
			resolve({
				animation,
				canvas,
				width: intrinsicWidth,
				height: intrinsicHeight,
				totalDuration,
			});
		});

		animation.addEventListener("error", () => {
			reject(new Error("Lottie animation failed to load"));
		});
	});

	lottieSourceCache.set(animationId, promise);
	return promise;
}

export class LottieNode extends VisualNode<
	LottieNodeParams,
	ResolvedVisualSourceNodeState
> {}
