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

const ja: typeof en = {
	openToc: "フォルダの目次を開く",
	unbindFolder: "フォルダの目次を解除",
	createTocBeside: "フォルダの隣に目次ノートを作成",
	createTocInside: "フォルダの中に目次ノートを作成",
	useExisting: "既存のノートを目次にする…",
	makeTocOf: "このノートをフォルダの目次にする…",
	unbindNote: "フォルダとの関連付けを解除",
	newNote: "新規ノート",
	newFolder: "新規フォルダ",
	newCanvas: "新規キャンバス",
	new: "新規作成",
	resetOrder: "デフォルトの順序に戻す",
	moveUp: "上へ移動",
	moveDown: "下へ移動",
	rename: "名前を変更…",
	openNewTab: "新しいタブで開く",
	folderName: "フォルダ名",
	newName: "新しい名前",
	create: "作成",
	save: "保存",
	emptyFolder: "空のフォルダ",
	empty: "空",
	folderNotFound: "フォルダが見つかりません：",
	pickFolder: "この目次に対応するフォルダを選択",
	pickNote: "目次にするノートを選択",
	bound: (note: string, folder: string) => `「${note}」を「${folder}」の目次にしました`,
	unbound: "目次を解除しました。ファイルは変更されていません。",
	cmdInsert: "フォルダ目次ブロックを挿入",
	cmdBind: "現在のノートをフォルダの目次にする",
	cmdUnbind: "現在のノートとフォルダの関連付けを解除",
	cmdNewNote: "この目次のフォルダに新規ノートを作成",
	exists: "同じ名前のファイルがすでに存在します",
	untitled: "無題",
	untitledFolder: "無題のフォルダ",
	sameNameExists: (name: string) => `そこにはすでに「${name}」があります。フォルダを右クリック → 既存のノートを目次にする…`,
};

const ko: typeof en = {
	openToc: "폴더 목차 열기",
	unbindFolder: "폴더 목차 연결 해제",
	createTocBeside: "폴더 옆에 목차 노트 만들기",
	createTocInside: "폴더 안에 목차 노트 만들기",
	useExisting: "기존 노트를 목차로 사용…",
	makeTocOf: "이 노트를 폴더 목차로 만들기…",
	unbindNote: "폴더와의 연결 해제",
	newNote: "새 노트",
	newFolder: "새 폴더",
	newCanvas: "새 캔버스",
	new: "새로 만들기",
	resetOrder: "기본 순서로 되돌리기",
	moveUp: "위로 이동",
	moveDown: "아래로 이동",
	rename: "이름 바꾸기…",
	openNewTab: "새 탭에서 열기",
	folderName: "폴더 이름",
	newName: "새 이름",
	create: "만들기",
	save: "저장",
	emptyFolder: "빈 폴더",
	empty: "비어 있음",
	folderNotFound: "폴더를 찾을 수 없습니다: ",
	pickFolder: "이 목차에 연결할 폴더 선택",
	pickNote: "목차로 사용할 노트 선택",
	bound: (note: string, folder: string) => `“${note}”을(를) “${folder}”의 목차로 설정했습니다`,
	unbound: "목차 연결을 해제했습니다. 파일은 변경되지 않았습니다.",
	cmdInsert: "폴더 목차 블록 삽입",
	cmdBind: "현재 노트를 폴더 목차로 만들기",
	cmdUnbind: "현재 노트와 폴더의 연결 해제",
	cmdNewNote: "이 목차의 폴더에 새 노트 만들기",
	exists: "같은 이름의 파일이 이미 있습니다",
	untitled: "제목 없음",
	untitledFolder: "제목 없는 폴더",
	sameNameExists: (name: string) => `그 위치에 이미 “${name}”이(가) 있습니다. 폴더를 우클릭 → 기존 노트를 목차로 사용…`,
};

const es: typeof en = {
	openToc: "Abrir índice de la carpeta",
	unbindFolder: "Desvincular índice de la carpeta",
	createTocBeside: "Crear nota índice junto a la carpeta",
	createTocInside: "Crear nota índice dentro de la carpeta",
	useExisting: "Usar una nota existente como índice…",
	makeTocOf: "Convertir esta nota en índice de una carpeta…",
	unbindNote: "Desvincular de la carpeta",
	newNote: "Nueva nota",
	newFolder: "Nueva carpeta",
	newCanvas: "Nuevo lienzo",
	new: "Nuevo",
	resetOrder: "Restaurar orden predeterminado",
	moveUp: "Subir",
	moveDown: "Bajar",
	rename: "Renombrar…",
	openNewTab: "Abrir en una pestaña nueva",
	folderName: "Nombre de la carpeta",
	newName: "Nuevo nombre",
	create: "Crear",
	save: "Guardar",
	emptyFolder: "Carpeta vacía",
	empty: "Vacía",
	folderNotFound: "No se encontró la carpeta: ",
	pickFolder: "Elige una carpeta para este índice",
	pickNote: "Elige una nota como índice",
	bound: (note: string, folder: string) => `“${note}” ahora es el índice de “${folder}”`,
	unbound: "Índice desvinculado. No se modificó ningún archivo.",
	cmdInsert: "Insertar bloque de índice de carpeta",
	cmdBind: "Convertir la nota actual en índice de una carpeta",
	cmdUnbind: "Desvincular la nota actual de su carpeta",
	cmdNewNote: "Nueva nota en la carpeta de este índice",
	exists: "Ya existe un archivo con ese nombre",
	untitled: "Sin título",
	untitledFolder: "Carpeta sin título",
	sameNameExists: (name: string) =>
		`Ya existe “${name}” ahí. Haz clic derecho en la carpeta → Usar una nota existente como índice…`,
};

const LANGS: Record<string, typeof en> = { en, zh, ja, ko, es };

export type LanguagePref = "auto" | "en" | "zh" | "ja" | "ko" | "es";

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

/** "auto" follows Obsidian's app language; a language code pins it (set `language` in data.json). */
export function applyLanguage(pref: LanguagePref = "auto") {
	const lang = pref === "auto" ? obsidianLanguage() : pref;
	// "zh-TW" → "zh", "es-419" → "es"; anything unsupported falls back to English.
	Object.assign(t, LANGS[lang.toLowerCase().split("-")[0]] ?? en);
}
