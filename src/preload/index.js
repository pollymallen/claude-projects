const { contextBridge, ipcRenderer } = require('electron');

console.log('Preload script is loading...');

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Project operations
  createProject: (data) => ipcRenderer.invoke('project:create', data),
  openProject: (projectId) => ipcRenderer.invoke('project:open', projectId),
  closeProject: (projectId) => ipcRenderer.invoke('project:close', projectId),

  // Claude Code operations
  claude: {
    start: (projectId, workingDirectory) =>
      ipcRenderer.invoke('claude:start', { projectId, workingDirectory }),
    sendMessage: (projectId, message) =>
      ipcRenderer.invoke('claude:send-message', { projectId, message }),
    stop: (projectId) =>
      ipcRenderer.invoke('claude:stop', { projectId }),
    getInfo: (projectId) =>
      ipcRenderer.invoke('claude:get-info', { projectId }),
    getActive: () =>
      ipcRenderer.invoke('claude:get-active'),
  },

  // Event listeners
  onClaudeMessage: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('claude:message', subscription);
    return () => ipcRenderer.removeListener('claude:message', subscription);
  },

  onClaudeRawOutput: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('claude:raw-output', subscription);
    return () => ipcRenderer.removeListener('claude:raw-output', subscription);
  },

  onClaudeActivity: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('claude:activity', subscription);
    return () => ipcRenderer.removeListener('claude:activity', subscription);
  },

  onProjectStateChanged: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('project:state-changed', subscription);
    return () => ipcRenderer.removeListener('project:state-changed', subscription);
  },
});

console.log('Preload script loaded! electronAPI exposed.');
