import { App, FuzzySuggestModal, Modal, TFile, TFolder } from "obsidian";
import { t } from "./i18n";

export class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
	constructor(app: App, private onPick: (folder: TFolder) => void) {
		super(app);
		this.setPlaceholder(t.pickFolder);
	}
	getItems(): TFolder[] {
		return this.app.vault.getAllLoadedFiles().filter((f): f is TFolder => f instanceof TFolder);
	}
	getItemText(f: TFolder): string {
		return f.isRoot() ? "/" : f.path;
	}
	onChooseItem(f: TFolder): void {
		this.onPick(f);
	}
}

export class NoteSuggestModal extends FuzzySuggestModal<TFile> {
	constructor(app: App, private onPick: (note: TFile) => void) {
		super(app);
		this.setPlaceholder(t.pickNote);
	}
	getItems(): TFile[] {
		return this.app.vault.getMarkdownFiles();
	}
	getItemText(f: TFile): string {
		return f.path;
	}
	onChooseItem(f: TFile): void {
		this.onPick(f);
	}
}

/** A one-field prompt. `onSubmit` may return an error message to keep the modal open. */
export class NameModal extends Modal {
	constructor(
		app: App,
		private title: string,
		private initial: string,
		private cta: string,
		private onSubmit: (name: string) => Promise<string | void>,
	) {
		super(app);
	}

	onOpen(): void {
		this.titleEl.setText(this.title);
		const input = this.contentEl.createEl("input", { type: "text", cls: "bfn-name-input" });
		input.value = this.initial;
		const error = this.contentEl.createDiv({ cls: "bfn-name-error" });
		const buttons = this.contentEl.createDiv({ cls: "modal-button-container" });
		const ok = buttons.createEl("button", { text: this.cta, cls: "mod-cta" });

		const submit = async () => {
			const name = input.value.trim();
			if (!name) return;
			const err = await this.onSubmit(name);
			if (err) error.setText(err);
			else this.close();
		};
		ok.onclick = submit;
		input.addEventListener("keydown", (e) => {
			if (e.key === "Enter" && !e.isComposing) {
				e.preventDefault();
				void submit();
			}
		});
		window.setTimeout(() => {
			input.focus();
			const dot = this.initial.lastIndexOf(".");
			input.setSelectionRange(0, dot > 0 ? dot : this.initial.length);
		}, 0);
	}

	onClose(): void {
		this.contentEl.empty();
	}
}
