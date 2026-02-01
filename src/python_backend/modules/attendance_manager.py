import sqlite3
from datetime import date, datetime
from .supabase_client import upsert_attendance

class AttendanceManager:
    def __init__(self, db_path='data/face_database.db'):
        self.db_path = db_path

    def get_daily_attendance(self, target_date=None):
        if not target_date:
            target_date = date.today().isoformat()
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        c.execute("SELECT * FROM attendance WHERE date=?", (target_date,))
        records = c.fetchall()
        conn.close()
        return records

    def get_staff_attendance(self, target_date=None):
        if not target_date:
            target_date = date.today().isoformat()
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        c.execute("SELECT * FROM attendance WHERE date=? AND person_type='staff'", (target_date,))
        records = c.fetchall()
        conn.close()
        return records

    def get_visitor_attendance(self, target_date=None):
        if not target_date:
            target_date = date.today().isoformat()
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        c.execute("SELECT * FROM attendance WHERE date=? AND person_type='visitor'", (target_date,))
        records = c.fetchall()
        conn.close()
        return records

    def get_attendance_records(self, days=30):
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        c.execute("SELECT * FROM attendance ORDER BY date DESC LIMIT ?", (days * 10,))
        records = c.fetchall()
        conn.close()
        return records

    def mark_attendance(self, name, person_type='visitor'):
        today = date.today().isoformat()
        now = datetime.now().strftime("%H:%M:%S")
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        c.execute("SELECT id FROM attendance WHERE user_name = ? AND date = ?", (name, today))
        if c.fetchone():
            conn.close()
            return False
        c.execute("""INSERT INTO attendance (user_name, person_type, date, time) VALUES (?, ?, ?, ?)""", (name, person_type, today, now))
        conn.commit()
        conn.close()
        # Sync to Supabase
        upsert_attendance({
            'name': name,
            'person_type': person_type,
            'date': today,
            'time': now,
            'month': int(today.split('-')[1]),
            'year': int(today.split('-')[0])
        })
        return True

    def get_monthly_attendance(self, month, year, person_type=None):
        conn = sqlite3.connect(self.db_path)
        c = conn.cursor()
        if person_type:
            c.execute("SELECT * FROM attendance WHERE strftime('%m', date)=? AND strftime('%Y', date)=? AND person_type=?", (f"{int(month):02d}", str(year), person_type))
        else:
            c.execute("SELECT * FROM attendance WHERE strftime('%m', date)=? AND strftime('%Y', date)=?", (f"{int(month):02d}", str(year)))
        records = c.fetchall()
        conn.close()
        return records
