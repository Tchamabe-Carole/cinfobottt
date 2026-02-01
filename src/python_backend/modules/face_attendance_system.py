from src.python_backend.modules.face_recognition_module import FaceManager
from src.python_backend.modules.attendance_manager import AttendanceManager
from src.python_backend.modules.camera_module import CameraModule

class FaceAttendanceSystem:
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.face_manager = FaceManager()
        self.attendance_manager = AttendanceManager()
        self.camera = CameraModule(config_manager)
        self.recognition_running = False
        self.current_face = None

    def start_recognition(self):
        self.recognition_running = True
        # Start camera/recognition logic here if needed

    def get_status(self):
        return {
            'camera_active': self.camera.is_active() if hasattr(self.camera, 'is_active') else False,
            'recognition_running': self.recognition_running,
            'known_faces': len(self.face_manager.get_face_database()),
            'current_face': self.current_face,
            'servo_status': {'enabled': False}  # Placeholder
        }
