const { app, BrowserWindow, dialog, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

app.setName('qMarkdown');

let mainWindow;
let currentFilePath = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Markdown 编辑器',
    icon: path.join(__dirname, 'icons', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  buildMenu();
}

// ============================================
// 构建应用菜单
// ============================================
function buildMenu() {
  const template = [
    {
      label: '文件',
      submenu: [
        {
          label: '新建',
          accelerator: 'CmdOrCtrl+N',
          click: () => newFile(),
        },
        {
          label: '打开...',
          accelerator: 'CmdOrCtrl+O',
          click: () => openFile(),
        },
        {
          label: '保存',
          accelerator: 'CmdOrCtrl+S',
          click: () => saveFile(),
        },
        {
          label: '另存为...',
          accelerator: 'CmdOrCtrl+Shift+S',
          click: () => saveFileAs(),
        },
        { type: 'separator' },
        {
          label: '导出为 HTML...',
          click: () => mainWindow.webContents.send('export-html'),
        },
        {
          label: '导出为 PDF...',
          click: () => mainWindow.webContents.send('export-pdf'),
        },
        { type: 'separator' },
        {
          label: '退出',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '重做', accelerator: 'CmdOrCtrl+Shift+Z', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '复制', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', role: 'paste' },
        { label: '全选', accelerator: 'CmdOrCtrl+A', role: 'selectAll' },
      ],
    },
    {
      label: '视图',
      submenu: [
        { label: '开发者工具', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: '放大', accelerator: 'CmdOrCtrl+=', role: 'zoomIn' },
        { label: '缩小', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { label: '重置缩放', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// ============================================
// 文件操作 - 新建
// ============================================
function newFile() {
  currentFilePath = null;
  mainWindow.setTitle('Markdown 编辑器 - 未命名');
  mainWindow.webContents.send('file-new');
}

// ============================================
// 文件操作 - 打开
// ============================================
async function openFile(filePath) {
  // 如果没有传入路径，打开文件选择对话框
  if (!filePath) {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '打开 Markdown 文件',
      filters: [
        { name: 'Markdown 文件', extensions: ['md', 'markdown', 'txt'] },
        { name: '所有文件', extensions: ['*'] },
      ],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;
    filePath = result.filePaths[0];
  }

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    currentFilePath = filePath;
    const fileName = path.basename(filePath);
    mainWindow.setTitle(`Markdown 编辑器 - ${fileName}`);
    mainWindow.webContents.send('file-opened', { filePath, content, fileName });
    return { filePath, content };
  } catch (err) {
    dialog.showErrorBox('打开失败', `无法打开文件: ${err.message}`);
    return null;
  }
}

// ============================================
// 文件操作 - 保存
// ============================================
async function saveFile() {
  if (currentFilePath) {
    // 已有路径，直接保存
    try {
      const content = await mainWindow.webContents.executeJavaScript(
        'document.getElementById("editor").value'
      );
      fs.writeFileSync(currentFilePath, content, 'utf-8');
      const fileName = path.basename(currentFilePath);
      mainWindow.setTitle(`Markdown 编辑器 - ${fileName}`);
      mainWindow.webContents.send('file-saved', { filePath: currentFilePath });
      return true;
    } catch (err) {
      dialog.showErrorBox('保存失败', `无法保存文件: ${err.message}`);
      return false;
    }
  } else {
    return saveFileAs();
  }
}

// ============================================
// 文件操作 - 另存为
// ============================================
async function saveFileAs() {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '另存为',
    defaultPath: currentFilePath || '未命名.md',
    filters: [
      { name: 'Markdown 文件', extensions: ['md'] },
      { name: '所有文件', extensions: ['*'] },
    ],
  });

  if (result.canceled) return false;

  try {
    const content = await mainWindow.webContents.executeJavaScript(
      'document.getElementById("editor").value'
    );
    fs.writeFileSync(result.filePath, content, 'utf-8');
    currentFilePath = result.filePath;
    const fileName = path.basename(result.filePath);
    mainWindow.setTitle(`Markdown 编辑器 - ${fileName}`);
    mainWindow.webContents.send('file-saved', { filePath: result.filePath });
    return true;
  } catch (err) {
    dialog.showErrorBox('保存失败', `无法保存文件: ${err.message}`);
    return false;
  }
}

// ============================================
// 导出 HTML
// ============================================
async function exportHTML(htmlContent) {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 HTML',
    defaultPath: '导出文档.html',
    filters: [{ name: 'HTML 文件', extensions: ['html', 'htm'] }],
  });

  if (result.canceled) return;

  try {
    fs.writeFileSync(result.filePath, htmlContent, 'utf-8');
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: '导出成功',
      message: `文件已导出到: ${result.filePath}`,
      buttons: ['确定'],
    });
  } catch (err) {
    dialog.showErrorBox('导出失败', err.message);
  }
}

// ============================================
// IPC 通信处理
// ============================================
ipcMain.handle('dialog:openFile', async () => {
  return openFile();
});

ipcMain.handle('dialog:saveFile', async () => {
  return saveFile();
});

ipcMain.handle('dialog:saveFileAs', async () => {
  return saveFileAs();
});

ipcMain.handle('dialog:newFile', async () => {
  newFile();
  return true;
});

ipcMain.handle('export:html', async (event, htmlContent) => {
  return exportHTML(htmlContent);
});

// 选择图片文件
ipcMain.handle('dialog:pickImage', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: '选择图片',
    filters: [{ name: '图片文件', extensions: ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

// 导出 PDF
ipcMain.handle('export:pdf', async (event, htmlContent) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: '导出 PDF',
    defaultPath: '导出文档.pdf',
    filters: [{ name: 'PDF 文件', extensions: ['pdf'] }],
  });
  if (result.canceled) return;
  return exportPDF(htmlContent, result.filePath);
});

async function exportPDF(htmlContent, filePath) {
  // 写入临时 HTML 文件
  const tmpPath = path.join(app.getPath('temp'), 'md-editor-export.html');
  fs.writeFileSync(tmpPath, htmlContent, 'utf-8');

  const win = new BrowserWindow({ width: 800, height: 600, show: false });
  try {
    await win.loadFile(tmpPath);
    const pdfData = await win.webContents.printToPDF({
      printBackground: true,
      landscape: false,
      pageSize: 'A4',
      margins: { marginType: 'custom', top: 0.5, bottom: 0.5, left: 0.4, right: 0.4 },
    });
    fs.writeFileSync(filePath, pdfData);
    dialog.showMessageBox(mainWindow, {
      type: 'info', title: '导出成功',
      message: 'PDF 已导出到: ' + filePath,
      buttons: ['确定'],
    });
  } finally {
    win.destroy();
    try { fs.unlinkSync(tmpPath); } catch (e) {}
  }
}

// 拖拽文件到窗口打开
ipcMain.handle('file:openByPath', async (event, filePath) => {
  return openFile(filePath);
});

// ============================================
// 应用生命周期
// ============================================
app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// 通过文件关联打开（双击 .md 文件）
app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (mainWindow) {
    openFile(filePath);
  } else {
    app.whenReady().then(() => openFile(filePath));
  }
});
