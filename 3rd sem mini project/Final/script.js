// References
const editor = document.getElementById("editor");

// Menus
const fileMenuButton = document.getElementById("fileMenuButton");
const editMenuButton = document.getElementById("editMenuButton");
const fileMenu = document.getElementById("fileMenu");
const editMenu = document.getElementById("editMenu");

// File menu items
const newFileBtn = document.getElementById("newFile");
const openFileBtn = document.getElementById("openFile");
const saveFileBtn = document.getElementById("saveFile");
const saveAsFileBtn = document.getElementById("saveAsFile");

// Edit menu items
const cutMenu = document.getElementById("cutMenu");
const copyMenu = document.getElementById("copyMenu");
const pasteMenu = document.getElementById("pasteMenu");
const undoMenu = document.getElementById("undoMenu");
const redoMenu = document.getElementById("redoMenu");
const menuFontSelect = document.getElementById("menuFontSelect");
const menuFontSize = document.getElementById("menuFontSize");
const menuColor = document.getElementById("menuColor");
const menuBold = document.getElementById("menuBold");
const menuItalic = document.getElementById("menuItalic");
const menuUnderline = document.getElementById("menuUnderline");

// Toolbar icons
const tbNew = document.getElementById("tbNew");
const tbOpen = document.getElementById("tbOpen");
const tbSave = document.getElementById("tbSave");
const tbSaveAs = document.getElementById("tbSaveAs");
const tbCut = document.getElementById("tbCut");
const tbCopy = document.getElementById("tbCopy");
const tbPaste = document.getElementById("tbPaste");
const tbUndo = document.getElementById("tbUndo");
const tbRedo = document.getElementById("tbRedo");
const tbBold = document.getElementById("tbBold");
const tbItalic = document.getElementById("tbItalic");
const tbUnderline = document.getElementById("tbUnderline");
const toolFont = document.getElementById("toolFont");
const toolFontSize = document.getElementById("toolFontSize");
const toolColor = document.getElementById("toolColor");

const mathBtn = document.getElementById("mathToolbarBtn");
const mathMenu = document.getElementById("mathToolbarMenu");

mathMenu.style.display = "none";

// Toggle on CLICK
mathBtn.addEventListener("click", e => {
  e.stopPropagation();
  mathMenu.style.display =
    mathMenu.style.display === "grid" ? "none" : "grid";
});

// Prevent closing when clicking inside dropdown
mathMenu.addEventListener("click", e => {
  e.stopPropagation();
});

// Close when clicking anywhere else
window.addEventListener("click", () => {
  mathMenu.style.display = "none";
});




const statusText = document.getElementById("statusText");

/* ---------- state ---------- */
let undoStack = [];
let redoStack = [];
let fileHandle = null;
let fileName = null;

/* ---------- menu toggle utils ---------- */
function closeAllMenus(){
  fileMenu.style.display = "none";
  editMenu.style.display = "none";
}
fileMenuButton.addEventListener("click", (e) => {
  e.stopPropagation();
  const visible = fileMenu.style.display === "block";
  closeAllMenus();
  fileMenu.style.display = visible ? "none" : "block";
});
editMenuButton.addEventListener("click", (e) => {
  e.stopPropagation();
  const visible = editMenu.style.display === "block";
  closeAllMenus();
  editMenu.style.display = visible ? "none" : "block";
});
window.addEventListener("click", (e) => {
  if (!fileMenuButton.contains(e.target)) fileMenu.style.display = "none";
  if (!editMenuButton.contains(e.target)) editMenu.style.display = "none";
});

window.onclick = () => {
  document.getElementById("fileMenu").style.display = "none";
  document.getElementById("editMenu").style.display = "none";
  mathMenu.style.display = "none";
};

/* ---------- undo/redo handling ---------- */
// push initial state
undoStack.push(editor.value);

/*editor.addEventListener("input", () => {
  const content = editor.innerHTML || "";
  undoStack.push(content);
  redoStack = [];
});*/
editor.addEventListener("input", () => {
  undoStack.push(editor.value);
  redoStack = [];
  autoSaveIfPossible();
});

// Undo
function doUndo(){
  if (undoStack.length > 1) {
    redoStack.push(undoStack.pop());
    const previous = undoStack[undoStack.length - 1] || "";
    editor.value = previous;
  } else if (undoStack.length === 1) {
    redoStack.push(undoStack.pop());
    editor.value = "";
  }
  autoSaveIfPossible();
}

// Redo
function doRedo(){
  if (redoStack.length > 0) {
    const next = redoStack.pop();
    undoStack.push(next);
    editor.value = next;
  }
  autoSaveIfPossible();
}

/* ---------- clipboard helpers ---------- */
async function copyText(){
  try {
    const sel = editor.value.substring(editor.selectionStart, editor.selectionEnd);
    const t = sel.length ? sel : editor.value;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(t);
    } else {
      const ta = document.createElement("textarea");
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
  } catch (err) { console.warn("Copy failed:", err); }
}

async function pasteText(){
  try {
    let clip = "";
    if (navigator.clipboard && navigator.clipboard.readText) {
      clip = await navigator.clipboard.readText();
    } else {
      alert("Use Ctrl+V to paste (browser doesn't allow programmatic paste).");
      return;
    }
    undoStack.push(editor.value);
    redoStack = [];
    const s = editor.selectionStart, e = editor.selectionEnd;
    const before = editor.value.substring(0, s);
    const after = editor.value.substring(e);
    editor.value = before + clip + after;
    const pos = s + clip.length;
    editor.setSelectionRange(pos, pos);
    editor.focus();
    autoSaveIfPossible();
  } catch (err) { console.warn("Paste failed:", err); }
}

async function cutText(){
  try {
    const sel = editor.value.substring(editor.selectionStart, editor.selectionEnd);
    if (!sel) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(sel);
    } else {
      document.execCommand("copy");
    }
    undoStack.push(editor.value);
    redoStack = [];
    const s = editor.selectionStart, e = editor.selectionEnd;
    const before = editor.value.substring(0, s);
    const after = editor.value.substring(e);
    editor.value = before + after;
    editor.setSelectionRange(s, s);
    editor.focus();
    autoSaveIfPossible();
  } catch (err) { console.warn("Cut failed:", err); }
}

/* ---------- style controls (whole textarea) ---------- */
function applyFont(font){ editor.style.fontFamily = font; }
function applyFontSize(size){ editor.style.fontSize = size + "px"; }
function applyColor(hex){ editor.style.color = hex; }
function toggleBold(){ editor.style.fontWeight = (editor.style.fontWeight === "bold") ? "normal" : "bold"; }
function toggleItalic(){ editor.style.fontStyle = (editor.style.fontStyle === "italic") ? "normal" : "italic"; }
function toggleUnderline(){ editor.style.textDecoration = (editor.style.textDecoration === "underline") ? "none" : "underline"; }

/* ---------- file handling ---------- */
async function writeFile(handle, contents){
  const writable = await handle.createWritable();
  await writable.write(contents);
  await writable.close();
}
async function saveFileAs(){
  try {
    const opts = {
      suggestedName: fileName || "Untitled.txt",
      types: [{ description: "Text Files", accept: { "text/plain": [".txt"] } }]
    };
    const handle = await window.showSaveFilePicker(opts);
    if (handle) {
      fileHandle = handle;
      fileName = handle.name;
      await writeFile(handle, editor.value);
      statusText.textContent = `Saved: ${fileName}`;
    }
  } catch (err) {
    if (err.name !== "AbortError") console.error("Save As error:", err);
  }
}
async function saveFile(){
  try {
    if (!fileHandle) {
      await saveFileAs();
      return;
    }
    await writeFile(fileHandle, editor.value);
    statusText.textContent = `Saved: ${fileName}`;
  } catch (err) {
    console.error("Save error:", err);
  }
}
async function openFile(){
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: "Text Files", accept: { "text/plain": [".txt", ".text"] } }],
      multiple: false
    });
    if (handle) {
      const file = await handle.getFile();
      const contents = await file.text();
      fileHandle = handle;
      fileName = handle.name;
      editor.value = contents;
      undoStack = [contents];
      redoStack = [];
      statusText.textContent = `Opened: ${fileName}`;
    }
  } catch (err) {
    if (err.name !== "AbortError") console.error("Open failed:", err);
  }
}

/* ---------- autosave (debounced) ---------- */
let autoSaveTimer = null;
function autoSaveIfPossible(){
  if (!fileHandle) return;
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    try {
      await writeFile(fileHandle, editor.value);
      statusText.textContent = `Auto-saved: ${fileName}`;
    } catch (err) {
      console.warn("Auto-save failed:", err);
    }
  }, 650);
}

/* ---------- new file ---------- */
function newFile(){
  if (editor.value.trim() !== "") {
    const ok = confirm("Create new file? Unsaved changes will be lost if not saved.");
    if (!ok) return;
  }
  fileHandle = null; fileName = null;
  editor.value = "";
  undoStack = [""];
  redoStack = [];
  statusText.textContent = "New file";
}

/* ---------- wire UI actions ---------- */
// File menu + toolbar
newFileBtn.addEventListener("click", newFile);
tbNew.addEventListener("click", newFile);

openFileBtn.addEventListener("click", openFile);
tbOpen.addEventListener("click", openFile);

saveFileBtn.addEventListener("click", saveFile);
tbSave.addEventListener("click", saveFile);

saveAsFileBtn.addEventListener("click", saveFileAs);
tbSaveAs.addEventListener("click", saveFileAs);

// Edit menu + toolbar
cutMenu.addEventListener("click", cutText);
tbCut.addEventListener("click", cutText);

copyMenu.addEventListener("click", copyText);
tbCopy.addEventListener("click", copyText);

pasteMenu.addEventListener("click", pasteText);
tbPaste.addEventListener("click", pasteText);

undoMenu.addEventListener("click", doUndo);
tbUndo.addEventListener("click", doUndo);

redoMenu.addEventListener("click", doRedo);
tbRedo.addEventListener("click", doRedo);

menuFontSize.addEventListener("change", (e) => {
  applyFontSize(e.target.value);
  toolFontSize.value = e.target.value;
});

menuFontSelect.addEventListener("change", (e) => {
  applyFont(e.target.value);
  toolFont.value = e.target.value;
});

menuColor.addEventListener("input", (e) => {
  applyColor(e.target.value);
  toolColor.value = e.target.value;
});

menuBold.addEventListener("click", () => {
  toggleBold();
  tbBold.classList.toggle("active");
});

menuItalic.addEventListener("click", () => {
  toggleItalic();
  tbItalic.classList.toggle("active");
});

menuUnderline.addEventListener("click", () => {
  toggleUnderline();
  tbUnderline.classList.toggle("active");
});

fileMenu.addEventListener("click", (e) => e.stopPropagation());
editMenu.addEventListener("click", (e) => e.stopPropagation());


// Inline controls (menu <-> toolbar sync)
menuFontSelect.addEventListener("change", (e) => { applyFont(e.target.value); toolFont.value = e.target.value; });
toolFont.addEventListener("change", (e) => { applyFont(e.target.value); menuFontSelect.value = e.target.value; });

menuFontSize.addEventListener("change", (e) => { applyFontSize(e.target.value); toolFontSize.value = e.target.value; });
toolFontSize.addEventListener("change", (e) => { applyFontSize(e.target.value); menuFontSize.value = e.target.value; });

menuColor.addEventListener("input", (e) => { applyColor(e.target.value); toolColor.value = e.target.value; });
toolColor.addEventListener("input", (e) => { applyColor(e.target.value); menuColor.value = e.target.value; });

menuBold.addEventListener("click", () => { toggleBold(); tbBold.classList.toggle("active"); });
tbBold.addEventListener("click", () => { toggleBold(); menuBold.classList.toggle("active"); });

menuItalic.addEventListener("click", () => { toggleItalic(); tbItalic.classList.toggle("active"); });
tbItalic.addEventListener("click", () => { toggleItalic(); menuItalic.classList.toggle("active"); });


menuUnderline.addEventListener("click", () => { toggleUnderline(); tbUnderline.classList.toggle("active"); });
tbUnderline.addEventListener("click", () => { toggleUnderline(); menuUnderline.classList.toggle("active"); });

/* ---------- keyboard shortcuts ---------- */
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key.toLowerCase()){
      case 's': e.preventDefault(); saveFile(); break;
      case 'o': e.preventDefault(); openFile(); break;
      case 'z': e.preventDefault(); doUndo(); break;
      case 'y': e.preventDefault(); doRedo(); break;
      case 'x': e.preventDefault(); cutText(); break;
      case 'c': /* allow native */ break;
      case 'v': /* allow native */ break;
    }
  }
});

document.querySelectorAll(".math-item").forEach(btn => {
  btn.onclick = () => {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;

    editor.value =
      editor.value.slice(0, start) +
      btn.textContent +
      editor.value.slice(end);

    editor.selectionStart = editor.selectionEnd =
      start + btn.textContent.length;

    editor.focus();
    mathMenu.classList.remove("show"); // close after insert
  };
});

/*document.getElementById("tbBold").onclick = () => {
  document.execCommand("bold");
};

document.execCommand("italic");

document.execCommand("underline");

function setFontSize(size) {
  document.execCommand("fontSize", false, 7);

  const fonts = editor.querySelectorAll("font[size='7']");
  fonts.forEach(f => {
    f.removeAttribute("size");
    f.style.fontSize = size + "px";
  });
}

toolFontSize.onchange = e => setFontSize(e.target.value);

toolColor.oninput = e => {
  const selection = window.getSelection();
  if (!selection.rangeCount) return;

  document.execCommand("foreColor", false, e.target.value);
};

toolColor.oninput = e => {
  document.execCommand("foreColor", false, e.target.value);
};

editor.addEventListener("input", () => {
  undoStack.push(editor.innerHTML);
  redoStack = [];
});

editor.innerHTML = undoStack.pop();*/



// Menu buttons/dropdowns
