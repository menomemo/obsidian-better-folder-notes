import type { TAbstractFile, TFolder, View } from "obsidian";
import type BetterFolderNotes from "./main";

/**
 * Makes Obsidian's own file explorer follow the custom order for folders that have one.
 *
 * This hooks an internal, undocumented method (FileExplorerView.getSortedFolderItems, checked on
 * Obsidian 1.15). If a future version renames it, the hook is skipped and the explorer simply
 * keeps its native sort — nothing breaks.
 */

interface ExplorerItem {
	file: TAbstractFile;
}

interface ExplorerView extends View {
	getSortedFolderItems: (this: ExplorerView, folder: TFolder) => ExplorerItem[];
	requestSort?: () => void;
}

const isExplorer = (v: unknown): v is ExplorerView =>
	!!v && typeof (v as ExplorerView).getSortedFolderItems === "function";

export class ExplorerSync {
	private patched: { proto: ExplorerView; original: ExplorerView["getSortedFolderItems"] } | null = null;

	constructor(private plugin: BetterFolderNotes) {}

	private views(): ExplorerView[] {
		return this.plugin.app.workspace
			.getLeavesOfType("file-explorer")
			.map((l) => l.view)
			.filter(isExplorer);
	}

	/** Patch once a real explorer view exists (it may load lazily). Safe to call repeatedly. */
	tryPatch() {
		if (this.patched) return;
		const view = this.views()[0];
		if (!view) return;
		const proto = Object.getPrototypeOf(view) as ExplorerView;
		const original = proto.getSortedFolderItems;
		const plugin = this.plugin;

		proto.getSortedFolderItems = function (this: ExplorerView, folder: TFolder) {
			const items = original.call(this, folder);
			if (!plugin.data.order[folder.path]) return items;
			const rank = new Map(plugin.sortedChildren(folder).map((f, i) => [f.path, i]));
			const at = (item: ExplorerItem) => rank.get(item.file.path) ?? Number.MAX_SAFE_INTEGER;
			return [...items].sort((a, b) => at(a) - at(b));
		};
		this.patched = { proto, original };
		this.resort();
	}

	resort() {
		if (this.patched) this.views().forEach((v) => v.requestSort?.());
	}

	unpatch() {
		if (!this.patched) return;
		this.patched.proto.getSortedFolderItems = this.patched.original;
		this.patched = null;
		this.views().forEach((v) => v.requestSort?.());
	}
}
