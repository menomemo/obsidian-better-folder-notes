import * as obsidian from "obsidian";

const en = {
	openToc: "Open folder TOC",
	unbindFolder: "Unbind folder TOC",
	createTocBeside: "Create TOC note next to folder",
	createTocInside: "Create TOC note inside folder",
	useExisting: "Use existing note as folder TOC…",
	makeTocOf: "Make this note a folder TOC…",
	unbindNote: "Unbind from folder",
	newNote: "New note",
	newFolder: "New folder",
	newCanvas: "New canvas",
	new: "New",
	resetOrder: "Restore default order",
	moveUp: "Move up",
	moveDown: "Move down",
	rename: "Rename…",
	openNewTab: "Open in new tab",
	folderName: "Folder name",
	newName: "New name",
	create: "Create",
	save: "Save",
	emptyFolder: "Empty folder",
	empty: "Empty",
	folderNotFound: "Folder not found: ",
	pickFolder: "Pick a folder for this TOC",
	pickNote: "Pick a note to be the TOC",
	bound: (note: string, folder: string) => `“${note}” is now the TOC of “${folder}”`,
	unbound: "TOC unbound. No files were changed.",
	cmdInsert: "Insert folder TOC block",
	cmdBind: "Make current note a folder TOC",
	cmdUnbind: "Unbind current note from its folder",
	cmdNewNote: "New note in this TOC's folder",
	exists: "A file with that name already exists",
	untitled: "Untitled",
	untitledFolder: "Untitled folder",
	sameNameExists: (name: string) =>
		`“${name}” already exists there. Right-click the folder → Use existing note as folder TOC…`,
};

const zh: typeof en = {
	openToc: "打开文件夹目录",
	unbindFolder: "解绑文件夹目录",
	createTocBeside: "在文件夹旁边创建目录笔记",
	createTocInside: "在文件夹里面创建目录笔记",
	useExisting: "用已有笔记作为目录…",
	makeTocOf: "设为某个文件夹的目录…",
	unbindNote: "解除与文件夹的绑定",
	newNote: "新建笔记",
	newFolder: "新建文件夹",
	newCanvas: "新建 Canvas",
	new: "新建",
	resetOrder: "恢复默认排序",
	moveUp: "上移",
	moveDown: "下移",
	rename: "重命名…",
	openNewTab: "在新标签页打开",
	folderName: "文件夹名称",
	newName: "新名称",
	create: "创建",
	save: "保存",
	emptyFolder: "空文件夹",
	empty: "空",
	folderNotFound: "找不到文件夹：",
	pickFolder: "选择这个目录对应的文件夹",
	pickNote: "选择作为目录的笔记",
	bound: (note: string, folder: string) => `「${note}」已成为「${folder}」的目录`,
	unbound: "已解绑，没有改动任何文件。",
	cmdInsert: "插入文件夹目录区块",
	cmdBind: "把当前笔记设为文件夹目录",
	cmdUnbind: "解除当前笔记与文件夹的绑定",
	cmdNewNote: "在当前目录的文件夹中新建笔记",
	exists: "已存在同名文件",
	untitled: "未命名",
	untitledFolder: "未命名文件夹",
	sameNameExists: (name: string) => `那里已经有「${name}」了。可以右键文件夹 → 用已有笔记作为目录…`,
};

export type LanguagePref = "auto" | "zh" | "en";

/** Current UI strings. Mutated in place by applyLanguage so imports stay live. */
export const t: typeof en = { ...en };

function obsidianLanguage(): string {
	// getLanguage() exists since Obsidian 1.8.7; older versions store the choice in localStorage.
	const get = (obsidian as { getLanguage?: () => string }).getLanguage;
	if (typeof get === "function") return get();
	try {
		return window.localStorage.getItem("language") ?? "en";
	} catch {
		return "en";
	}
}

/** "auto" follows Obsidian's app language; "zh" / "en" pin it (set `language` in data.json). */
export function applyLanguage(pref: LanguagePref = "auto") {
	const lang = pref === "auto" ? obsidianLanguage() : pref;
	Object.assign(t, lang.startsWith("zh") ? zh : en);
}
