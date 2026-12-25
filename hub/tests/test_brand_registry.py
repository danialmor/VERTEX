import os, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from brand_registry import RegistryError, validate_registry


PLAN = {"projects": [
    {"id": "01", "slug": "project-control", "group": "internal", "name": "Project Control",
     "description": "Control", "color": "#FC4447", "highlight": "#FC6264", "site": "../msp-bi/"},
    {"id": "02", "slug": "executive-desk", "group": "internal", "name": "AIDE",
     "description": "Desk", "color": "#EF5E01", "highlight": "#F2782A", "site": "../aide/"},
]}


class BrandRegistryValidationTests(unittest.TestCase):
    def setUp(self):
        self.payload = {"projects": [dict(x) for x in PLAN["projects"]]}

    def test_accepts_display_edits_and_preserves_identity(self):
        self.payload["projects"][0]["name"] = "Project Controls"
        result = validate_registry(PLAN, self.payload)
        self.assertEqual(result["projects"][0]["id"], "01")
        self.assertEqual(result["projects"][0]["slug"], "project-control")
        self.assertEqual(result["projects"][0]["name"], "Project Controls")

    def test_rejects_reassignment(self):
        self.payload["projects"][0]["id"] = "02"
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)

    def test_rejects_duplicate_or_unknown_ids(self):
        self.payload["projects"][1]["id"] = "01"
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)
        self.payload["projects"][1]["id"] = "03"
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)

    def test_rejects_destination_changes(self):
        self.payload["projects"][0]["site"] = "https://example.invalid/"
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)

    def test_rejects_untrusted_colors(self):
        self.payload["projects"][0]["color"] = "red; background:url(https://example.invalid)"
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)

    def test_rejects_missing_project(self):
        self.payload["projects"].pop()
        with self.assertRaises(RegistryError):
            validate_registry(PLAN, self.payload)


if __name__ == "__main__":
    unittest.main()
