"""Compatible launcher for Build an AI. Run from the extracted game folder."""
from pathlib import Path
from shutil import which
from subprocess import call
import sys

if __name__ == "__main__":
    npm = which("npm")
    if not npm:
        sys.exit("Can Node.js 24 va npm. Xem HUONG-DAN.txt.")
    try:
        sys.exit(call([npm, "run", "play"], cwd=Path(__file__).resolve().parent))
    except KeyboardInterrupt:
        pass
