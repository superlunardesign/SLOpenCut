import { create } from "zustand";

interface CaptionSyncStore {
	applyToAll: boolean;
	setApplyToAll: (v: boolean) => void;
}

export const useCaptionSyncStore = create<CaptionSyncStore>((set) => ({
	applyToAll: false,
	setApplyToAll: (applyToAll) => set({ applyToAll }),
}));
