"""Contrôle un APK fini avant de le livrer : numéro interne et icône réellement embarquée.

Usage : python3 scripts/verif-apk.py holmos.apk --aapt2 <chemin> --numero 1019 --sortie icone.png
Échoue si le numéro ou l'icône ne sont pas ceux attendus. Dépend de Pillow.
"""
import argparse
import io
import json
import re
import subprocess
import sys
import zipfile
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

RACINE = Path(__file__).resolve().parent.parent
TAILLE = 144
ECART_MAX = 6  # écart moyen par canal (0 à 255) : laisse passer la compression WebP, pas un autre dessin


def aapt2(outil, *args):
    return subprocess.run([outil, *args], check=True, capture_output=True, text=True, errors='replace').stdout


def fichier(table, nom):
    """Chemin, dans l'APK, de l'image la plus fine de la ressource mipmap/<nom>."""
    bloc = re.search(rf'^\s*resource \S+ mipmap/{nom}\b.*\n((?:(?!^\s*(?:resource|type) ).*\n?)*)', table, re.M)
    images = dict(re.findall(r'\((\w+?dpi)[^)]*\) \(file\) (\S+\.(?:webp|png))', bloc.group(1))) if bloc else {}
    for densite in ('xxxhdpi', 'xxhdpi', 'xhdpi', 'hdpi', 'mdpi'):
        if densite in images:
            return images[densite]
    sys.exit(f'Image mipmap/{nom} introuvable dans l\'APK')


def aplat(image, fond):
    image = image.convert('RGBA').resize((TAILLE, TAILLE), Image.LANCZOS)
    base = Image.new('RGBA', image.size, fond)
    base.alpha_composite(image)
    return base.convert('RGB')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('apk')
    p.add_argument('--aapt2', required=True)
    p.add_argument('--numero', type=int, required=True)
    p.add_argument('--sortie', required=True)
    a = p.parse_args()

    badging = aapt2(a.aapt2, 'dump', 'badging', a.apk)
    numero = int(re.search(r"versionCode='(\d+)'", badging).group(1))
    if numero != a.numero:
        sys.exit(f'Numéro interne {numero}, attendu {a.numero}')

    app = json.loads((RACINE / 'app.json').read_text())['expo']
    adaptative = app['android']['adaptiveIcon']
    fond = adaptative['backgroundColor']
    table = aapt2(a.aapt2, 'dump', 'resources', a.apk)
    couleur = re.search(r'color/iconBackground\b.*\n\s*\(\) (#\w+)', table)
    if not couleur or couleur.group(1).lower()[-6:] != fond.lower()[-6:]:
        sys.exit(f'Fond de l\'icône {couleur and couleur.group(1)}, attendu {fond}')

    apercu = Image.new('RGB', (TAILLE * 2, TAILLE))
    with zipfile.ZipFile(a.apk) as z:
        for i, (nom, source) in enumerate((('ic_launcher_foreground', adaptative['foregroundImage']), ('ic_launcher', app['icon']))):
            livre = aplat(Image.open(io.BytesIO(z.read(fichier(table, nom)))), fond)
            voulu = aplat(Image.open(RACINE / source), fond)
            ecart = max(ImageStat.Stat(ImageChops.difference(livre, voulu)).mean)
            print(f'{nom} : écart {ecart:.1f}')
            if ecart > ECART_MAX:
                sys.exit(f'{nom} ne correspond pas à {source}')
            apercu.paste(livre, (i * TAILLE, 0))
    apercu.save(a.sortie)
    print(f'APK {numero} : icône conforme')


if __name__ == '__main__':
    main()
