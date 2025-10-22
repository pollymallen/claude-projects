import { spawn } from 'child_process';
import EventEmitter from 'events';

/**
 * ClaudeCodeManager
 * Manages Claude Code CLI processes - one per project
 * Uses Claude Code's JSON streaming API for programmatic communication
 */
class ClaudeCodeManager extends EventEmitter {
  constructor() {
    super();
    this.processes = new Map(); // projectId -> process info
  }

  /**
   * Start a Claude Code process for a project
   * @param {string} projectId - Unique project identifier
   * @param {string} workingDirectory - Project directory path
   * @returns {Promise<boolean>} - Success status
   */
  async startProcess(projectId, workingDirectory) {
    // Don't start if already running
    if (this.processes.has(projectId)) {
      console.log(`Claude Code already running for project ${projectId}`);
      return false;
    }

    try {
      console.log(`Starting Claude Code process for project ${projectId} in ${workingDirectory}`);

      // Spawn Claude Code with streaming JSON API
      const childProcess = spawn('claude', [
        '--print',
        '--output-format', 'stream-json',
        '--input-format', 'stream-json',
        '--replay-user-messages',
        '--verbose'
      ], {
        cwd: workingDirectory,
        env: process.env,
        shell: false,
      });

      // Store process info
      const processInfo = {
        process: childProcess,
        projectId,
        workingDirectory,
        buffer: '', // Buffer for incomplete JSON lines
        startTime: Date.now(),
        messageCount: 0,
      };

      this.processes.set(projectId, processInfo);

      // Handle stdout (JSON lines)
      childProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(`[Claude Code STDOUT - ${projectId}]:`, output);
        this.handleOutput(projectId, output);
      });

      // Handle stderr (errors)
      childProcess.stderr.on('data', (data) => {
        const output = data.toString();
        console.error(`[Claude Code STDERR - ${projectId}]:`, output);
      });

      // Handle process exit
      childProcess.on('exit', (exitCode, signal) => {
        console.log(`Claude Code process for ${projectId} exited (code: ${exitCode}, signal: ${signal})`);
        this.processes.delete(projectId);
        this.emit('process-exit', { projectId, exitCode, signal });
      });

      // Handle process errors
      childProcess.on('error', (error) => {
        console.error(`Claude Code process error for ${projectId}:`, error);
        this.emit('process-error', { projectId, error: error.message });
      });

      this.emit('process-started', { projectId });
      return true;

    } catch (error) {
      console.error(`Failed to start Claude Code for project ${projectId}:`, error);
      this.emit('process-error', { projectId, error: error.message });
      return false;
    }
  }

  /**
   * Send a message to Claude Code
   * @param {string} projectId - Project identifier
   * @param {string} message - Message to send
   * @returns {boolean} - Success status
   */
  sendMessage(projectId, message) {
    const processInfo = this.processes.get(projectId);

    if (!processInfo) {
      console.error(`No Claude Code process found for project ${projectId}`);
      return false;
    }

    try {
      // Send message as JSON to Claude Code using correct streaming format
      const jsonMessage = JSON.stringify({
        type: 'user',
        message: {
          role: 'user',
          content: [
            {
              type: 'text',
              text: message
            }
          ]
        }
      }) + '\n';
      console.log(`[Sending to Claude Code - ${projectId}]:`, jsonMessage.trim());
      processInfo.process.stdin.write(jsonMessage);
      processInfo.messageCount++;

      this.emit('message-sent', { projectId, message });
      return true;

    } catch (error) {
      console.error(`Failed to send message to project ${projectId}:`, error);
      this.emit('process-error', { projectId, error: error.message });
      return false;
    }
  }

  /**
   * Handle output from Claude Code process
   * @param {string} projectId - Project identifier
   * @param {string} data - Raw output data
   */
  handleOutput(projectId, data) {
    const processInfo = this.processes.get(projectId);
    if (!processInfo) return;

    // Add to buffer
    processInfo.buffer += data;

    // Split by lines for easier processing
    const lines = processInfo.buffer.split('\n');

    // Keep the last incomplete line in buffer
    processInfo.buffer = lines.pop() || '';

    // Process complete lines
    lines.forEach(line => {
      if (line.trim()) {
        this.emit('output', {
          projectId,
          content: line,
          timestamp: Date.now(),
        });
      }
    });

    // Also emit raw output for debugging
    this.emit('raw-output', { projectId, data });
  }

  /**
   * Stop a Claude Code process
   * @param {string} projectId - Project identifier
   * @returns {boolean} - Success status
   */
  stopProcess(projectId) {
    const processInfo = this.processes.get(projectId);

    if (!processInfo) {
      console.log(`No process to stop for project ${projectId}`);
      return false;
    }

    try {
      console.log(`Stopping Claude Code process for project ${projectId}`);
      processInfo.process.kill();
      this.processes.delete(projectId);
      return true;

    } catch (error) {
      console.error(`Failed to stop process for project ${projectId}:`, error);
      return false;
    }
  }

  /**
   * Stop all Claude Code processes
   */
  stopAllProcesses() {
    console.log(`Stopping all Claude Code processes (${this.processes.size} active)`);

    for (const [projectId] of this.processes) {
      this.stopProcess(projectId);
    }
  }

  /**
   * Check if a process is running for a project
   * @param {string} projectId - Project identifier
   * @returns {boolean}
   */
  isProcessRunning(projectId) {
    return this.processes.has(projectId);
  }

  /**
   * Get info about a running process
   * @param {string} projectId - Project identifier
   * @returns {object|null}
   */
  getProcessInfo(projectId) {
    const processInfo = this.processes.get(projectId);
    if (!processInfo) return null;

    return {
      projectId: processInfo.projectId,
      workingDirectory: processInfo.workingDirectory,
      startTime: processInfo.startTime,
      messageCount: processInfo.messageCount,
      uptime: Date.now() - processInfo.startTime,
    };
  }

  /**
   * Get list of all active project IDs
   * @returns {string[]}
   */
  getActiveProjects() {
    return Array.from(this.processes.keys());
  }
}

// Export singleton instance
export default new ClaudeCodeManager();
