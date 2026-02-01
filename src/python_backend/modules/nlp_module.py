
#!/usr/bin/env python3

import logging
import re

class NLPModule:
    """Natural Language Processing module for command interpretation"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        
        # Common location keywords
        self.location_keywords = {
            'bathroom': ['bathroom', 'restroom', 'toilet', 'wc'],
            'exit': ['exit', 'way out', 'leave', 'door'],
            'elevator': ['elevator', 'lift'],
            'stairs': ['stairs', 'staircase', 'steps'],
            'reception': ['reception', 'front desk', 'help desk'],
            'parking': ['parking', 'car park', 'garage'],
            'cafe': ['cafe', 'coffee', 'restaurant', 'food'],
            'shop': ['shop', 'store', 'shopping']
        }
        
        # Command patterns
        self.command_patterns = {
            'directions': r'(where|how|direct|find|locate|go)',
            'help': r'(help|assist|support)',
            'emergency': r'(emergency|urgent|help)'
        }
        
        self.logger.info("NLP module initialized")
    
    def process_command(self, text):
        """Process natural language command"""
        if not text:
            return None
            
        text = text.lower().strip()
        self.logger.info(f"Processing command: {text}")
        
        # Check for emergency
        if re.search(self.command_patterns['emergency'], text):
            return {'type': 'emergency', 'urgency': 'high'}
        
        # Check for help request
        if re.search(self.command_patterns['help'], text):
            return {'type': 'help', 'response': 'How can I assist you today?'}
        
        # Check for directions
        if re.search(self.command_patterns['directions'], text):
            location = self.extract_location(text)
            if location:
                return {
                    'type': 'directions',
                    'destination': location,
                    'response': f'Here are directions to the {location}'
                }
        
        # Default response
        return {
            'type': 'unknown',
            'response': 'I am here to help with directions and information. What would you like to know?'
        }
    
    def extract_location(self, text):
        """Extract location from text"""
        for location, keywords in self.location_keywords.items():
            for keyword in keywords:
                if keyword in text:
                    return location
        return None
    
    def get_suggestions(self, partial_text):
        """Get command suggestions based on partial input"""
        suggestions = []
        
        if partial_text:
            partial = partial_text.lower()
            for location, keywords in self.location_keywords.items():
                for keyword in keywords:
                    if keyword.startswith(partial):
                        suggestions.append(f"Where is the {location}?")
        
        return suggestions[:5]  # Return top 5 suggestions
    
    def get_status(self):
        """Get NLP module status"""
        return {
            'available_locations': list(self.location_keywords.keys()),
            'command_types': list(self.command_patterns.keys())
        }
