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
DENSITES = ('mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi')
ICONE = 'ic_olos'  # nom donné par plugins/icone-olos.js
ECART_MAX = 6  # écart moyen par canal (0 à 255) : laisse passer la compression WebP, pas un autre dessin


def aapt2(outil, *args):
    return subprocess.run([outil, *args], check=True, capture_output=True, text=True, errors='replace').stdout


def ressource(table, nom):
    """Identifiant et fichiers {densité: chemin} de la ressource mipmap/<nom>."""
    bloc = re.search(rf'^\s*resource (0x\w+) mipmap/{nom}(?!\w).*\n((?:(?!^\s*(?:resource|type) ).*\n?)*)', table, re.M)
    if not bloc:
        sys.exit(f'Icône mipmap/{nom} introuvable dans l\'APK')
    return bloc.group(1), dict(re.findall(r'\((\w*?dpi)[^)]*\) \(file\) (\S+)', bloc.group(2)))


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
    manifeste = aapt2(a.aapt2, 'dump', 'xmltree', '--file', 'AndroidManifest.xml', a.apk)
    icone, fichiers = ressource(table, ICONE)
    ronde, fichiers_ronde = ressource(table, f'{ICONE}_round')
    for attribut, attendu in (('icon', icone), ('roundIcon', ronde)):
        # Toutes les valeurs, pour voir aussi une activité ou un alias qui garderait une autre icône.
        valeurs = set(re.findall(rf'android:{attribut}\(0x\w+\)=@(0x\w+)', manifeste))
        print(f'android:{attribut} : {", ".join(sorted(valeurs))} (attendu {attendu})')
        if attendu not in valeurs:
            sys.exit(f'L\'app n\'utilise pas {ICONE}')
    # L'icône adaptative (Android 8 et plus) doit pointer vers les calques contrôlés plus bas.
    calques = {ressource(table, f'ic_launcher_{c}')[0] for c in ('foreground', 'monochrome')}
    for f in (fichiers, fichiers_ronde):
        if 'anydpi' not in f:
            sys.exit('Icône adaptative absente')
        if not calques <= set(re.findall(r'@(0x\w+)', aapt2(a.aapt2, 'dump', 'xmltree', '--file', f['anydpi'], a.apk))):
            sys.exit('L\'icône adaptative n\'utilise pas les bons calques')
    couleur = re.search(r'color/iconBackground\b.*\n\s*\(\) (#\w+)', table)
    if not couleur or couleur.group(1).lower()[-6:] != fond.lower()[-6:]:
        sys.exit(f'Fond de l\'icône {couleur and couleur.group(1)}, attendu {fond}')

    controles = [
        ('ic_launcher_foreground', adaptative['foregroundImage']),
        ('ic_launcher_monochrome', adaptative['monochromeImage']),
        *((nom, app['icon']) for nom in ('ic_launcher', 'ic_launcher_round', ICONE, f'{ICONE}_round')),
    ]
    apercu = Image.new('RGB', (TAILLE * len(DENSITES), TAILLE * len(controles)))
    # Le centre seulement : les images rondes n'ont pas de coins.
    centre = (TAILLE // 6, TAILLE // 6, TAILLE * 5 // 6, TAILLE * 5 // 6)
    with zipfile.ZipFile(a.apk) as z:
        for y, (nom, source) in enumerate(controles):
            if nom.startswith('ic_launcher') and not re.search(rf'mipmap/{nom}(?!\w)', table):
                continue  # plus utilisée, donc parfois retirée à la construction
            images = ressource(table, nom)[1]
            voulu = Image.open(RACINE / source).convert('RGBA')
            for x, densite in enumerate(DENSITES):
                if densite not in images:
                    sys.exit(f'{nom} absente en {densite}')
                livre = Image.open(io.BytesIO(z.read(images[densite]))).convert('RGBA')
                # Même réduction des deux côtés, sinon les petites tailles paraissent fausses.
                modele = aplat(voulu.resize(livre.size, Image.LANCZOS), fond)
                livre = aplat(livre, fond)
                ecart = max(ImageStat.Stat(ImageChops.difference(livre, modele).crop(centre)).mean)
                print(f'{nom} {densite} : écart {ecart:.1f}')
                if ecart > ECART_MAX:
                    sys.exit(f'{nom} ({densite}) ne correspond pas à {source}')
                apercu.paste(livre, (x * TAILLE, y * TAILLE))
    apercu.save(a.sortie)
    print(f'APK {numero} : icône conforme')


if __name__ == '__main__':
    main()
