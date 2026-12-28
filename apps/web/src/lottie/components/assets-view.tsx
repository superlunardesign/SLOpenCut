"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { useEditor } from "@/editor/use-editor";
import { buildLottieElement } from "@/timeline/element-utils";
import { TICKS_PER_SECOND } from "@/wasm";
import type { MediaTime } from "@/wasm";
import { Button } from "@/components/ui/button";
import { Gif01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

export function LottieView() {
	const editor = useEditor();
	const inputRef = useRef<HTMLInputElement>(null);

	async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
		const file = e.target.files?.[0];
		if (!file) return;

		try {
			const text = await file.text();
			const data = JSON.parse(text) as Record<string, unknown>;

			if (!data.v || !data.fr || !data.w || !data.h) {
				toast.error("Not a valid Lottie file");
				return;
			}

			const fps = data.fr as number;
			const ip = (data.ip as number) ?? 0;
			const op = data.op as number;
			const width = data.w as number;
			const height = data.h as number;
			const totalSeconds = (op - ip) / fps;
			const duration = Math.round(
				totalSeconds * TICKS_PER_SECOND,
			) as MediaTime;

			const element = buildLottieElement({
				animationData: data,
				name: file.name.replace(/\.json$/i, ""),
				startTime: 0 as MediaTime,
				intrinsicWidth: width,
				intrinsicHeight: height,
				duration,
			});

			await editor.timeline.insertElement({
				placement: { mode: "auto" },
				element,
			});

			toast.success("Lottie animation added to timeline");
		} catch {
			toast.error("Failed to import Lottie file");
		}

		if (inputRef.current) inputRef.current.value = "";
	}

	return (
		<div className="p-4 flex flex-col gap-4">
			<p className="text-sm text-muted-foreground">
				Import a Lottie JSON animation (exported from After Effects via
				Bodymovin).
			</p>
			<Button
				variant="outline"
				className="w-full gap-2"
				onClick={() => inputRef.current?.click()}
			>
				<HugeiconsIcon icon={Gif01Icon} className="size-4" />
				Import Lottie JSON
			</Button>
			<input
				ref={inputRef}
				type="file"
				accept=".json,application/json"
				className="hidden"
				onChange={handleFileSelect}
			/>
			<p className="text-xs text-muted-foreground">
				Tip: Export from After Effects using the Bodymovin plugin, or download
				from LottieFiles.com.
			</p>
		</div>
	);
}
