import json
import os
import unittest
from unittest.mock import Mock, patch

from api import assess_incident, create_chat_response


class SafetyGuidanceTests(unittest.TestCase):
    def test_keyword_inside_unrelated_word_does_not_escalate(self):
        result = assess_incident("Other", "Firewall settings need to be updated.")
        self.assertEqual(result["danger_level"], "Low")

    def test_negated_hazard_does_not_escalate(self):
        result = assess_incident("Other", "No fire or injury was reported.")
        self.assertEqual(result["danger_level"], "Low")

    def test_other_active_hazard_still_escalates(self):
        result = assess_incident("Other", "No fire, but smoke is spreading.")
        self.assertEqual(result["danger_level"], "High")

    def test_chat_does_not_mistake_this_for_a_greeting(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            reply = create_chat_response("This report needs attention.")
        self.assertNotIn("Namaste", reply)

    def test_chat_returns_specific_flood_guidance(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            reply = create_chat_response("There is floodwater near my home.")
        self.assertIn("higher ground", reply)

    def test_gemini_cannot_downgrade_an_obvious_critical_incident(self):
        response = Mock()
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        response.read.return_value = json.dumps({
            "candidates": [{
                "content": {
                    "parts": [{
                        "text": json.dumps({
                            "danger_level": "Low",
                            "solution": "Stay alert.",
                        })
                    }]
                }
            }]
        }).encode()
        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
            with patch("api.urllib.request.urlopen", return_value=response):
                result = assess_incident("Other", "A person is unconscious.")
        self.assertEqual(result["danger_level"], "Critical")
        self.assertIn("Police at 100", result["solution"])


if __name__ == "__main__":
    unittest.main()
