"use client";

import { useEffect, useRef } from "react";
import { useSession } from "@/auth/client";
import { storageService } from "@/services/storage/service";

export function useCloudProjectSync() {
	const { data: session } = useSession();
	const hasSyncedRef = useRef(false);
	const userId = session?.user?.id ?? null;

	useEffect(() => {
		if (!userId) {
			hasSyncedRef.current = false;
			storageService.setCloudEnabled({ enabled: false });
			return;
		}

		storageService.setCloudEnabled({ enabled: true });

		if (hasSyncedRef.current) return;
		hasSyncedRef.current = true;

		// On first login: upload any local projects not yet in the cloud.
		(async () => {
			try {
				const [cloudMeta, localProjects] = await Promise.all([
					storageService.loadAllProjectsMetadataFromCloud(),
					storageService.loadAllProjects(),
				]);
				const cloudIds = new Set(cloudMeta.map((p) => p.id));
				const toUpload = localProjects.filter(
					(p) => !cloudIds.has(p.metadata.id),
				);
				await Promise.all(
					toUpload.map((p) =>
						fetch(`/api/projects/${p.metadata.id}`, {
							method: "PUT",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({
								metadata: {
									id: p.metadata.id,
									name: p.metadata.name,
									thumbnail: p.metadata.thumbnail,
									duration: p.metadata.duration,
									createdAt: p.metadata.createdAt.toISOString(),
									updatedAt: p.metadata.updatedAt.toISOString(),
								},
								scenes: p.scenes.map((s) => ({
									id: s.id,
									name: s.name,
									isMain: s.isMain,
									tracks: s.tracks,
									bookmarks: s.bookmarks,
									createdAt: s.createdAt.toISOString(),
									updatedAt: s.updatedAt.toISOString(),
								})),
								currentSceneId: p.currentSceneId,
								settings: p.settings,
								version: p.version,
								timelineViewState: p.timelineViewState,
							}),
						}).catch(() => {}),
					),
				);
			} catch (e) {
				console.warn("[cloud-sync] initial sync failed:", e);
			}
		})();
	}, [userId]);
}
