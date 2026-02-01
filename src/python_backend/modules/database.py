
#!/usr/bin/env python3

import sqlite3
import json
import os
import csv
from datetime import datetime
import threading

class DatabaseModule:
    def __init__(self, config):
        """Initialize database module"""
        self.config = config
        self.db_path = config.get('database_path', 'cinfobot.db')
        self.lock = threading.Lock()
        
        # Ensure database directory exists
        db_dir = os.path.dirname(self.db_path) if os.path.dirname(self.db_path) else '.'
        os.makedirs(db_dir, exist_ok=True)
        
        # Initialize database
        self._initialize_database()
        print("Database initialized successfully")
    
    def _initialize_database(self):
        """Create database tables if they don't exist"""
        with self.lock:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            # Create faces table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS faces (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    encoding TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Create attendance table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS attendance (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    face_id INTEGER,
                    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    confidence REAL DEFAULT 0.0,
                    FOREIGN KEY (face_id) REFERENCES faces (id)
                )
            ''')
            
            # Create users table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT,
                    phone TEXT,
                    role TEXT DEFAULT 'student',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            conn.commit()
            conn.close()
    
    def start(self):
        """Start database module"""
        return True
    
    def stop(self):
        """Stop database module"""
        pass
    
    def shutdown(self):
        """Shutdown database module"""
        pass
    
    def register_face(self, name, encoding):
        """Register a new face with encoding"""
        try:
            with self.lock:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                
                # Convert encoding to JSON string if it's a list/array
                if isinstance(encoding, (list, tuple)):
                    encoding_str = json.dumps(encoding)
                else:
                    encoding_str = str(encoding)
                
                cursor.execute('''
                    INSERT OR REPLACE INTO faces (name, encoding, updated_at)
                    VALUES (?, ?, CURRENT_TIMESTAMP)
                ''', (name, encoding_str))
                
                face_id = cursor.lastrowid
                conn.commit()
                conn.close()
                
                print(f"Face registered for {name} with ID {face_id}")
                return {'success': True, 'face_id': face_id}
                
        except Exception as e:
            print(f"Error registering face: {e}")
            return {'success': False, 'error': str(e)}
    
    def get_registered_faces(self):
        """Get all registered faces"""
        try:
            with self.lock:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                
                cursor.execute('SELECT id, name, encoding FROM faces')
                rows = cursor.fetchall()
                conn.close()
                
                faces = []
                for row in rows:
                    face_id, name, encoding_str = row
                    try:
                        # Parse encoding from JSON string
                        encoding = json.loads(encoding_str)
                    except:
                        encoding = encoding_str
                    
                    faces.append({
                        'id': face_id,
                        'name': name,
                        'encoding': encoding
                    })
                
                return faces
                
        except Exception as e:
            print(f"Error getting registered faces: {e}")
            return []
    
    def log_attendance(self, name, face_id=None, confidence=0.0):
        """Log attendance for a person"""
        try:
            with self.lock:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                
                cursor.execute('''
                    INSERT INTO attendance (name, face_id, confidence, timestamp)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                ''', (name, face_id, confidence))
                
                attendance_id = cursor.lastrowid
                conn.commit()
                conn.close()
                
                # Also log to CSV
                self._log_attendance_to_csv(name)
                
                print(f"Attendance logged for {name}")
                return {'success': True, 'attendance_id': attendance_id}
                
        except Exception as e:
            print(f"Error logging attendance: {e}")
            return {'success': False, 'error': str(e)}
    
    def _log_attendance_to_csv(self, name):
        """Log attendance to CSV file"""
        try:
            csv_file = 'attendance.csv'
            file_exists = os.path.exists(csv_file)
            
            with open(csv_file, 'a', newline='') as file:
                writer = csv.writer(file)
                
                # Write header if file is new
                if not file_exists:
                    writer.writerow(['Name', 'Timestamp', 'Date', 'Time'])
                
                now = datetime.now()
                writer.writerow([
                    name,
                    now.isoformat(),
                    now.strftime('%Y-%m-%d'),
                    now.strftime('%H:%M:%S')
                ])
                
        except Exception as e:
            print(f"Error writing to CSV: {e}")
    
    def get_attendance_records(self, limit=100):
        """Get recent attendance records"""
        try:
            with self.lock:
                conn = sqlite3.connect(self.db_path)
                cursor = conn.cursor()
                
                cursor.execute('''
                    SELECT name, timestamp, confidence
                    FROM attendance
                    ORDER BY timestamp DESC
                    LIMIT ?
                ''', (limit,))
                
                rows = cursor.fetchall()
                conn.close()
                
                records = []
                for row in rows:
                    name, timestamp, confidence = row
                    records.append({
                        'name': name,
                        'timestamp': timestamp,
                        'confidence': confidence
                    })
                
                return records
                
        except Exception as e:
            print(f"Error getting attendance records: {e}")
            return []
    
    def get_all_faces(self):
        """Get all registered faces - alias for get_registered_faces"""
        return self.get_registered_faces()
    
    def save_face(self, face_data):
        """Save face data - alternative method name"""
        name = face_data.get('name')
        encoding = face_data.get('encoding')
        
        if not name or not encoding:
            return None
        
        result = self.register_face(name, encoding)
        return result.get('face_id') if result.get('success') else None
