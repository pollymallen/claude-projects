# Claude Projects

A desktop application that wraps the Claude Code CLI with an ADHD-friendly user interface. Built with Electron, React, and Vite.

## Features

- **Project Management**: Organize your AI-powered development sessions by project
- **Claude Code Integration**: Full integration with Claude Code CLI's streaming JSON API
- **Chat Interface**: Clean, intuitive chat interface for conversing with Claude
- **Session Persistence**: Continue conversations across sessions
- **Multi-Project Support**: Run multiple Claude Code instances for different projects

## Tech Stack

- **Electron**: Desktop application framework
- **React**: UI framework
- **Vite**: Fast build tool and dev server
- **TailwindCSS**: Utility-first CSS framework
- **Claude Code CLI**: AI-powered development assistant

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Claude Code CLI installed (`npm install -g @anthropic-ai/claude`)
- Claude API key configured

## Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd claude-projects
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Development

Run the development server:

```bash
npm run dev
```

This will:
- Start the Vite dev server on `http://localhost:5173`
- Launch the Electron app with hot-reload enabled
- Open DevTools automatically

## Building

Build the application for production:

```bash
npm run build
```

Package the application:

```bash
npm run package
```

## Project Structure

```
claude-projects/
├── src/
│   ├── main/              # Electron main process
│   │   ├── index.js       # Main entry point
│   │   ├── claudeCodeManager.js  # Claude Code process management
│   │   └── ipc/           # IPC handlers
│   ├── preload/           # Electron preload scripts
│   │   └── index.js       # Context bridge
│   └── renderer/          # React frontend
│       ├── App.jsx        # Main app component
│       ├── components/    # UI components
│       └── index.html     # HTML entry point
├── package.json
├── vite.config.js
└── tailwind.config.js
```

## How It Works

1. **Process Management**: `claudeCodeManager.js` spawns and manages Claude Code CLI processes using Node.js `child_process`
2. **Streaming JSON API**: Communicates with Claude Code using the `--input-format stream-json` and `--output-format stream-json` flags
3. **IPC Communication**: Secure communication between Electron's main and renderer processes via `contextBridge`
4. **Chat Interface**: React components parse and display streaming JSON responses as chat messages

## Current Status

This is currently a working prototype demonstrating:
- ✅ Claude Code process spawning and management
- ✅ Bidirectional streaming JSON communication
- ✅ Chat-style UI for conversations
- ✅ Real-time message display

## Future Features

- Project file management and organization
- Session history and search
- Custom Claude Code configurations per project
- Tool use visualization
- Multi-tab interface for multiple conversations

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.
