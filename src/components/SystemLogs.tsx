import React from 'react';

interface LogEntry {
  type: 'system' | 'user' | 'bot' | 'error';
  text: string;
  timestamp: string;
}

interface SystemLogsProps {
  logs: LogEntry[];
}

const SystemLogs: React.FC<SystemLogsProps> = ({ logs }) => {
  if (!logs || logs.length === 0) {
    return (
      <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 mt-4">
        <p className="text-gray-500 dark:text-gray-400 text-center">No system logs available</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-4 mt-4 max-h-96 overflow-y-auto border border-gray-200">
      <h3 className="text-lg font-semibold mb-2 border-b pb-2 text-black">System Log</h3>
      <div className="space-y-2">
        {logs.length === 0 ? (
          <div className="text-center text-gray-400 py-8">No system logs available</div>
        ) : (
          logs.map((log, index) => (
            <div 
              key={index} 
              className={`p-2 rounded text-sm bg-white text-black border border-gray-100`}
            >
              <div className="flex items-center gap-2">
                <span className="font-mono text-black">[{log.timestamp}]</span>
                <span className="text-lg">🔧</span>
                <span className="font-semibold text-black">System:</span>
                <span className="ml-2 text-black">{log.text}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default SystemLogs;