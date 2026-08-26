"""Helper: run a python -c invocation with cwd forced to the real workspace."""
import os, sys, subprocess

ROOT = Path = __import__('pathlib').Path(__file__).resolve().parents[1]
# In a script context, use ROOT's parent + folder named with exact chars
home = os.path.expanduser('~/Downloads')
for d in os.listdir(home):
    if 'BidyutBuddhi' in d and d.startswith('বিদ্যুৎবু'):
        candidate = os.path.join(home, d)
        if os.path.isdir(os.path.join(candidate, 'apps')):
            os.chdir(candidate)
            break

print(f"cwd: {os.getcwd()}")
print(" ".join(sys.argv[1:]))
subprocess.run(sys.argv[1:], check=False)
