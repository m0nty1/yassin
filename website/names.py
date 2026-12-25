"""Yassin's real name, written once here. build.py and kit/make_kit.py read it.
YASSIN stays the main name everywhere. The real name is the second name: an "aka" line on the home page,
one line on the Story page, one on the Press page and a row in the press kit. Empty = shown nowhere."""
import os
REAL_EN = os.environ.get('YASSIN_REAL_EN', '')   # Latin spelling
REAL_AR = os.environ.get('YASSIN_REAL_AR', '')   # Arabic spelling
