import json
from pathlib import Path

from quizml.m0 import PROGRAMS, shares

ROOT = Path(__file__).resolve().parents[2]
MODEL = json.loads((ROOT / "models" / "share-m0-0.1.0.json").read_text())
FIXTURES = json.loads((ROOT / "ml" / "fixtures" / "m0-parity.json").read_text())


def test_fixture_covers_enough_profiles():
    assert FIXTURES["modelVersion"] == MODEL["version"]
    assert len(FIXTURES["cases"]) >= 1000


def test_python_matches_typescript_within_1e9():
    worst = 0.0
    for case in FIXTURES["cases"]:
        py = shares(case["features"], MODEL)
        for p in PROGRAMS:
            worst = max(worst, abs(py[p] - case["shares"][p]))
    assert worst < 1e-9, worst
