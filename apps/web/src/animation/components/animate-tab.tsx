"use client";

import { useState } from "react";
import type { TimelineElement } from "@/timeline";
import { Button } from "@/components/ui/button";
import { useEditor } from "@/editor/use-editor";
import { mediaTime } from "@/wasm";
import { TICKS_PER_SECOND } from "@/wasm";
import type { MediaTime } from "@/wasm";
import {
	ENTER_PRESETS,
	EXIT_PRESETS,
	MOTION_PRESETS,
	applyPresetToElement,
	clearAnimations,
	ALL_ANIMATED_PATHS,
	type AnimationPreset,
} from "@/animation/presets";

const DURATION_OPTIONS: { label: string; seconds: number }[] = [
	{ label: "0.3s", seconds: 0.3 },
	{ label: "0.5s", seconds: 0.5 },
	{ label: "1.0s", seconds: 1.0 },
	{ label: "1.5s", seconds: 1.5 },
];

function isPresetActive(element: TimelineElement, preset: AnimationPreset): boolean {
	if (!element.animations) return false;
	const channels = preset.buildChannels({
		element,
		animDuration: mediaTime({ ticks: Math.round(TICKS_PER_SECOND * 0.5) }),
	});
	return Object.keys(channels).some((path) => path in (element.animations ?? {}));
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
			<div className="flex flex-wrap gap-1.5 px-3">
				{visible.map((preset) => {
					const active = isPresetActive(element, preset);
					return (
						<Button
							key={preset.id}
							variant={active ? "default" : "outline"}
							size="sm"
							className="h-7 text-xs"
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
						>
							{preset.label}
						</Button>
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
			<div className="flex items-center justify-between px-3">
				<div className="flex items-center gap-1">
					<span className="text-xs text-muted-foreground">Duration</span>
					{DURATION_OPTIONS.map((opt) => (
						<Button
							key={opt.seconds}
							variant={durationSeconds === opt.seconds ? "default" : "outline"}
							size="sm"
							className="h-6 px-2 text-xs"
							onClick={() => setDurationSeconds(opt.seconds)}
						>
							{opt.label}
						</Button>
					))}
				</div>
				{hasAnyAnimation && (
					<Button
						variant="ghost"
						size="sm"
						className="h-6 px-2 text-xs text-muted-foreground"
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
