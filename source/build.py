"""Pack the local Three.js tree into the file-openable viewer."""
from pathlib import Path, PurePosixPath
import json
import posixpath
import re

ROOT = Path(__file__).resolve().parent
THREE_PACKAGE = ROOT / "node_modules" / "three"
MODULES = (
    "lib/three.core.js", "lib/three.module.js", "craft.js", "terrain.js", "groves.js",
    "spring-stage.js", "spring-architecture.js", "spring-flora.js", "spring-life.js",
    "market.js", "highlands.js", "west.js", "flight-reveal.js", "swallow.js", "swallow-flight.js",
    "lake-kite.js", "sky-life.js", "street-life.js", "expanse.js",
)
RELATIVE = re.compile(r"""(\bfrom\s+)(["'])(\.[^"'\n]+)\2""")

def label(name):
    return "three" if name == "lib/three.module.js" else "@expanse/" + name

def load(name):
    folder = str(PurePosixPath(name).parent)
    source = THREE_PACKAGE / "build" / PurePosixPath(name).name if name.startswith("lib/") else ROOT / name
    code = source.read_text(encoding="utf-8")
    code = RELATIVE.sub(lambda match: match[1] + repr(label(posixpath.normpath(posixpath.join(folder, match[3])))), code)
    return code + "\n//# sourceURL=" + name

def main():
    if not (THREE_PACKAGE / "LICENSE").is_file():
        raise SystemExit("Run npm ci in the source directory before building.")
    data = {label(name): load(name) for name in MODULES}
    sources = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    template = (ROOT / "viewer.html").read_text(encoding="utf-8")
    notice = (THREE_PACKAGE / "LICENSE").read_text(encoding="utf-8")
    template = template.replace("<html lang=\"zh-CN\">", "<!--\n" + notice + "\n-->\n<html lang=\"zh-CN\">", 1)
    html = template.replace("// INLINE_BUNDLE", "const offlineModules = " + sources + ";")
    (ROOT / "index.html").write_text(html, encoding="utf-8")

if __name__ == "__main__":
    main()
