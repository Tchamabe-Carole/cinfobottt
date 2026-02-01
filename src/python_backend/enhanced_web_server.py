#!/usr/bin/env python3
import json
import os
import time
import base64
import csv
from datetime import datetime
from threading import Event
from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import cv2
import tempfile
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

class EnhancedWebServer:
    def speak_with_pico2wave(self, text, lang="en-GB", volume=1.2, speed=0.9):
        """Speak text using pico2wave, sox, and aplay (no user interaction required)"""
        import subprocess, uuid
        import os
        tmp_input = f"/tmp/{uuid.uuid4()}.wav"
        tmp_output = f"/tmp/{uuid.uuid4()}.wav"
        try:
            # Generate wav file with pico2wave
            subprocess.run(["pico2wave", "-l", lang, "-w", tmp_input, text], check=True)
            # Adjust volume and speed using sox
            subprocess.run(["sox", tmp_input, tmp_output, "speed", str(speed), "vol", str(volume)], check=True)
            # Play audio (blocking, so only one runs at a time)
            subprocess.run(["aplay", "-q", tmp_output], check=True)
        except Exception as e:
            print("[TTS ERROR]", e)
        finally:
            try:
                if os.path.exists(tmp_input):
                    os.remove(tmp_input)
                if os.path.exists(tmp_output):
                    os.remove(tmp_output)
            except Exception:
                pass
    def __init__(self, config, db, face_recognition_module=None, dht11_module=None, proximity_module=None, speech_module=None):
        """Initialize the enhanced web server"""
        self.app = Flask(__name__, static_folder='../../dist', static_url_path='/')
        CORS(self.app)
        self.config = config
        self.db = db
        self.face_recognition = face_recognition_module
        self.dht11 = dht11_module
        self.proximity = proximity_module
        self.speech = speech_module
        # CSV file for attendance backup
        self.csv_file = os.path.join(os.path.dirname(__file__), 'data', 'attendance.csv')
        os.makedirs(os.path.dirname(self.csv_file), exist_ok=True)
        self.init_db_tables()
        self.setup_routes()
    def __init__(self, config, db, face_recognition_module=None, dht11_module=None, proximity_module=None, speech_module=None):
        """Initialize the enhanced web server"""
        self.app = Flask(__name__, static_folder='../../dist', static_url_path='/')
        CORS(self.app)
        self.config = config
        self.db = db
        self.face_recognition = face_recognition_module
        self.dht11 = dht11_module
        self.proximity = proximity_module
        self.speech = speech_module
        
        # CSV file for attendance backup
        self.csv_file = os.path.join(os.path.dirname(__file__), 'data', 'attendance.csv')
        os.makedirs(os.path.dirname(self.csv_file), exist_ok=True)
        
        self.init_db_tables()
        self.setup_routes()
    
    def init_db_tables(self):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        # Emergency alerts table
        c.execute('''CREATE TABLE IF NOT EXISTS emergencies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message TEXT,
            timestamp TEXT,
            resolved INTEGER DEFAULT 0
        )''')
        # Advertisements table
        c.execute('''CREATE TABLE IF NOT EXISTS advertisements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            content TEXT,
            duration INTEGER,
            active INTEGER DEFAULT 1
        )''')
        conn.commit()
        conn.close()

    def setup_routes(self):
        @self.app.route('/api/speak', methods=['POST'])
        def api_speak():
            data = request.get_json()
            text = data.get("text", "")
            lang = data.get("lang", "en-GB")
            volume = float(data.get("volume", 1.2))
            speed = float(data.get("speed", 0.9))
            if not text:
                return jsonify({"error": "No text provided"}), 400
            # Run TTS in a background thread so API returns immediately
            import threading
            threading.Thread(target=self.speak_with_pico2wave, args=(text, lang, volume, speed), daemon=True).start()
            return jsonify({"status": "speaking", "text": text})

        @self.app.route('/api/admin/emergency/<int:emergency_id>/delete', methods=['DELETE'])
        def delete_emergency(emergency_id):
            """Delete an emergency alert by ID"""
            try:
                import sqlite3
                db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
                conn = sqlite3.connect(db_path)
                c = conn.cursor()
                c.execute('DELETE FROM emergencies WHERE id=?', (emergency_id,))
                conn.commit()
                conn.close()
                return jsonify({'success': True, 'message': f'Emergency alert {emergency_id} deleted'})
            except Exception as e:
                return jsonify({'success': False, 'error': str(e)}), 500
        @self.app.route('/api/speech/synthesize', methods=['POST'])
        def synthesize_tts():
            """Synthesize speech using pico2wave and return audio file"""
            data = request.get_json()
            text = data.get('text', '')
            lang = data.get('lang', 'en-GB')
            import uuid
            filename = f'/tmp/tts_{uuid.uuid4()}.wav'
            import subprocess
            try:
                subprocess.run(['pico2wave', '-l', lang, '-w', filename, text], check=True)
            except Exception as e:
                return jsonify({'error': f'pico2wave failed: {e}'}), 500
            response = send_file(filename, mimetype='audio/wav', as_attachment=False)
            @response.call_on_close
            def cleanup():
                try:
                    os.remove(filename)
                except Exception:
                    pass
            return response
        """Set up all API routes for the CinfoBot system"""
        
        @self.app.route('/')
        def index():
            """Serve the React frontend"""
            return self.app.send_static_file('index.html')
        
        @self.app.route('/admin')
        def admin():
            """Serve admin dashboard"""
            return self.app.send_static_file('index.html')
        
        @self.app.route('/attendance')
        def attendance():
            """Serve attendance page"""
            return self.app.send_static_file('index.html')
        
        @self.app.route('/<path:path>')
        def catch_all(path):
            """Catch all routes and serve React app"""
            return self.app.send_static_file('index.html')
        
        @self.app.route('/api/health')
        def health_check():
            """Health check endpoint"""
            return jsonify({
                'status': 'ok',
                'timestamp': time.time(),
                'version': self.config.get('version', '2.0.0'),
                'modules': {
                    'face_recognition': self.face_recognition is not None,
                    'dht11': self.dht11 is not None,
                    'proximity': self.proximity is not None,
                    'speech': self.speech is not None
                }
            })
        
        @self.app.route('/api/sensors/dht11')
        def get_dht11_data():
            """Get DHT11 temperature and humidity data"""
            if not self.dht11:
                return jsonify({'error': 'DHT11 module not available'}), 503
            
            try:
                data = self.dht11.get_readings()
                return jsonify(data)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/proximity-status')
        def get_proximity_status():
            """Get proximity sensor status"""
            if not self.proximity:
                return jsonify({'error': 'Proximity module not available'}), 503
            
            try:
                status = self.proximity.get_status()
                return jsonify(status)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/camera/feed')
        def get_camera_feed():
            """Get camera feed frame"""
            if not self.face_recognition:
                return jsonify({'error': 'Camera module not available'}), 503
            
            try:
                if self.face_recognition.frame is not None:
                    # Encode frame as base64
                    _, buffer = cv2.imencode('.jpg', self.face_recognition.frame)
                    frame_base64 = base64.b64encode(buffer).decode('utf-8')
                    return jsonify({
                        'success': True,
                        'image': f'data:image/jpeg;base64,{frame_base64}'
                    })
                else:
                    return jsonify({'error': 'No camera frame available'}), 404
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/face/detect')
        def detect_face():
            """Detect faces in current camera frame"""
            if not self.face_recognition:
                return jsonify({'error': 'Face recognition module not available'}), 503
            
            try:
                result = self.face_recognition.detect_face()
                return jsonify(result)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/face/recognize', methods=['GET', 'POST'])
        def recognize_face():
            """Recognize a face from a POSTed image (base64), return {recognized, name} or {recognized: false}"""
            if not self.face_recognition:
                return jsonify({'error': 'Face recognition module not available'}), 503
            try:
                if request.method == 'POST':
                    data = request.get_json() if request.is_json else request.form
                    image_base64 = data.get('image')
                    if not image_base64:
                        return jsonify({'recognized': False, 'error': 'No image provided'}), 400
                    import numpy as np
                    img_bytes = base64.b64decode(image_base64.split(',')[-1])
                    nparr = np.frombuffer(img_bytes, np.uint8)
                    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                    result = self.face_recognition.recognize_face(image)
                    if result.get('faces_found', 0) > 0:
                        persons = result.get('persons', [])
                        for person in persons:
                            if person.get('name') != 'Unknown' and person.get('confidence', 0) > 0.6:
                                return jsonify({'recognized': True, 'name': person['name']})
                        # If all are unknown
                        return jsonify({'recognized': False})
                    else:
                        return jsonify({'recognized': False})
                else:
                    # GET fallback: legacy, not used by new frontend
                    return jsonify({'error': 'Use POST with image'}), 405
            except Exception as e:
                return jsonify({'recognized': False, 'error': str(e)}), 500
        
        @self.app.route('/api/face/train', methods=['POST'])
        def train_face():
            """Start face training"""
            if not self.face_recognition:
                return jsonify({'error': 'Face recognition module not available'}), 503
            
            data = request.get_json()
            name = data.get('name')
            
            if not name:
                return jsonify({'error': 'Name is required'}), 400
            
            try:
                result = self.face_recognition.start_face_training(name)
                return jsonify(result)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/face/training-status')
        def get_training_status():
            """Get face training status"""
            if not self.face_recognition:
                return jsonify({'error': 'Face recognition module not available'}), 503
            
            try:
                status = self.face_recognition.get_training_status()
                return jsonify(status)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/attendance', methods=['GET'])
        def get_attendance():
            """Get attendance records"""
            try:
                start_date = request.args.get('start_date')
                end_date = request.args.get('end_date')
                name = request.args.get('name')
                
                attendance = self.db.get_attendance(name, start_date, end_date)
                return jsonify({
                    'attendance': attendance,
                    'count': len(attendance)
                })
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/attendance/csv')
        def download_attendance_csv():
            """Download attendance as CSV"""
            try:
                if os.path.exists(self.csv_file):
                    return send_file(self.csv_file, as_attachment=True, download_name='attendance.csv')
                else:
                    return jsonify({'error': 'No attendance data available'}), 404
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/users')
        def get_users():
            """Get all registered users"""
            try:
                users = self.db.get_all_users()
                return jsonify({'users': users})
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/speech/speak', methods=['POST'])
        def speak_text():
            """Convert text to speech"""
            if not self.speech:
                return jsonify({'error': 'Speech module not available'}), 503
            
            data = request.get_json()
            text = data.get('text')
            
            if not text:
                return jsonify({'error': 'Text is required'}), 400
            
            try:
                success = self.speech.speak(text)
                return jsonify({'success': success})
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/emergency/email', methods=['POST'])
        def send_emergency_email():
            data = request.get_json()
            to_email = data.get('to', 'cmartine104@gmail.com')
            subject = data.get('subject', 'Emergency Alert')
            body = data.get('body', 'Emergency assistance has been requested.')
            # --- SMTP CONFIG ---
            smtp_server = 'smtp.gmail.com'
            smtp_port = 587
            smtp_user = self.config.get('emergency_email', 'cmartine104@gmail.com')
            smtp_pass = self.config.get('emergency_email_password', 'YOUR_GMAIL_APP_PASSWORD')
            # --- EMAIL SENDING ---
            msg = MIMEMultipart()
            msg['From'] = smtp_user
            msg['To'] = to_email
            msg['Subject'] = subject
            msg.attach(MIMEText(body, 'plain'))
            try:
                server = smtplib.SMTP(smtp_server, smtp_port)
                server.starttls()
                server.login(smtp_user, smtp_pass)
                server.sendmail(smtp_user, to_email, msg.as_string())
                server.quit()
                email_status = True
            except Exception as e:
                print(f"SMTP error: {e}")
                email_status = False
            # --- LOG ALERT ---
            from datetime import datetime
            alert = {
                'id': f'emergency_{int(datetime.now().timestamp())}',
                'message': body,
                'timestamp': datetime.now().isoformat(),
                'resolved': False
            }
            self.insert_emergency(body, alert['timestamp'], 0)
            return jsonify({'success': email_status, 'alert': alert})

        @self.app.route('/api/admin/emergencies')
        def get_emergencies():
            try:
                alerts = self.get_emergencies()
                return jsonify({'alerts': alerts, 'count': len(alerts)})
            except Exception as e:
                return jsonify({'alerts': [], 'count': 0, 'error': str(e)})
        
        @self.app.route('/api/weather')
        def get_weather():
            """Get external weather data (OpenWeatherMap or mock)"""
            try:
                import requests
                api_key = self.config.get('openweather_api_key', '9032c753e699681fddc41cae34bd0225')
                city = self.config.get('openweather_city', 'Yaounde,CM')
                if api_key:
                    url = f"https://api.openweathermap.org/data/2.5/weather?q={city}&appid={api_key}&units=metric"
                    resp = requests.get(url, timeout=5)
                    if resp.status_code == 200:
                        data = resp.json()
                        return jsonify({
                            'temperature': data['main']['temp'],
                            'humidity': data['main']['humidity'],
                            'description': data['weather'][0]['description'],
                            'city': data['name'],
                            'status': 'success'
                        })
                # Fallback to mock data
                return jsonify({
                    'temperature': 26.5,
                    'humidity': 78.0,
                    'description': 'Weather data unavailable',
                    'city': city,
                    'status': 'mock_data'
                })
            except Exception as e:
                return jsonify({
                    'temperature': 26.5,
                    'humidity': 78.0,
                    'description': 'Weather data unavailable',
                    'city': 'Yaounde',
                    'status': 'mock_data',
                    'error': str(e)
                })

        @self.app.route('/api/proximity')
        def get_proximity():
            """Get proximity sensor data"""
            if not self.proximity:
                return jsonify({'error': 'Proximity module not available'}), 503
            try:
                status = self.proximity.get_status()
                return jsonify(status)
            except Exception as e:
                return jsonify({'error': str(e)}), 500
        
        @self.app.route('/api/face/register', methods=['POST'])
        def register_face():
            """Register a new face (name, type, optional image)"""
            if not self.face_recognition:
                return jsonify({'error': 'Face recognition module not available'}), 503
            try:
                data = request.get_json() if request.is_json else request.form
                name = data.get('name')
                person_type = data.get('person_type', 'visitor')
                image_base64 = data.get('image')
                image = None
                if image_base64:
                    try:
                        import numpy as np
                        img_bytes = base64.b64decode(image_base64.split(',')[-1])
                        nparr = np.frombuffer(img_bytes, np.uint8)
                        image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
                    except Exception as e:
                        print(f"Failed to decode base64 image: {e}")
                        image = None
                if not name:
                    return jsonify({'success': False, 'error': 'Name is required'}), 400
                if image is not None:
                    success = self.face_recognition.register_face(image, name, person_type)
                else:
                    success = self.face_recognition.camera.register_new_user(name, person_type)
                return jsonify({'success': bool(success), 'name': name})
            except Exception as e:
                return jsonify({'success': False, 'error': str(e)}), 500
        @self.app.route('/api/attendance/mark', methods=['POST'])
        def mark_attendance():
            """Mark attendance for a given name. Expects {name}. Returns {success}."""
            try:
                data = request.get_json() if request.is_json else request.form
                name = data.get('name')
                if not name:
                    return jsonify({'success': False, 'error': 'Name is required'}), 400
                self.log_attendance_to_csv(name)
                if hasattr(self.db, 'log_attendance'):
                    self.db.log_attendance(name, None)
                return jsonify({'success': True})
            except Exception as e:
                return jsonify({'success': False, 'error': str(e)}), 500

        @self.app.route('/api/face/database')
        def get_face_database():
            """Get all known faces"""
            if not self.face_recognition:
                return jsonify({'faces': [], 'count': 0, 'status': 'error', 'error': 'Face recognition module not available'})
            try:
                faces = self.face_recognition.face_manager.get_face_database()
                return jsonify({'faces': faces, 'count': len(faces), 'status': 'success'})
            except Exception as e:
                return jsonify({'faces': [], 'count': 0, 'status': 'error', 'error': str(e)})

        @self.app.route('/api/admin/dashboard')
        def admin_dashboard():
            """Get admin dashboard data"""
            try:
                # Attendance
                all_attendance = []
                today_attendance = []
                if self.face_recognition and hasattr(self.face_recognition, 'attendance_manager') and self.face_recognition.attendance_manager:
                    try:
                        all_attendance = self.face_recognition.attendance_manager.get_attendance()
                        today = datetime.now().strftime('%Y-%m-%d')
                        today_attendance = [a for a in all_attendance if a.get('date') == today]
                    except Exception as e:
                        print(f"Attendance error: {e}")
                        all_attendance = []
                        today_attendance = []
                # System uptime (mock)
                uptime = time.time() - os.stat('/proc/1').st_ctime if os.path.exists('/proc/1') else 0
                # Advertisements (mock)
                advertisements = self.get_advertisements()
                # Emergency alerts
                recent_alerts = self.get_emergencies()
                return jsonify({'success': True, 'data': {
                    'statistics': {
                        'total_visitors': len(all_attendance),
                        'today_visitors': len(today_attendance),
                        'system_uptime': uptime,
                        'total_emergencies': len(recent_alerts)
                    },
                    'advertisements': advertisements,
                    'recent_alerts': recent_alerts
                }})
            except Exception as e:
                print(f"Admin dashboard error: {e}")
                return jsonify({'success': False, 'error': str(e)}), 500

        @self.app.route('/api/admin/advertisements', methods=['POST', 'GET'])
        def advertisements():
            """Add or list advertisements (mock, extend for DB)"""
            if request.method == 'POST':
                data = request.get_json()
                try:
                    new_ad = {
                        'title': data.get('title'),
                        'content': data.get('content'),
                        'duration': data.get('duration', 10),
                        'active': 1
                    }
                    self.insert_advertisement(**new_ad)
                    return jsonify({'success': True, 'advertisement': new_ad})
                except Exception as e:
                    return jsonify({'success': False, 'error': str(e)}), 500
            else:
                try:
                    ads = self.get_advertisements()
                except Exception:
                    ads = []
                return jsonify({'advertisements': ads})

        @self.app.route('/api/admin/advertisements/<ad_id>', methods=['PUT'])
        def update_advertisement(ad_id):
            """Update advertisement status (mock, extend for DB)"""
            data = request.get_json()
            active = data.get('active', True)
            try:
                self.update_advertisement_status(ad_id, active)
                return jsonify({'success': True, 'message': f"Advertisement {ad_id} {'activated' if active else 'deactivated'}"})
            except Exception as e:
                return jsonify({'success': False, 'error': str(e)}), 500

        @self.app.route('/api/attendance/today')
        def get_today_attendance():
            """Get today's attendance records"""
            try:
                all_records = self.face_recognition.attendance_manager.get_attendance()
                today = datetime.now().strftime('%Y-%m-%d')
                today_records = [a for a in all_records if a.get('date') == today]
                staff_records = [a for a in today_records if a.get('person_type') == 'staff']
                visitor_records = [a for a in today_records if a.get('person_type') == 'visitor']
                return jsonify({
                    'all_records': today_records,
                    'staff_records': staff_records,
                    'visitor_records': visitor_records,
                    'total_count': len(today_records),
                    'staff_count': len(staff_records),
                    'visitor_count': len(visitor_records),
                    'status': 'success'
                })
            except Exception as e:
                return jsonify({'all_records': [], 'staff_records': [], 'visitor_records': [], 'total_count': 0, 'staff_count': 0, 'visitor_count': 0, 'status': 'error', 'error': str(e)})
    
    def log_attendance_to_csv(self, name):
        """Log attendance to CSV file"""
        try:
            # Create CSV file with headers if it doesn't exist
            if not os.path.exists(self.csv_file):
                with open(self.csv_file, 'w', newline='') as file:
                    writer = csv.writer(file)
                    writer.writerow(['Name', 'Date', 'Time', 'Timestamp'])
            
            # Append attendance record
            with open(self.csv_file, 'a', newline='') as file:
                writer = csv.writer(file)
                now = datetime.now()
                writer.writerow([
                    name,
                    now.strftime('%Y-%m-%d'),
                    now.strftime('%H:%M:%S'),
                    now.timestamp()
                ])
            
            print(f"Attendance logged to CSV: {name} at {now}")
        except Exception as e:
            print(f"Error logging to CSV: {e}")
    
    def start(self):
        """Start the web server"""
        port = self.config.get('api_port', 5000)
        print(f"Starting web server on port {port}")
        self.app.run(host='0.0.0.0', port=port, debug=False, threaded=True)

    def insert_emergency(self, message, timestamp, resolved=0):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('INSERT INTO emergencies (message, timestamp, resolved) VALUES (?, ?, ?)', (message, timestamp, resolved))
        conn.commit()
        conn.close()

    def get_emergencies(self):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('SELECT id, message, timestamp, resolved FROM emergencies ORDER BY id DESC')
        rows = c.fetchall()
        conn.close()
        return [
            {'id': row[0], 'message': row[1], 'timestamp': row[2], 'resolved': bool(row[3])}
            for row in rows
        ]

    def insert_advertisement(self, title, content, duration, active=1):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('INSERT INTO advertisements (title, content, duration, active) VALUES (?, ?, ?, ?)', (title, content, duration, active))
        conn.commit()
        conn.close()

    def get_advertisements(self):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('SELECT id, title, content, duration, active FROM advertisements ORDER BY id DESC')
        rows = c.fetchall()
        conn.close()
        return [
            {'id': row[0], 'title': row[1], 'content': row[2], 'duration': row[3], 'active': bool(row[4])}
            for row in rows
        ]

    def update_advertisement_status(self, ad_id, active):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('UPDATE advertisements SET active=? WHERE id=?', (active, ad_id))
        conn.commit()
        conn.close()

    def resolve_emergency(self, emergency_id):
        import sqlite3
        db_path = self.config.get('db_path', os.path.join(os.path.dirname(__file__), '../cinfobot.db'))
        conn = sqlite3.connect(db_path)
        c = conn.cursor()
        c.execute('UPDATE emergencies SET resolved=1 WHERE id=?', (emergency_id,))
        conn.commit()
        conn.close()
