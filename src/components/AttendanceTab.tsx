import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import FaceRecognition from "@/components/FaceRecognition";
import { Users, User } from 'lucide-react';
import { useTranslation } from '@/components/TranslationContext';

interface AttendanceTabProps {
  faceRecognitionActive: boolean;
  personName: string | null;
  personType: 'employee' | 'visitor' | null;
  onPersonDetected: (name: string) => void;
}

interface AttendanceRecord {
  name: string;
  person_type: 'employee' | 'visitor';
  date: string;
  time: string;
}

const AttendanceTab: React.FC<AttendanceTabProps> = ({
  faceRecognitionActive,
  personName,
  personType,
  onPersonDetected,
}) => {
  const { t, language } = useTranslation();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const downloadAttendance = async (type: 'employees' | 'visitors') => {
    const res = await fetch(`http://localhost:5000/api/admin/reports/attendance?type=${type}&format=csv`);
    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-attendance-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    const fetchAttendance = async () => {
      setLoading(true);
      try {
        const res = await fetch('http://localhost:5000/api/attendance/recent');
        if (res.ok) {
          const data = await res.json();
          setAttendance(data.all_records || []);
          setError(null);
        } else {
          setError('Failed to fetch attendance');
        }
      } catch (err) {
        setError('Failed to fetch attendance');
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
    const interval = setInterval(fetchAttendance, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <h2 className="text-xl font-bold mb-4 text-black">{t('attendanceSystem')}</h2>
      
      <div className="flex gap-2 mb-4">
        <Button 
          variant="outline" 
          size="sm"
          className="gap-2 text-black border-gray-300"
          onClick={() => downloadAttendance('employees')}
        >
          <Users size={16} />
          <span className="text-black">{t('downloadEmployeeAttendance')}</span>
        </Button>
        
        <Button 
          variant="outline" 
          size="sm"
          className="gap-2 text-black border-gray-300"
          onClick={() => downloadAttendance('visitors')}
        >
          <User size={16} />
          <span className="text-black">{t('downloadVisitorAttendance')}</span>
        </Button>
      </div>
      
      <FaceRecognition 
        onPersonDetected={onPersonDetected}
        active={faceRecognitionActive}
      />
      
      {personName && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700">
            ✓ {language === 'en-US' ? 'Attendance recorded for' : 'Présence enregistrée pour'} <strong>{personName}</strong>
          </p>
          <p className="text-sm text-green-600 flex items-center gap-1">
            {personType === 'employee' ? (
              <>
                <Users size={14} /> {language === 'en-US' ? 'Employee' : 'Employé'}
              </>
            ) : (
              <>
                <User size={14} /> {language === 'en-US' ? 'Visitor' : 'Visiteur'}
              </>
            )}
            <span className="ml-2">{new Date().toLocaleString()}</span>
          </p>
        </div>
      )}
      <div className="mt-6">
        <h3 className="text-lg font-semibold mb-2 text-black">{t('recentAttendance' as any) || 'Recent Attendance'}</h3>
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="text-red-500">{error}</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Date</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((a, i) => (
                <tr key={a.name + a.date + a.time + i}>
                  <td>{a.name}</td>
                  <td>{a.person_type}</td>
                  <td>{a.date}</td>
                  <td>{a.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};

export default AttendanceTab;
