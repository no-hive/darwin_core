import contextlib
import io
import json
import runpy
import unittest
from pathlib import Path

summarize = runpy.run_path(str(Path(__file__).with_name("coverage-badge.py")))["summarize"]


class CoverageTest(unittest.TestCase):
    def setUp(self):
        self.reports = {name: {"covered": 1, "total": 1}
                        for name in ("contracts", "app", "web", "tools", "studio", "sdk", "subgraph")}

    def test_weights_each_line_once(self):
        self.reports["web"] = {"covered": 0, "total": 94}
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(json.loads(summarize(self.reports))["message"], "6.00%")

    def test_requires_complete_valid_reports(self):
        for covered, total in [(0, 0), (4, 3), (-1, 2), (True, 2)]:
            self.reports["sdk"] = {"covered": covered, "total": total}
            with self.assertRaises(SystemExit):
                summarize(self.reports)
        del self.reports["sdk"]
        with self.assertRaises(SystemExit):
            summarize(self.reports)


if __name__ == "__main__":
    unittest.main()
