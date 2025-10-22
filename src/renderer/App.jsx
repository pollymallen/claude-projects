import React, { useState, useEffect } from 'react';
import { Sparkles, Play, Send, Square } from 'lucide-react';
import PixelAssistant from './components/PixelAssistant';

function App() {
  const [isProcessRunning, setIsProcessRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [output, setOutput] = useState([]);
  const [activity, setActivity] = useState([]);
  const projectId = 'test-project';
  // Use home directory for testing - in production this will be the project directory
  const workingDir = '/Users/marymargaretallen/projects/experiments/active/claude-projects';

  // Listen for Claude Code output
  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubscribeMessage = window.electronAPI.onClaudeMessage((data) => {
      console.log('Claude message:', data);

      // Parse the JSON content
      try {
        const parsed = JSON.parse(data.content);

        // Handle different message types
        if (parsed.type === 'user' && parsed.message) {
          // User message (replay)
          const text = parsed.message.content
            .map(c => c.text || '')
            .join('');
          setOutput(prev => [...prev, {
            type: 'user',
            content: text,
            timestamp: data.timestamp
          }]);
        } else if (parsed.type === 'assistant' && parsed.message) {
          // Assistant response
          const text = parsed.message.content
            .map(c => c.text || '')
            .join('');
          setOutput(prev => [...prev, {
            type: 'assistant',
            content: text,
            timestamp: data.timestamp
          }]);
        } else if (parsed.type === 'system' && parsed.subtype === 'init') {
          // System init - show minimal info
          setOutput(prev => [...prev, {
            type: 'system',
            content: `Session started (${parsed.model})`,
            timestamp: data.timestamp
          }]);
        }
        // Ignore result messages - they're just summaries
      } catch (e) {
        // If JSON parsing fails, show raw output
        console.error('Failed to parse message:', e);
        setOutput(prev => [...prev, { type: 'raw', content: data.content }]);
      }
    });

    const unsubscribeActivity = window.electronAPI.onClaudeActivity((data) => {
      console.log('Claude activity:', data);
      setActivity(prev => [...prev, data]);

      if (data.type === 'process-started') {
        setIsProcessRunning(true);
      } else if (data.type === 'process-exit') {
        setIsProcessRunning(false);
      }
    });

    return () => {
      unsubscribeMessage?.();
      unsubscribeActivity?.();
    };
  }, []);

  const startClaude = async () => {
    try {
      console.log('window.electronAPI:', window.electronAPI);
      console.log('window.electronAPI.claude:', window.electronAPI?.claude);

      if (!window.electronAPI?.claude) {
        throw new Error('electronAPI.claude is not available. Check preload script.');
      }

      const result = await window.electronAPI.claude.start(projectId, workingDir);
      console.log('Start result:', result);
    } catch (error) {
      console.error('Failed to start Claude:', error);
      setOutput(prev => [...prev, { type: 'error', content: `Error: ${error.message}` }]);
    }
  };

  const stopClaude = async () => {
    try {
      const result = await window.electronAPI.claude.stop(projectId);
      console.log('Stop result:', result);
    } catch (error) {
      console.error('Failed to stop Claude:', error);
    }
  };

  const sendMessage = async () => {
    if (!message.trim()) return;

    try {
      setOutput(prev => [...prev, { type: 'user', content: message }]);
      await window.electronAPI.claude.sendMessage(projectId, message);
      setMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
      setOutput(prev => [...prev, { type: 'error', content: `Error: ${error.message}` }]);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <PixelAssistant size={40} />
            <div>
              <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Sparkles className="text-purple-600" size={20} />
                Claude Projects - Test Interface
              </h1>
              <p className="text-sm text-gray-600">Testing Claude Code Integration</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isProcessRunning ? (
              <button
                onClick={startClaude}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Play size={16} />
                Start Claude
              </button>
            ) : (
              <button
                onClick={stopClaude}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <Square size={16} />
                Stop Claude
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-4">
        <div className="max-w-6xl mx-auto grid grid-cols-2 gap-4 h-full">
          {/* Output Panel */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-col">
            <h2 className="font-semibold text-gray-900 mb-3">Conversation</h2>
            <div className="flex-1 overflow-auto space-y-4 p-3">
              {output.length === 0 ? (
                <p className="text-gray-400 text-center py-8">No messages yet. Start Claude and send a message!</p>
              ) : (
                output.map((item, i) => (
                  <div key={i} className={`flex ${item.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {item.type === 'system' ? (
                      <div className="text-xs text-gray-400 text-center w-full py-2">
                        {item.content}
                      </div>
                    ) : (
                      <div className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        item.type === 'user'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}>
                        <div className="text-xs opacity-70 mb-1">
                          {item.type === 'user' ? 'You' : 'Claude'}
                        </div>
                        <div className="whitespace-pre-wrap break-words">
                          {item.content}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity Panel */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 flex flex-col">
            <h2 className="font-semibold text-gray-900 mb-3">Activity Log</h2>
            <div className="flex-1 overflow-auto bg-gray-50 rounded p-3 font-mono text-sm">
              {activity.length === 0 ? (
                <p className="text-gray-400">No activity yet.</p>
              ) : (
                activity.map((item, i) => (
                  <div key={i} className="mb-2 text-gray-800">
                    <span className="text-purple-600">[{item.type}]</span>{' '}
                    {JSON.stringify(item, null, 2)}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 p-4">
        <div className="max-w-6xl mx-auto flex gap-2">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Type a message to send to Claude..."
            disabled={!isProcessRunning}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-100 disabled:text-gray-400"
          />
          <button
            onClick={sendMessage}
            disabled={!isProcessRunning || !message.trim()}
            className="flex items-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <Send size={16} />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
