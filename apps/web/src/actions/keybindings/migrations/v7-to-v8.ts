import { getPersistedKeybindingsState } from "../persisted-state";

export function v7ToV8({ state }: { state: unknown }): unknown {
	const v7 = getPersistedKeybindingsState({ state });
	if (!v7) return state;
	const keybindings = { ...v7.keybindings };

	// Add new highlight cursor mode shortcuts if no key is already bound to them
	const hasAction = (action: string) =>
		Object.values(keybindings).includes(action);

	if (!hasAction("toggle-highlight-cursor-1s") && !keybindings["1"]) {
		keybindings["1"] = "toggle-highlight-cursor-1s";
	}
	if (!hasAction("toggle-highlight-cursor-2s") && !keybindings["2"]) {
		keybindings["2"] = "toggle-highlight-cursor-2s";
	}
	if (!hasAction("clear-highlight-cursor") && !keybindings["a"]) {
		keybindings["a"] = "clear-highlight-cursor";
	}

	return { ...v7, keybindings };
}
