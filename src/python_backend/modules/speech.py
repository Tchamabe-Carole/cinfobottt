#!/usr/bin/env python3

import logging
import threading
import queue
import time
import os
import subprocess
import sys
import sounddevice as sd

try:
    import pyttsx3
    TTS_AVAILABLE = True
except ImportError:
    TTS_AVAILABLE = False

try:
    import speech_recognition as sr
    SR_AVAILABLE = True
except ImportError:
    SR_AVAILABLE = False

def get_headset_device_index():
    # Try to get from env or config
    idx = os.getenv('HEADSET_DEVICE_INDEX')
    if idx is not None:
        return int(idx)
    # Try to auto-detect headset
    devices = sd.query_devices()
    for i, d in enumerate(devices):
        if 'headset' in d['name'].lower() or 'usb audio' in d['name'].lower():
            return i
    return None

class SpeechModule:
    """Speech recognition and text-to-speech module"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.enabled = self.config.get('speech.enabled', True)
        
        # Text-to-Speech
        self.tts_engine = None
        self.speech_queue = queue.Queue()
        self.tts_thread = None
        self.tts_running = False
        
        # Speech Recognition
        self.recognizer = None
        self.microphone = None
        self.audio_device_index = self.config.get('speech.microphone_device_index', None)
        self.energy_threshold = self.config.get('speech.energy_threshold', 300)
        self.dynamic_energy_threshold = self.config.get('speech.dynamic_energy_threshold', True)
        
        if not TTS_AVAILABLE:
            self.logger.warning("pyttsx3 library not available - TTS disabled")
            # Try to install pyttsx3 if not available
            self._try_install_package("pyttsx3")
        
        if not SR_AVAILABLE:
            self.logger.warning("speech_recognition library not available - SR disabled")
            # Try to install speech_recognition if not available
            self._try_install_package("SpeechRecognition")
        
        # Check audio devices
        self._check_audio_devices()
        
        if self.enabled:
            self.initialize_tts()
            self.initialize_sr()
    
    def initialize_tts(self):
        """Initialize text-to-speech engine and force output to headset if possible"""
        if not TTS_AVAILABLE:
            return False
            
        try:
            self.tts_engine = pyttsx3.init()
            
            # Configure voice settings
            rate = self.config.get('speech.voice_rate', 150)
            volume = self.config.get('speech.voice_volume', 0.9)  # Increased volume for better audibility
            
            self.tts_engine.setProperty('rate', rate)
            self.tts_engine.setProperty('volume', volume)
            
            # Try to set female voice - prioritize finding a female voice
            voices = self.tts_engine.getProperty('voices')
            female_voice_found = False
            
            # First pass: look specifically for female voices
            for voice in voices:
                if 'female' in voice.name.lower() or 'woman' in voice.name.lower():
                    self.tts_engine.setProperty('voice', voice.id)
                    self.logger.info(f"Female voice selected: {voice.name}")
                    female_voice_found = True
                    break
            
            # If no female voice found, try to find one by ID pattern (varies by system)
            if not female_voice_found and len(voices) > 1:
                # On many systems, the second voice is female
                self.tts_engine.setProperty('voice', voices[1].id)
                self.logger.info(f"Alternative voice selected: {voices[1].name}")
            
            # Try to set output device to headset using aplay if on Linux
            if sys.platform.startswith('linux'):
                headset_idx = get_headset_device_index()
                if headset_idx is not None:
                    # Use aplay or pactl to set default sink if needed
                    self.logger.info(f"(Linux) Headset index for TTS: {headset_idx}")
                    # Optionally, you can set ALSA or PulseAudio default here
            
            self.logger.info("Text-to-speech initialized successfully")
            return True
            
        except Exception as e:
            self.logger.error(f"Error initializing TTS: {e}")
            return False
    
    def _try_install_package(self, package_name):
        """Try to install a Python package if not available"""
        try:
            self.logger.info(f"Attempting to install {package_name}...")
            subprocess.check_call([sys.executable, "-m", "pip", "install", package_name])
            self.logger.info(f"Successfully installed {package_name}")
            return True
        except Exception as e:
            self.logger.error(f"Failed to install {package_name}: {e}")
            return False
    
    def _check_audio_devices(self):
        """Check available audio devices for speech recognition and log them"""
        if not SR_AVAILABLE:
            return
        try:
            # List available microphones
            mics = sr.Microphone.list_microphone_names()
            self.logger.info(f"Available microphones: {mics}")
            
            # Log sounddevice devices too
            try:
                import sounddevice as sd
                devices = sd.query_devices()
                self.logger.info(f"SoundDevice devices: {[d['name'] for d in devices]}")
            except Exception as e:
                self.logger.warning(f"Could not list sounddevice devices: {e}")
            
            # Prefer headset if available
            headset_idx = get_headset_device_index()
            if headset_idx is not None:
                self.audio_device_index = headset_idx
                self.logger.info(f"Using headset device index: {headset_idx}")
            
            # Check if default audio device works
            try:
                with sr.Microphone(device_index=self.audio_device_index) as source:
                    self.logger.info(f"Microphone initialized: {source}")
            except Exception as e:
                self.logger.warning(f"Microphone failed: {e}")
                
                # Try to find a working microphone
                for i, mic_name in enumerate(mics):
                    try:
                        with sr.Microphone(device_index=i) as source:
                            self.logger.info(f"Found working microphone: {mic_name} (index {i})")
                            self.audio_device_index = i
                            break
                    except:
                        continue
        except Exception as e:
            self.logger.error(f"Error checking audio devices: {e}")
    
    def initialize_sr(self):
        """Initialize speech recognition"""
        if not SR_AVAILABLE:
            return False
            
        try:
            self.recognizer = sr.Recognizer()
            
            # Configure recognizer
            self.recognizer.energy_threshold = self.energy_threshold
            self.recognizer.dynamic_energy_threshold = self.dynamic_energy_threshold
            self.recognizer.pause_threshold = 0.8  # Shorter pause for more responsive recognition
            
            # Initialize microphone with specific device if configured
            if self.audio_device_index is not None:
                self.microphone = sr.Microphone(device_index=self.audio_device_index)
            else:
                self.microphone = sr.Microphone()
            
            # Adjust for ambient noise
            with self.microphone as source:
                self.logger.info("Adjusting for ambient noise...")
                self.recognizer.adjust_for_ambient_noise(source, duration=1)
            
            self.logger.info("Speech recognition initialized successfully")
            return True
            
        except Exception as e:
            self.logger.error(f"Error initializing speech recognition: {e}")
            return False
    
    def speak(self, text):
        """Add text to speech queue"""
        if not self.enabled or not TTS_AVAILABLE:
            self.logger.info(f"Speaking: {text}")
            return
            
        self.speech_queue.put(text)
        
        # Start TTS thread if not running
        if not self.tts_running:
            self.start_tts_thread()
    
    def start_tts_thread(self):
        """Start text-to-speech thread"""
        if self.tts_running:
            return
            
        self.tts_running = True
        self.tts_thread = threading.Thread(target=self._tts_worker)
        self.tts_thread.daemon = True
        self.tts_thread.start()
    
    def _tts_worker(self):
        """Text-to-speech worker thread"""
        while self.tts_running:
            try:
                text = self.speech_queue.get(timeout=1)
                if text and self.tts_engine:
                    self.logger.info(f"Speaking: {text}")
                    
                    # Stop any current speech before starting new one
                    try:
                        self.tts_engine.stop()
                    except:
                        pass
                    
                    # Say the text and ensure it completes
                    self.tts_engine.say(text)
                    self.tts_engine.runAndWait()
                    
                    # Small pause between utterances for natural speech rhythm
                    time.sleep(0.3)
                    
                self.speech_queue.task_done()
            except queue.Empty:
                continue
            except Exception as e:
                self.logger.error(f"Error in TTS worker: {e}")
                # Try to recover from errors
                try:
                    # Reinitialize TTS engine if there was an error
                    if self.tts_engine:
                        self.tts_engine.stop()
                    self.initialize_tts()
                except:
                    pass
    
    def listen(self, timeout=5, phrase_time_limit=None):
        """Listen for speech input with improved error handling
        
        Args:
            timeout: Maximum time to wait for speech to start
            phrase_time_limit: Maximum time to allow for a phrase (None for no limit)
        """
        if not self.enabled or not SR_AVAILABLE:
            return None
            
        try:
            # Prepare recognizer
            with self.microphone as source:
                self.logger.info("Adjusting for ambient noise...")
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                
                self.logger.info("Listening for speech...")
                audio = self.recognizer.listen(
                    source, 
                    timeout=timeout,
                    phrase_time_limit=phrase_time_limit
                )
            
            # Try multiple recognition services in order of preference
            text = None
            
            # First try Google (most reliable)
            try:
                text = self.recognizer.recognize_google(audio)
                self.logger.info(f"Google recognized: {text}")
            except:
                pass
                
            # If Google fails, try Sphinx (offline)
            if text is None:
                try:
                    text = self.recognizer.recognize_sphinx(audio)
                    self.logger.info(f"Sphinx recognized: {text}")
                except:
                    pass
            
            # If both fail, try Whisper (if available)
            if text is None:
                try:
                    text = self.recognizer.recognize_whisper(audio)
                    self.logger.info(f"Whisper recognized: {text}")
                except:
                    pass
            
            if text:
                return text
            else:
                self.logger.debug("Could not understand audio with any recognition service")
                return None
            
        except sr.WaitTimeoutError:
            self.logger.debug("Speech recognition timeout")
            return None
        except sr.UnknownValueError:
            self.logger.debug("Could not understand audio")
            return None
        except Exception as e:
            self.logger.error(f"Error in speech recognition: {e}")
            # Try to reinitialize if there was an error
            try:
                self.initialize_sr()
            except:
                pass
            return None
    
    def stop(self):
        """Stop speech module"""
        self.tts_running = False
        if self.tts_thread and self.tts_thread.is_alive():
            self.tts_thread.join(timeout=2)
        
        if self.tts_engine:
            try:
                self.tts_engine.stop()
            except:
                pass
        
        self.logger.info("Speech module stopped")
    
    def continuous_listen(self, callback, stop_event=None, max_phrases=None):
        """Continuously listen for speech and call the callback function with recognized text
        
        Args:
            callback: Function to call with recognized text
            stop_event: Threading event to signal when to stop listening
            max_phrases: Maximum number of phrases to recognize (None for unlimited)
        """
        if not self.enabled or not SR_AVAILABLE:
            return
            
        if stop_event is None:
            stop_event = threading.Event()
            
        phrase_count = 0
        
        def listen_thread():
            nonlocal phrase_count
            
            while not stop_event.is_set() and (max_phrases is None or phrase_count < max_phrases):
                try:
                    text = self.listen(timeout=5, phrase_time_limit=10)
                    if text:
                        phrase_count += 1
                        callback(text)
                except Exception as e:
                    self.logger.error(f"Error in continuous listening: {e}")
                    time.sleep(1)  # Prevent rapid retries on error
        
        thread = threading.Thread(target=listen_thread)
        thread.daemon = True
        thread.start()
        
        return stop_event
    
    def get_status(self):
        """Get module status"""
        voices = []
        if self.tts_engine:
            try:
                voices = [voice.name for voice in self.tts_engine.getProperty('voices')]
            except:
                pass
                
        return {
            'enabled': self.enabled,
            'tts_available': TTS_AVAILABLE,
            'sr_available': SR_AVAILABLE,
            'tts_running': self.tts_running,
            'audio_device_index': self.audio_device_index,
            'energy_threshold': self.energy_threshold if self.recognizer else None,
            'available_voices': voices
        }
