
#!/usr/bin/env python3

import os
import time
import threading
import requests
import json
from datetime import datetime

class EnhancedHologramModule:
    def __init__(self, config):
        """Initialize enhanced hologram module for LIBODD 42cm WiFi 3D fan"""
        self.config = config
        self.running = False
        self.thread = None
        self.current_display = None
        
        # Hologram fan settings
        self.fan_ip = config.get('hologram_fan_ip', '192.168.1.100')  # Configure in config
        self.fan_port = config.get('hologram_fan_port', 80)
        self.brightness = 100  # 0-100%
        self.rotation_speed = 30  # RPM
        self.current_mode = "idle"
        
        # Content paths for different locations
        self.content_library = {
            'reception_map': {
                'file': '3d_reception.mp4',
                'duration': 10,
                'description': 'Reception area 3D map'
            },
            'auditorium_map': {
                'file': '3d_auditorium.mp4', 
                'duration': 15,
                'description': 'Auditorium location and seating'
            },
            'library_map': {
                'file': '3d_library.mp4',
                'duration': 12,
                'description': 'Library floor plan and sections'
            },
            'cafeteria_map': {
                'file': '3d_cafeteria.mp4',
                'duration': 8,
                'description': 'Cafeteria location and menu'
            },
            'exit_map': {
                'file': '3d_exit.mp4',
                'duration': 6,
                'description': 'Exit routes and emergency paths'
            },
            'emergency': {
                'file': '3d_emergency.mp4',
                'duration': 20,
                'description': 'Emergency procedures and contacts'
            },
            'welcome': {
                'file': '3d_welcome.mp4',
                'duration': 5,
                'description': 'Welcome animation'
            }
        }
        
        # Advertisement content for idle mode
        self.advertisements = []
        self.ad_index = 0
        self.idle_timer = None
        self.idle_delay = 8  # seconds before showing ads
        
        # Create content directory
        self.content_path = os.path.join(os.path.dirname(__file__), '..', 'data', 'hologram_content')
        os.makedirs(self.content_path, exist_ok=True)
        
        print(f"Enhanced hologram module initialized for fan at {self.fan_ip}:{self.fan_port}")
    
    def start(self):
        """Start the hologram control thread"""
        if self.running:
            return
            
        self.running = True
        self.thread = threading.Thread(target=self._hologram_thread, daemon=True)
        self.thread.start()
        print("Enhanced hologram control started")
    
    def stop(self):
        """Stop the hologram control thread"""
        self.running = False
        self.clear_display()
        if self.thread:
            self.thread.join(timeout=1.0)
        print("Enhanced hologram control stopped")
    
    def _hologram_thread(self):
        """Background thread for hologram control"""
        while self.running:
            try:
                # Monitor system state and handle automatic content switching
                if self.current_mode == "idle" and self.advertisements:
                    self._cycle_advertisements()
                
                time.sleep(1.0)  # Check every second
                
            except Exception as e:
                print(f"Hologram thread error: {e}")
                time.sleep(5.0)
    
    def display_location(self, location_id):
        """Display 3D content for a specific location"""
        if location_id not in self.content_library:
            print(f"Unknown location: {location_id}")
            return False
        
        try:
            content = self.content_library[location_id]
            
            # Cancel idle mode
            if self.idle_timer:
                self.idle_timer.cancel()
                self.idle_timer = None
            
            self.current_mode = "location"
            self.current_display = location_id
            
            # Send command to hologram fan
            success = self._send_hologram_command({
                'action': 'play',
                'file': content['file'],
                'brightness': self.brightness,
                'duration': content['duration'],
                'loop': True
            })
            
            if success:
                print(f"Displaying {content['description']} on hologram")
                
                # Auto-clear after duration (extended for user interaction)
                threading.Timer(content['duration'] + 10, self._auto_clear_location).start()
                
            return success
            
        except Exception as e:
            print(f"Error displaying location {location_id}: {e}")
            return False
    
    def display_emergency(self):
        """Display emergency content immediately"""
        try:
            # Cancel any current display
            self.clear_display()
            
            self.current_mode = "emergency"
            self.current_display = "emergency"
            
            # Emergency content has highest priority
            success = self._send_hologram_command({
                'action': 'play',
                'file': self.content_library['emergency']['file'],
                'brightness': 100,  # Full brightness for emergency
                'duration': 20,
                'loop': True,
                'priority': 'high'
            })
            
            if success:
                print("Emergency hologram activated")
            
            return success
            
        except Exception as e:
            print(f"Error displaying emergency content: {e}")
            return False
    
    def clear_display(self):
        """Clear current hologram display"""
        try:
            success = self._send_hologram_command({
                'action': 'stop',
                'fade_out': True
            })
            
            self.current_display = None
            self.current_mode = "idle"
            
            # Start idle timer for advertisements
            self._start_idle_timer()
            
            print("Hologram display cleared")
            return success
            
        except Exception as e:
            print(f"Error clearing hologram: {e}")
            return False
    
    def _send_hologram_command(self, command_data):
        """Send command to LIBODD hologram fan via WiFi"""
        try:
            # LIBODD fan API endpoint (adjust based on actual API)
            url = f"http://{self.fan_ip}:{self.fan_port}/api/control"
            
            headers = {
                'Content-Type': 'application/json',
                'User-Agent': 'CinfoBot/1.0'
            }
            
            response = requests.post(url, 
                                   json=command_data, 
                                   headers=headers, 
                                   timeout=5)
            
            if response.status_code == 200:
                print(f"Hologram command sent successfully: {command_data['action']}")
                return True
            else:
                print(f"Hologram API error: {response.status_code}")
                return False
                
        except requests.exceptions.ConnectionError:
            print("Cannot connect to hologram fan - check network connection")
            return False
        except requests.exceptions.Timeout:
            print("Hologram fan connection timeout")
            return False
        except Exception as e:
            print(f"Error sending hologram command: {e}")
            return False
    
    def _start_idle_timer(self):
        """Start timer for idle advertisement display"""
        if self.idle_timer:
            self.idle_timer.cancel()
        
        self.idle_timer = threading.Timer(self.idle_delay, self._enter_idle_mode)
        self.idle_timer.start()
    
    def _enter_idle_mode(self):
        """Enter idle mode and start advertisements"""
        if self.current_mode == "idle":
            print("Entering advertisement mode")
            self._cycle_advertisements()
    
    def _cycle_advertisements(self):
        """Cycle through advertisements in idle mode"""
        if not self.advertisements or self.current_mode != "idle":
            return
        
        try:
            ad = self.advertisements[self.ad_index]
            
            # Display advertisement
            success = self._send_hologram_command({
                'action': 'play',
                'file': ad.get('hologram_file', '3d_default_ad.mp4'),
                'brightness': self.brightness,
                'duration': ad.get('duration', 10)
            })
            
            if success:
                print(f"Displaying advertisement: {ad.get('title', 'Unknown')}")
            
            # Move to next advertisement
            self.ad_index = (self.ad_index + 1) % len(self.advertisements)
            
            # Schedule next advertisement
            next_delay = ad.get('duration', 10) + 2  # 2 second gap
            threading.Timer(next_delay, self._cycle_advertisements).start()
            
        except Exception as e:
            print(f"Error cycling advertisements: {e}")
    
    def set_advertisements(self, ad_list):
        """Set advertisements for idle display"""
        self.advertisements = ad_list
        self.ad_index = 0
        print(f"Loaded {len(ad_list)} advertisements for hologram display")
    
    def add_advertisement(self, ad_data):
        """Add new advertisement"""
        self.advertisements.append(ad_data)
        print(f"Added advertisement: {ad_data.get('title', 'Unknown')}")
    
    def _auto_clear_location(self):
        """Auto-clear location display after timeout"""
        if self.current_mode == "location":
            self.clear_display()
    
    def set_brightness(self, brightness):
        """Set hologram brightness (0-100%)"""
        self.brightness = max(0, min(100, brightness))
        
        # Apply immediately if something is displaying
        if self.current_display:
            self._send_hologram_command({
                'action': 'set_brightness',
                'brightness': self.brightness
            })
        
        print(f"Hologram brightness set to {self.brightness}%")
    
    def test_connection(self):
        """Test connection to hologram fan"""
        try:
            response = requests.get(f"http://{self.fan_ip}:{self.fan_port}/api/status", timeout=3)
            if response.status_code == 200:
                print("Hologram fan connection successful")
                return True
            else:
                print(f"Hologram fan responded with status: {response.status_code}")
                return False
        except Exception as e:
            print(f"Hologram fan connection test failed: {e}")
            return False
    
    def get_status(self):
        """Get current hologram status"""
        return {
            'active': self.current_display is not None,
            'mode': self.current_mode,
            'display': self.current_display,
            'brightness': self.brightness,
            'advertisements_loaded': len(self.advertisements),
            'fan_connected': self.test_connection()
        }
    
    def upload_content(self, content_file, content_id):
        """Upload new 3D content to the fan"""
        try:
            # This would upload content to the fan's storage
            # Implementation depends on LIBODD fan API
            print(f"Uploading content {content_id}: {content_file}")
            return True
        except Exception as e:
            print(f"Error uploading content: {e}")
            return False
    
    def shutdown(self):
        """Clean shutdown"""
        self.clear_display()
        self.stop()
