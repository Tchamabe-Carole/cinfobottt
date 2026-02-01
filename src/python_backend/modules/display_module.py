#!/usr/bin/env python3

import logging
import subprocess
import time

class DisplayModule:
    """Display management module for screen control"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        
        self.screen_timeout = self.config.get('display.screen_timeout', 30)
        self.brightness = self.config.get('display.brightness', 100)
        self.is_active = True
        
        self.logger.info("Display module initialized")
    
    def activate_screen(self):
        """Activate/wake up the screen"""
        try:
            # Try multiple methods to wake screen
            commands = [
                ['xset', 'dpms', 'force', 'on'],
                ['xset', 's', 'reset'],
                ['xset', 's', 'activate']
            ]
            for cmd in commands:
                try:
                    subprocess.run(cmd, check=False, capture_output=True)
                except:
                    continue
            # Simulate a mouse move to wake the screen (works with most setups)
            try:
                subprocess.run(['xdotool', 'mousemove_relative', '--', '1', '0'], check=False, capture_output=True)
            except Exception as e:
                self.logger.error(f"Error simulating mouse movement: {e}")
            # Use uinput to simulate a real hardware mouse event
            try:
                import uinput
                import time as _time
                with uinput.Device([uinput.REL_X, uinput.REL_Y, uinput.BTN_LEFT]) as device:
                    device.emit(uinput.REL_X, 1)  # Move mouse right by 1
                    _time.sleep(0.1)
                    device.emit(uinput.REL_X, -1) # Move mouse left by 1
            except Exception as e:
                self.logger.error(f"Error simulating hardware mouse event with uinput: {e}")
            self.is_active = True
            self.logger.info("Screen activated")
        except Exception as e:
            self.logger.error(f"Error activating screen: {e}")
    
    def deactivate_screen(self):
        """Deactivate/turn off the screen"""
        try:
            # Try to turn off screen
            commands = [
                ['xset', 'dpms', 'force', 'off'],
                ['xset', 's', 'blank']
            ]
            
            for cmd in commands:
                try:
                    subprocess.run(cmd, check=False, capture_output=True)
                except:
                    continue
            
            self.is_active = False
            self.logger.info("Screen deactivated")
            
        except Exception as e:
            self.logger.error(f"Error deactivating screen: {e}")
    
    def set_brightness(self, level):
        """Set screen brightness (0-100)"""
        try:
            if 0 <= level <= 100:
                self.brightness = level
                # On Raspberry Pi, you might use different commands
                # This is a placeholder implementation
                self.logger.info(f"Brightness set to {level}%")
            else:
                self.logger.warning("Brightness must be between 0-100")
                
        except Exception as e:
            self.logger.error(f"Error setting brightness: {e}")
    
    def get_status(self):
        """Get display status"""
        return {
            'is_active': self.is_active,
            'brightness': self.brightness,
            'screen_timeout': self.screen_timeout
        }
