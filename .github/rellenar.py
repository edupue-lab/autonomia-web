"""Pone el titular en las paginas al construir (los valores, solo de los secretos; nunca se imprimen)."""
import html
import os
import pathlib
import re
import sys

nif = re.sub(r"[\s.\-]", "", os.environ.get("TITULAR_NIF", "")).upper()
domicilio = " ".join(os.environ.get("TITULAR_DOMICILIO", "").split())
paginas = [f for f in sorted(pathlib.Path(".").rglob("*.html"))
           if ".git" not in f.parts and ".github" not in f.parts and b"@@TITULAR_" in f.read_bytes()]
if not paginas:
    print("Esta copia no lleva titular: nada que poner.")
    sys.exit(0)
if not nif or not domicilio:
    print("Faltan los secretos del titular: no se publica y se queda la version de antes.")
    sys.exit(1)
puestas = 0
for f in paginas:
    t = f.read_text(encoding="utf-8")
    t = t.replace("@@TITULAR_NIF@@", nif).replace("@@TITULAR_DOMICILIO@@", html.escape(domicilio, quote=False))
    f.write_text(t, encoding="utf-8")
    puestas += 1
quedan = sum(1 for f in pathlib.Path(".").rglob("*") if f.is_file() and ".git" not in f.parts
             and ".github" not in f.parts and b"@@TITULAR_" in f.read_bytes())
print(f"Titular puesto en {puestas} paginas; sin poner: {quedan}.")
sys.exit(1 if quedan or not puestas else 0)
