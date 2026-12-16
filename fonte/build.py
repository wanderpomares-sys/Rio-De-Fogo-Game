# Monta o index.html juntando a página (shell.html), o motor Three.js r149 e o código do jogo (game.js).
# Uso: pip/npm não são necessários se você já tiver o three.min.js (r149) ao lado deste arquivo.
#   npm i three@0.149.0   (ou baixe build/three.min.js da versão 0.149)
import pathlib
aqui = pathlib.Path(__file__).parent
shell = (aqui / "shell.html").read_text(encoding="utf-8")
three = (aqui / "three.min.js").read_text(encoding="utf-8") if (aqui / "three.min.js").exists() else (aqui.parent / "node_modules/three/build/three.min.js").read_text(encoding="utf-8")
game = (aqui / "game.js").read_text(encoding="utf-8")
import base64, json, sys
# Padrão: index leve, assets servidos dos arquivos do repo (texturas/, sons/).
# Com --embutido: arquivo único offline com tudo em base64 (bem maior).
if "--embutido" in sys.argv:
    tex = {p.stem: "data:image/jpeg;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((aqui.parent / "texturas").glob("*.jpg"))}
    veg = {p.stem: "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((aqui.parent / "texturas/veg").glob("*.webp"))}
    snd = {p.stem: "data:audio/mpeg;base64," + base64.b64encode(p.read_bytes()).decode() for p in sorted((aqui.parent / "sons").glob("*.mp3"))}
else:
    # grama/rocha novas vão embutidas: são as texturas aprovadas e o conector
    # do GitHub não sobe JPG binário; embutir evita login/upload manual.
    tex = {p.stem: ("data:image/jpeg;base64," + base64.b64encode(p.read_bytes()).decode() if p.stem in ("grama", "rocha") else "texturas/" + p.name) for p in sorted((aqui.parent / "texturas").glob("*.jpg"))}
    veg = {p.stem: "texturas/veg/" + p.name for p in sorted((aqui.parent / "texturas/veg").glob("*.webp"))}
    snd = {p.stem: "sons/" + p.name for p in sorted((aqui.parent / "sons").glob("*.mp3"))}
html = shell.replace("<script>/*TEX*/</script>", "<script>window.TEX=" + json.dumps(tex) + ";window.VEG=" + json.dumps(veg) + ";window.SND=" + json.dumps(snd) + "</script>").replace("<script>/*THREE*/</script>", "<script>" + three + "</script>").replace("<script>/*GAME*/</script>", "<script>" + game + "</script>")
import time
bid = time.strftime("%y%m%d.%H%M", time.gmtime())
html = html.replace("__BUILD__", bid)
(aqui.parent / "index.html").write_text(html, encoding="utf-8")
(aqui.parent / "version.json").write_text(json.dumps({"v": bid}), encoding="utf-8")
print("index.html gerado:", len(html) // 1024, "KB")
