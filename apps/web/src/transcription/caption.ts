import type { TranscriptionSegment, CaptionChunk } from "@/transcription/types";
import {
	DEFAULT_WORDS_PER_CAPTION,
	MIN_CAPTION_DURATION_SECONDS,
} from "@/transcription/caption-defaults";

export function buildCaptionChunks({
	segments,
	wordsPerChunk = DEFAULT_WORDS_PER_CAPTION,
	minDuration = MIN_CAPTION_DURATION_SECONDS,
}: {
	segments: TranscriptionSegment[];
	wordsPerChunk?: number;
	minDuration?: number;
}): CaptionChunk[] {
	const captions: CaptionChunk[] = [];

	for (const segment of segments) {
		// If word-level timestamps are available, use them directly for accurate timing.
		if (segment.words && segment.words.length > 0) {
			const wordList = segment.words;
			for (let i = 0; i < wordList.length; i += wordsPerChunk) {
				const chunk = wordList.slice(i, i + wordsPerChunk);
				const text = chunk.map((w) => w.word).join("").trim();
				if (!text) continue;
				const start = chunk[0]?.start ?? segment.start;
				const end = chunk[chunk.length - 1]?.end ?? segment.end;
				const duration = Math.max(minDuration, end - start);
				captions.push({ text, startTime: start, duration });
			}
			continue;
		}

		// Fallback: estimate timing proportionally within the segment.
		const words = segment.text.trim().split(/\s+/);
		if (words.length === 0 || (words.length === 1 && words[0] === "")) continue;

		const segmentDuration = segment.end - segment.start;
		const wordsPerSecond = words.length / Math.max(0.01, segmentDuration);
		let chunkStartTime = segment.start;

		for (let i = 0; i < words.length; i += wordsPerChunk) {
			const chunk = words.slice(i, i + wordsPerChunk).join(" ");
			const chunkWords = chunk.split(/\s+/).length;
			const chunkDuration = Math.max(minDuration, chunkWords / wordsPerSecond);
			captions.push({ text: chunk, startTime: chunkStartTime, duration: chunkDuration });
			chunkStartTime += chunkDuration;
		}
	}

	return captions;
}
