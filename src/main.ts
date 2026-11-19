import {
	Keymap,
	Menu,
	Notice,
	Plugin,
	TAbstractFile,
	TFile,
	TFolder,
	debounce,
	normalizePath,
} from "obsidian";
import type { PaneType } from "obsidian";
import { applyLanguage, t } from "./i18n";
import type { LanguagePref } from "./i18n";
import { FolderSuggestModal, NameModal, NoteSuggestModal } from "./modals";
import { compareFileNames } from "./sort";
import { TocBlock } from "./toc";
import { ExplorerSync } from "./explorer";

export const BLOCK_LANG = "folder-toc";
const BLOCK_RE = /^```folder-toc\b/m;
const EMPTY_BLOCK = "```folder-toc\n```\n";

interface PluginData {
	/** folder path → TOC note path */
	bindings: Record<string, string>;
	/** folder path → child names in custom order */
	order: Record<string, string[]>;
	/** expanded folder paths */
	expanded: string[];
	/** UI language: "auto" follows Obsidian */
	language: LanguagePref;
}

export type CreateKind = "note" | "folder" | "canvas";

const parentOf = (p: string) => {
	const i = p.lastIndexOf("/");
	return i < 0 ? "/" : p.slice(0, i);
};
const nameOf = (p: string) => p.slice(p.lastIndexOf("/") + 1);

export default class BetterFolderNotes extends Plugin {
	data: PluginData = { bindings: {}, order: {}, expanded: [], language: "auto" };
	expanded = new Set<string>();
	blocks = new Set<TocBlock>();
	/** The row being dragged, shared across all TOC blocks. */
	drag: { parent: string; name: string } | null = null;
	/** Set for one tick after a sort drag so the trailing click does not open the row. */
	suppressClick = false;
	private explorer = new ExplorerSync(this);

	private requestSave = debounce(() => void this.persist(), 400, true);
	private requestRefresh = debounce(() => this.refresh(), 80, true);

	async onload() {
		const saved = (await this.loadData()) as Partial<PluginData> | null;
		this.data = {
			bindings: saved?.bindings ?? {},
			order: saved?.order ?? {},
			expanded: saved?.expanded ?? [],
			language: saved?.language ?? "auto",
		};
		applyLanguage(this.data.language);
		this.expanded = new Set(this.data.expanded);

		this.registerMarkdownCodeBlockProcessor(BLOCK_LANG, (source, el, ctx) => {
			ctx.addChild(new TocBlock(this, el, source, ctx.sourcePath));
		});

		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(this.app.vault.on("create", () => this.requestRefresh()));
			// Headings shown under notes come from the metadata cache.
			this.registerEvent(this.app.metadataCache.on("changed", () => this.requestRefresh()));
			this.registerEvent(this.app.metadataCache.on("resolved", () => this.requestRefresh()));
			this.registerEvent(this.app.vault.on("delete", (f) => this.onDelete(f)));
			this.registerEvent(this.app.vault.on("rename", (f, old) => this.onRename(f, old)));
			this.requestRefresh();
			this.explorer.tryPatch();
			// The file explorer can load lazily; patch it once it appears.
			this.registerEvent(this.app.workspace.on("layout-change", () => this.explorer.tryPatch()));
			this.register(() => this.explorer.unpatch());
		});

		this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => this.addBindingItems(menu, file)));

		// In Obsidian's own file explorer, clicking a bound folder's name opens its TOC note.
		// The arrow still only expands/collapses, and modifier clicks keep native multi-select.
		this.registerDomEvent(
			document,
			"click",
			(e) => {
				if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
				const el = e.target as HTMLElement | null;
				const title = el?.closest<HTMLElement>(".nav-folder-title");
				if (!title || el?.closest(".collapse-icon, .nav-folder-collapse-indicator")) return;
				if (!title.closest('.workspace-leaf-content[data-type="file-explorer"]')) return;
				const note = title.dataset.path ? this.noteForFolder(title.dataset.path) : null;
				if (!note) return;
				e.preventDefault();
				e.stopImmediatePropagation();
				this.openFile(note);
			},
			{ capture: true },
		);

		this.addCommand({
			id: "insert-toc-block",
			name: t.cmdInsert,
			editorCallback: (editor) => editor.replaceSelection(EMPTY_BLOCK),
		});
		this.addCommand({
			id: "bind-current-note",
			name: t.cmdBind,
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				if (!file || file.extension !== "md") return false;
				if (!checking) new FolderSuggestModal(this.app, (folder) => void this.bind(folder, file)).open();
				return true;
			},
		});
		this.addCommand({
			id: "unbind-current-note",
			name: t.cmdUnbind,
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				const folder = file && this.folderForNote(file.path);
				if (!folder) return false;
				if (!checking) this.unbindFolder(folder);
				return true;
			},
		});
		this.addCommand({
			id: "new-note-in-toc-folder",
			name: t.cmdNewNote,
			checkCallback: (checking) => {
				const file = this.app.workspace.getActiveFile();
				if (!file) return false;
				const bound = this.folderForNote(file.path);
				const folder = bound ? this.app.vault.getFolderByPath(bound) : file.parent;
				if (!folder) return false;
				if (!checking) void this.create(folder, "note");
				return true;
			},
		});
	}

	onunload() {
		void this.persist();
	}

	private async persist() {
		this.data.expanded = [...this.expanded];
		await this.saveData(this.data);
	}

	/** Re-render every visible TOC block. */
	refresh() {
		this.blocks.forEach((b) => b.render());
	}

	private changed() {
		this.requestSave();
		this.refresh();
		this.explorer.resort();
	}

	// ── Bindings ────────────────────────────────────────────────

	noteForFolder(folderPath: string): TFile | null {
		const p = this.data.bindings[folderPath];
		return p ? this.app.vault.getFileByPath(p) : null;
	}

	folderForNote(notePath: string): string | null {
		for (const [folder, note] of Object.entries(this.data.bindings)) if (note === notePath) return folder;
		return null;
	}

	async bind(folder: TFolder, note: TFile) {
		for (const [f, n] of Object.entries(this.data.bindings)) if (n === note.path) delete this.data.bindings[f];
		this.data.bindings[folder.path] = note.path;
		// Choosing a note as a TOC is the user's explicit request for a TOC, so add the block if missing.
		await this.app.vault.process(note, (text) =>
			BLOCK_RE.test(text) ? text : text.replace(/\s*$/, text.trim() ? "\n\n" : "") + EMPTY_BLOCK,
		);
		new Notice(t.bound(note.basename, folder.isRoot() ? "/" : folder.name));
		this.changed();
	}

	unbindFolder(folderPath: string) {
		delete this.data.bindings[folderPath];
		new Notice(t.unbound);
		this.changed();
	}

	/** Creates "<folder name>的目录.md" (wording per language) inside the folder or next to it (the vault root only allows inside). */
	async createTocNote(folder: TFolder, where: "inside" | "beside") {
		const home = folder.isRoot() || where === "inside" ? folder : (folder.parent ?? this.app.vault.getRoot());
		const name = t.tocNoteName(folder.isRoot() ? this.app.vault.getName() : folder.name);
		const wanted = normalizePath(home.isRoot() ? `${name}.md` : `${home.path}/${name}.md`);
		if (this.app.vault.getAbstractFileByPath(wanted)) {
			// Usually another folder-note plugin's note. Don't touch it; let the user decide.
			new Notice(t.sameNameExists(`${name}.md`));
			return;
		}
		// Leading blank line: a new note opens with the cursor on line 1, and Live Preview shows a
		// code block as raw source while the cursor is inside it.
		const note = await this.app.vault.create(wanted, "\n" + EMPTY_BLOCK);
		await this.bind(folder, note);
		await this.app.workspace.getLeaf(false).openFile(note);
	}

	// ── Ordering ────────────────────────────────────────────────

	sortedChildren(folder: TFolder): TAbstractFile[] {
		const byDefault = (a: TAbstractFile, b: TAbstractFile) =>
			Number(b instanceof TFolder) - Number(a instanceof TFolder) || compareFileNames(a.name, b.name);
		const kids = [...folder.children];
		const order = this.data.order[folder.path];
		if (!order) return kids.sort(byDefault);
		const idx = new Map(order.map((n, i) => [n, i]));
		return kids.sort((a, b) => {
			const ia = idx.get(a.name);
			const ib = idx.get(b.name);
			if (ia !== undefined && ib !== undefined) return ia - ib;
			if (ia !== undefined) return -1;
			if (ib !== undefined) return 1;
			return byDefault(a, b);
		});
	}

	/** Move `name` next to `target` within `folder`. Only plugin data changes, never the files. */
	reorder(folder: TFolder, name: string, target: string, before: boolean) {
		if (name === target) return;
		const names = this.sortedChildren(folder).map((f) => f.name);
		names.splice(names.indexOf(name), 1);
		const at = names.indexOf(target);
		if (at < 0) return;
		names.splice(before ? at : at + 1, 0, name);
		this.data.order[folder.path] = names;
		this.changed();
	}

	moveBy(file: TAbstractFile, delta: -1 | 1, visible: TAbstractFile[]) {
		const parent = file.parent;
		if (!parent) return;
		const i = visible.indexOf(file);
		const neighbor = visible[i + delta];
		if (neighbor) this.reorder(parent, file.name, neighbor.name, delta < 0);
	}

	resetOrder(folder: TFolder) {
		delete this.data.order[folder.path];
		this.changed();
	}

	// ── Expansion ───────────────────────────────────────────────

	isExpanded(path: string) {
		return this.expanded.has(path);
	}

	setExpanded(path: string, open: boolean) {
		if (open) this.expanded.add(path);
		else this.expanded.delete(path);
		this.changed();
	}

	// ── Creating and opening ────────────────────────────────────

	availablePath(folder: TFolder, base: string, ext?: string): string {
		for (let i = 0; ; i++) {
			const name = (i === 0 ? base : `${base} ${i}`) + (ext ? `.${ext}` : "");
			const path = normalizePath(folder.isRoot() ? name : `${folder.path}/${name}`);
			if (!this.app.vault.getAbstractFileByPath(path)) return path;
		}
	}

	async create(folder: TFolder, kind: CreateKind, newLeaf: PaneType | boolean = false) {
		if (!folder.isRoot()) this.expanded.add(folder.path);
		if (kind === "folder") {
			new NameModal(this.app, t.newFolder, t.untitledFolder, t.create, async (name) => {
				const path = normalizePath(folder.isRoot() ? name : `${folder.path}/${name}`);
				if (this.app.vault.getAbstractFileByPath(path)) return t.exists;
				await this.app.vault.createFolder(path);
				this.changed();
			}).open();
			return;
		}
		const ext = kind === "note" ? "md" : "canvas";
		const content = kind === "note" ? "" : JSON.stringify({ nodes: [], edges: [] });
		const file = await this.app.vault.create(this.availablePath(folder, t.untitled, ext), content);
		this.changed();
		await this.app.workspace.getLeaf(newLeaf).openFile(file, { active: true, eState: { rename: "all" } });
	}

	openFile(file: TFile, evt?: MouseEvent) {
		void this.app.workspace.getLeaf(evt ? Keymap.isModEvent(evt) : false).openFile(file);
	}

	rename(file: TAbstractFile) {
		new NameModal(this.app, t.rename.replace("…", ""), file.name, t.save, async (name) => {
			const parent = file.parent;
			const path = normalizePath(!parent || parent.isRoot() ? name : `${parent.path}/${name}`);
			if (path === file.path) return;
			if (this.app.vault.getAbstractFileByPath(path)) return t.exists;
			await this.app.fileManager.renameFile(file, path);
		}).open();
	}

	// ── Menus ───────────────────────────────────────────────────

	addCreateItems(menu: Menu, folder: TFolder) {
		menu.addItem((i) => i.setTitle(t.newNote).setIcon("file-plus").onClick(() => void this.create(folder, "note")));
		menu.addItem((i) => i.setTitle(t.newFolder).setIcon("folder-plus").onClick(() => void this.create(folder, "folder")));
		menu.addItem((i) => i.setTitle(t.newCanvas).setIcon("layout-dashboard").onClick(() => void this.create(folder, "canvas")));
		if (this.data.order[folder.path]) {
			menu.addSeparator();
			menu.addItem((i) => i.setTitle(t.resetOrder).setIcon("arrow-up-down").onClick(() => this.resetOrder(folder)));
		}
	}

	private addBindingItems(menu: Menu, file: TAbstractFile) {
		if (file instanceof TFolder) {
			const note = this.noteForFolder(file.path);
			if (note) {
				menu.addItem((i) => i.setTitle(t.openToc).setIcon("list-tree").onClick(() => this.openFile(note)));
				menu.addItem((i) => i.setTitle(t.unbindFolder).setIcon("unlink").onClick(() => this.unbindFolder(file.path)));
			} else {
				if (!file.isRoot())
					menu.addItem((i) =>
						i.setTitle(t.createTocBeside).setIcon("list-tree").onClick(() => void this.createTocNote(file, "beside")),
					);
				menu.addItem((i) =>
					i.setTitle(t.createTocInside).setIcon("list-tree").onClick(() => void this.createTocNote(file, "inside")),
				);
				menu.addItem((i) =>
					i.setTitle(t.useExisting).setIcon("link").onClick(() =>
						new NoteSuggestModal(this.app, (note) => void this.bind(file, note)).open(),
					),
				);
			}
		} else if (file instanceof TFile && file.extension === "md") {
			if (this.folderForNote(file.path)) {
				menu.addItem((i) =>
					i.setTitle(t.unbindNote).setIcon("unlink").onClick(() => {
						const folder = this.folderForNote(file.path);
						if (folder) this.unbindFolder(folder);
					}),
				);
			} else {
				menu.addItem((i) =>
					i.setTitle(t.makeTocOf).setIcon("list-tree").onClick(() =>
						new FolderSuggestModal(this.app, (folder) => void this.bind(folder, file)).open(),
					),
				);
			}
		}
	}

	// ── Keeping data in sync with the vault ─────────────────────

	private onRename(file: TAbstractFile, oldPath: string) {
		const newPath = file.path;
		const remap = (p: string) =>
			p === oldPath ? newPath : p.startsWith(oldPath + "/") ? newPath + p.slice(oldPath.length) : p;

		const bindings: Record<string, string> = {};
		for (const [f, n] of Object.entries(this.data.bindings)) bindings[remap(f)] = remap(n);
		this.data.bindings = bindings;

		const order: Record<string, string[]> = {};
		for (const [f, names] of Object.entries(this.data.order)) order[remap(f)] = names;
		const oldParent = parentOf(oldPath);
		const list = order[oldParent];
		const at = list ? list.indexOf(nameOf(oldPath)) : -1;
		if (list && at >= 0) {
			// Renamed in place keeps its position; moved away drops out of the old folder's order.
			if ((file.parent?.path ?? "/") === oldParent) list[at] = file.name;
			else list.splice(at, 1);
		}
		this.data.order = order;

		this.expanded = new Set([...this.expanded].map(remap));
		this.requestSave();
		this.requestRefresh();
	}

	private onDelete(file: TAbstractFile) {
		const gone = (p: string) => p === file.path || p.startsWith(file.path + "/");
		for (const [f, n] of Object.entries(this.data.bindings)) if (gone(f) || gone(n)) delete this.data.bindings[f];
		for (const f of Object.keys(this.data.order)) if (gone(f)) delete this.data.order[f];
		const list = this.data.order[parentOf(file.path)];
		if (list) list.remove(file.name);
		for (const p of [...this.expanded]) if (gone(p)) this.expanded.delete(p);
		this.requestSave();
		this.requestRefresh();
	}
}
