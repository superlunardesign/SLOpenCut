"use client";

import { useEditor } from "@/editor/use-editor";
import { useCaptionSyncStore } from "./caption-sync-store";
import type { ParamValues } from "@/params";
import type { TextElement } from "@/timeline";

const CONTENT_PARAMS = new Set(["content"]);

export function useCaptionSyncUpdate() {
	const editor = useEditor();
	const applyToAll = useCaptionSyncStore((s) => s.applyToAll);

	return function syncUpdate({
		trackId,
		elementId,
		params,
	}: {
		trackId: string;
		elementId: string;
		params: Partial<ParamValues>;
	}) {
		editor.timeline.updateElements({
			updates: [
				{ trackId, elementId, patch: { params } as Partial<TextElement> },
			],
		});

		if (!applyToAll) return;

		const styleParams: Record<string, unknown> = {};
		for (const [key, value] of Object.entries(params)) {
			if (!CONTENT_PARAMS.has(key)) {
				styleParams[key] = value;
			}
		}
		if (Object.keys(styleParams).length === 0) return;

		const scene = editor.scenes.getActiveSceneOrNull();
		if (!scene) return;
		const track = scene.tracks.overlay.find((t) => t.id === trackId);
		if (!track) return;

		const otherUpdates = (track.elements as TextElement[])
			.filter((el) => el.id !== elementId && el.type === "text")
			.map((el) => ({
				trackId,
				elementId: el.id,
				patch: { params: styleParams } as Partial<TextElement>,
			}));

		if (otherUpdates.length > 0) {
			editor.timeline.updateElements({ updates: otherUpdates });
		}
	};
}
