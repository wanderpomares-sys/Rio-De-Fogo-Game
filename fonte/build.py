# Monta o index.html juntando a página (shell.html), o motor Three.js r149 e o código do jogo (game.js).
# Uso: pip/npm não são necessários se você já tiver o three.min.js (r149) ao lado deste arquivo.
#   npm i three@0.149.0   (ou baixe build/three.min.js da versão 0.149)
import pathlib
aqui = pathlib.Path(__file__).parent
shell = (aqui / "shell.html").read_text(encoding="utf-8")
three = (aqui / "three.min.js").read_text(encoding="utf-8") if (aqui / "three.min.js").exists() else (aqui.parent / "node_modules/three/build/three.min.js").read_text(encoding="utf-8")
game = (aqui / "game.js").read_text(encoding="utf-8")
html = shell.replace("<script>/*THREE*/</script>", "<script>" + three + "</script>").replace("<script>/*GAME*/</script>", "<script>" + game + "</script>")
(aqui.parent / "index.html").write_text(html, encoding="utf-8")
print("index.html gerado:", len(html) // 1024, "KB")
