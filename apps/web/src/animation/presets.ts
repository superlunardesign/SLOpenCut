import type { TimelineElement } from "@/timeline";
import type { ElementAnimations, ScalarChannel, ScalarAnimationKey } from "./types";
import { generateUUID } from "@/utils/id";
import { TICKS_PER_SECOND, mediaTime } from "@/wasm";
import type { MediaTime } from "@/wasm";

export const ALL_ANIMATED_PATHS = [
	"opacity",
	"transform.positionX",
	"transform.positionY",
	"transform.scaleX",
	"transform.scaleY",
	"transform.rotate",
	"text.characterReveal",
] as const;

type AnimationPresetCategory = "enter" | "exit" | "motion";

export interface AnimationPreset {
	id: string;
	label: string;
	category: AnimationPresetCategory;
	applicableTo: Array<"text" | "image" | "video" | "sticker" | "graphic">;
	buildChannels: (params: {
		element: TimelineElement;
		animDuration: MediaTime;
	}) => Partial<Record<string, ScalarChannel>>;
}

function key(time: MediaTime, value: number, isLast = false): ScalarAnimationKey {
	return {
		id: generateUUID(),
		time,
		value,
		segmentToNext: isLast ? "linear" : "bezier",
		tangentMode: "auto",
	};
}

function ticks(seconds: number): MediaTime {
	return mediaTime({ ticks: Math.round(TICKS_PER_SECOND * seconds) });
}

function channel(keys: ScalarAnimationKey[]): ScalarChannel {
	return { keys };
}

export const ENTER_PRESETS: AnimationPreset[] = [
	{
		id: "fade-in",
		label: "Fade In",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseOpacity = (element.params["opacity"] as number | undefined) ?? 1;
			return {
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, baseOpacity, true),
				]),
			};
		},
	},
	{
		id: "slide-up",
		label: "Slide Up",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			return {
				"transform.positionY": channel([
					key(ticks(0), baseY + 150),
					key(animDuration, baseY, true),
				]),
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, 1, true),
				]),
			};
		},
	},
	{
		id: "slide-down",
		label: "Slide Down",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			return {
				"transform.positionY": channel([
					key(ticks(0), baseY - 150),
					key(animDuration, baseY, true),
				]),
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, 1, true),
				]),
			};
		},
	},
	{
		id: "slide-left",
		label: "Slide Left",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			return {
				"transform.positionX": channel([
					key(ticks(0), baseX + 200),
					key(animDuration, baseX, true),
				]),
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, 1, true),
				]),
			};
		},
	},
	{
		id: "slide-right",
		label: "Slide Right",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			return {
				"transform.positionX": channel([
					key(ticks(0), baseX - 200),
					key(animDuration, baseX, true),
				]),
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, 1, true),
				]),
			};
		},
	},
	{
		id: "zoom-in",
		label: "Zoom In",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseScaleX = (element.params["transform.scaleX"] as number | undefined) ?? 1;
			const baseScaleY = (element.params["transform.scaleY"] as number | undefined) ?? 1;
			return {
				"transform.scaleX": channel([
					key(ticks(0), 0),
					key(animDuration, baseScaleX, true),
				]),
				"transform.scaleY": channel([
					key(ticks(0), 0),
					key(animDuration, baseScaleY, true),
				]),
				opacity: channel([
					key(ticks(0), 0),
					key(animDuration, 1, true),
				]),
			};
		},
	},
	{
		id: "glide-in-top",
		label: "Glide In Top",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			return {
				"transform.positionY": channel([
					key(ticks(0), baseY - 200),
					key(animDuration, baseY, true),
				]),
			};
		},
	},
	{
		id: "glide-in-bottom",
		label: "Glide In Bottom",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			return {
				"transform.positionY": channel([
					key(ticks(0), baseY + 200),
					key(animDuration, baseY, true),
				]),
			};
		},
	},
	{
		id: "glide-in-left",
		label: "Glide In Left",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			return {
				"transform.positionX": channel([
					key(ticks(0), baseX - 200),
					key(animDuration, baseX, true),
				]),
			};
		},
	},
	{
		id: "glide-in-right",
		label: "Glide In Right",
		category: "enter",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			return {
				"transform.positionX": channel([
					key(ticks(0), baseX + 200),
					key(animDuration, baseX, true),
				]),
			};
		},
	},
	{
		id: "typewriter",
		label: "Typewriter",
		category: "enter",
		applicableTo: ["text"],
		buildChannels: ({ animDuration }) => ({
			"text.characterReveal": channel([
				key(ticks(0), 0),
				key(animDuration, 1, true),
			]),
		}),
	},
];

export const EXIT_PRESETS: AnimationPreset[] = [
	{
		id: "fade-out",
		label: "Fade Out",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseOpacity = (element.params["opacity"] as number | undefined) ?? 1;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				opacity: channel([
					key(start, baseOpacity),
					key(element.duration as MediaTime, 0, true),
				]),
			};
		},
	},
	{
		id: "slide-up-out",
		label: "Slide Up",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.positionY": channel([
					key(start, baseY),
					key(element.duration as MediaTime, baseY - 150, true),
				]),
				opacity: channel([
					key(start, 1),
					key(element.duration as MediaTime, 0, true),
				]),
			};
		},
	},
	{
		id: "zoom-out",
		label: "Zoom Out",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseScaleX = (element.params["transform.scaleX"] as number | undefined) ?? 1;
			const baseScaleY = (element.params["transform.scaleY"] as number | undefined) ?? 1;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.scaleX": channel([
					key(start, baseScaleX),
					key(element.duration as MediaTime, 0, true),
				]),
				"transform.scaleY": channel([
					key(start, baseScaleY),
					key(element.duration as MediaTime, 0, true),
				]),
				opacity: channel([
					key(start, 1),
					key(element.duration as MediaTime, 0, true),
				]),
			};
		},
	},
	{
		id: "glide-out-top",
		label: "Glide Out Top",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.positionY": channel([
					key(start, baseY),
					key(element.duration as MediaTime, baseY - 200, true),
				]),
			};
		},
	},
	{
		id: "glide-out-bottom",
		label: "Glide Out Bottom",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseY = (element.params["transform.positionY"] as number | undefined) ?? 0;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.positionY": channel([
					key(start, baseY),
					key(element.duration as MediaTime, baseY + 200, true),
				]),
			};
		},
	},
	{
		id: "glide-out-left",
		label: "Glide Out Left",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.positionX": channel([
					key(start, baseX),
					key(element.duration as MediaTime, baseX - 200, true),
				]),
			};
		},
	},
	{
		id: "glide-out-right",
		label: "Glide Out Right",
		category: "exit",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element, animDuration }) => {
			const baseX = (element.params["transform.positionX"] as number | undefined) ?? 0;
			const start = mediaTime({ ticks: element.duration - animDuration });
			return {
				"transform.positionX": channel([
					key(start, baseX),
					key(element.duration as MediaTime, baseX + 200, true),
				]),
			};
		},
	},
];

export const MOTION_PRESETS: AnimationPreset[] = [
	{
		id: "ken-burns-in",
		label: "Ken Burns In",
		category: "motion",
		applicableTo: ["image", "video"],
		buildChannels: ({ element }) => ({
			"transform.scaleX": channel([
				key(ticks(0), 1.0),
				key(element.duration as MediaTime, 1.25, true),
			]),
			"transform.scaleY": channel([
				key(ticks(0), 1.0),
				key(element.duration as MediaTime, 1.25, true),
			]),
		}),
	},
	{
		id: "ken-burns-out",
		label: "Ken Burns Out",
		category: "motion",
		applicableTo: ["image", "video"],
		buildChannels: ({ element }) => ({
			"transform.scaleX": channel([
				key(ticks(0), 1.25),
				key(element.duration as MediaTime, 1.0, true),
			]),
			"transform.scaleY": channel([
				key(ticks(0), 1.25),
				key(element.duration as MediaTime, 1.0, true),
			]),
		}),
	},
	{
		id: "breathe",
		label: "Breathe",
		category: "motion",
		applicableTo: ["text", "image", "video", "sticker", "graphic"],
		buildChannels: ({ element }) => {
			const mid = mediaTime({ ticks: Math.round(element.duration / 2) });
			return {
				"transform.scaleX": channel([
					key(ticks(0), 1.0),
					key(mid, 1.05),
					key(element.duration as MediaTime, 1.0, true),
				]),
				"transform.scaleY": channel([
					key(ticks(0), 1.0),
					key(mid, 1.05),
					key(element.duration as MediaTime, 1.0, true),
				]),
			};
		},
	},
];

export function applyPresetToElement({
	element,
	preset,
	animDuration,
}: {
	element: TimelineElement;
	preset: AnimationPreset;
	animDuration: MediaTime;
}): ElementAnimations {
	const newChannels = preset.buildChannels({ element, animDuration });
	return {
		...(element.animations ?? {}),
		...newChannels,
	};
}

export function clearAnimations({
	element,
	paths,
}: {
	element: TimelineElement;
	paths: string[];
}): ElementAnimations {
	const next = { ...(element.animations ?? {}) };
	for (const path of paths) delete next[path];
	return next;
}
