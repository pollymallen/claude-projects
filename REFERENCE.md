# Claude Projects — Technical Reference
<!-- Extracted from CLAUDE.md on 2026-04-04. Load on demand for detailed implementation work. -->

## Streaming JSON API (CRITICAL!)

**This is the key to the entire architecture.** Claude Code has a headless mode with streaming JSON input/output for programmatic integration.

**Official Documentation:** https://docs.claude.com/en/docs/claude-code/headless.md

**Process Management:**
```javascript
// Spawn Claude Code with streaming JSON API
const claudeProcess = spawn('claude', [
  '--print',                    // Non-interactive mode
  '--output-format', 'stream-json',  // JSON output
  '--input-format', 'stream-json',   // JSON input
  '--replay-user-messages',     // Echo user messages back
  '--verbose'                   // Required for stream-json
], {
  cwd: projectWorkspaceDir,
  env: process.env,
  shell: false  // Direct spawn, no shell wrapper
});
```

**Critical Message Format:**

This is the EXACT format required:

```javascript
// CORRECT format (nested structure):
{
  "type": "user",
  "message": {
    "role": "user",
    "content": [
      {
        "type": "text",
        "text": "Your message here"
      }
    ]
  }
}
```

**Common Mistakes to Avoid:**
- Missing message wrapper
- Missing type field
- Wrong structure (flat instead of nested)
- Must have BOTH outer `type` AND inner `message.role`
- Content must be an array of content blocks

**Why child_process instead of node-pty:**

The streaming JSON API made `node-pty` unnecessary. Plus, `node-pty` has native module compilation issues with Electron version mismatches. The JSON API is cleaner, more reliable, and avoids PTY complexity entirely.

**Response Format:**

Claude Code sends message types:
1. **System init** - Session start with tools list
2. **User replay** - Echoes back your message (if `--replay-user-messages`)
3. **Assistant response** - Claude's actual response
4. **Result summary** - Final success/error status

Parse stdout line-by-line as JSONL (JSON Lines format).

**Multiple Projects:** Each open project tab runs a separate Claude Code process, like multiple terminal windows.

## File System Structure

Each project creates a local directory with structured files:

```
project-name/
├── .claude-workspace/          # Hidden metadata (session state, preferences)
├── PROJECT-PLAN.md             # Master plan with checkboxes
├── TODAYS-SESSION.md           # Daily session notes (regenerated daily)
├── DECISIONS.md                # Key decisions log
├── PROGRESS.md                 # Auto-updated progress tracking
├── notes/                      # User working notes
├── documents/                  # Generated documents
└── resources/                  # Uploaded files
```

## Key Features Detail

### 1. Auto-Documentation System
The app injects a background prompt into every Claude Code conversation that encourages updating project documentation files after meaningful work.

**Progress Calculation:** Parse PROJECT-PLAN.md for checkboxes (`- [x]` vs `- [ ]`) to calculate completion percentage.

### 2. Command Translation Layer
Unix commands are translated to friendly English for display in the UI using a static dictionary (see PROJECT-SPEC.md lines 119-180).

### 3. Pre-Written Productivity Prompts
Quick action buttons map to Claude Code prompts (full definitions in PROJECT-SPEC.md lines 254-334).

### 4. Session Persistence
On project close: prompt to update docs, save conversation history to `.claude-workspace/session-state.json`
On reopen: restore UI state, spawn fresh Claude process with context

## IPC Communication Pattern

**Renderer → Main:**
```javascript
ipcRenderer.invoke('claude:send-message', { projectId, message });
ipcRenderer.invoke('project:create', { name, template });
ipcRenderer.invoke('project:open', { projectId });
```

**Main → Renderer:**
```javascript
ipcRenderer.on('claude:message', (event, { projectId, message }) => {});
ipcRenderer.on('claude:activity', (event, { projectId, activity }) => {});
```

## UI/UX Design

**Layout:** Three-panel (collapsible project sidebar, main chat area, right sidebar with files/progress)

**Color Palette:** Purple primary (#8B5CF6, #9333ea), gray neutrals, semantic colors

**Mascot:** Pixel art assistant (purple robot with antenna) - see `PixelAssistant` component

**Key Interactions:**
- Cmd/Ctrl + 1-9: Switch tabs
- Cmd/Ctrl + Enter: Send message
- Cmd/Ctrl + N: New project
- Cmd/Ctrl + B: Toggle sidebar

## Important Constraints

1. **Security:** Renderer runs with context isolation, no Node integration except via preload script
2. **API Keys:** User provides their own Anthropic API key, stored encrypted in OS keychain
3. **Sandboxing:** Claude Code processes run isolated in project directories
4. **Performance Targets:**
   - App startup < 3 seconds
   - Project open < 1 second
   - Tab switch < 100ms

## Critical Lessons Learned

**1. Streaming JSON API Discovery:**
The breakthrough came from finding the headless mode documentation. The nested message format with `type`, `message.role`, and `message.content[]` array is non-obvious but essential.

**2. IPC Handler Duplication:**
In development mode with hot-reload, IPC handlers must be removed before re-registering to prevent "attempted to register a second handler" errors. Always call `ipcMain.removeHandler()` before `ipcMain.handle()`.

**3. Preload Script Module System:**
Electron preload scripts require CommonJS (`require`), not ES6 imports. Using `import` will cause the preload script to silently fail and `window.electronAPI` will be undefined.

**4. Why child_process > node-pty:**
The streaming JSON API made `node-pty` unnecessary. Plus, `node-pty` has native module compilation issues with Electron version mismatches.
