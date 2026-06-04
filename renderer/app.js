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
    highlight: function(code, lang) {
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
  var text = editor.value;
  if (text.trim()) {
    // 对齐标记 → HTML
    text = text.replace(/^<!(\w+)>\s*(.*)$/gm, function(m, align, content) {
      return '<div style="text-align:' + align + '">' + content + '</div>';
    });
    text = text.replace(/^(#{1,6}\s+.+)\n(?!\n)/gm, '$1\n\n');
    text = text.replace(/^([-\*]\s+.+)\n(?!\n)/gm, '$1\n\n');
    preview.innerHTML = marked.parse(text);
    injectCodeBlockSelectors();
    // 确保代码高亮 + 自动检测语言
    if (typeof hljs !== 'undefined') {
      preview.querySelectorAll('pre code').forEach(function(block) {
        if (!block.className || !block.className.match(/language-/)) {
          // 无语言标记 → 自动检测
          var result = hljs.highlightAuto(block.textContent);
          if (result.language && result.relevance > 5) {
            autoApplyLanguage(block.textContent, result.language);
          }
        }
        hljs.highlightElement(block);
      });
    }
  } else {
    preview.innerHTML = '';
  }
  updateStatus();
}

function updateStatus() {
  var text = editor.value;
  statusInfo.textContent = text.length + ' 字 | ' + text.split('\n').length + ' 行';
}

editor.addEventListener('input', function() { isModified = true; renderPreview(); });
editor.addEventListener('scroll', function() {
  var ratio = editor.scrollTop / (editor.scrollHeight - editor.clientHeight || 1);
  preview.scrollTop = ratio * (preview.scrollHeight - preview.clientHeight);
});

// ============================================
// 代码块语言选择
// ============================================
var LANGUAGES = ['javascript','typescript','python','java','go','rust','cpp','c','css','html','xml','json','yaml','markdown','sql','bash','shell','powershell','dockerfile','nginx','php','ruby','swift','kotlin','scala','lua','r','perl','plaintext'];

function injectCodeBlockSelectors() {
  var pres = preview.querySelectorAll('pre');
  for (var i = 0; i < pres.length; i++) {
    var pre = pres[i];
    if (pre.querySelector('.code-tools')) continue;
    var code = pre.querySelector('code');
    var lang = code && code.className ? code.className.replace('language-','').replace('hljs','').trim() : '';

    var wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper';
    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(pre);

    // 工具栏：语言徽章 + 复制按钮
    var tools = document.createElement('div');
    tools.className = 'code-tools';
    wrapper.appendChild(tools);

    // 语言徽章
    var badge = document.createElement('span');
    badge.className = 'lang-badge';
    badge.textContent = lang || '纯文本';
    tools.appendChild(badge);

    // 复制按钮
    var copyBtn = document.createElement('span');
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = '复制';
    copyBtn.onclick = function(e) {
      e.stopPropagation();
      navigator.clipboard.writeText(code.textContent);
      copyBtn.textContent = '已复制';
      copyBtn.classList.add('copied');
      setTimeout(function() {
        copyBtn.textContent = '复制';
        copyBtn.classList.remove('copied');
      }, 1500);
    };
    tools.appendChild(copyBtn);

    // 格式化按钮
    var fmtBtn = document.createElement('span');
    fmtBtn.className = 'wrap-btn';
    fmtBtn.textContent = '格式化';
    fmtBtn.onclick = function(e) {
      e.stopPropagation();
      formatCodeBlock(lang || '', code, fmtBtn);
    };
    tools.appendChild(fmtBtn);

    // 语言下拉（可搜索）
    var dd = document.createElement('div');
    dd.className = 'lang-dropdown';

    var search = document.createElement('input');
    search.className = 'lang-search';
    search.placeholder = '搜索语言...';
    search.onclick = function(e) { e.stopPropagation(); };
    search.oninput = function() {
      var keyword = search.value.toLowerCase();
      var items = dd.querySelectorAll('.lang-item');
      for (var k = 0; k < items.length; k++) {
        items[k].classList.toggle('hidden', items[k].textContent.toLowerCase().indexOf(keyword) === -1);
      }
    };
    dd.appendChild(search);

    var list = document.createElement('div');
    list.className = 'lang-list';
    for (var j = 0; j < LANGUAGES.length; j++) {
      (function(l) {
        var item = document.createElement('div');
        item.className = 'lang-item' + (l === lang ? ' active' : '');
        item.textContent = l;
        item.onclick = function(e) {
          e.stopPropagation();
          changeCodeLanguage(lang || '', l);
          dd.classList.remove('open');
        };
        list.appendChild(item);
      })(LANGUAGES[j]);
    }
    dd.appendChild(list);
    wrapper.appendChild(dd);

    badge.onclick = function(e) {
      e.stopPropagation();
      var all = document.querySelectorAll('.lang-dropdown.open');
      for (var k = 0; k < all.length; k++) all[k].classList.remove('open');
      dd.classList.toggle('open');
      // 重置搜索
      search.value = '';
      var items = dd.querySelectorAll('.lang-item');
      for (var k2 = 0; k2 < items.length; k2++) items[k2].classList.remove('hidden');
      // 聚焦搜索框
      setTimeout(function() { search.focus(); }, 50);
    };
  }
}

document.addEventListener('click', function() {
  var all = document.querySelectorAll('.lang-dropdown.open');
  for (var i = 0; i < all.length; i++) all[i].classList.remove('open');
});

// prettier parser 映射
// Prettier 延迟加载
var prettierReady = false;
var prettierLoading = false;

function loadPrettier(cb) {
  if (prettierReady) { cb(); return; }
  if (prettierLoading) { var check = setInterval(function() { if (prettierReady) { clearInterval(check); cb(); } }, 100); return; }
  prettierLoading = true;
  var files = ['standalone.js', 'plugins/estree.js', 'plugins/html.js', 'plugins/postcss.js', 'plugins/markdown.js'];
  var loaded = 0;
  files.forEach(function(f) {
    var s = document.createElement('script');
    s.src = '../node_modules/prettier/' + f;
    s.onload = function() { loaded++; if (loaded === files.length) { prettierReady = true; cb(); } };
    document.head.appendChild(s);
  });
}

var PARSER_MAP = {
  javascript: 'babel', typescript: 'typescript', js: 'babel', ts: 'typescript',
  json: 'json', css: 'css', html: 'html', markdown: 'markdown',
  jsx: 'babel', tsx: 'typescript', vue: 'vue', angular: 'angular',
  graphql: 'graphql', yaml: 'yaml', md: 'markdown', scss: 'scss',
  less: 'less', xml: 'html', svg: 'html',
};

function formatCodeBlock(lang, codeEl, btn) {
  var text = codeEl.textContent;
  var parser = PARSER_MAP[lang] || null;
  
  if (!parser) { console.error('No parser for lang:', lang); btn.textContent = '不支持'; setTimeout(function() { btn.textContent = '格式化'; }, 1500); return; }

  // JSON 用原生
  if (parser === 'json') {
    var obj;
    try { obj = JSON.parse(text); } catch(e) { btn.textContent = 'JSON无效'; setTimeout(function() { btn.textContent = '格式化'; }, 1500); return; }
    applyFormatted(text, JSON.stringify(obj, null, 2), lang, btn);
    return;
  }

  // Prettier 懒加载，然后格式化
  btn.textContent = '加载中...';
  loadPrettier(function() {
    try {
      var formatted = prettier.format(text, {
        parser: parser,
        plugins: typeof prettierPlugins !== 'undefined' ? prettierPlugins : [],
        semi: true, singleQuote: true, tabWidth: 2, printWidth: 80,
      });
      applyFormatted(text, formatted, lang || '', btn);
    } catch(e) {
      console.error('Format error:', e);
      btn.textContent = '失败';
      setTimeout(function() { btn.textContent = '格式化'; }, 1500);
    }
  });
}

function applyFormatted(oldText, newText, lang, btn) {
  // 使用正则匹配整个代码块（包括可能的尾随空格差异）
  var fence = '```' + (lang || '');
  var pattern = fence + '\\s*\\n([\\s\\S]*?)\\n\\s*```';
  var regex = new RegExp(pattern);
  editor.value = editor.value.replace(regex, fence + '\n' + newText.trim() + '\n```');
  isModified = true;
  renderPreview();
  btn.textContent = '已格式化';
  btn.classList.add('wrapped');
  setTimeout(function() { btn.textContent = '格式化'; btn.classList.remove('wrapped'); }, 1500);
}

// 自动检测并应用语言
var autoApplied = {}; // 记录已自动应用过的内容，避免重复触发

function autoApplyLanguage(codeText, detectedLang) {
  // 避免重复对同一内容做自动检测
  var key = detectedLang + ':' + codeText.slice(0, 80);
  if (autoApplied[key]) return;
  autoApplied[key] = true;
  // 清理旧记录
  var keys = Object.keys(autoApplied);
  if (keys.length > 50) { autoApplied = {}; autoApplied[key] = true; }

  var pattern = '```\\s*\\n([\\s\\S]*?)```';
  var regex = new RegExp(pattern);
  var match = regex.exec(editor.value);
  if (match && match[1].trim() === codeText.trim()) {
    var newBlock = '```' + detectedLang + '\n' + codeText.trim() + '\n```';
    editor.value = editor.value.replace(match[0], newBlock);
    isModified = true;
    renderPreview();
  }
}

function changeCodeLanguage(oldLang, newLang) {
  var text = editor.value;
  var lines = text.split('\n');
  var inCode = false, currentLang = '';
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (line.startsWith('```')) {
      if (!inCode) {
        inCode = true;
        currentLang = line.slice(3).trim();
        if (currentLang === oldLang || (!currentLang && !oldLang)) {
          lines[i] = newLang === 'plaintext' ? '```' : '```' + newLang;
          isModified = true;
          editor.value = lines.join('\n');
          renderPreview();
          return;
        }
      } else {
        inCode = false;
        currentLang = '';
      }
    }
  }
}

// ============================================
// 插入函数
// ============================================
async function pickAndInsertImage() {
  var path = await window.electronAPI.pickImage();
  if (path) {
    insert('![', '](' + path.replace(/\\/g, '/') + ')', '图片描述');
  }
}

function insert(before, after, placeholder) {
  var start = editor.selectionStart, end = editor.selectionEnd;
  var selected = editor.value.substring(start, end);
  if (selected) {
    editor.setRangeText(before + selected + after, start, end, 'select');
  } else {
    var txt = before + (placeholder || '') + after;
    editor.setRangeText(txt, start, end, 'end');
    if (placeholder) {
      editor.setSelectionRange(start + before.length, start + before.length + placeholder.length);
    }
  }
  editor.focus(); renderPreview();
}

function insertLine(prefix) {
  var start = editor.selectionStart;
  var lineStart = editor.value.lastIndexOf('\n', start - 1) + 1;
  editor.setRangeText(prefix, lineStart, start, 'end');
  editor.focus(); renderPreview();
}

// ============================================
// 工具栏
// ============================================
// 对齐按钮
document.querySelectorAll('[data-align]').forEach(function(btn) {
  btn.onclick = function() {
    var align = btn.dataset.align;
    var start = editor.selectionStart;
    var ls = editor.value.lastIndexOf('\n', start - 1) + 1;
    var le = editor.value.indexOf('\n', start);
    if (le === -1) le = editor.value.length;
    var line = editor.value.substring(ls, le).replace(/^\s*<[!-](left|center|right)>\s*/g, '').trim();
    editor.setRangeText('<!' + align + '> ' + line, ls, le, 'end');
    editor.focus(); renderPreview();
  };
});

document.getElementById('btn-bold').onclick = function() { insert('**', '**', '加粗'); };
document.getElementById('btn-italic').onclick = function() { insert('*', '*', '斜体'); };
document.getElementById('btn-strikethrough').onclick = function() { insert('~~', '~~', '删除'); };
document.getElementById('btn-ulist').onclick = function() { insertLine('- '); };
document.getElementById('btn-olist').onclick = function() { insertLine('1. '); };
document.getElementById('btn-checklist').onclick = function() { insertLine('- [ ] '); };
document.getElementById('btn-link').onclick = function() { insert('[', '](https://)', '链接文字'); };
document.getElementById('btn-image').onclick = function() { pickAndInsertImage(); };
document.getElementById('btn-table').onclick = function() { insert('\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| | | |\n', '', ''); };
document.getElementById('btn-hr').onclick = function() { insertLine('---\n'); };
document.getElementById('btn-quote').onclick = function() { insertLine('> '); };
document.getElementById('btn-code-block').onclick = function() { insert('\n```\n\n```\n', '', ''); };

// ============================================
// 下拉菜单
// ============================================
function toggleDropdown(id, event) {
  event.stopPropagation();
  var drop = document.getElementById(id);
  var wasOpen = drop.classList.contains('open');
  var all = document.querySelectorAll('.dropdown.open');
  for (var i = 0; i < all.length; i++) all[i].classList.remove('open');
  if (!wasOpen) drop.classList.add('open');
}

document.addEventListener('click', function() {
  var all = document.querySelectorAll('.dropdown.open');
  for (var i = 0; i < all.length; i++) all[i].classList.remove('open');
});

document.addEventListener('click', function(e) {
  var item = e.target.closest('.dropdown-item');
  if (!item) return;
  var action = item.dataset.action;
  var drop = item.closest('.dropdown');
  if (drop) drop.classList.remove('open');

  switch (action) {
    case 'table':
      insert('\n| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| | | |\n', '', '');
      break;
    case 'link':
      insert('[', '](https://)', '链接文字');
      break;
    case 'image':
      pickAndInsertImage();
      break;
    case 'code':
      insert('\n```\n\n```\n', '', '');
      break;
    case 'code-js':   insert('\n```javascript\n', '\n```\n', ''); break;
    case 'code-ts':   insert('\n```typescript\n', '\n```\n', ''); break;
    case 'code-py':   insert('\n```python\n', '\n```\n', ''); break;
    case 'code-java': insert('\n```java\n', '\n```\n', ''); break;
    case 'code-go':   insert('\n```go\n', '\n```\n', ''); break;
    case 'code-rust': insert('\n```rust\n', '\n```\n', ''); break;
    case 'code-cpp':  insert('\n```cpp\n', '\n```\n', ''); break;
    case 'code-css':  insert('\n```css\n', '\n```\n', ''); break;
    case 'code-html': insert('\n```html\n', '\n```\n', ''); break;
    case 'code-json': insert('\n```json\n', '\n```\n', ''); break;
    case 'code-sql':  insert('\n```sql\n', '\n```\n', ''); break;
    case 'code-sh':   insert('\n```bash\n', '\n```\n', ''); break;
    case 'code-inline': insert('`', '`', '代码'); break;
    case 'formula':
      insert('\n$$ ', ' $$', 'E=mc^2');
      break;
    case 'hr':
      insertLine('---\n');
      break;
    case 'quote':
      insertLine('> ');
      break;
  }
});

// ============================================
// 文件操作
// ============================================
document.getElementById('btn-new').onclick = async function() {
  if (isModified && editor.value.trim()) {
    if (!confirm('确定新建吗？当前内容将丢失。')) return;
  }
  editor.value = ''; currentFilePath = null; isModified = false;
  statusFile.textContent = '未保存'; renderPreview();
  window.electronAPI.newFile();
};
document.getElementById('btn-open').onclick = function() { window.electronAPI.openFile(); };
document.getElementById('btn-save').onclick = async function() {
  await window.electronAPI.saveFile(); isModified = false;
};

document.getElementById('btn-export-pdf').onclick = function() {
  window.electronAPI.exportPDF(buildExportHTML(marked.parse(editor.value)));
};

function buildExportHTML(mdHTML) {
  var title = currentFilePath ? currentFilePath.split(/[\\/]/).pop().replace(/\.md$/i, '') : '文档';
  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>' + title +
    '</title><style>body{max-width:860px;margin:0 auto;padding:40px 20px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;font-size:16px;line-height:1.8;color:#1a1a2e}' +
    'h1,h2{border-bottom:1px solid #e2e8f0;padding-bottom:.3em}h1{font-size:2em}h2{font-size:1.5em}' +
    'code{background:#f1f5f9;padding:2px 6px;border-radius:4px}pre{background:#f1f5f9;padding:16px;border-radius:8px;overflow-x:auto}' +
    'blockquote{border-left:4px solid #4f46e5;padding:8px 18px;background:#f8fafc;margin:1em 0}' +
    'table{width:100%;border-collapse:collapse}th,td{border:1px solid #e2e8f0;padding:10px}img{max-width:100%}</style></head><body>' + mdHTML + '</body></html>';
}

document.addEventListener('keydown', function(e) {
  if (e.ctrlKey && e.key === 'e') {
    e.preventDefault();
    window.electronAPI.exportHTML(buildExportHTML(marked.parse(editor.value)));
  }
});

// ============================================
// 主题
// ============================================
document.getElementById('btn-theme').onclick = function() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  document.getElementById('btn-theme').innerHTML = currentTheme === 'dark' ? '&#x263E;' : '&#x2600;';
  var hl = document.getElementById('hljs-theme');
  if (hl) hl.href = currentTheme === 'dark'
    ? '../node_modules/@highlightjs/cdn-assets/styles/github-dark.min.css'
    : '../node_modules/@highlightjs/cdn-assets/styles/github.min.css';
};

// ============================================
// 分割线拖拽
// ============================================
(function() {
  var handle = document.getElementById('resize-handle');
  var editorPanel = document.querySelector('.panel-editor');
  var previewPanel = document.querySelector('.panel-preview');
  var dragging = false;
  handle.addEventListener('mousedown', function(e) {
    e.preventDefault(); dragging = true;
    handle.classList.add('active');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  });
  document.addEventListener('mousemove', function(e) {
    if (!dragging) return;
    var rect = document.querySelector('.editor-container').getBoundingClientRect();
    var ratio = Math.max(0.2, Math.min(0.8, (e.clientX - rect.left) / rect.width));
    editorPanel.style.flex = ratio; previewPanel.style.flex = 1 - ratio;
  });
  document.addEventListener('mouseup', function() {
    dragging = false; handle.classList.remove('active');
    document.body.style.cursor = ''; document.body.style.userSelect = '';
  });
})();

// ============================================
// 视图切换
// ============================================
(function() {
  var ec = document.querySelector('.editor-container');
  window.switchView = function(view) {
    ec.classList.remove('view-edit', 'view-preview');
    if (view !== 'split') ec.classList.add('view-' + view);
    var av = document.querySelectorAll('.btn-icon.active-view');
    for (var i = 0; i < av.length; i++) av[i].classList.remove('active-view');
    document.getElementById('btn-view-' + view).classList.add('active-view');
  };
  document.getElementById('btn-view-edit').onclick = function() { switchView('edit'); };
  document.getElementById('btn-view-split').onclick = function() { switchView('split'); };
  document.getElementById('btn-view-preview').onclick = function() { switchView('preview'); };
  switchView('split');
})();

// ============================================
// 全屏
// ============================================
var isFullscreen = false;
document.getElementById('btn-fullscreen').onclick = function() {
  isFullscreen = !isFullscreen;
  appContainer.classList.toggle('fullscreen', isFullscreen);
  document.getElementById('btn-fullscreen').innerHTML = isFullscreen ? '&#x2716;' : '&#x26F6;';
};
document.addEventListener('keydown', function(e) {
  if (e.key === 'F11') { e.preventDefault(); document.getElementById('btn-fullscreen').click(); }
});

// ============================================
// 快捷键
// ============================================
editor.addEventListener('keydown', function(e) {
  if (e.ctrlKey && e.key === 's') { e.preventDefault(); window.electronAPI.saveFile().then(function() { isModified = false; }); }
  if (e.ctrlKey && e.key === 'b') { e.preventDefault(); insert('**', '**', '加粗'); }
  if (e.ctrlKey && e.key === 'i') { e.preventDefault(); insert('*', '*', '斜体'); }
  if (e.key === 'Tab') { e.preventDefault(); editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end'); renderPreview(); }
});

// ============================================
// 拖拽文件
// ============================================
document.addEventListener('dragover', function(e) { e.preventDefault(); });
document.addEventListener('drop', async function(e) {
  e.preventDefault();
  if (e.dataTransfer.files.length > 0) {
    var f = e.dataTransfer.files[0];
    if (/\.(md|markdown|txt)$/i.test(f.name)) await window.electronAPI.openByPath(f.path);
  }
});

// ============================================
// IPC
// ============================================
window.electronAPI.onFileOpened(function(data) {
  editor.value = data.content; currentFilePath = data.filePath; isModified = false;
  statusFile.textContent = data.fileName; renderPreview();
});
window.electronAPI.onFileSaved(function(data) {
  currentFilePath = data.filePath; isModified = false;
  statusFile.textContent = data.filePath.split(/[\\/]/).pop();
});
window.electronAPI.onFileNew(function() {
  editor.value = ''; currentFilePath = null; isModified = false;
  statusFile.textContent = '未保存'; renderPreview();
});
window.electronAPI.onExportHTML(function() {
  window.electronAPI.exportHTML(buildExportHTML(marked.parse(editor.value)));
});
window.electronAPI.onExportPDF(function() {
  window.electronAPI.exportPDF(buildExportHTML(marked.parse(editor.value)));
});

renderPreview();
