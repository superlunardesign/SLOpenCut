"use client";

import { useState } from "react";
import type { TimelineElement } from "@/timeline";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/editor/use-editor";
import { mediaTime } from "@/wasm";
import { TICKS_PER_SECOND } from "@/wasm";
import type { MediaTime } from "@/wasm";
import { cn } from "@/utils/ui";
import {
	ENTER_PRESETS,
	EXIT_PRESETS,
	MOTION_PRESETS,
	applyPresetToElement,
	clearAnimations,
	ALL_ANIMATED_PATHS,
	type AnimationPreset,
} from "@/animation/presets";

const PREVIEW_KEYFRAMES = `
@keyframes ap-fade-in { from { opacity: 0 } to { opacity: 1 } }
@keyframes ap-glide-in-top { from { transform: translateY(-100%) } to { transform: translateY(0) } }
@keyframes ap-glide-in-bottom { from { transform: translateY(100%) } to { transform: translateY(0) } }
@keyframes ap-glide-in-left { from { transform: translateX(-100%) } to { transform: translateX(0) } }
@keyframes ap-glide-in-right { from { transform: translateX(100%) } to { transform: translateX(0) } }
@keyframes ap-zoom-in { from { transform: scale(0.3); opacity: 0 } to { transform: scale(1); opacity: 1 } }
@keyframes ap-slide-up { from { transform: translateY(60%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes ap-slide-down { from { transform: translateY(-60%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
@keyframes ap-slide-left { from { transform: translateX(60%); opacity: 0 } to { transform: translateX(0); opacity: 1 } }
@keyframes ap-slide-right { from { transform: translateX(-60%); opacity: 0 } to { transform: translateX(0); opacity: 1 } }
@keyframes ap-fade-out { from { opacity: 1 } to { opacity: 0 } }
@keyframes ap-glide-out-top { from { transform: translateY(0) } to { transform: translateY(-100%) } }
@keyframes ap-glide-out-bottom { from { transform: translateY(0) } to { transform: translateY(100%) } }
@keyframes ap-glide-out-left { from { transform: translateX(0) } to { transform: translateX(-100%) } }
@keyframes ap-glide-out-right { from { transform: translateX(0) } to { transform: translateX(100%) } }
@keyframes ap-zoom-out { from { transform: scale(1); opacity: 1 } to { transform: scale(0.3); opacity: 0 } }
@keyframes ap-slide-up-out { from { transform: translateY(0); opacity: 1 } to { transform: translateY(-60%); opacity: 0 } }
@keyframes ap-ken-burns-in { from { transform: scale(1) } to { transform: scale(1.25) } }
@keyframes ap-ken-burns-out { from { transform: scale(1.25) } to { transform: scale(1) } }
@keyframes ap-breathe { 0%,100% { transform: scale(1) } 50% { transform: scale(1.08) } }
@keyframes ap-typewriter-cursor { 0%,100% { opacity: 1 } 50% { opacity: 0 } }
@keyframes ap-typewriter { from { clip-path: inset(0 100% 0 0) } to { clip-path: inset(0 0% 0 0) } }
`;

const PREVIEW_ANIMATION: Record<string, string> = {
	"fade-in": "ap-fade-in 1.5s ease-in-out infinite",
	"glide-in-top": "ap-glide-in-top 1.5s ease-out infinite",
	"glide-in-bottom": "ap-glide-in-bottom 1.5s ease-out infinite",
	"glide-in-left": "ap-glide-in-left 1.5s ease-out infinite",
	"glide-in-right": "ap-glide-in-right 1.5s ease-out infinite",
	"zoom-in": "ap-zoom-in 1.5s ease-out infinite",
	"slide-up": "ap-slide-up 1.5s ease-out infinite",
	"slide-down": "ap-slide-down 1.5s ease-out infinite",
	"slide-left": "ap-slide-left 1.5s ease-out infinite",
	"slide-right": "ap-slide-right 1.5s ease-out infinite",
	"fade-out": "ap-fade-out 1.5s ease-in-out infinite",
	"glide-out-top": "ap-glide-out-top 1.5s ease-in infinite",
	"glide-out-bottom": "ap-glide-out-bottom 1.5s ease-in infinite",
	"glide-out-left": "ap-glide-out-left 1.5s ease-in infinite",
	"glide-out-right": "ap-glide-out-right 1.5s ease-in infinite",
	"zoom-out": "ap-zoom-out 1.5s ease-in infinite",
	"slide-up-out": "ap-slide-up-out 1.5s ease-in infinite",
	"ken-burns-in": "ap-ken-burns-in 2s ease-in-out infinite alternate",
	"ken-burns-out": "ap-ken-burns-out 2s ease-in-out infinite alternate",
	breathe: "ap-breathe 2s ease-in-out infinite",
	typewriter: "ap-typewriter 1.5s steps(20) infinite",
};

function isPresetActive(element: TimelineElement, preset: AnimationPreset): boolean {
	if (!element.animations) return false;
	const channels = preset.buildChannels({
		element,
		animDuration: mediaTime({ ticks: Math.round(TICKS_PER_SECOND * 0.5) }),
	});
	return Object.keys(channels).some((path) => path in (element.animations ?? {}));
}

function AnimCard({
	preset,
	active,
	onClick,
}: {
	preset: AnimationPreset;
	active: boolean;
	onClick: () => void;
}) {
	const isTypewriter = preset.id === "typewriter";
	const previewAnim = PREVIEW_ANIMATION[preset.id];

	return (
		<button
			onClick={onClick}
			className={cn(
				"flex flex-col items-center gap-1 rounded-lg border p-1.5 text-left transition-colors hover:bg-accent",
				active ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border bg-background",
			)}
		>
			<div className="relative h-10 w-full overflow-hidden rounded bg-muted flex items-center justify-center">
				{isTypewriter ? (
					<div className="flex items-center gap-0.5">
						<span className="text-xs font-mono text-foreground">Aa</span>
						<span
							className="h-3 w-px bg-foreground"
							style={{ animation: "ap-typewriter-cursor 1s step-end infinite" }}
						/>
					</div>
				) : (
					<div
						className="h-5 w-8 rounded bg-primary/70"
						style={{ animation: previewAnim ?? undefined }}
					/>
				)}
			</div>
			<span className="w-full text-center text-[10px] leading-tight text-foreground/80 truncate px-0.5">
				{preset.label}
			</span>
		</button>
	);
}

function PresetSection({
	title,
	presets,
	element,
	trackId,
	animDuration,
}: {
	title: string;
	presets: AnimationPreset[];
	element: TimelineElement;
	trackId: string;
	animDuration: MediaTime;
}) {
	const editor = useEditor();
	const elementType = element.type as "text" | "image" | "video" | "sticker" | "graphic";
	const visible = presets.filter((p) => p.applicableTo.includes(elementType));
	if (visible.length === 0) return null;

	return (
		<div className="flex flex-col gap-2">
			<p className="px-3 text-xs font-medium text-muted-foreground uppercase tracking-wide">
				{title}
			</p>
			<div className="grid grid-cols-3 gap-1.5 px-3">
				{visible.map((preset) => {
					const active = isPresetActive(element, preset);
					return (
						<AnimCard
							key={preset.id}
							preset={preset}
							active={active}
							onClick={() => {
								const nextAnimations = active
									? clearAnimations({
											element,
											paths: Object.keys(
												preset.buildChannels({ element, animDuration }),
											),
										})
									: applyPresetToElement({ element, preset, animDuration });
								editor.timeline.updateElements({
									updates: [
										{
											trackId,
											elementId: element.id,
											patch: { animations: nextAnimations },
										},
									],
								});
							}}
						/>
					);
				})}
			</div>
		</div>
	);
}

export function AnimateTab({
	element,
	trackId,
}: {
	element: TimelineElement;
	trackId: string;
}) {
	const editor = useEditor();
	const [durationSeconds, setDurationSeconds] = useState(0.5);
	const animDuration = mediaTime({
		ticks: Math.round(TICKS_PER_SECOND * durationSeconds),
	});

	const hasAnyAnimation =
		element.animations &&
		ALL_ANIMATED_PATHS.some((p) => p in (element.animations ?? {}));

	return (
		<div className="flex flex-col gap-4 py-3">
			<style>{PREVIEW_KEYFRAMES}</style>

			<div className="flex items-center justify-between px-3">
				<div className="flex flex-col gap-1">
					<span className="text-xs text-muted-foreground">Duration</span>
					<div className="flex items-center gap-1.5">
						<input
							type="range"
							min={0.1}
							max={3.0}
							step={0.1}
							value={durationSeconds}
							onChange={(e) => setDurationSeconds(parseFloat(e.target.value))}
							className="w-28 accent-primary"
						/>
						<span className="text-xs tabular-nums text-muted-foreground w-8">
							{durationSeconds.toFixed(1)}s
						</span>
					</div>
				</div>
				{hasAnyAnimation && (
					<Button
						variant="ghost"
						size="sm"
						className="h-6 px-2 text-xs text-muted-foreground self-end"
						onClick={() => {
							editor.timeline.updateElements({
								updates: [
									{
										trackId,
										elementId: element.id,
										patch: {
											animations: clearAnimations({
												element,
												paths: [...ALL_ANIMATED_PATHS],
											}),
										},
									},
								],
							});
						}}
					>
						Clear all
					</Button>
				)}
			</div>

			<PresetSection
				title="Enter"
				presets={ENTER_PRESETS}
				element={element}
				trackId={trackId}
				animDuration={animDuration}
			/>
			<PresetSection
				title="Exit"
				presets={EXIT_PRESETS}
				element={element}
				trackId={trackId}
				animDuration={animDuration}
			/>
			<PresetSection
				title="Motion"
				presets={MOTION_PRESETS}
				element={element}
				trackId={trackId}
				animDuration={animDuration}
			/>
		</div>
	);
}
