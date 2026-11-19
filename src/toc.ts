import { Keymap, MarkdownRenderChild, Menu, TAbstractFile, TFile, TFolder, normalizePath, setIcon } from "obsidian";
import type BetterFolderNotes from "./main";
import { t } from "./i18n";

interface HeadingNode {
	heading: string;
	level: number;
	children: HeadingNode[];
}

interface BlockOptions {
	folder?: string;
	depth: number;
}

/**
 * Options are optional `key: value` lines inside the block:
 *   folder: Projects/Alpha   (default: the folder this note is bound to, else the note's own folder)
 *   depth: 2                 (default: unlimited)
 */
export function parseOptions(source: string): BlockOptions {
	const opts: BlockOptions = { depth: Infinity };
	for (const raw of source.split("\n")) {
		const line = raw.trim();
		if (!line || line.startsWith("#") || line.startsWith("//")) continue;
		const m = line.match(/^(folder|path|depth)\s*:\s*(.*)$/i);
		if (!m) {
			opts.folder ??= line;
			continue;
		}
		const key = m[1].toLowerCase();
		const value = m[2].trim();
		if (key === "depth") {
			const n = parseInt(value, 10);
			if (n > 0) opts.depth = n;
		} else {
			opts.folder = value.replace(/^["']|["']$/g, "").replace(/^\[\[|\]\]$/g, "");
		}
	}
	return opts;
}

export class TocBlock extends MarkdownRenderChild {
	private opts: BlockOptions;

	constructor(
		private plugin: BetterFolderNotes,
		containerEl: HTMLElement,
		source: string,
		private sourcePath: string,
	) {
		super(containerEl);
		this.opts = parseOptions(source);
	}

	onload() {
		this.plugin.blocks.add(this);
		// Keep clicks inside the TOC from moving the Live Preview cursor into the code block.
		this.registerDomEvent(this.containerEl, "mousedown", (e) => e.stopPropagation());
		this.render();
	}

	onunload() {
		this.plugin.blocks.delete(this);
	}

	private get app() {
		return this.plugin.app;
	}

	private resolveFolder(): TFolder | null {
		const { vault } = this.app;
		if (this.opts.folder) {
			const p = this.opts.folder.trim();
			return p === "/" || p === "" ? vault.getRoot() : vault.getFolderByPath(normalizePath(p));
		}
		const bound = this.plugin.folderForNote(this.sourcePath);
		if (bound) return vault.getFolderByPath(bound);
		return vault.getFileByPath(this.sourcePath)?.parent ?? null;
	}

	render() {
		const el = this.containerEl;
		el.empty();
		el.addClass("bfn-toc");

		const folder = this.resolveFolder();
		if (!folder) {
			el.createDiv({ cls: "bfn-muted", text: t.folderNotFound + (this.opts.folder ?? "") });
			return;
		}

		const tree = el.createDiv({ cls: "bfn-tree" });
		const shown = this.renderChildren(tree, folder, 1);
		if (!shown) tree.createDiv({ cls: "bfn-muted bfn-row-empty", text: t.emptyFolder });

		const footer = el.createDiv({ cls: "bfn-new" });
		setIcon(footer.createSpan({ cls: "bfn-new-icon" }), "plus");
		footer.createSpan({ text: t.new });
		footer.onclick = (e) => {
			const menu = new Menu();
			this.plugin.addCreateItems(menu, folder);
			menu.showAtMouseEvent(e);
		};
	}

	/**
	 * Children shown in this TOC. Hides the note hosting the block, this folder's TOC note, and the TOC
	 * notes of its subfolders (clicking the subfolder opens them, so listing them again is noise).
	 */
	private visibleChildren(folder: TFolder): TAbstractFile[] {
		const { bindings } = this.plugin.data;
		const hidden = new Set([this.sourcePath, bindings[folder.path]]);
		for (const c of folder.children) if (c instanceof TFolder && bindings[c.path]) hidden.add(bindings[c.path]);
		return this.plugin.sortedChildren(folder).filter((f) => !hidden.has(f.path));
	}

	private renderChildren(container: HTMLElement, folder: TFolder, level: number): number {
		const kids = this.visibleChildren(folder);
		for (const f of kids) this.renderRow(container, f, folder, kids, level);
		return kids.length;
	}

	private renderRow(container: HTMLElement, f: TAbstractFile, parent: TFolder, siblings: TAbstractFile[], level: number) {
		const isFolder = f instanceof TFolder;
		const headings = f instanceof TFile && f.extension === "md" ? this.headingTree(f) : [];
		const canExpand = (isFolder || headings.length > 0) && level < this.opts.depth;
		const open = canExpand && this.plugin.isExpanded(f.path);

		const row = container.createDiv({ cls: "bfn-row" });
		row.toggleClass("is-folder", isFolder);
		row.dataset.parent = parent.path;
		row.dataset.name = f.name;

		const toggle = row.createSpan({ cls: "bfn-toggle" });
		if (canExpand) {
			setIcon(toggle, "right-triangle");
			toggle.toggleClass("is-collapsed", !open);
			toggle.onclick = (e) => {
				e.stopPropagation();
				this.plugin.setExpanded(f.path, !open);
			};
		}

		row.createSpan({ cls: "bfn-name", text: f instanceof TFile ? f.basename : f.name });
		if (f instanceof TFile && f.extension !== "md") row.createSpan({ cls: "bfn-ext", text: f.extension });

		if (isFolder) {
			const add = row.createSpan({ cls: "bfn-action", attr: { "aria-label": t.new } });
			setIcon(add, "plus");
			add.onclick = (e) => {
				e.stopPropagation();
				const menu = new Menu();
				this.plugin.addCreateItems(menu, f);
				menu.showAtMouseEvent(e);
			};
		}

		row.onclick = (e) => {
			if (this.plugin.suppressClick) return;
			this.activate(f, open, canExpand, e);
		};
		row.addEventListener("auxclick", (e) => {
			if (e.button === 1 && f instanceof TFile) void this.app.workspace.getLeaf("tab").openFile(f);
		});
		row.oncontextmenu = (e) => {
			e.preventDefault();
			e.stopPropagation();
			this.showMenu(e, f, siblings);
		};
		this.wireDrag(row, f, parent);

		if (open && f instanceof TFolder) {
			const sub = container.createDiv({ cls: "bfn-children" });
			const n = this.renderChildren(sub, f, level + 1);
			if (!n) sub.createDiv({ cls: "bfn-muted bfn-row-empty", text: t.empty });
		} else if (open && f instanceof TFile) {
			this.renderHeadings(container.createDiv({ cls: "bfn-children" }), f, headings, level + 1, f.path);
		}
	}

	/** A note's headings as a tree, from Obsidian's metadata cache. */
	private headingTree(file: TFile): HeadingNode[] {
		const roots: HeadingNode[] = [];
		const stack: HeadingNode[] = [];
		for (const h of this.app.metadataCache.getFileCache(file)?.headings ?? []) {
			const node: HeadingNode = { heading: h.heading, level: h.level, children: [] };
			while (stack.length && stack[stack.length - 1].level >= h.level) stack.pop();
			(stack.length ? stack[stack.length - 1].children : roots).push(node);
			stack.push(node);
		}
		return roots;
	}

	/** Heading rows: arrow expands sub-headings, clicking jumps to that heading. */
	private renderHeadings(container: HTMLElement, file: TFile, nodes: HeadingNode[], level: number, keyPrefix: string) {
		for (const node of nodes) {
			const key = `${keyPrefix}#${node.heading}`;
			const canExpand = node.children.length > 0 && level < this.opts.depth;
			const open = canExpand && this.plugin.isExpanded(key);

			const row = container.createDiv({ cls: "bfn-row bfn-heading" });
			const toggle = row.createSpan({ cls: "bfn-toggle" });
			if (canExpand) {
				setIcon(toggle, "right-triangle");
				toggle.toggleClass("is-collapsed", !open);
				toggle.onclick = (e) => {
					e.stopPropagation();
					this.plugin.setExpanded(key, !open);
				};
			}
			row.createSpan({ cls: "bfn-name", text: node.heading });
			row.onclick = (e) =>
				void this.app.workspace.openLinkText(`${file.path}#${node.heading}`, this.sourcePath, Keymap.isModEvent(e));

			if (open) this.renderHeadings(container.createDiv({ cls: "bfn-children" }), file, node.children, level + 1, key);
		}
	}

	/** Files open. Folders open their TOC note if bound, otherwise toggle. */
	private activate(f: TAbstractFile, open: boolean, canExpand: boolean, e: MouseEvent) {
		if (f instanceof TFile) return this.plugin.openFile(f, e);
		const note = this.plugin.noteForFolder(f.path);
		if (note) return this.plugin.openFile(note, e);
		if (canExpand) this.plugin.setExpanded(f.path, !open);
	}

	private showMenu(e: MouseEvent, f: TAbstractFile, siblings: TAbstractFile[]) {
		const menu = new Menu();
		if (f instanceof TFolder) {
			this.plugin.addCreateItems(menu, f);
			menu.addSeparator();
		} else if (f instanceof TFile) {
			menu.addItem((i) =>
				i.setTitle(t.openNewTab).setIcon("file-plus-2").onClick(() => void this.app.workspace.getLeaf("tab").openFile(f)),
			);
		}
		const i = siblings.indexOf(f);
		if (i > 0) menu.addItem((m) => m.setTitle(t.moveUp).setIcon("arrow-up").onClick(() => this.plugin.moveBy(f, -1, siblings)));
		if (i < siblings.length - 1)
			menu.addItem((m) => m.setTitle(t.moveDown).setIcon("arrow-down").onClick(() => this.plugin.moveBy(f, 1, siblings)));
		menu.addItem((m) => m.setTitle(t.rename).setIcon("pencil").onClick(() => this.plugin.rename(f)));
		menu.addSeparator();
		// Let Obsidian and other plugins (including our own binding items) add their file actions.
		this.app.workspace.trigger("file-menu", menu, f, "folder-toc", null);
		menu.showAtMouseEvent(e);
	}

	/**
	 * Pointer-based sorting (mouse and pen). Rows only reorder among siblings and never move files.
	 * Touch devices use Move up / Move down in the context menu instead, so scrolling stays native.
	 */
	private wireDrag(row: HTMLElement, f: TAbstractFile, parent: TFolder) {
		row.addEventListener("pointerdown", (down) => {
			if (down.button !== 0 || down.pointerType === "touch") return;
			if ((down.target as HTMLElement).closest(".bfn-toggle, .bfn-action")) return;

			let started = false;
			let target: HTMLElement | null = null;
			let before = false;

			const clearTarget = () => target?.removeClasses(["bfn-drop-before", "bfn-drop-after"]);

			const move = (e: PointerEvent) => {
				if (!started) {
					if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 4) return;
					started = true;
					this.plugin.drag = { parent: parent.path, name: f.name };
					row.addClass("is-dragging");
					document.body.addClass("bfn-sorting");
				}
				e.preventDefault();
				const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".bfn-row") ?? null;
				const valid = hit && hit !== row && hit.dataset.parent === parent.path ? hit : null;
				if (valid !== target) {
					clearTarget();
					target = valid;
				}
				if (target) {
					const r = target.getBoundingClientRect();
					before = e.clientY < r.top + r.height / 2;
					target.toggleClass("bfn-drop-before", before);
					target.toggleClass("bfn-drop-after", !before);
				}
			};

			const up = () => {
				window.removeEventListener("pointermove", move);
				window.removeEventListener("pointerup", up);
				window.removeEventListener("pointercancel", cancel);
				if (!started) return;
				const dropOn = target?.dataset.name;
				clearTarget();
				row.removeClass("is-dragging");
				document.body.removeClass("bfn-sorting");
				this.plugin.drag = null;
				// The click that follows pointerup must not open the file.
				this.plugin.suppressClick = true;
				window.setTimeout(() => (this.plugin.suppressClick = false), 0);
				if (dropOn) this.plugin.reorder(parent, f.name, dropOn, before);
			};

			const cancel = () => {
				target = null;
				up();
			};

			window.addEventListener("pointermove", move);
			window.addEventListener("pointerup", up);
			window.addEventListener("pointercancel", cancel);
		});
	}
}
