import { BaseNode } from "./base-node";
import type { TextElement } from "@/timeline";
import type { EffectPass } from "@/effects/types";
import type { BlendMode, Transform } from "@/rendering";
import { drawMeasuredTextLayout, strokeMeasuredTextLayout } from "@/text/primitives";
import type { MeasuredTextLayout } from "@/text/primitives";
import type { MeasuredTextElement } from "@/text/measure-element";
import { FONT_SIZE_SCALE_REFERENCE } from "@/text/typography";

function applyCharacterReveal(layout: MeasuredTextElement, reveal: number): MeasuredTextElement {
	if (reveal >= 1) return layout;
	const totalChars = layout.lines.reduce((sum, l) => sum + l.length, 0);
	const visibleChars = Math.ceil(totalChars * Math.max(0, reveal));
	let remaining = visibleChars;
	const truncatedLines = layout.lines.map((line) => {
		if (remaining <= 0) return "";
		const visible = line.slice(0, remaining);
		remaining -= line.length;
		return visible;
	});
	return { ...layout, lines: truncatedLines };
}

export type TextNodeParams = TextElement & {
	transform: Transform;
	opacity: number;
	blendMode?: BlendMode;
	canvasCenter: { x: number; y: number };
	canvasHeight: number;
	textBaseline?: CanvasTextBaseline;
};

export interface ResolvedTextNodeState {
	transform: Transform;
	opacity: number;
	textColor: string;
	backgroundColor: string;
	strokeEnabled: boolean;
	strokeColor: string;
	strokeWidth: number;
	effectPasses: EffectPass[][];
	measuredText: MeasuredTextElement;
	characterReveal: number; // 0–1; 1 means all visible
}

export class TextNode extends BaseNode<TextNodeParams, ResolvedTextNodeState> {}

export function renderTextToContext({
	node,
	ctx,
}: {
	node: TextNode;
	ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
}): void {
	const resolved = node.resolved;
	if (!resolved) {
		return;
	}

	const x = resolved.transform.position.x + node.params.canvasCenter.x;
	const y = resolved.transform.position.y + node.params.canvasCenter.y;
	const baseline = node.params.textBaseline ?? "middle";

	const uniformScale = resolved.transform.scaleY;

	ctx.save();
	ctx.translate(x, y);
	ctx.scale(uniformScale, uniformScale);
	if (resolved.transform.rotate) {
		ctx.rotate((resolved.transform.rotate * Math.PI) / 180);
	}

	const layout = applyCharacterReveal(resolved.measuredText, resolved.characterReveal);

	if (resolved.strokeEnabled) {
		const scaledStrokeWidth =
			resolved.strokeWidth * (node.params.canvasHeight / FONT_SIZE_SCALE_REFERENCE);
		strokeMeasuredTextLayout({
			ctx,
			layout,
			strokeColor: resolved.strokeColor,
			strokeWidth: scaledStrokeWidth,
			textBaseline: baseline,
		});
	}

	drawMeasuredTextLayout({
		ctx,
		layout,
		textColor: resolved.textColor,
		background: resolved.measuredText.resolvedBackground,
		backgroundColor: resolved.backgroundColor,
		textBaseline: baseline,
	});

	ctx.restore();
}
