"use client";

import type { ReactNode } from "react";
import type {
	EffectElement,
	GraphicElement,
	ImageElement,
	LottieElement,
	MaskableElement,
	RetimableElement,
	StickerElement,
	TextElement,
	VisualElement,
	VideoElement,
	AudioElement,
	TimelineElement,
} from "@/timeline";
import type { MediaAsset } from "@/media/types";
import { HugeiconsIcon } from "@hugeicons/react";
import {
	TextFontIcon,
	ArrowExpandIcon,
	RainDropIcon,
	MusicNote03Icon,
	MagicWand05Icon,
	DashboardSpeed02Icon,
	FlipHorizontalIcon,
	FlipVerticalIcon,
	MotionIcon,
} from "@hugeicons/core-free-icons";
import { AnimateTab } from "@/animation/components/animate-tab";
import { ElementParamsTab } from "./components/element-params-tab";
import { TextPresetsBar } from "@/text/components/text-presets-bar";
import { ClipEffectsTab, StandaloneEffectTab } from "@/effects/components/effects-tab";
import { MasksTab } from "@/masks/components/masks-tab";
import { SpeedTab } from "@/speed/components/speed-tab";
import { GraphicTab } from "@/graphics/components/graphic-tab";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useEditor } from "@/editor/use-editor";
import { OcShapesIcon } from "@/components/icons";
import { useCaptionSyncStore } from "@/subtitles/caption-sync-store";

const TRANSFORM_PARAM_KEYS = [
	"transform.positionX",
	"transform.positionY",
	"transform.scaleX",
	"transform.scaleY",
	"transform.rotate",
] as const;

const BLENDING_PARAM_KEYS = ["opacity", "blendMode"] as const;
const AUDIO_PARAM_KEYS = ["volume", "muted"] as const;
const TEXT_PARAM_KEYS = [
	"content",
	"fontFamily",
	"fontSize",
	"color",
	"textAlign",
	"fontWeight",
	"fontStyle",
	"textDecoration",
	"letterSpacing",
	"lineHeight",
	"background.enabled",
	"background.color",
	"background.cornerRadius",
	"background.paddingX",
	"background.paddingY",
	"background.offsetX",
	"background.offsetY",
	"stroke.enabled",
	"stroke.color",
	"stroke.width",
] as const;

export type TabContentProps = {
	trackId: string;
};

export type PropertiesTabDef = {
	id: string;
	label: string;
	icon: ReactNode;
	content: (props: TabContentProps) => ReactNode;
};

export type ElementPropertiesConfig = {
	defaultTab: string;
	tabs: PropertiesTabDef[];
};

function FlipButtons({
	element,
	trackId,
}: {
	element: VisualElement;
	trackId: string;
}) {
	const editor = useEditor();
	const scaleX = (element.params["transform.scaleX"] as number | undefined) ?? 1;
	const scaleY = (element.params["transform.scaleY"] as number | undefined) ?? 1;
	const isFlippedH = scaleX < 0;
	const isFlippedV = scaleY < 0;

	const flipH = () => {
		editor.timeline.updateElements({
			updates: [
				{
					trackId,
					elementId: element.id,
					patch: { params: { "transform.scaleX": -scaleX } },
				},
			],
		});
	};

	const flipV = () => {
		editor.timeline.updateElements({
			updates: [
				{
					trackId,
					elementId: element.id,
					patch: { params: { "transform.scaleY": -scaleY } },
				},
			],
		});
	};

	return (
		<div className="flex gap-2 px-3 pt-4">
			<Button
				variant={isFlippedH ? "default" : "outline"}
				size="sm"
				className="flex flex-1 items-center gap-1.5"
				onClick={flipH}
				title="Flip horizontal"
			>
				<HugeiconsIcon icon={FlipHorizontalIcon} size={14} />
				Flip H
			</Button>
			<Button
				variant={isFlippedV ? "default" : "outline"}
				size="sm"
				className="flex flex-1 items-center gap-1.5"
				onClick={flipV}
				title="Flip vertical"
			>
				<HugeiconsIcon icon={FlipVerticalIcon} size={14} />
				Flip V
			</Button>
		</div>
	);
}

function buildAnimateTab({
	element,
}: {
	element: TimelineElement;
}): PropertiesTabDef {
	return {
		id: "animate",
		label: "Animate",
		icon: <HugeiconsIcon icon={MotionIcon} size={16} />,
		content: ({ trackId }) => <AnimateTab element={element} trackId={trackId} />,
	};
}

function buildTransformTab({
	element,
}: {
	element: VisualElement;
}): PropertiesTabDef {
	return {
		id: "transform",
		label: "Transform",
		icon: <HugeiconsIcon icon={ArrowExpandIcon} size={16} />,
		content: ({ trackId }) => (
			<>
				<FlipButtons element={element} trackId={trackId} />
				<ElementParamsTab
					element={element}
					trackId={trackId}
					paramKeys={TRANSFORM_PARAM_KEYS}
					sectionKey="transform"
				/>
			</>
		),
	};
}

function buildBlendingTab({
	element,
}: {
	element: VisualElement;
}): PropertiesTabDef {
	return {
		id: "blending",
		label: "Blending",
		icon: <HugeiconsIcon icon={RainDropIcon} size={16} />,
		content: ({ trackId }) => (
			<ElementParamsTab
				element={element}
				trackId={trackId}
				paramKeys={BLENDING_PARAM_KEYS}
				sectionKey="blending"
			/>
		),
	};
}

function buildAudioTab({
	element,
}: {
	element: AudioElement | VideoElement;
}): PropertiesTabDef {
	return {
		id: "audio",
		label: "Audio",
		icon: <HugeiconsIcon icon={MusicNote03Icon} size={16} />,
		content: ({ trackId }) => (
			<ElementParamsTab
				element={element}
				trackId={trackId}
				paramKeys={AUDIO_PARAM_KEYS}
				sectionKey="audio"
			/>
		),
	};
}

function buildSpeedTab({
	element,
}: {
	element: RetimableElement;
}): PropertiesTabDef {
	return {
		id: "speed",
		label: "Speed",
		icon: <HugeiconsIcon icon={DashboardSpeed02Icon} size={16} />,
		content: ({ trackId }) => <SpeedTab element={element} trackId={trackId} />,
	};
}

function buildMasksTab({
	element,
}: {
	element: MaskableElement;
}): PropertiesTabDef {
	return {
		id: "masks",
		label: "Masks",
		icon: <OcShapesIcon size={16} />,
		content: ({ trackId }) => <MasksTab element={element} trackId={trackId} />,
	};
}

function buildClipEffectsTab({
	element,
}: {
	element: VisualElement;
}): PropertiesTabDef {
	return {
		id: "effects",
		label: "Effects",
		icon: <HugeiconsIcon icon={MagicWand05Icon} size={16} />,
		content: ({ trackId }) => (
			<ClipEffectsTab element={element} trackId={trackId} />
		),
	};
}

function ApplyToAllToggle({
	element,
	trackId,
}: {
	element: TextElement;
	trackId: string;
}) {
	const editor = useEditor();
	const { applyToAll, setApplyToAll } = useCaptionSyncStore();

	const handleToggle = (checked: boolean) => {
		setApplyToAll(checked);
		if (!checked) return;

		// When toggling on, immediately sync current element's style to all others in track
		const scene = editor.scenes.getActiveSceneOrNull();
		if (!scene) return;
		const track = scene.tracks.overlay.find((t) => t.id === trackId);
		if (!track) return;

		const styleParams: Record<string, unknown> = {};
		for (const key of TEXT_PARAM_KEYS) {
			if (key === "content") continue;
			const val = element.params[key as keyof typeof element.params];
			if (val !== undefined) styleParams[key] = val;
		}
		if (Object.keys(styleParams).length === 0) return;

		const updates = (track.elements as TextElement[])
			.filter((el) => el.id !== element.id && el.type === "text")
			.map((el) => ({
				trackId,
				elementId: el.id,
				patch: { params: styleParams } as Partial<TextElement>,
			}));

		if (updates.length > 0) {
			editor.timeline.updateElements({ updates });
		}
	};

	return (
		<div className="flex items-center justify-between border-b px-4 py-2">
			<span className="text-muted-foreground text-xs">Apply to all captions</span>
			<Switch checked={applyToAll} onCheckedChange={handleToggle} />
		</div>
	);
}

function buildTextTab({ element }: { element: TextElement }): PropertiesTabDef {
	return {
		id: "text",
		label: "Text",
		icon: <HugeiconsIcon icon={TextFontIcon} size={16} />,
		content: ({ trackId }) => (
			<div className="flex flex-col">
				<ApplyToAllToggle element={element} trackId={trackId} />
				<div className="px-4 pt-4">
					<TextPresetsBar element={element} trackId={trackId} />
				</div>
				<ElementParamsTab
					element={element}
					trackId={trackId}
					paramKeys={TEXT_PARAM_KEYS}
					sectionKey="text"
				/>
			</div>
		),
	};
}

function buildGraphicTab({
	element,
}: {
	element: GraphicElement;
}): PropertiesTabDef {
	return {
		id: "graphic",
		label: "Graphic",
		icon: <OcShapesIcon size={16} />,
		content: ({ trackId }) => <GraphicTab element={element} trackId={trackId} />,
	};
}

function buildStandaloneEffectTab({
	element,
}: {
	element: EffectElement;
}): PropertiesTabDef {
	return {
		id: "effects",
		label: "Effects",
		icon: <HugeiconsIcon icon={MagicWand05Icon} size={16} />,
		content: ({ trackId }) => (
			<StandaloneEffectTab element={element} trackId={trackId} />
		),
	};
}

function getTextConfig({
	element,
}: {
	element: TextElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "text",
		tabs: [
			buildTextTab({ element }),
			buildAnimateTab({ element }),
			buildTransformTab({ element }),
			buildBlendingTab({ element }),
		],
	};
}

function getVideoConfig({
	element,
	mediaAsset,
}: {
	element: VideoElement;
	mediaAsset: MediaAsset | undefined;
}): ElementPropertiesConfig {
	const showAudioTab = mediaAsset?.hasAudio !== false;
	return {
		defaultTab: "transform",
		tabs: [
			buildTransformTab({ element }),
			buildAnimateTab({ element }),
			...(showAudioTab ? [buildAudioTab({ element })] : []),
			buildSpeedTab({ element }),
			buildBlendingTab({ element }),
			buildMasksTab({ element }),
			buildClipEffectsTab({ element }),
		],
	};
}

function getImageConfig({
	element,
}: {
	element: ImageElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "transform",
		tabs: [
			buildTransformTab({ element }),
			buildAnimateTab({ element }),
			buildBlendingTab({ element }),
			buildMasksTab({ element }),
			buildClipEffectsTab({ element }),
		],
	};
}

function getStickerConfig({
	element,
}: {
	element: StickerElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "transform",
		tabs: [
			buildTransformTab({ element }),
			buildAnimateTab({ element }),
			buildBlendingTab({ element }),
			buildClipEffectsTab({ element }),
		],
	};
}

function getLottieConfig({
	element,
}: {
	element: LottieElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "transform",
		tabs: [
			buildTransformTab({ element }),
			buildAnimateTab({ element }),
			buildBlendingTab({ element }),
			buildClipEffectsTab({ element }),
		],
	};
}

function getGraphicConfig({
	element,
}: {
	element: GraphicElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "graphic",
		tabs: [
			buildGraphicTab({ element }),
			buildTransformTab({ element }),
			buildBlendingTab({ element }),
			buildMasksTab({ element }),
			buildClipEffectsTab({ element }),
		],
	};
}

function getAudioConfig({
	element,
}: {
	element: AudioElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "audio",
		tabs: [buildAudioTab({ element }), buildSpeedTab({ element })],
	};
}

function getEffectConfig({
	element,
}: {
	element: EffectElement;
}): ElementPropertiesConfig {
	return {
		defaultTab: "effects",
		tabs: [buildStandaloneEffectTab({ element })],
	};
}

export function getPropertiesConfig({
	element,
	mediaAssets,
}: {
	element: TimelineElement;
	mediaAssets: MediaAsset[];
}): ElementPropertiesConfig {
	switch (element.type) {
		case "text":
			return getTextConfig({ element });
		case "video": {
			const mediaAsset = mediaAssets.find((a) => a.id === element.mediaId);
			return getVideoConfig({ element, mediaAsset });
		}
		case "image":
			return getImageConfig({ element });
		case "sticker":
			return getStickerConfig({ element });
		case "lottie":
			return getLottieConfig({ element });
		case "graphic":
			return getGraphicConfig({ element });
		case "audio":
			return getAudioConfig({ element });
		case "effect":
			return getEffectConfig({ element });
	}
}
