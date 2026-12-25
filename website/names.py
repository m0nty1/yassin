"""The person's own name, written once here. build.py and kit/make_kit.py read it.
YASSIN is the brand and artist name and stays the main name everywhere. Mahmoud is the same person's own name:
one small line on the home page, one on the Story page, one on the Press page and a row in the press kit.
The wording always says it is one person. Empty = shown nowhere."""
import os
REAL_EN = os.environ.get('YASSIN_REAL_EN', 'Mahmoud')   # Latin spelling
REAL_AR = os.environ.get('YASSIN_REAL_AR', 'محمود')   # Arabic spelling
