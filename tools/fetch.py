"""Download finished ElevenLabs generations. Usage: fetch.py status1.txt [status2.txt ...]
Reads the saved status JSON, maps generation id -> file via tools/names.json."""
import json, sys, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
names = json.loads((root / "tools/names.json").read_text())
for f in sys.argv[1:]:
    d = json.loads(pathlib.Path(f).read_text())
    for l in d.get("generation_links", []):
        n = names.get(l["generation_id"])
        if not n:
            print("unmapped", l["generation_id"]); continue
        out = root / "raw" / n
        out.parent.mkdir(parents=True, exist_ok=True)
        r = subprocess.run(["curl", "-sSf", "-o", str(out), l["download_url"]], capture_output=True, text=True)
        print(n, out.stat().st_size if r.returncode == 0 else r.stderr)
    print("all_completed", d.get("all_completed"), "failures", d.get("has_failures"))
