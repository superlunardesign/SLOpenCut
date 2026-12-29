import { toast } from "sonner";

export interface MediaUploadToastResult {
	uploadedCount: number;
	assetNames?: string[];
}

function getAssetLabel({ count }: { count: number }): string {
	return count === 1 ? "media asset" : "media assets";
}

function waitForNextPaint(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => resolve());
		});
	});
}

export async function showMediaUploadToast<T extends MediaUploadToastResult>({
	filesCount,
	run,
}: {
	filesCount: number;
	run: (updateProgress: (percent: number) => void) => Promise<T>;
}) {
	const label = getAssetLabel({ count: filesCount });
	const id = toast.loading(`Uploading ${label}... 0%`);

	await waitForNextPaint();

	try {
		const result = await run((percent) => {
			toast.loading(`Uploading ${label}... ${Math.round(percent)}%`, { id });
		});

		const { uploadedCount, assetNames } = result;
		let message: string;
		if (uploadedCount === 1) {
			const assetName = assetNames?.[0];
			message = assetName ? `${assetName} has been uploaded` : "1 media asset has been uploaded";
		} else if (uploadedCount > 1) {
			message = `${uploadedCount} media assets have been uploaded`;
		} else {
			message = "No media assets were uploaded";
		}
		toast.success(message, { id });
		return result;
	} catch (error) {
		toast.error(`Failed to upload ${label}`, { id });
		throw error;
	}
}
