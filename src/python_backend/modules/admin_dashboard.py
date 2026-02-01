
#!/usr/bin/env python3

import os
import json
import time
from datetime import datetime, timedelta
import csv
import io
from flask import Blueprint, request, jsonify, send_file
import firebase_admin
from firebase_admin import firestore

class AdminDashboardModule:
    def __init__(self, config, db, firebase_db=None):
        """Initialize admin dashboard module"""
        self.config = config
        self.db = db
        self.firebase_db = firebase_db
        
        # Admin authentication (simple password-based for now)
        self.admin_password = self.config.get('admin_password', 'cinfobot_admin_2024')
        self.active_sessions = {}
        
        # Emergency alerts tracking
        self.emergency_alerts = []
        
        # Advertisement management
        self.advertisements = []
        self.load_advertisements()
        
        # System statistics
        self.system_stats = {
            'total_visitors': 0,
            'today_visitors': 0,
            'system_uptime': time.time(),
            'total_emergencies': 0
        }
    
    def authenticate_admin(self, password):
        """Authenticate admin user"""
        if password == self.admin_password:
            session_id = f"admin_{int(time.time())}"
            self.active_sessions[session_id] = {
                'created_at': time.time(),
                'last_activity': time.time()
            }
            return {'success': True, 'session_id': session_id}
        else:
            return {'success': False, 'error': 'Invalid password'}
    
    def verify_session(self, session_id):
        """Verify admin session"""
        if session_id in self.active_sessions:
            session = self.active_sessions[session_id]
            # Check if session is still valid (24 hours)
            if time.time() - session['created_at'] < 86400:
                session['last_activity'] = time.time()
                return True
        return False
    
    def get_dashboard_data(self, session_id):
        """Get dashboard data for admin"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            # Get recent attendance
            recent_attendance = self.db.get_attendance(limit=10)
            
            # Get today's statistics
            today = datetime.now().date()
            today_attendance = self.db.get_attendance(
                start_date=today.strftime('%Y-%m-%d'),
                end_date=(today + timedelta(days=1)).strftime('%Y-%m-%d')
            )
            
            # Get emergency alerts
            recent_alerts = self.db.get_recent_alerts(limit=5)
            
            # Calculate statistics
            total_visitors = len(self.db.get_attendance())
            today_visitors = len(today_attendance)
            
            return {
                'success': True,
                'data': {
                    'statistics': {
                        'total_visitors': total_visitors,
                        'today_visitors': today_visitors,
                        'system_uptime': int(time.time() - self.system_stats['system_uptime']),
                        'total_emergencies': len(recent_alerts)
                    },
                    'recent_attendance': recent_attendance,
                    'recent_alerts': recent_alerts,
                    'advertisements': self.advertisements,
                    'system_status': self.get_system_status()
                }
            }
        except Exception as e:
            return {'error': str(e)}
    
    def get_attendance_report(self, session_id, start_date=None, end_date=None, format='json'):
        """Generate attendance report"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            attendance_data = self.db.get_attendance(
                start_date=start_date,
                end_date=end_date
            )
            
            if format == 'csv':
                return self._generate_csv_report(attendance_data)
            else:
                return {
                    'success': True,
                    'data': attendance_data,
                    'count': len(attendance_data)
                }
        except Exception as e:
            return {'error': str(e)}
    
    def _generate_csv_report(self, attendance_data):
        """Generate CSV report from attendance data"""
        try:
            output = io.StringIO()
            writer = csv.writer(output)
            
            # Write headers
            writer.writerow(['Name', 'Date', 'Time', 'Visit Count'])
            
            # Write data
            for record in attendance_data:
                timestamp = datetime.fromisoformat(record['timestamp'])
                writer.writerow([
                    record['name'],
                    timestamp.strftime('%Y-%m-%d'),
                    timestamp.strftime('%H:%M:%S'),
                    record.get('visit_count', 1)
                ])
            
            # Create file-like object
            output.seek(0)
            
            return {
                'success': True,
                'csv_data': output.getvalue(),
                'filename': f"attendance_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
            }
        except Exception as e:
            return {'error': str(e)}
    
    def add_advertisement(self, session_id, ad_data):
        """Add new advertisement"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            advertisement = {
                'id': f"ad_{int(time.time())}",
                'title': ad_data.get('title', ''),
                'content': ad_data.get('content', ''),
                'image_url': ad_data.get('image_url', ''),
                'duration': ad_data.get('duration', 10),  # seconds
                'active': ad_data.get('active', True),
                'created_at': datetime.now().isoformat(),
                'display_order': len(self.advertisements)
            }
            
            self.advertisements.append(advertisement)
            self.save_advertisements()
            
            return {'success': True, 'advertisement': advertisement}
        except Exception as e:
            return {'error': str(e)}
    
    def update_advertisement(self, session_id, ad_id, ad_data):
        """Update existing advertisement"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            for ad in self.advertisements:
                if ad['id'] == ad_id:
                    ad.update(ad_data)
                    ad['updated_at'] = datetime.now().isoformat()
                    self.save_advertisements()
                    return {'success': True, 'advertisement': ad}
            
            return {'error': 'Advertisement not found'}
        except Exception as e:
            return {'error': str(e)}
    
    def delete_advertisement(self, session_id, ad_id):
        """Delete advertisement"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            self.advertisements = [ad for ad in self.advertisements if ad['id'] != ad_id]
            self.save_advertisements()
            return {'success': True}
        except Exception as e:
            return {'error': str(e)}
    
    def get_active_advertisements(self):
        """Get active advertisements for display"""
        return [ad for ad in self.advertisements if ad.get('active', True)]
    
    def save_advertisements(self):
        """Save advertisements to file"""
        try:
            ads_file = os.path.join(os.path.dirname(__file__), '..', 'data', 'advertisements.json')
            os.makedirs(os.path.dirname(ads_file), exist_ok=True)
            
            with open(ads_file, 'w') as f:
                json.dump(self.advertisements, f, indent=2)
        except Exception as e:
            print(f"Error saving advertisements: {e}")
    
    def load_advertisements(self):
        """Load advertisements from file"""
        try:
            ads_file = os.path.join(os.path.dirname(__file__), '..', 'data', 'advertisements.json')
            
            if os.path.exists(ads_file):
                with open(ads_file, 'r') as f:
                    self.advertisements = json.load(f)
            else:
                # Create default advertisements
                self.advertisements = [
                    {
                        'id': 'default_1',
                        'title': 'Welcome to Our Institution',
                        'content': 'We provide excellent education and services for all students.',
                        'image_url': '',
                        'duration': 8,
                        'active': True,
                        'created_at': datetime.now().isoformat(),
                        'display_order': 0
                    }
                ]
                self.save_advertisements()
        except Exception as e:
            print(f"Error loading advertisements: {e}")
            self.advertisements = []
    
    def log_emergency_alert(self, alert_data):
        """Log emergency alert for admin dashboard"""
        try:
            alert = {
                'id': f"emergency_{int(time.time())}",
                'message': alert_data.get('message', 'Emergency assistance requested'),
                'location': alert_data.get('location', 'Unknown location'),
                'timestamp': datetime.now().isoformat(),
                'resolved': False,
                'response_time': None
            }
            
            self.emergency_alerts.append(alert)
            
            # Also save to database
            self.db.log_emergency_alert(alert['message'], alert['location'])
            
            return alert
        except Exception as e:
            print(f"Error logging emergency alert: {e}")
            return None
    
    def resolve_emergency_alert(self, session_id, alert_id):
        """Mark emergency alert as resolved"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            for alert in self.emergency_alerts:
                if alert['id'] == alert_id:
                    alert['resolved'] = True
                    alert['resolved_at'] = datetime.now().isoformat()
                    return {'success': True, 'alert': alert}
            
            return {'error': 'Alert not found'}
        except Exception as e:
            return {'error': str(e)}
    
    def get_system_logs(self, session_id, limit=100):
        """Get system logs for admin"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            # This would typically read from log files
            # For now, return some mock system logs
            logs = [
                {
                    'timestamp': datetime.now().isoformat(),
                    'level': 'INFO',
                    'module': 'camera',
                    'message': 'Face recognition active'
                },
                {
                    'timestamp': (datetime.now() - timedelta(minutes=5)).isoformat(),
                    'level': 'INFO',
                    'module': 'proximity',
                    'message': 'Person detected at distance 250mm'
                }
            ]
            
            return {'success': True, 'logs': logs}
        except Exception as e:
            return {'error': str(e)}
    
    def get_system_status(self):
        """Get current system status"""
        return {
            'camera_active': True,  # This would check actual camera status
            'proximity_sensor_active': True,
            'speech_recognition_active': True,
            'tts_active': True,
            'hologram_active': True,
            'database_connected': True,
            'firebase_connected': self.firebase_db is not None
        }
    
    def control_hologram(self, session_id, action, content=None):
        """Control hologram display from admin panel"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            # This would interface with the hologram module
            if action == 'display':
                return {'success': True, 'message': f'Displaying: {content}'}
            elif action == 'clear':
                return {'success': True, 'message': 'Hologram cleared'}
            else:
                return {'error': 'Unknown action'}
        except Exception as e:
            return {'error': str(e)}
    
    def get_visitor_analytics(self, session_id, period='week'):
        """Get visitor analytics for dashboard"""
        if not self.verify_session(session_id):
            return {'error': 'Invalid session'}
        
        try:
            # Calculate date range based on period
            end_date = datetime.now()
            if period == 'week':
                start_date = end_date - timedelta(days=7)
            elif period == 'month':
                start_date = end_date - timedelta(days=30)
            else:  # day
                start_date = end_date - timedelta(days=1)
            
            # Get attendance data for the period
            attendance_data = self.db.get_attendance(
                start_date=start_date.strftime('%Y-%m-%d'),
                end_date=end_date.strftime('%Y-%m-%d')
            )
            
            # Process data for analytics
            daily_counts = {}
            for record in attendance_data:
                date = record['timestamp'].split('T')[0]  # Get date part
                daily_counts[date] = daily_counts.get(date, 0) + 1
            
            return {
                'success': True,
                'analytics': {
                    'total_visitors': len(attendance_data),
                    'daily_counts': daily_counts,
                    'period': period
                }
            }
        except Exception as e:
            return {'error': str(e)}
