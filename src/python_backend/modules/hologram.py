
#!/usr/bin/env python3

import os
import time
import threading
import random

class HologramModule:
    def __init__(self, config):
        """Initialize the hologram module for controlling a holographic display"""
        self.config = config
        self.running = False
        self.thread = None
        self.current_display = None
        self.rotation_speed = 30  # degrees per second
        self.current_angle = 0
        
        # Default hologram settings
        self.brightness = 100  # 0-100%
        self.projection_mode = "3d"  # "3d" or "2d"
        
        # Path for hologram content
        self.content_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'holograms')
        os.makedirs(self.content_path, exist_ok=True)
        
        # Available holograms (would be actual file paths in a real implementation)
        self.available_holograms = {
            "building_map": "building_3d.holo",
            "welcome": "welcome.holo",
            "directions": "directions.holo",
            "emergency": "emergency.holo"
        }
    
    def start(self):
        """Start the hologram control thread"""
        if self.running:
            return
            
        self.running = True
        self.thread = threading.Thread(target=self._hologram_thread)
        self.thread.daemon = True
        self.thread.start()
    
    def stop(self):
        """Stop the hologram control thread"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=1.0)
    
    def _hologram_thread(self):
        """Background thread for controlling the hologram display"""
        update_interval = 0.05  # 50ms update interval
        
        while self.running:
            try:
                # Update rotation
                if self.current_display and self.projection_mode == "3d":
                    self.current_angle = (self.current_angle + self.rotation_speed * update_interval) % 360
                
                # In a real implementation, this would send commands to the hardware
                # For now, we just print status info occasionally
                if random.random() < 0.01:  # Reduce console spam
                    if self.current_display:
                        print(f"Hologram active: {self.current_display}, rotation: {int(self.current_angle)}°")
                
                time.sleep(update_interval)
                
            except Exception as e:
                print(f"Hologram thread error: {str(e)}")
                time.sleep(1.0)
    
    def display(self, hologram_id):
        """Display a specific hologram"""
        if hologram_id in self.available_holograms:
            hologram_file = self.available_holograms[hologram_id]
            self.current_display = hologram_id
            print(f"Displaying hologram: {hologram_id} ({hologram_file})")
            return True
        else:
            print(f"Unknown hologram ID: {hologram_id}")
            return False
    
    def clear(self):
        """Clear the current hologram display"""
        self.current_display = None
        print("Hologram display cleared")
        return True
    
    def set_rotation_speed(self, speed):
        """Set the rotation speed in degrees per second"""
        self.rotation_speed = max(0, min(180, speed))  # Limit to 0-180 degrees/sec
        print(f"Hologram rotation speed set to {self.rotation_speed}°/sec")
        return True
    
    def set_brightness(self, brightness):
        """Set the brightness level (0-100%)"""
        self.brightness = max(0, min(100, brightness))
        print(f"Hologram brightness set to {self.brightness}%")
        return True
    
    def set_projection_mode(self, mode):
        """Set the projection mode ('2d' or '3d')"""
        if mode in ("2d", "3d"):
            self.projection_mode = mode
            print(f"Hologram projection mode set to {mode}")
            return True
        else:
            print(f"Invalid projection mode: {mode}")
            return False
    
    def get_status(self):
        """Get the current status of the hologram display"""
        return {
            "active": self.current_display is not None,
            "display": self.current_display,
            "angle": int(self.current_angle),
            "brightness": self.brightness,
            "mode": self.projection_mode
        }
    
    def shutdown(self):
        """Clean shutdown of the hologram module"""
        self.clear()
        self.stop()
