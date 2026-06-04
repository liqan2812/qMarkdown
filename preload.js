const { contextBridge, ipcRenderer } = require('electron');

// 安全地向渲染进程暴露 API
contextBridge.exposeInMainWorld('electronAPI', {
  // 文件操作
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: () => ipcRenderer.invoke('dialog:saveFile'),
  saveFileAs: () => ipcRenderer.invoke('dialog:saveFileAs'),
  newFile: () => ipcRenderer.invoke('dialog:newFile'),

  // 文件选择
  pickImage: () => ipcRenderer.invoke('dialog:pickImage'),

  // 导出
  exportHTML: (htmlContent) => ipcRenderer.invoke('export:html', htmlContent),
  exportPDF: (htmlContent) => ipcRenderer.invoke('export:pdf', htmlContent),

  // 通过拖拽打开文件
  openByPath: (filePath) => ipcRenderer.invoke('file:openByPath', filePath),

  // 监听主进程事件
  onFileOpened: (callback) => {
    ipcRenderer.on('file-opened', (event, data) => callback(data));
  },
  onFileSaved: (callback) => {
    ipcRenderer.on('file-saved', (event, data) => callback(data));
  },
  onFileNew: (callback) => {
    ipcRenderer.on('file-new', () => callback());
  },
  onExportHTML: (callback) => {
    ipcRenderer.on('export-html', () => callback());
  },
  onExportPDF: (callback) => {
    ipcRenderer.on('export-pdf', () => callback());
  },

  // 移除监听
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
});
