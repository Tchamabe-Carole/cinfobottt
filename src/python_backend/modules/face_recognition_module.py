#!/usr/bin/env python3

import logging
import numpy as np
import sqlite3
import datetime
import json
import threading
import time
import os
import pickle
import cv2
from pathlib import Path
from datetime import date

try:
    import face_recognition
    FACE_RECOGNITION_AVAILABLE = True
except ImportError:
    FACE_RECOGNITION_AVAILABLE = False

from supabase import create_client, Client
from .supabase_client import upsert_face, update_face_type

class FaceManager:
    def __init__(self):
        self.faces = []

    def get_face_database(self):
        # Return a list of known faces (mocked for now)
        return self.faces

class FacialRecognitionModule:
    """Enhanced facial recognition module for CinfoBot with automatic training"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.enabled = self.config.get('facial_recognition.enabled', True)
        
        # Create directories
        self.encodings_dir = "face_encodings"
        self.faces_dir = "face_images"
        os.makedirs(self.encodings_dir, exist_ok=True)
        os.makedirs(self.faces_dir, exist_ok=True)
        
        # Database setup
        self.db_path = "data/face_database.db"
        self.init_database()
        
        # Known faces storage
        self.known_face_encodings = []
        self.known_face_names = []
        self.known_person_types = []
        self.last_recognition_time = {}
        
        # Recognition settings
        self.tolerance = self.config.get('facial_recognition.tolerance', 0.45)
        self.min_face_size = self.config.get('facial_recognition.min_face_size', 50)
        
        # Supabase client
        supabase_url = self.config.get('supabase_url')
        supabase_key = self.config.get('supabase_key')
        if supabase_url and supabase_key:
            self.supabase: Client = create_client(supabase_url, supabase_key)
        else:
            self.supabase = None
            self.logger.warning("Supabase credentials not found")
        
        # Training queue for new faces
        self.training_queue = []
        self.training_lock = threading.Lock()
        
        if not FACE_RECOGNITION_AVAILABLE:
            self.logger.warning("face_recognition library not available")
            self.enabled = False
        elif self.enabled:
            self.load_known_faces()
            self.logger.info("Facial recognition module initialized")
    
    def init_database(self):
        """Initialize SQLite database for face storage"""
        Path("data").mkdir(exist_ok=True)
        
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        
        c.execute('''CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            person_type TEXT DEFAULT 'visitor',
            encoding BLOB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            visit_count INTEGER DEFAULT 0,
            last_visit TIMESTAMP,
            preferences TEXT DEFAULT '{}'
        )''')
        
        c.execute('''CREATE TABLE IF NOT EXISTS attendance (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_name TEXT NOT NULL,
            person_type TEXT DEFAULT 'visitor',
            date TEXT NOT NULL,
            time TEXT NOT NULL,
            status TEXT DEFAULT 'present',
            UNIQUE(user_name, date)
        )''')
        
        conn.commit()
        conn.close()
    
    def load_known_faces(self):
        """Load known face encodings from database"""
        if not FACE_RECOGNITION_AVAILABLE:
            return
            
        try:
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            
            c.execute("SELECT name, person_type, encoding FROM users")
            self.known_face_names = []
            self.known_face_encodings = []
            self.known_person_types = []
            
            for row in c.fetchall():
                name, person_type, encoding_blob = row
                encoding = np.frombuffer(encoding_blob, dtype=np.float64)
                self.known_face_names.append(name)
                self.known_face_encodings.append(encoding)
                self.known_person_types.append(person_type or 'visitor')
            
            conn.close()
            self.logger.info(f"Loaded {len(self.known_face_names)} known faces from database")
            
        except Exception as e:
            self.logger.error(f"Error loading known faces: {e}")
    
    def register_face(self, frame, name, person_type='visitor', preferences=None):
        """Register a new face with automatic training"""
        if not FACE_RECOGNITION_AVAILABLE or not self.enabled:
            return False
            
        try:
            # Detect face in frame
            face_locations = face_recognition.face_locations(frame)
            if not face_locations:
                self.logger.warning("No face detected in registration frame")
                return False
            
            # Get the largest face (closest to camera)
            largest_face = max(face_locations, key=lambda loc: (loc[2] - loc[0]) * (loc[1] - loc[3]))
            face_encodings = face_recognition.face_encodings(frame, [largest_face])
            
            if not face_encodings:
                self.logger.warning("Could not encode face")
                return False
            
            face_encoding = face_encodings[0]
            
            # Check if face already exists
            if self.is_face_known(face_encoding):
                self.logger.info(f"Face already exists for {name}")
                return False
            
            # Extract face image
            top, right, bottom, left = largest_face
            face_image = frame[top:bottom, left:right]
            
            # Save face encoding and image
            success = self.save_face_encoding(name, face_encoding, person_type, face_image, preferences)
            
            if success:
                # Update in-memory storage
                self.known_face_names.append(name)
                self.known_face_encodings.append(face_encoding)
                self.known_person_types.append(person_type)
                
                # Mark initial attendance
                self.mark_attendance(name, person_type)
                
                self.logger.info(f"Successfully registered and trained face for: {name} ({person_type})")
                return True
            
            return False
            
        except Exception as e:
            self.logger.error(f"Error registering face: {e}")
            return False
    
    def save_face_encoding(self, name, encoding, person_type='visitor', face_image=None, preferences=None):
        """Save face encoding to database and files, and sync to Supabase"""
        try:
            # Save to database
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            
            preferences_json = json.dumps(preferences or {
                'language': 'en',
                'person_type': person_type
            })
            
            c.execute("""INSERT OR REPLACE INTO users 
                        (name, person_type, encoding, preferences, visit_count, last_visit) 
                        VALUES (?, ?, ?, ?, 1, ?)""",
                     (name, person_type, encoding.tobytes(), preferences_json, 
                      datetime.datetime.now().isoformat()))
            
            conn.commit()
            conn.close()
            
            # Sync to Supabase
            upsert_face({
                'name': name,
                'person_type': person_type,
                'created_at': datetime.datetime.now().isoformat(),
                'preferences': preferences_json
            })
            
            # Save encoding to file
            encoding_path = os.path.join(self.encodings_dir, f"{name}.pkl")
            with open(encoding_path, 'wb') as f:
                pickle.dump(encoding, f)
            
            # Save metadata
            metadata_path = os.path.join(self.encodings_dir, f"{name}_metadata.json")
            metadata = {
                'person_type': person_type,
                'created_at': datetime.datetime.now().isoformat(),
                'name': name
            }
            with open(metadata_path, 'w') as f:
                json.dump(metadata, f, indent=2)
            
            # Save face image
            if face_image is not None:
                timestamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
                image_path = os.path.join(self.faces_dir, f"{name}_{timestamp}.jpg")
                cv2.imwrite(image_path, face_image)
            
            self.logger.info(f"Saved face encoding for: {name} ({person_type})")
            return True
            
        except Exception as e:
            self.logger.error(f"Error saving face encoding: {e}")
            return False

    def change_person_type(self, name, new_type):
        """Change a person's type in both SQLite and Supabase"""
        try:
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            c.execute("UPDATE users SET person_type=? WHERE name=?", (new_type, name))
            conn.commit()
            conn.close()
            update_face_type(name, new_type)
            self.logger.info(f"Changed person type for {name} to {new_type}")
            return True
        except Exception as e:
            self.logger.error(f"Error changing person type: {e}")
            return False
    
    def is_face_known(self, face_encoding):
        """Check if face encoding matches any known face"""
        if not self.known_face_encodings:
            return False
        
        try:
            matches = face_recognition.compare_faces(
                self.known_face_encodings, face_encoding, tolerance=self.tolerance
            )
            return any(matches)
        except Exception as e:
            self.logger.error(f"Error checking if face is known: {e}")
            return False
    
    def recognize_faces(self, frame):
        """Recognize faces in the given frame with automatic training for unknown faces"""
        if not FACE_RECOGNITION_AVAILABLE or not self.enabled:
            return []
            
        try:
            # Resize frame for faster processing
            small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
            rgb_small_frame = small_frame[:, :, ::-1]
            
            # Find faces
            face_locations = face_recognition.face_locations(rgb_small_frame)
            face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)
            
            results = []
            
            for face_encoding, face_location in zip(face_encodings, face_locations):
                # Scale back up face locations
                top, right, bottom, left = [v * 4 for v in face_location]
                
                # Check face size
                face_width = right - left
                face_height = bottom - top
                if face_width < self.min_face_size or face_height < self.min_face_size:
                    continue
                
                name = "Unknown"
                confidence = 0.0
                person_type = "visitor"
                user_data = None
                is_new_face = False
                
                if self.known_face_encodings:
                    # Compare with known faces
                    matches = face_recognition.compare_faces(
                        self.known_face_encodings, face_encoding, tolerance=self.tolerance
                    )
                    face_distances = face_recognition.face_distance(
                        self.known_face_encodings, face_encoding
                    )
                    
                    if len(face_distances) > 0:
                        best_match_index = np.argmin(face_distances)
                        if matches[best_match_index]:
                            name = self.known_face_names[best_match_index]
                            confidence = 1.0 - face_distances[best_match_index]
                            person_type = self.known_person_types[best_match_index]
                            user_data = self.get_user_data(name)
                            
                            # Mark attendance for known face
                            self.mark_attendance(name, person_type)
                        else:
                            is_new_face = True
                else:
                    is_new_face = True
                
                # Handle new face detection
                if is_new_face:
                    with self.training_lock:
                        # Add to training queue if not already there
                        face_data = {
                            'encoding': face_encoding,
                            'location': (left, top, right, bottom),
                            'frame': frame.copy(),
                            'timestamp': time.time()
                        }
                        self.training_queue.append(face_data)
                        
                        # Keep only the most recent unknown face
                        if len(self.training_queue) > 1:
                            self.training_queue = [self.training_queue[-1]]
                
                results.append({
                    'name': name,
                    'confidence': confidence,
                    'location': (left, top, right, bottom),
                    'center': ((left + right) // 2, (top + bottom) // 2),
                    'user_data': user_data,
                    'person_type': person_type,
                    'is_new_face': is_new_face
                })
            
            return results
            
        except Exception as e:
            self.logger.error(f"Error in face recognition: {e}")
            return []
    
    def train_new_face(self, name, person_type='visitor'):
        """Train a new face from the training queue"""
        with self.training_lock:
            if not self.training_queue:
                return False
            
            # Get the most recent face data
            face_data = self.training_queue[-1]
            self.training_queue.clear()
            
            # Register the face
            success = self.register_face(
                face_data['frame'], 
                name, 
                person_type, 
                {'person_type': person_type}
            )
            
            if success:
                self.logger.info(f"Successfully trained new face: {name} ({person_type})")
                return True
            else:
                self.logger.error(f"Failed to train new face: {name}")
                return False
    
    def start_face_training(self, name, person_type='visitor'):
        """API-compatible: Train a new face from the most recent unknown face in the queue"""
        # This is called by /api/face/train
        with self.training_lock:
            if not self.training_queue:
                return {'error': 'No face available for training'}
            # Use the most recent face
            face_data = self.training_queue[-1]
            self.training_queue.clear()
            success = self.register_face(
                face_data['frame'],
                name,
                person_type,
                {'person_type': person_type}
            )
            if success:
                return {'success': True, 'message': f'Face for {name} registered and attendance marked.'}
            else:
                return {'error': 'Face registration failed'}
    
    def detect_face(self):
        """API-compatible: Detect if a face is present in the current camera frame"""
        # This is called by /api/face/detect
        try:
            cap = cv2.VideoCapture(0)
            cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
            for _ in range(3):
                cap.read()
                time.sleep(0.1)
            ret, frame = cap.read()
            cap.release()
            if not ret:
                return {'faces_found': 0, 'message': 'No frame from camera'}
            face_locations = face_recognition.face_locations(frame)
            return {'faces_found': len(face_locations)}
        except Exception as e:
            self.logger.error(f"Error in detect_face: {e}")
            return {'faces_found': 0, 'error': str(e)}
    
    def get_pending_training_count(self):
        """Get number of faces waiting for training"""
        with self.training_lock:
            return len(self.training_queue)
    
    def get_user_data(self, name):
        """Get user data from database"""
        try:
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            
            c.execute("""SELECT visit_count, last_visit, preferences, person_type 
                        FROM users WHERE name = ?""", (name,))
            result = c.fetchone()
            conn.close()
            
            if result:
                visit_count, last_visit, preferences_json, person_type = result
                preferences = json.loads(preferences_json or '{}')
                return {
                    'visitCount': visit_count,
                    'lastVisit': last_visit,
                    'preferences': preferences,
                    'personType': person_type
                }
            return None
            
        except Exception as e:
            self.logger.error(f"Error getting user data: {e}")
            return None
    
    def mark_attendance(self, name, person_type='visitor'):
        """Mark attendance for a user"""
        if not name or name == "Unknown":
            return False
            
        current_time = time.time()
        
        # Prevent duplicate attendance within 30 seconds
        if name in self.last_recognition_time:
            if current_time - self.last_recognition_time[name] < 30:
                return False
        
        self.last_recognition_time[name] = current_time
        
        try:
            today = date.today().isoformat()
            now = datetime.datetime.now().strftime("%H:%M:%S")
            
            # Local SQLite database
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            
            # Check if attendance already marked today
            c.execute("SELECT id FROM attendance WHERE user_name = ? AND date = ?", 
                     (name, today))
            if c.fetchone():
                conn.close()
                return False
            
            # Mark attendance in local database
            c.execute("""INSERT INTO attendance (user_name, person_type, date, time) 
                        VALUES (?, ?, ?, ?)""", (name, person_type, today, now))
            
            # Update user visit count and last visit
            c.execute("""UPDATE users SET 
                        visit_count = visit_count + 1,
                        last_visit = ? 
                        WHERE name = ?""", (datetime.datetime.now().isoformat(), name))
            
            conn.commit()
            conn.close()
            
            # Supabase attendance
            if self.supabase:
                try:
                    data = {
                        'name': name,
                        'person_type': person_type,
                        'date': today,
                        'time': now
                    }
                    self.supabase.table('attendance').insert(data).execute()
                    self.logger.info(f"Attendance synced to Supabase for {name}")
                except Exception as e:
                    self.logger.error(f"Supabase attendance error: {e}")
            
            self.logger.info(f"Attendance marked for {name} ({person_type}) at {now}")
            return True
            
        except Exception as e:
            self.logger.error(f"Error marking attendance: {e}")
            return False
    
    def get_daily_attendance(self, target_date=None):
        """Get attendance records for a specific date"""
        if target_date is None:
            target_date = date.today().isoformat()
        
        try:
            conn = sqlite3.connect(self.db_path)
            c = conn.cursor()
            
            c.execute("""SELECT user_name, person_type, time 
                        FROM attendance WHERE date = ? 
                        ORDER BY time DESC""", (target_date,))
            
            records = []
            for row in c.fetchall():
                user_name, person_type, time_str = row
                records.append({
                    'name': user_name,
                    'person_type': person_type,
                    'time': time_str,
                    'date': target_date
                })
            
            conn.close()
            return records
            
        except Exception as e:
            self.logger.error(f"Error getting daily attendance: {e}")
            return []
    
    def get_status(self):
        """Get module status"""
        return {
            'enabled': self.enabled,
            'available': FACE_RECOGNITION_AVAILABLE,
            'known_faces': len(self.known_face_names),
            'tolerance': self.tolerance,
            'pending_training': self.get_pending_training_count(),
            'supabase_connected': self.supabase is not None
        }
    
    def recognize_face(self, retries=3, delay=1.0):
        """Recognize face from camera with multiple retries for better reliability
        
        Args:
            retries: Number of capture attempts if the first one fails
            delay: Delay between retries in seconds
        """
        if not self.enabled or not FACE_RECOGNITION_AVAILABLE:
            return None
            
        for attempt in range(retries):
            try:
                # Capture frame from camera
                cap = cv2.VideoCapture(0)
                
                # Set camera properties for better quality
                cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                
                # Allow camera to adjust exposure
                for _ in range(3):
                    cap.read()
                    time.sleep(0.1)
                
                # Capture the actual frame
                ret, frame = cap.read()
                cap.release()
                
                if not ret:
                    self.logger.error(f"Failed to capture frame from camera (attempt {attempt+1}/{retries})")
                    time.sleep(delay)
                    continue
                
                # Recognize faces
                faces = self.recognize_faces(frame)
                
                # Return results
                return {
                    'faces_found': len(faces),
                    'persons': faces,
                    'timestamp': datetime.datetime.now().isoformat()
                }
                
            except Exception as e:
                self.logger.error(f"Error in face recognition (attempt {attempt+1}/{retries}): {e}")
                time.sleep(delay)
        
        self.logger.error(f"Face recognition failed after {retries} attempts")
        return {
            'faces_found': 0,
            'persons': [],
            'error': f"Face recognition failed after {retries} attempts"
        }
    
    def stop(self):
        """Stop facial recognition module"""
        self.logger.info("Facial recognition module stopped")


