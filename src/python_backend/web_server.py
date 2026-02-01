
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

class EnhancedWebServer:
    def __init__(self, config, db, face_recognition_module=None, dht11_module=None, proximity_module=None, speech_module=None, nlp_module=None):
        """Initialize the enhanced web server"""
        self.app = Flask(__name__, static_folder='../../dist', static_url_path='/')
        CORS(self.app)
        self.config = config
        self.db = db
        self.face_recognition = face_recognition_module
        self.dht11 = dht11_module
        self.proximity = proximity_module
        self.speech = speech_module
        self.nlp = nlp_module
        self.running = False
        # CSV file for attendance backup
        self.csv_file = os.path.join(os.path.dirname(__file__), 'data', 'attendance.csv')
        os.makedirs(os.path.dirname(self.csv_file), exist_ok=True)
        self.setup_routes()

    def setup_routes(self):
        """Set up all API routes"""

        @self.app.route('/api/face/recognize', methods=['POST'])
        def recognize_face():
            """
            Recognize a face from an uploaded image (base64). Marks attendance if recognized.
            Expects: { 'image': ... }
            Returns: { faces_found, persons: [{name, confidence, ...}], ... }
            """
            data = request.get_json()
            image_b64 = data.get('image')
            if not image_b64:
                return jsonify({'success': False, 'message': 'Image required'}), 400
            try:
                img_bytes = base64.b64decode(image_b64)
                import numpy as np
                np_arr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            except Exception as e:
                return jsonify({'success': False, 'message': f'Image decode error: {e}'}), 400

            if not self.face_recognition:
                return jsonify({'success': False, 'message': 'Face recognition module not available'}), 500

            result = self.face_recognition.recognize_faces(frame)
            # Mark attendance for recognized faces (if not unknown)
            for person in result:
                if person.get('name') and person['name'] != 'Unknown' and person.get('confidence', 0) > 0.6:
                    self.face_recognition.mark_attendance(person['name'], person.get('person_type', 'visitor'))
            response = {
                'faces_found': len(result),
                'persons': result
            }
            return jsonify(response)
    def __init__(self, config, db, face_recognition_module=None, dht11_module=None, proximity_module=None, speech_module=None, nlp_module=None):
        """Initialize the enhanced web server"""
        self.app = Flask(__name__, static_folder='../../dist', static_url_path='/')
        CORS(self.app)
        self.config = config
        self.db = db
        self.face_recognition = face_recognition_module
        self.dht11 = dht11_module
        self.proximity = proximity_module
        self.speech = speech_module
        self.nlp = nlp_module
        self.running = False
        
        # CSV file for attendance backup
        self.csv_file = os.path.join(os.path.dirname(__file__), 'data', 'attendance.csv')
        os.makedirs(os.path.dirname(self.csv_file), exist_ok=True)
        
        self.setup_routes()
    
    def setup_routes(self):
        """Set up all API routes"""
        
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
                    'speech': self.speech is not None,
                    'nlp': self.nlp is not None
                }
            })
        

        # --- FACE REGISTRATION ENDPOINT ---
        @self.app.route('/api/face/register', methods=['POST'])
        def register_face():
            """
            Register a new face from an uploaded image (base64 or file upload).
            Expects: { 'name': ..., 'person_type': ..., 'image': ... }
            """
            data = request.get_json()
            name = data.get('name')
            person_type = data.get('person_type', 'visitor')
            image_b64 = data.get('image')

            if not name or not image_b64:
                return jsonify({'success': False, 'message': 'Name and image required'}), 400

            # Decode image
            try:
                img_bytes = base64.b64decode(image_b64)
                import numpy as np
                np_arr = np.frombuffer(img_bytes, np.uint8)
                frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            except Exception as e:
                return jsonify({'success': False, 'message': f'Image decode error: {e}'}), 400

            if self.face_recognition and self.face_recognition.register_face(frame, name, person_type):
                return jsonify({'success': True, 'message': 'Face registered and attendance marked'})
            else:
                return jsonify({'success': False, 'message': 'Face registration failed'}), 500

        # ... keep existing code (all the other route handlers)
        
        @self.app.route('/api/admin/login', methods=['POST'])
        def admin_login():
            """Admin login endpoint"""
            data = request.get_json()
            password = data.get('password')
            
            if password == self.config.get('admin_password', 'cinfobot_admin_2024'):
                return jsonify({
                    'success': True,
                    'message': 'Login successful',
                    'token': 'admin_token_placeholder'
                })
            else:
                return jsonify({
                    'success': False,
                    'message': 'Invalid password'
                }), 401
    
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
        self.running = True
        self.app.run(host='0.0.0.0', port=port, debug=False, threaded=True)
    
    def shutdown(self):
        """Shutdown the web server"""
        print("Shutting down web server...")
        self.running = False
        # Note: Flask doesn't have a clean shutdown method when run with app.run()
        # In production, you would use a WSGI server like Gunicorn
