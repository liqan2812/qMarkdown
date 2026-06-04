// ============================================
// Markdown 编辑器 - 分屏模式
// ============================================

const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const statusFile = document.getElementById('status-file');
const statusInfo = document.getElementById('status-info');
const appContainer = document.getElementById('app');

let currentFilePath = null;
let isModified = false;
let currentTheme = 'light';

// ============================================
// 初始化 marked + hljs
// ============================================
marked.setOptions({ gfm: true, breaks: true });
if (typeof hljs !== 'undefined') {
  marked.setOptions({
    highlight(code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try { return hljs.highlight(code, { language: lang }).value; } catch (e) {}
      }
      return code;
    },
  });
}

// ============================================
// 渲染预览
// ============================================
function renderPreview() {
  let text = editor.value;
  if (text.trim()) {
    text = text.replace(/^(#{1,6}\s+.+)\n(?!\n)/gm, '$1\n\n');
    text = text.replace(/^([-\*]\s+.+)\n(?!\n)/gm, '$1\n\n');
    preview.innerHTML = marked.parse(text);
  } else {
    preview.innerHTML = '';
  }
  updateStatus();
}

function updateStatus() {
  const text = editor.value;
  statusInfo.textContent = text.length + ' 字 | ' + text.split('\n').length + ' 行';
}

editor.addEventListener('input', () => { isModified = true; renderPreview(); });
editor.addEventListener('scroll', () => {
  const ratio = editor.scrollTop / (editor.scrollHeight - editor.clientHeight || 1);
  preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight);
});

// ============================================
// 工具栏 - 插入 Markdown 语法
// ============================================
function insert(before, after, placeholder) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.substring(start, end);
  if (selected) {
    editor.setRangeText(before + selected + after, start, end, 'select');
  } else {
    const txt = before + (placeholder || '') + after;
    editor.setRangeText(txt, start, end, 'end');
    if (placeholder) {
      editor.setSelectionRange(start + before.length, start + before.length + placeholder.length);
    }
  }
  editor.focus(); renderPreview();
}

function insertLine(prefix) {
  const start = editor.selectionStart;
  const lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
  editor.setRangeText(prefix, lineStart, start, 'end');
  editor.focus(); renderPreview();
}

// ---- 格式按钮 ----
document.getElementById('btn-bold').onclick = () => insert('**', '**', '加粗');
document.getElementById('btn-italic').onclick = () => insert('*', '*', '斜体');
document.getElementById('btn-strikethrough').onclick = () => insert('~~', '~~', '删除');
document.getElementById('btn-code-inline').onclick = () => insert('`', '`', '代码');

// ---- 列表按钮 ----
document.getElementById('btn-ulist').onclick = () => insertLine('- ');
document.getElementById('btn-olist').onclick = () => insertLine('1. ');
document.getElementById('btn-checklist').onclick = () => insertLine('- [ ] ');

// ---- 对齐按钮 ----
document.querySelectorAll('[data-align]').forEach(btn => {
  btn.onclick = () => {
    // 在选中段落添加对齐标记
    insert('', '', '');
  };
});

// ============================================
// 下拉菜单
// ============================================
// 菜单开关
document.querySelectorAll('.dropdown').forEach(drop => {
  const btn = drop.querySelector('.btn-dropdown');
  btn.onclick = (e) => {
    e.stopPropagation();
    const wasOpen = drop.classList.contains('open');
    document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open'));
    if (!wasOpen) drop.classList.add('open');
  };
});
document.addEventListener('click', () => {
  document.querySelectorAll('.dropdown.open').forEach(d => d.classList.remove('open'));
});

// 插入下拉菜单
document.querySelectorAll('.dropdown-item').forEach(item => {
  item.onclick = function () {
    const action = this.dataset.action;
    switch (action) {
      case 'table':
        insert('\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| | | |\n', '', '');
        break;
      case 'link':
        insert('[', '](https://)', '链接文字');
        break;
      case 'image':
        insert('![', '](image.png)', '图片描述');
        break;
      case 'code':
        insert('\n```\n', '\n```\n', '代码块');
        break;
      case 'formula':
        insert('\n$$ ', ' $$', 'E=mc^2');
        break;
      case 'hr':
        insertLine('---\n');
        break;
      case 'quote':
        insertLine('> ');
        break;
      case 'h1':
        insertLine('# ');
        break;
      case 'h2':
        insertLine('## ');
        break;
      case 'h3':
        insertLine('### ');
        break;
      case 'p':
        // 正文不做插入
        break;
    }
    this.closest('.dropdown').classList.remove('open');
  };
});

// ============================================
// 文件操作
// ============================================
document.getElementById('btn-new').onclick = async () => {
  if (isModified && editor.value.trim()) {
    if (!confirm('确定新建吗？当前内容将丢失。')) return;
  }
  editor.value = '';
  currentFilePath = null; isModified = false;
  statusFile.textContent = '未保存';
  renderPreview();
  window.electronAPI.newFile();
};
document.getElementById('btn-open').onclick = () => window.electronAPI.openFile();
document.getElementById('btn-save').onclick = async () => {
  await window.electronAPI.saveFile(); isModified = false;
};

// 导出 HTML
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'e') {
    e.preventDefault();
    const mdHTML = marked.parse(editor.value);
    const title = currentFilePath ? currentFilePath.split(/[\\/]/).pop().replace(/\.md$/i, '') : '文档';
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>' + title +
      '</title><style>body{max-width:860px;margin:0 auto;padding:40px 20px;font-family:sans-serif;font-size:16px;line-height:1.8;color:#1a1a2e}' +
      'h1,h2{border-bottom:1px solid #e2e8f0;padding-bottom:.3em}h1{font-size:2em}h2{font-size:1.5em}' +
      'code{background:#f1f5f9;padding:2px 6px;border-radius:4px}pre{background:#f1f5f9;padding:16px;border-radius:8px;overflow-x:auto}' +
      'blockquote{border-left:4px solid #4f46e5;padding:8px 18px;background:#f8fafc;margin:1em 0}' +
      'table{width:100%;border-collapse:collapse}th,td{border:1px solid #e2e8f0;padding:10px}img{max-width:100%}</style></head><body>' +
      mdHTML + '</body></html>';
    window.electronAPI.exportHTML(html);
  }
});

// ============================================
// 主题
// ============================================
document.getElementById('btn-theme').onclick = () => {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  document.getElementById('btn-theme').innerHTML = currentTheme === 'dark' ? '&#x263E;' : '&#x2600;';
  const hlTheme = document.getElementById('hljs-theme');
  if (hlTheme) {
    hlTheme.href = currentTheme === 'dark'
      ? '../node_modules/highlight.js/styles/github-dark.min.css'
      : '../node_modules/highlight.js/styles/github.min.css';
  }
};

(function () {
  const link = document.createElement('link');
  link.id = 'hljs-theme';
  link.rel = 'stylesheet';
  link.href = '../node_modules/highlight.js/styles/github.min.css';
  document.head.appendChild(link);
})();

// ============================================
// 分割线拖拽
// ============================================
(function () {
  const handle = document.getElementById('resize-handle');
  const editorPanel = document.querySelector('.panel-editor');
  const previewPanel = document.querySelector('.panel-preview');
  let dragging = false;
  handle.addEventListener('mousedown', (e) => {
    e.preventDefault(); dragging = true;
    handle.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });
  document.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const rect = document.querySelector('.editor-container').getBoundingClientRect();
    const ratio = Math.max(0.2, Math.min(0.8, (e.clientX - rect.left) / rect.width));
    editorPanel.style.flex = ratio;
    previewPanel.style.flex = 1 - ratio;
  });
  document.addEventListener('mouseup', () => {
    dragging = false; handle.classList.remove('active');
    document.body.style.cursor = ''; document.body.style.userSelect = '';
  });
})();

// ============================================
// 全屏
// ============================================
let isFullscreen = false;
document.getElementById('btn-fullscreen').onclick = () => {
  isFullscreen = !isFullscreen;
  appContainer.classList.toggle('fullscreen', isFullscreen);
  document.getElementById('btn-fullscreen').innerHTML = isFullscreen ? '&#x2716;' : '&#x26F6;';
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'F11') { e.preventDefault(); document.getElementById('btn-fullscreen').click(); }
});

// ============================================
// 快捷键
// ============================================
editor.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 's') { e.preventDefault(); window.electronAPI.saveFile().then(() => { isModified = false; }); }
  if (e.ctrlKey && e.key === 'b') { e.preventDefault(); insert('**', '**', '加粗'); }
  if (e.ctrlKey && e.key === 'i') { e.preventDefault(); insert('*', '*', '斜体'); }
  if (e.key === 'Tab') { e.preventDefault(); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); renderPreview(); }
});

// ============================================
// 拖拽文件
// ============================================
document.addEventListener('dragover', (e) => { e.preventDefault(); });
document.addEventListener('drop', async (e) => {
  e.preventDefault();
  if (e.dataTransfer.files.length > 0) {
    const f = e.dataTransfer.files[0];
    if (/\.(md|markdown|txt)$/i.test(f.name)) await window.electronAPI.openByPath(f.path);
  }
});

// ============================================
// IPC 事件
// ============================================
window.electronAPI.onFileOpened((data) => {
  editor.value = data.content;
  currentFilePath = data.filePath; isModified = false;
  statusFile.textContent = data.fileName; renderPreview();
});
window.electronAPI.onFileSaved((data) => {
  currentFilePath = data.filePath; isModified = false;
  statusFile.textContent = data.filePath.split(/[\\/]/).pop();
});
window.electronAPI.onFileNew(() => {
  editor.value = ''; currentFilePath = null; isModified = false;
  statusFile.textContent = '未保存'; renderPreview();
});
window.electronAPI.onExportHTML(() => {
  window.electronAPI.exportHTML('');
});

window.addEventListener('beforeunload', (e) => {
  if (isModified && editor.value.trim()) {
    e.returnValue = '你有未保存的更改，确定要退出吗？';
    return e.returnValue;
  }
});

// ============================================
// 视图切换：仅编辑 / 分屏 / 仅预览
// ============================================
const editorContainer = document.querySelector('.editor-container');

function switchView(view) {
  editorContainer.classList.remove('view-edit', 'view-split', 'view-preview');
  if (view !== 'split') editorContainer.classList.add('view-' + view);
  document.querySelectorAll('.btn-icon.active-view').forEach(b => b.classList.remove('active-view'));
  document.getElementById('btn-view-' + view).classList.add('active-view');
}

document.getElementById('btn-view-edit').onclick = () => switchView('edit');
document.getElementById('btn-view-split').onclick = () => switchView('split');
document.getElementById('btn-view-preview').onclick = () => switchView('preview');

// ============================================
// 初始化
// ============================================
renderPreview();
switchView('split');
