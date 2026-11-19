# Better Folder Notes

Any note can be a folder's table of contents. The file system stays the storage; the TOC is where you work.

## Use

Put a block in any note:

````md
```folder-toc
folder: Projects/Alpha   # optional; default = folder this note is bound to, else the note's own folder
depth: 2                 # optional; default unlimited
```
````

- **Bind**: right-click a folder → *Create folder TOC note* (created next to the folder as `<folder>.md`) / *Use existing note as folder TOC…*, or right-click a note → *Make this note a folder TOC…*. Unbinding never deletes files.
- **Browse**: arrow expands/collapses (remembered); clicking a name opens it. A folder with a bound TOC note opens that note.
- **Sort**: drag rows among siblings, or right-click → Move up/down. Order lives in plugin data; names and paths never change. Default order is natural (`第二章` < `第十章`, `2` < `10`), folders first. Right-click folder / *New* → *Restore default order*.
- **Create**: hover a folder → `+`, or *New* under the tree. Notes, folders and canvases land in that folder.

Data (bindings, order, expanded state) is stored in `.obsidian/plugins/better-folder-notes/data.json`. Without the plugin, the block is a plain code block and every file is untouched.

## Develop

```bash
npm install
npm run build   # typecheck + bundle to main.js
npm test        # natural-sort tests
```

`test-vault/` is a sample vault with the plugin symlinked in.
