// ============================================
// Markdown 编辑器 - 所见即所得模式
// ============================================

// ---- DOM 元素 ----
const editor = document.getElementById('editor');
const previewLayer = document.getElementById('preview-layer');
const wordCount = document.getElementById('word-count');
const statusFile = document.getElementById('status-file');
const statusTheme = document.getElementById('status-theme');
const themeSelect = document.getElementById('theme-select');
const appContainer = document.getElementById('app');

// ---- 状态 ----
let currentFilePath = null;
let isModified = false;

// ============================================
// 初始化 marked
// ============================================
marked.setOptions({
  gfm: true,
  breaks: true,
  headerIds: true,
  mangle: false,
});

if (typeof hljs !== 'undefined') {
  marked.setOptions({
    highlight: function (code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return hljs.highlight(code, { language: lang }).value;
        } catch (e) { /* fallback */ }
      }
      return code;
    },
  });
}

// ============================================
// 渲染 Markdown 到预览层
// ============================================
function renderMarkdown() {
  const text = editor.value;
  try {
    if (text.trim()) {
      previewLayer.innerHTML = marked.parse(text);
    } else {
      previewLayer.innerHTML = '';
    }
  } catch (e) {
    previewLayer.innerHTML = `<p style="color:#ef4444">渲染错误: ${e.message}</p>`;
  }
  updateStats();
}

function updateStats() {
  const text = editor.value;
  const charCount = text.length;
  const lineCount = text.split('\n').length;
  wordCount.textContent = `${charCount} 字 | ${lineCount} 行`;
}

// ============================================
// 工具栏 - 插入 Markdown 语法
// ============================================
function wrapSelection(before, after, placeholder) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.substring(start, end);

  let replacement;
  if (selected) {
    replacement = before + selected + after;
  } else {
    replacement = before + (placeholder || '') + after;
  }

  editor.setRangeText(replacement, start, end, 'select');

  if (!selected && placeholder) {
    const newStart = start + before.length;
    const newEnd = newStart + placeholder.length;
    editor.setSelectionRange(newStart, newEnd);
  }

  editor.focus();
  renderMarkdown();
}

function insertLine(prefix, placeholder) {
  const start = editor.selectionStart;
  const lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
  const text = prefix + (placeholder || '');
  editor.setRangeText('\n' + text, lineStart, start, 'end');
  editor.focus();
  renderMarkdown();
}

document.getElementById('btn-bold').addEventListener('click', () => {
  wrapSelection('**', '**', '加粗文字');
});

document.getElementById('btn-italic').addEventListener('click', () => {
  wrapSelection('*', '*', '斜体文字');
});

document.getElementById('btn-strikethrough').addEventListener('click', () => {
  wrapSelection('~~', '~~', '删除线');
});

document.getElementById('btn-code').addEventListener('click', () => {
  wrapSelection('`', '`', '代码');
});

document.getElementById('btn-link').addEventListener('click', () => {
  wrapSelection('[', '](https://)', '链接文字');
});

document.getElementById('btn-image').addEventListener('click', () => {
  wrapSelection('![', '](image.png)', '图片描述');
});

document.getElementById('btn-ulist').addEventListener('click', () => {
  insertLine('- ', '列表项');
});

document.getElementById('btn-olist').addEventListener('click', () => {
  insertLine('1. ', '列表项');
});

document.getElementById('btn-quote').addEventListener('click', () => {
  insertLine('> ', '引用文字');
});

document.getElementById('btn-hr').addEventListener('click', () => {
  insertLine('---', '');
});

// ============================================
// 文件操作
// ============================================
document.getElementById('btn-new').addEventListener('click', async () => {
  if (!confirm('确定要新建文档吗？当前内容将丢失。')) return;
  editor.value = '';
  currentFilePath = null;
  isModified = false;
  statusFile.textContent = '未保存';
  renderMarkdown();
  window.electronAPI.newFile();
});

document.getElementById('btn-open').addEventListener('click', async () => {
  await window.electronAPI.openFile();
});

document.getElementById('btn-save').addEventListener('click', async () => {
  await window.electronAPI.saveFile();
  isModified = false;
});

// 导出 HTML
document.getElementById('btn-export-html').addEventListener('click', async () => {
  const htmlContent = generateFullHTML();
  await window.electronAPI.exportHTML(htmlContent);
});

function generateFullHTML() {
  const markdownHTML = marked.parse(editor.value);
  const title = currentFilePath
    ? currentFilePath.split(/[\\/]/).pop().replace(/\.md$/i, '')
    : 'Markdown 文档';

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      max-width: 860px;
      margin: 0 auto;
      padding: 40px 20px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
      font-size: 16px;
      line-height: 1.8;
      color: #1a1a2e;
      background: #fff;
    }
    h1, h2 { border-bottom: 1px solid #e2e8f0; padding-bottom: 0.3em; }
    h1 { font-size: 2em; margin-top: 1.5em; }
    h2 { font-size: 1.5em; margin-top: 1.4em; }
    h3 { font-size: 1.25em; margin-top: 1.3em; }
    a { color: #4f46e5; }
    blockquote {
      margin: 1em 0;
      padding: 12px 18px;
      border-left: 4px solid #4f46e5;
      background: #f8fafc;
      border-radius: 0 6px 6px 0;
    }
    code {
      background: #f1f5f9;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 0.9em;
    }
    pre {
      background: #f1f5f9;
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
    }
    pre code { background: none; padding: 0; }
    table { width: 100%; border-collapse: collapse; margin: 1em 0; }
    th, td { border: 1px solid #e2e8f0; padding: 10px 14px; text-align: left; }
    th { background: #f8fafc; font-weight: 600; }
    tr:nth-child(even) { background: #f8fafc; }
    img { max-width: 100%; border-radius: 8px; }
    hr { border: none; border-top: 2px solid #e2e8f0; margin: 2em 0; }
  </style>
</head>
<body>
${markdownHTML}
</body>
</html>`;
}

// ============================================
// 主题切换
// ============================================
themeSelect.addEventListener('change', () => {
  const theme = themeSelect.value;
  document.documentElement.setAttribute('data-theme', theme);

  const hlTheme = document.getElementById('hljs-theme');
  if (hlTheme) {
    hlTheme.href =
      theme === 'dark'
        ? '../node_modules/highlight.js/styles/github-dark.min.css'
        : '../node_modules/highlight.js/styles/github.min.css';
  }

  statusTheme.textContent = theme === 'dark' ? '深色主题' : '浅色主题';
  renderMarkdown();
});

(function () {
  const link = document.createElement('link');
  link.id = 'hljs-theme';
  link.rel = 'stylesheet';
  link.href = '../node_modules/highlight.js/styles/github.min.css';
  document.head.appendChild(link);
})();

// ============================================
// 全屏模式
// ============================================
let isFullscreen = false;
document.getElementById('btn-fullscreen').addEventListener('click', () => {
  isFullscreen = !isFullscreen;
  if (isFullscreen) {
    appContainer.classList.add('fullscreen');
    document.getElementById('btn-fullscreen').textContent = '⛶ 退出全屏';
  } else {
    appContainer.classList.remove('fullscreen');
    document.getElementById('btn-fullscreen').textContent = '⛶';
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'F11') {
    e.preventDefault();
    document.getElementById('btn-fullscreen').click();
  }
});

// ============================================
// 编辑器事件
// ============================================
editor.addEventListener('input', () => {
  isModified = true;
  renderMarkdown();
  syncScroll();
});

// Tab 键 / 快捷键
editor.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.setRangeText('  ', start, end, 'end');
    renderMarkdown();
    return;
  }

  if (e.ctrlKey && e.key === 'b') {
    e.preventDefault();
    wrapSelection('**', '**', '加粗文字');
    return;
  }

  if (e.ctrlKey && e.key === 'i') {
    e.preventDefault();
    wrapSelection('*', '*', '斜体文字');
    return;
  }

  if (e.ctrlKey && e.key === 's') {
    e.preventDefault();
    window.electronAPI.saveFile().then(() => {
      isModified = false;
    });
    return;
  }
});

// ============================================
// 滚动同步 — textarea 滚动时同步预览层
// ============================================
function syncScroll() {
  const ratio = editor.scrollTop / (editor.scrollHeight - editor.clientHeight || 1);
  previewLayer.scrollTop = ratio * (previewLayer.scrollHeight - previewLayer.clientHeight);
}

editor.addEventListener('scroll', syncScroll);

// 鼠标滚轮也同步（处理预览层被遮挡时的滚动）
previewLayer.addEventListener('wheel', (e) => {
  editor.scrollTop += e.deltaY;
});

// ============================================
// 拖拽文件到窗口
// ============================================
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  e.stopPropagation();
});

document.addEventListener('drop', async (e) => {
  e.preventDefault();
  e.stopPropagation();

  const files = e.dataTransfer.files;
  if (files.length > 0) {
    const file = files[0];
    if (file.name.endsWith('.md') || file.name.endsWith('.markdown') || file.name.endsWith('.txt')) {
      await window.electronAPI.openByPath(file.path);
    }
  }
});

// ============================================
// IPC 事件监听
// ============================================
window.electronAPI.onFileOpened((data) => {
  editor.value = data.content;
  currentFilePath = data.filePath;
  isModified = false;
  statusFile.textContent = data.fileName;
  renderMarkdown();
});

window.electronAPI.onFileSaved((data) => {
  currentFilePath = data.filePath;
  isModified = false;
  statusFile.textContent = data.filePath.split(/[\\/]/).pop();
});

window.electronAPI.onFileNew(() => {
  editor.value = '';
  currentFilePath = null;
  isModified = false;
  statusFile.textContent = '未保存';
  renderMarkdown();
});

window.electronAPI.onExportHTML(() => {
  const htmlContent = generateFullHTML();
  window.electronAPI.exportHTML(htmlContent);
});

// ============================================
// 窗口关闭前提示
// ============================================
window.addEventListener('beforeunload', (e) => {
  if (isModified && editor.value.trim()) {
    e.returnValue = '你有未保存的更改，确定要退出吗？';
    return e.returnValue;
  }
});

// ============================================
// 初始渲染
// ============================================
renderMarkdown();
