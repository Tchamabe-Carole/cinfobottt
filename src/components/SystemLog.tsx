
import React from 'react';
import { Card } from "@/components/ui/card";
import { useTranslation } from '@/components/TranslationContext';

interface LogEntry {
  type: string;
  text: string;
  timestamp: string;
}

interface SystemLogProps {
  logs: LogEntry[];
}

const SystemLog: React.FC<SystemLogProps> = ({ logs }) => {
  const { t } = useTranslation();

  return (
    <Card className="mt-6 border-2 shadow-lg bg-white">
      <div className="p-4">
        <h2 className="text-xl font-bold mb-2 text-black">{t('systemLog')}</h2>
        <div className="h-32 overflow-y-auto bg-black/5 rounded-lg p-2">
          {logs.length === 0 ? (
            <p className="text-black text-sm p-2">{t('noActivity')}</p>
          ) : (
            <ul className="space-y-1">
              {logs.map((log, index) => (
                <li key={index} className="text-xs">
                  <span className="text-black">[{log.timestamp}]</span>
                  <span className={`ml-2 font-medium ${
                    log.type === 'user' ? 'text-blue-600' : 
                    log.type === 'bot' ? 'text-purple-600' : 'text-gray-600'
                  }`}>
                    {log.type === 'user' ? '👤' : log.type === 'bot' ? '🤖' : '🔧'}
                    {" "}
                    {log.type.charAt(0).toUpperCase() + log.type.slice(1)}:
                  </span>
                  <span className="ml-2 text-black">{log.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
};

export default SystemLog;
