import os
from supabase import create_client, Client

SUPABASE_URL = os.getenv("SUPABASE_URL", "https://cqgtqmftvzthxxfvayyg.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxZ3RxbWZ0dnp0aHh4ZnZheXlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4MjI0MDgsImV4cCI6MjA2NDM5ODQwOH0.wae4W5hpCOW23PEuLOVYcf7m8xJd34Rw5ziZdx8uCVo")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

def upsert_face(face_data):
    """Insert or update a face record in Supabase."""
    return supabase.table("faces").upsert(face_data).execute()

def upsert_attendance(attendance_data):
    """Insert or update an attendance record in Supabase."""
    return supabase.table("attendance").upsert(attendance_data).execute()

def update_face_type(face_id, person_type):
    """Update the person_type for a face in Supabase."""
    return supabase.table("faces").update({"person_type": person_type}).eq("id", face_id).execute()

def get_monthly_attendance(month, year, person_type=None):
    """Fetch monthly attendance from Supabase, optionally filtered by person_type."""
    query = supabase.table("attendance").select("*").eq("month", month).eq("year", year)
    if person_type:
        query = query.eq("person_type", person_type)
    return query.execute()
