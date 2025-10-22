import { ipcMain } from 'electron';
import claudeCodeManager from '../claudeCodeManager.js';

/**
 * Set up IPC handlers for Claude Code operations
 * @param {BrowserWindow} mainWindow - The main window to send events to
 */
export function setupClaudeIPC(mainWindow) {
  // Remove existing handlers to prevent duplicate registration errors in development
  ipcMain.removeHandler('claude:start');
  ipcMain.removeHandler('claude:send-message');
  ipcMain.removeHandler('claude:stop');
  ipcMain.removeHandler('claude:get-info');
  ipcMain.removeHandler('claude:get-active');

  // Start a Claude Code process
  ipcMain.handle('claude:start', async (event, { projectId, workingDirectory }) => {
    console.log(`IPC: Starting Claude Code for project ${projectId}`);
    const success = await claudeCodeManager.startProcess(projectId, workingDirectory);
    return { success };
  });

  // Send a message to Claude Code
  ipcMain.handle('claude:send-message', async (event, { projectId, message }) => {
    console.log(`IPC: Sending message to project ${projectId}: ${message.substring(0, 50)}...`);
    const success = claudeCodeManager.sendMessage(projectId, message);
    return { success };
  });

  // Stop a Claude Code process
  ipcMain.handle('claude:stop', async (event, { projectId }) => {
    console.log(`IPC: Stopping Claude Code for project ${projectId}`);
    const success = claudeCodeManager.stopProcess(projectId);
    return { success };
  });

  // Get process info
  ipcMain.handle('claude:get-info', async (event, { projectId }) => {
    const info = claudeCodeManager.getProcessInfo(projectId);
    return { info };
  });

  // Get all active projects
  ipcMain.handle('claude:get-active', async () => {
    const projects = claudeCodeManager.getActiveProjects();
    return { projects };
  });

  // Forward Claude Code output to renderer
  claudeCodeManager.on('output', (data) => {
    mainWindow?.webContents.send('claude:message', data);
  });

  // Forward raw output for debugging
  claudeCodeManager.on('raw-output', (data) => {
    mainWindow?.webContents.send('claude:raw-output', data);
  });

  // Forward activity events
  claudeCodeManager.on('message-sent', (data) => {
    mainWindow?.webContents.send('claude:activity', {
      type: 'message-sent',
      ...data,
    });
  });

  claudeCodeManager.on('process-started', (data) => {
    mainWindow?.webContents.send('claude:activity', {
      type: 'process-started',
      ...data,
    });
  });

  claudeCodeManager.on('process-exit', (data) => {
    mainWindow?.webContents.send('claude:activity', {
      type: 'process-exit',
      ...data,
    });
  });

  claudeCodeManager.on('process-error', (data) => {
    mainWindow?.webContents.send('claude:activity', {
      type: 'error',
      ...data,
    });
  });

  console.log('Claude Code IPC handlers registered');
}

/**
 * Cleanup when app quits
 */
export function cleanupClaudeIPC() {
  console.log('Cleaning up Claude Code processes...');
  claudeCodeManager.stopAllProcesses();
}
