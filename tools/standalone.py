"""Package the static game for double-click play. Three.js still loads from its pinned CDN."""
import base64
import json
import re
from argparse import ArgumentParser
from pathlib import Path

project = Path(__file__).resolve().parents[1]
assets = project / "dist"
parser = ArgumentParser(description=__doc__)
parser.add_argument("--output", type=Path, default=project.parent / "王冠纪年.html",
                    help="Path for the single-file game (default: ../王冠纪年.html relative to the project).")
destination = parser.parse_args().output


def data_url(mime, text):
    encoded = base64.b64encode(text.encode("utf-8")).decode("ascii")
    return f"data:{mime};base64,{encoded}"


imports = {}
for source in sorted(assets.glob("*.js")):
    code = source.read_text(encoding="utf-8")
    # Relative imports have no filesystem base when a module is embedded as a data URL.
    code = re.sub(r"(['\"])\./([a-z-]+\.js)\1", r"'@crown/\2'", code)
    code = re.sub(r"new URL\(['\"]\./([a-z-]+\.css)['\"], import\.meta\.url\)\.href",
                  lambda match: json.dumps(data_url("text/css", (assets / match[1]).read_text(encoding="utf-8"))), code)
    imports["@crown/" + source.name] = data_url("text/javascript", code)

html = (assets / "index.html").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" href="\./([a-z-]+\.css)">',
              lambda match: '<style>' + (assets / match[1]).read_text(encoding="utf-8") + '</style>', html)
html = html.replace('<script type="module" src="./entrance.js"></script>', '<script type="importmap">' +
                    json.dumps({"imports": imports}, separators=(",", ":")) + '</script>\n<script type="module">import "@crown/entrance.js";</script>')
destination.write_bytes(html.encode("utf-8"))
print(destination)
