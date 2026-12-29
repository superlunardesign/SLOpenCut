"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import {
	ContextMenu,
	ContextMenuContent,
	ContextMenuItem,
	ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { EditorCore } from "@/core";
import { buildElementFromMedia } from "@/timeline/element-utils";
import { mediaTimeFromSeconds } from "@/wasm";
import { processMediaAssets } from "@/media/processing";
import {
	CloudUploadIcon,
	Delete02Icon,
	Loading03Icon,
	PlusSignIcon,
	Image01Icon,
	Video01Icon,
	Briefcase01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "@/utils/ui";
import type { BrandAsset } from "@/app/api/brand/route";

export function BrandView() {
	const [assets, setAssets] = useState<BrandAsset[]>([]);
	const [loading, setLoading] = useState(true);
	const [uploading, setUploading] = useState(false);
	const [addingId, setAddingId] = useState<string | null>(null);
	const [search, setSearch] = useState("");
	const fileInputRef = useRef<HTMLInputElement>(null);

	const fetchAssets = useCallback(async () => {
		try {
			const res = await fetch("/api/brand");
			if (!res.ok) {
				const err = (await res.json().catch(() => ({}))) as { error?: string };
				throw new Error(err.error ?? `HTTP ${res.status}`);
			}
			const data = (await res.json()) as { assets: BrandAsset[] };
			setAssets(data.assets ?? []);
		} catch (err) {
			console.error("[Brand] fetchAssets:", err);
			toast.error("Failed to load brand assets");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		void fetchAssets();
	}, [fetchAssets]);

	const getMediaDimensions = (
		file: File,
	): Promise<{ width?: number; height?: number; duration_seconds?: number }> => {
		return new Promise((resolve) => {
			const isVideo = file.type.startsWith("video/");
			const isImage = file.type.startsWith("image/");
			const url = URL.createObjectURL(file);

			if (isVideo) {
				const video = document.createElement("video");
				video.preload = "metadata";
				video.onloadedmetadata = () => {
					resolve({
						width: video.videoWidth,
						height: video.videoHeight,
						duration_seconds: video.duration,
					});
					URL.revokeObjectURL(url);
				};
				video.onerror = () => {
					resolve({});
					URL.revokeObjectURL(url);
				};
				video.src = url;
			} else if (isImage) {
				const img = new Image();
				img.onload = () => {
					resolve({ width: img.naturalWidth, height: img.naturalHeight });
					URL.revokeObjectURL(url);
				};
				img.onerror = () => {
					resolve({});
					URL.revokeObjectURL(url);
				};
				img.src = url;
			} else {
				URL.revokeObjectURL(url);
				resolve({});
			}
		});
	};

	const handleUpload = async (files: FileList | null) => {
		if (!files || files.length === 0) return;
		setUploading(true);
		try {
			for (const file of Array.from(files)) {
				const presignRes = await fetch("/api/brand/presign", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ filename: file.name, mimeType: file.type }),
				});
				if (!presignRes.ok) {
					const e = (await presignRes.json().catch(() => ({}))) as { error?: string };
					throw new Error(`Presign failed: ${e.error ?? presignRes.status}`);
				}
				const { uploadUrl, key, publicUrl } = (await presignRes.json()) as {
					uploadUrl: string;
					key: string;
					publicUrl: string;
				};

				const uploadRes = await fetch(uploadUrl, {
					method: "PUT",
					headers: { "Content-Type": file.type },
					body: file,
				});
				if (!uploadRes.ok) throw new Error(`R2 upload failed (${uploadRes.status})`);

				const dims = await getMediaDimensions(file);
				const assetType = file.type.startsWith("video/")
					? "video"
					: file.type.startsWith("image/")
						? "image"
						: "other";

				const metaRes = await fetch("/api/brand", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						name: file.name,
						type: assetType,
						mime_type: file.type,
						size_bytes: file.size,
						r2_key: key,
						url: publicUrl,
						width: dims.width ?? null,
						height: dims.height ?? null,
						duration_seconds: dims.duration_seconds ?? null,
					}),
				});
				if (!metaRes.ok) {
					const e = (await metaRes.json().catch(() => ({}))) as { error?: string };
					throw new Error(`Metadata save failed: ${e.error ?? metaRes.status}`);
				}
			}
			toast.success(
				files.length === 1 ? `${files[0].name} added` : `${files.length} files added`,
			);
			await fetchAssets();
		} catch (err) {
			console.error(err);
			toast.error("Upload failed");
		} finally {
			setUploading(false);
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};

	const handleAddToTimeline = async (asset: BrandAsset) => {
		setAddingId(asset.id);
		try {
			const editor = EditorCore.getInstance();
			const activeProject = editor.project.getActive();
			if (!activeProject) {
				toast.error("No active project");
				return;
			}
			const currentTime = editor.playback.getCurrentTime();

			const res = await fetch(asset.url);
			if (!res.ok) throw new Error("Failed to fetch asset");
			const blob = await res.blob();
			const file = new File([blob], asset.name, { type: asset.mime_type });

			const processed = await processMediaAssets({ files: [file] });
			if (!processed[0]) throw new Error("Processing failed");
			const processedAsset = processed[0];

			const addedAsset = await editor.media.addMediaAsset({
				projectId: activeProject.metadata.id,
				asset: processedAsset,
			});
			if (!addedAsset) throw new Error("Failed to add media asset");

			const duration = mediaTimeFromSeconds({
				seconds: asset.duration_seconds ?? addedAsset.duration ?? 5,
			});

			const element = buildElementFromMedia({
				mediaId: addedAsset.id,
				mediaType: addedAsset.type,
				name: asset.name,
				duration,
				startTime: currentTime,
			});

			editor.timeline.insertElement({
				placement: {
					mode: "auto",
					trackType: addedAsset.type === "video" ? "video" : "graphic",
				},
				element,
			});

			toast.success(`${asset.name} added to timeline`);
		} catch (err) {
			console.error(err);
			toast.error("Failed to add to timeline");
		} finally {
			setAddingId(null);
		}
	};

	const handleDelete = async (asset: BrandAsset) => {
		try {
			const res = await fetch(`/api/brand/${asset.id}`, { method: "DELETE" });
			if (!res.ok) throw new Error("Delete failed");
			setAssets((prev) => prev.filter((a) => a.id !== asset.id));
			toast.success(`${asset.name} removed`);
		} catch {
			toast.error("Failed to delete");
		}
	};

	const filtered = search.trim()
		? assets.filter((a) => a.name.toLowerCase().includes(search.toLowerCase()))
		: assets;

	const formatDuration = (seconds: number | null) => {
		if (!seconds) return "";
		const m = Math.floor(seconds / 60);
		const s = Math.floor(seconds % 60);
		return m > 0 ? `${m}:${s.toString().padStart(2, "0")}` : `${s}s`;
	};

	return (
		<div className="mt-1 flex h-full flex-col gap-4">
			<div className="flex items-center gap-2">
				<Input
					placeholder="Search brand assets"
					className="w-full"
					containerClassName="w-full"
					value={search}
					onChange={(e) => setSearch(e.currentTarget.value)}
					showClearIcon
					onClear={() => setSearch("")}
				/>
				<Button
					variant="text"
					size="icon"
					disabled={uploading}
					onClick={() => fileInputRef.current?.click()}
					title="Upload asset"
				>
					{uploading ? (
						<HugeiconsIcon icon={Loading03Icon} className="size-4 animate-spin" />
					) : (
						<HugeiconsIcon icon={CloudUploadIcon} className="size-4" />
					)}
				</Button>
				<input
					ref={fileInputRef}
					type="file"
					multiple
					accept="video/*,image/*"
					className="hidden"
					onChange={(e) => handleUpload(e.target.files)}
				/>
			</div>

			{loading ? (
				<div className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-sm">
					<HugeiconsIcon icon={Loading03Icon} className="size-5 animate-spin" />
					Loading…
				</div>
			) : filtered.length === 0 ? (
				<div className="text-muted-foreground flex flex-col items-center gap-3 py-12 text-sm">
					<HugeiconsIcon icon={Briefcase01Icon} className="size-8 opacity-40" />
					<span className="text-center">
						{search ? "No assets match your search" : "No brand assets yet"}
					</span>
					{!search && (
						<Button
							variant="outline"
							size="sm"
							onClick={() => fileInputRef.current?.click()}
						>
							Upload video or image
						</Button>
					)}
				</div>
			) : (
				<ScrollArea className="h-full flex-1">
					<div className="grid grid-cols-2 gap-2 pb-4">
						{filtered.map((asset) => (
							<ContextMenu key={asset.id}>
								<ContextMenuTrigger>
									<div className="group relative flex flex-col overflow-hidden rounded-md border">
										<div className="bg-accent relative aspect-video w-full overflow-hidden">
											{asset.type === "image" ? (
												// eslint-disable-next-line @next/next/no-img-element
												<img
													src={asset.url}
													alt={asset.name}
													className="h-full w-full object-cover"
												/>
											) : asset.type === "video" ? (
												<video
													src={asset.url}
													className="h-full w-full object-cover"
													muted
													preload="metadata"
												/>
											) : (
												<div className="flex h-full items-center justify-center">
													<HugeiconsIcon
														icon={asset.type === "image" ? Image01Icon : Video01Icon}
														className="size-8 opacity-40"
													/>
												</div>
											)}
											<button
												type="button"
												className={cn(
													"absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100",
													addingId === asset.id && "opacity-100",
												)}
												onClick={() => handleAddToTimeline(asset)}
											>
												{addingId === asset.id ? (
													<HugeiconsIcon
														icon={Loading03Icon}
														className="size-6 animate-spin text-white"
													/>
												) : (
													<HugeiconsIcon
														icon={PlusSignIcon}
														className="size-6 text-white"
													/>
												)}
											</button>
										</div>
										<div className="p-1.5">
											<p className="truncate text-xs font-medium">{asset.name}</p>
											{asset.duration_seconds != null ? (
												<p className="text-muted-foreground text-xs">
													{formatDuration(asset.duration_seconds)}
												</p>
											) : asset.width && asset.height ? (
												<p className="text-muted-foreground text-xs">
													{asset.width}×{asset.height}
												</p>
											) : null}
										</div>
									</div>
								</ContextMenuTrigger>
								<ContextMenuContent>
									<ContextMenuItem onClick={() => handleAddToTimeline(asset)}>
										Add to timeline
									</ContextMenuItem>
									<ContextMenuItem
										className="text-destructive focus:text-destructive"
										onClick={() => handleDelete(asset)}
									>
										<HugeiconsIcon icon={Delete02Icon} className="mr-2 size-4" />
										Delete
									</ContextMenuItem>
								</ContextMenuContent>
							</ContextMenu>
						))}
					</div>
				</ScrollArea>
			)}
		</div>
	);
}
