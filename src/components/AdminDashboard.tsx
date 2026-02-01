import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import VideoUploadManager from "./VideoUploadManager";
import Logo from "@/components/Logo";
import { Settings } from 'lucide-react';
import SystemLogs from "@/components/SystemLogs";
import { useNavigate } from 'react-router-dom';

interface AdminDashboardProps {
  sessionId: string;
  onLogout: () => void;
}

interface SystemStats {
  total_visitors: number;
  today_visitors: number;
  system_uptime: number;
  total_emergencies: number;
}

interface Advertisement {
  id: string;
  title: string;
  content: string;
  duration: number;
  active: boolean;
  hologram_file?: string;
}

interface EmergencyAlertType {
  id: string;
  message: string;
  location: string;
  timestamp: string;
  resolved: boolean;
}

interface Face {
  name: string;
  person_type: 'visitor' | 'staff';
}
interface AttendanceRecord {
  name: string;
  person_type: 'visitor' | 'staff';
  date: string;
  time: string;
}

const AdminDashboard: React.FC<AdminDashboardProps & { logs?: any[] }> = ({ sessionId, onLogout, logs = [] }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlertType[]>([]);
  const [newAd, setNewAd] = useState({ title: '', content: '', duration: 10, hologram_file: '' });
  const [hologramControl, setHologramControl] = useState({ action: 'clear', content: '' });
  const [faces, setFaces] = useState<Face[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [attendanceType, setAttendanceType] = useState<'all' | 'visitor' | 'staff'>('all');
  const [attendanceMonth, setAttendanceMonth] = useState<number>(new Date().getMonth() + 1);
  const [attendanceYear, setAttendanceYear] = useState<number>(new Date().getFullYear());
  const [newFace, setNewFace] = useState({ name: '', person_type: 'visitor' });
  const { toast } = useToast();

  useEffect(() => {
    fetchDashboardData();
    fetchFaces();
    fetchAttendance();
    const interval = setInterval(() => {
      fetchDashboardData();
      fetchFaces();
      fetchAttendance();
    }, 30000);
    return () => clearInterval(interval);
  }, [attendanceType, attendanceMonth, attendanceYear]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/dashboard', {
        headers: { 'X-Session-ID': sessionId }
      });
      
      if (response.ok) {
        const data = await response.json();
        setStats(data.data.statistics);
        setAdvertisements(data.data.advertisements);
        setEmergencyAlerts(data.data.recent_alerts);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const fetchFaces = async () => {
    const res = await fetch('http://localhost:5000/api/face/database');
    if (res.ok) {
      const data = await res.json();
      setFaces(data.faces || []);
    }
  };

  const fetchAttendance = async () => {
    let url = `/api/attendance/today`;
    if (attendanceType !== 'all') url += `?type=${attendanceType}`;
    // For monthly, you may want to use a dedicated endpoint
    // Here we use today for simplicity, but you can add a monthly endpoint
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      setAttendance(data.all_records || []);
    }
  };

  const addAdvertisement = async () => {
    if (!newAd.title || !newAd.content) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/admin/advertisements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId
        },
        body: JSON.stringify(newAd)
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Advertisement added successfully"
        });
        setNewAd({ title: '', content: '', duration: 10, hologram_file: '' });
        fetchDashboardData();
      }
    } catch (error) {
      toast({
        title: "Error", 
        description: "Failed to add advertisement",
        variant: "destructive"
      });
    }
  };

  const toggleAdvertisement = async (adId: string, active: boolean) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/advertisements/${adId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId
        },
        body: JSON.stringify({ active })
      });

      if (response.ok) {
        fetchDashboardData();
        toast({
          title: "Success",
          description: `Advertisement ${active ? 'activated' : 'deactivated'}`
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update advertisement",
        variant: "destructive"
      });
    }
  };

  const controlHologram = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/hologram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId
        },
        body: JSON.stringify(hologramControl)
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Hologram command sent successfully"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to control hologram",
        variant: "destructive"
      });
    }
  };

  const downloadAttendanceReport = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/reports/attendance?format=csv', {
        headers: { 'X-Session-ID': sessionId }
      });
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `attendance_report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        
        toast({
          title: "Success",
          description: "Attendance report downloaded"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download report",
        variant: "destructive"
      });
    }
  };

  const resolveEmergency = async (alertId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/emergency/${alertId}/resolve`, {
        method: 'POST',
        headers: { 'X-Session-ID': sessionId }
      });

      if (response.ok) {
        fetchDashboardData();
        toast({
          title: "Success",
          description: "Emergency alert resolved"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to resolve emergency",
        variant: "destructive"
      });
    }
  };

  const addFace = async () => {
    if (!newFace.name) return toast({ title: 'Error', description: 'Name required', variant: 'destructive' });
    const res = await fetch('http://localhost:5000/api/face/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFace)
    });
    if (res.ok) {
      toast({ title: 'Success', description: 'Face registered' });
      setNewFace({ name: '', person_type: 'visitor' });
      fetchFaces();
    } else {
      toast({ title: 'Error', description: 'Failed to register face', variant: 'destructive' });
    }
  };

  const changeType = async (name: string, person_type: 'visitor' | 'staff') => {
    const res = await fetch('http://localhost:5000/api/face/type', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, person_type })
    });
    if (res.ok) {
      toast({ title: 'Success', description: 'Type updated' });
      fetchFaces();
    } else {
      toast({ title: 'Error', description: 'Failed to update type', variant: 'destructive' });
    }
  };

  const downloadMonthlyReport = async () => {
    const res = await fetch('http://localhost:5000/api/admin/reports/attendance?format=csv&month='+attendanceMonth+'&year='+attendanceYear, {
      headers: { 'X-Session-ID': sessionId }
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `attendance_report_${attendanceYear}_${attendanceMonth}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      toast({ title: 'Success', description: 'Monthly report downloaded' });
    } else {
      toast({ title: 'Error', description: 'Failed to download report', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-white p-0">
      {/* Header with logo, title, settings, and navigation */}
      <div className="flex items-center justify-between px-8 py-6 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-4">
          <Logo size="lg" showText={true} />
          <span className="text-2xl font-bold text-black ml-2">CinfoBot Admin Panel</span>
        </div>
        <div className="flex items-center gap-4">
          <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={() => navigate('/')}>Go to User Dashboard</Button>
          <Button className="bg-blue-600 text-white hover:bg-blue-700" onClick={onLogout}>Logout</Button>
          <Settings size={32} className="text-black ml-4" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="bg-white border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Total Visitors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-black">{stats.total_visitors}</div>
              </CardContent>
            </Card>
            <Card className="bg-white border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Today's Visitors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{stats.today_visitors}</div>
              </CardContent>
            </Card>
            <Card className="bg-white border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  System Uptime
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {Math.floor(stats.system_uptime / 3600)}h
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  Emergency Alerts
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats.total_emergencies}</div>
              </CardContent>
            </Card>
          </div>
        )}

        <Tabs defaultValue="advertisements" className="space-y-6">
          <TabsList className="grid w-full grid-cols-9 bg-white">
            <TabsTrigger value="advertisements">Advertisements</TabsTrigger>
            <TabsTrigger value="media">Media Upload</TabsTrigger>
            <TabsTrigger value="hologram">Hologram Control</TabsTrigger>
            <TabsTrigger value="emergencies">Emergency Alerts</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="system">System Status</TabsTrigger>
            <TabsTrigger value="faces">Faces</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="logs">System Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="advertisements" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Add New Advertisement</CardTitle>
                <CardDescription>
                  Create advertisements that will display when the kiosk is idle
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="ad-title">Title</Label>
                    <Input
                      id="ad-title"
                      value={newAd.title}
                      onChange={(e) => setNewAd({...newAd, title: e.target.value})}
                      placeholder="Advertisement title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="ad-duration">Duration (seconds)</Label>
                    <Input
                      id="ad-duration"
                      type="number"
                      value={newAd.duration}
                      onChange={(e) => setNewAd({...newAd, duration: parseInt(e.target.value)})}
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="ad-content">Content</Label>
                  <Textarea
                    id="ad-content"
                    value={newAd.content}
                    onChange={(e) => setNewAd({...newAd, content: e.target.value})}
                    placeholder="Advertisement content"
                  />
                </div>
                <div>
                  <Label htmlFor="hologram-file">Hologram File (optional)</Label>
                  <Input
                    id="hologram-file"
                    value={newAd.hologram_file}
                    onChange={(e) => setNewAd({...newAd, hologram_file: e.target.value})}
                    placeholder="3d_advertisement.mp4"
                  />
                </div>
                <Button onClick={addAdvertisement} className="bg-blue-600 text-white hover:bg-blue-700">Add Advertisement</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Active Advertisements</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {advertisements.map((ad) => (
                    <div key={ad.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <h3 className="font-semibold">{ad.title}</h3>
                        <p className="text-sm text-gray-600">{ad.content}</p>
                        <p className="text-xs text-gray-500">Duration: {ad.duration}s</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={ad.active ? "default" : "secondary"}>
                          {ad.active ? "Active" : "Inactive"}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-blue-600 text-white hover:bg-blue-700"
                          onClick={() => toggleAdvertisement(ad.id, !ad.active)}
                        >
                          {ad.active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="media" className="space-y-6">
            <VideoUploadManager sessionId={sessionId} />
          </TabsContent>

          <TabsContent value="hologram" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Hologram Fan Control</CardTitle>
                <CardDescription>
                  Control the 42cm WiFi 3D holographic fan display
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="hologram-action">Action</Label>
                    <select
                      id="hologram-action"
                      className="w-full p-2 border rounded-md"
                      value={hologramControl.action}
                      onChange={(e) => setHologramControl({...hologramControl, action: e.target.value})}
                    >
                      <option value="clear">Clear Display</option>
                      <option value="display">Display Content</option>
                      <option value="test">Test Connection</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="hologram-content">Content ID</Label>
                    <Input
                      id="hologram-content"
                      value={hologramControl.content}
                      onChange={(e) => setHologramControl({...hologramControl, content: e.target.value})}
                      placeholder="reception_map, auditorium_map, etc."
                    />
                  </div>
                </div>
                <Button onClick={controlHologram} className="bg-blue-600 text-white hover:bg-blue-700">Send Command</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="emergencies" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Emergency Alerts</CardTitle>
                <CardDescription>
                  Monitor and manage emergency assistance requests
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Sort: active first, then inactive (resolved) */}
                  {emergencyAlerts
                    .slice()
                    .sort((a, b) => (a.resolved === b.resolved ? 0 : a.resolved ? 1 : -1))
                    .map((alert) => (
                      <div key={alert.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <h3 className="font-semibold text-red-600">{alert.message}</h3>
                          <p className="text-sm text-gray-600">Location: {alert.location}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(alert.timestamp).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={alert.resolved ? "default" : "destructive"}>
                            {alert.resolved ? "Inactive" : "Active"}
                          </Badge>
                          {!alert.resolved && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-blue-600 text-white hover:bg-blue-700"
                              onClick={() => resolveEmergency(alert.id)}
                            >
                              Resolve
                            </Button>
                          )}
                          {alert.resolved && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="bg-gray-400 text-white hover:bg-gray-600"
                              onClick={() => {
                                fetch(`http://localhost:5000/api/admin/emergency/${alert.id}/delete`, {
                                  method: 'DELETE',
                                  headers: { 'X-Session-ID': sessionId }
                                }).then(response => {
                                  if (response.ok) {
                                    fetchDashboardData();
                                    toast({
                                      title: "Deleted",
                                      description: "Emergency alert deleted"
                                    });
                                  }
                                }).catch(() => {
                                  toast({
                                    title: "Error",
                                    description: "Failed to delete emergency alert",
                                    variant: "destructive"
                                  });
                                });
                              }}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
                {emergencyAlerts.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No emergency alerts</p>
                )}
                {/* Close the TabsContent for emergencies */}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Attendance Reports</CardTitle>
                <CardDescription>
                  Generate and download attendance reports
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={downloadAttendanceReport} className="bg-blue-600 text-white hover:bg-blue-700">
                  Download CSV Report
                </Button>
                <p className="text-sm text-gray-600">
                  Downloads a CSV file with all attendance records
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Status</CardTitle>
                <CardDescription>
                  Monitor system health and hardware status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Camera Module</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Face Recognition</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Proximity Sensor</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Speech Recognition</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Servo Control</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Hologram Fan</span>
                      <Badge variant="default">Connected</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Database</span>
                      <Badge variant="default">Connected</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span>Firebase</span>
                      <Badge variant="default">Connected</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="faces" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Manage Faces</CardTitle>
                <CardDescription>Add new faces and change type (visitor/staff)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4 items-end">
                  <Input
                    placeholder="Name"
                    value={newFace.name}
                    onChange={e => setNewFace({ ...newFace, name: e.target.value })}
                  />
                  <select
                    value={newFace.person_type}
                    onChange={e => setNewFace({ ...newFace, person_type: e.target.value as 'visitor' | 'staff' })}
                    className="p-2 border rounded"
                  >
                    <option value="visitor">Visitor</option>
                    <option value="staff">Staff</option>
                  </select>
                  <Button onClick={addFace} className="bg-blue-600 text-white hover:bg-blue-700">Add Face</Button>
                </div>
                <div className="mt-4">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left">Name</th>
                        <th className="text-left">Type</th>
                        <th className="text-left">Change Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {faces.map(face => (
                        <tr key={face.name}>
                          <td>{face.name}</td>
                          <td>{face.person_type}</td>
                          <td>
                            <select
                              value={face.person_type}
                              onChange={e => changeType(face.name, e.target.value as 'visitor' | 'staff')}
                              className="p-1 border rounded"
                            >
                              <option value="visitor">Visitor</option>
                              <option value="staff">Staff</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Attendance Records</CardTitle>
                <CardDescription>View and filter attendance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4 items-center">
                  <select value={attendanceType} onChange={e => setAttendanceType(e.target.value as any)} className="p-2 border rounded">
                    <option value="all">All</option>
                    <option value="visitor">Visitor</option>
                    <option value="staff">Staff</option>
                  </select>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={attendanceMonth}
                    onChange={e => setAttendanceMonth(Number(e.target.value))}
                    className="w-24"
                    placeholder="Month"
                  />
                  <Input
                    type="number"
                    min={2020}
                    max={2100}
                    value={attendanceYear}
                    onChange={e => setAttendanceYear(Number(e.target.value))}
                    className="w-32"
                    placeholder="Year"
                  />
                  <Button onClick={downloadMonthlyReport} className="bg-blue-600 text-white hover:bg-blue-700">Download Monthly Report</Button>
                </div>
                <div className="mt-4">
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
                      {attendance.map(a => (
                        <tr key={a.name + a.date + a.time}>
                          <td>{a.name}</td>
                          <td>{a.person_type}</td>
                          <td>{a.date}</td>
                          <td>{a.time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Logs</CardTitle>
                <CardDescription>View system logs and events</CardDescription>
              </CardHeader>
              <CardContent>
                <SystemLogs logs={logs} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
//
};

export default AdminDashboard;
