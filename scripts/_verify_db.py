"""Quick verification of local SQLite DB state."""
import sqlite3
from pathlib import Path

DB = Path(__file__).resolve().parents[1] / "data" / "local.db"
conn = sqlite3.connect(str(DB))
cur = conn.cursor()

print("Tables:", [r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()])
print("households:", cur.execute("SELECT COUNT(*) FROM households").fetchone()[0])
print("settings:", cur.execute("SELECT COUNT(*) FROM settings").fetchone()[0])
print("appliances:", cur.execute("SELECT COUNT(*) FROM appliances").fetchone()[0])
print("readings:", cur.execute("SELECT COUNT(*) FROM energy_readings").fetchone()[0])
print("earliest:", cur.execute("SELECT MIN(ts) FROM energy_readings").fetchone()[0])
print("latest:", cur.execute("SELECT MAX(ts) FROM energy_readings").fetchone()[0])
print("h1 last 3:", list(cur.execute("SELECT ts, kwh, temperature_c FROM energy_readings WHERE household_id='11111111-1111-1111-1111-111111111111' ORDER BY ts DESC LIMIT 3").fetchall()))
conn.close()
