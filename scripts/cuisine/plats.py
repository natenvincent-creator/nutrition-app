#!/usr/bin/env python3
"""Dessine chaque plat de la Cuisine (vu de dessus, dans la vaisselle sombre de Holmos) et l'enregistre en WebP dans assets/plats.
Tout est dessiné par ce script : aucune photo, aucune image extérieure. Le hasard est fixé par le nom du plat, donc le résultat est stable.
Usage : python3 scripts/cuisine/plats.py [id ...]   (sans argument : tous les plats, et la table src/cuisine/plats.ts)"""
import io, math, os, random, subprocess, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
S = 480; C = S / 2; R = random.Random(1)
u = lambda a, b: R.uniform(a, b)
f = lambda x: f'{x:.1f}'

def mix(a, b, t):
    A = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; B = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(A, B))
lite = lambda c, t: mix(c, '#fff4e0', t)
dark = lambda c, t: mix(c, '#120a10', t)
class Defs:
    def __init__(s): s.d = {}
    def rad(s, a, b, m=None, cx=.36, cy=.3, r=.8):
        k = (a, b, m, cx, cy, r)
        if k not in s.d:
            mid = f'<stop offset=".5" stop-color="{m}"/>' if m else ''
            s.d[k] = (f'g{len(s.d)}', f'<radialGradient id="g{len(s.d)}" cx="{cx}" cy="{cy}" r="{r}"><stop offset="0" stop-color="{a}"/>{mid}<stop offset="1" stop-color="{b}"/></radialGradient>')
        return f'url(#{s.d[k][0]})'
    def lin(s, a, b, x2=0, y2=1):
        k = ('l', a, b, x2, y2)
        if k not in s.d: s.d[k] = (f'g{len(s.d)}', f'<linearGradient id="g{len(s.d)}" x1="0" y1="0" x2="{x2}" y2="{y2}"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>')
        return f'url(#{s.d[k][0]})'
    def out(s): return '<defs>' + ''.join(v[1] for v in s.d.values()) + '</defs>'
D = Defs()
def at(x, y, body, rot=0, k=1): return f'<g transform="translate({f(x)} {f(y)}) rotate({f(rot)}) scale({k:.3f})">{body}</g>'
def el(rx, ry, fill, x=0, y=0, extra=''): return f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rx)}" ry="{f(ry)}" fill="{fill}" {extra}/>'
def pa(d, fill='none', extra=''): return f'<path d="{d}" fill="{fill}" {extra}/>'
def shade(rx, ry, o=.38, dx=3, dy=5): return el(rx, ry, '#0a0508', dx, dy, f'opacity="{o}"')
def blob(r, n=9, j=.12, sq=1):
    P = [(math.cos(2 * math.pi * i / n) * r * u(1 - j, 1 + j), math.sin(2 * math.pi * i / n) * r * sq * u(1 - j, 1 + j)) for i in range(n)]
    d = ''
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        d += (f'M{f(m[0])} {f(m[1])}' if i == 0 else '')
        c, e = P[(i + 1) % n], P[(i + 2) % n]
        d += f'Q{f(c[0])} {f(c[1])} {f((c[0] + e[0]) / 2)} {f((c[1] + e[1]) / 2)}'
    return d + 'Z'
def disc(n, rad, gap, cx=C, cy=C, a0=0, a1=360, r0=0):
    """n points espacés dans un disque (ou un secteur), du fond vers l'avant."""
    P, t = [], 0
    while len(P) < n and t < n * 60:
        t += 1; a = math.radians(u(a0, a1)); r = math.sqrt(u((r0 / rad) ** 2, 1)) * rad; x, y = cx + r * math.cos(a), cy + r * math.sin(a)
        if all((x - p[0]) ** 2 + (y - p[1]) ** 2 > gap * gap for p in P): P.append((x, y))
    return sorted(P, key=lambda p: p[1])
def put(fn, P, k=1, **kw): return ''.join(at(x, y, fn(**kw), u(0, 360), k * u(.9, 1.1)) for x, y in P)

# ── ingrédients (dessinés autour de 0,0) ──
def cube(c, s=15, brown=.0):
    d = f'M{-s} {-s*.7}Q{-s} {-s} {-s*.7} {-s}L{s*.7} {-s*u(.9,1.05)}Q{s} {-s} {s} {-s*.7}L{s*u(.92,1.05)} {s*.7}Q{s} {s} {s*.7} {s}L{-s*.7} {s*u(.9,1.05)}Q{-s} {s} {-s} {s*.7}Z'
    o = f'<g transform="translate(3 5)">{pa(d,"#0a0508","opacity=\'.38\'")}</g>' + pa(d, D.lin(lite(c, .35), dark(c, .22), .7, 1))
    if brown: o += pa(blob(s * .7, 7, .3), dark(c, brown), 'opacity=".45"') + pa(f'M{-s*.6} {-s*.8}L{s*.6} {-s*.82}', 'none', f'stroke="{lite(c,.7)}" stroke-width="2" stroke-linecap="round" opacity=".7"')
    return o
def morsel(c, r=18, brown=.35):
    d = blob(r, 8, .16, u(.72, .9)); return f'<g transform="translate(3 6)">{pa(d,"#0a0508","opacity=\'.4\'")}</g>' + pa(d, D.rad(lite(c, .45), dark(c, .35), c)) + ''.join(pa(blob(u(3, r * .35), 6, .3), dark(c, brown), f'opacity="{u(.2,.5):.2f}" transform="translate({f(u(-r*.5,r*.5))} {f(u(-r*.4,r*.4))})"') for _ in range(4)) + el(r * .3, r * .12, '#fff2d8', -r * .3, -r * .38, 'opacity=".55" transform="rotate(-20)"')
def chicken(): return morsel('#d99a4e', u(17, 22))
def beefbit(): return morsel('#7a4129', u(15, 20), .5)
def mince(): return pa(blob(u(5, 9), 7, .25), D.rad(lite('#8a4a2e', .25), dark('#6e3622', .35)))
def slab(c, w, h, marks, m2):  # tranche ou filet
    d = f'M{-w} {-h*.3}Q{-w*.95} {-h} {-w*.4} {-h*.95}Q{w*.3} {-h*1.1} {w*.8} {-h*.7}Q{w*1.05} {-h*.3} {w} {h*.25}Q{w*.85} {h} {w*.2} {h*.95}Q{-w*.5} {h*1.05} {-w*.85} {h*.6}Q{-w*1.05} {h*.2} {-w} {-h*.3}Z'
    o = f'<g transform="translate(4 8)">{pa(d,"#0a0508","opacity=\'.42\'")}</g>' + pa(d, D.lin(lite(c, .3), dark(c, .25), .4, 1))
    for i in range(marks):
        x = -w * .72 + i * (1.44 * w / max(1, marks - 1)); o += pa(f'M{f(x)} {f(-h*.72)}q{f(w*.09)} {f(h*.7)} {f(-w*.03)} {f(h*1.4)}', 'none', f'stroke="{m2}" stroke-width="{f(w*.05)}" stroke-linecap="round" opacity=".6"')
    return o + pa(f'M{-w*.6} {-h*.78}Q0 {-h*.98} {w*.55} {-h*.72}', 'none', 'stroke="#fff6e4" stroke-width="3" stroke-linecap="round" opacity=".5"')
def fillet(c='#d99a4e'): return slab(c, 78, 40, 5, '#8a4a1c')
def salmon(k=1): return slab('#f08a5c', 74 * k, 36 * k, 7, '#ffd2b4')
def whitefish(): return slab('#f1e4cf', 78, 36, 6, '#cdb692')
def shrimp():
    d = 'M-15 9A17 17 0 1 1 13 12'
    o = f'<g transform="translate(3 5)">{pa(d,"none","stroke=\'#0a0508\' stroke-width=\'15\' stroke-linecap=\'round\' opacity=\'.38\'")}</g>' + pa(d, 'none', 'stroke="#e8694a" stroke-width="15" stroke-linecap="round"') + pa(d, 'none', 'stroke="#ffb596" stroke-width="9" stroke-linecap="round"')
    for i in range(6):
        a = math.radians(160 + i * 40); o += pa(f'M{f(10*math.cos(a))} {f(-1+10*math.sin(a))}L{f(23*math.cos(a))} {f(-1+23*math.sin(a))}', 'none', 'stroke="#df5c40" stroke-width="2.2" opacity=".75"')
    return o + pa('M13 12l9 4l-3 -9z', '#e8694a')
def egghalf(k=1):
    return shade(25 * k, 20 * k) + el(25 * k, 20 * k, D.rad('#ffffff', '#d9d3e2')) + el(12.5 * k, 12 * k, D.rad('#ffd66b', '#e88a1c', '#f8ac2e'), 1) + el(4, 2.4, '#fff7d8', -4, -5, 'opacity=".9"')
def scramble(): return pa(blob(u(11, 19), 8, .26), D.rad('#ffe79a', '#e0a02f', '#f7c852'), 'stroke="#c98a26" stroke-opacity=".35" stroke-width="1"')
def broccoli():
    o = shade(24, 21) + pa('M-6 4Q-5 24 -9 32L10 32Q6 22 7 4Z', D.lin('#a9cf78', '#6e9a48'))
    for a in range(0, 360, 45): o += el(11, 11, D.rad('#79b04c', '#29561f', '#4b8231'), 14 * math.cos(math.radians(a)), 12 * math.sin(math.radians(a)) - 3)
    o += el(13, 12, D.rad('#8cc25a', '#356a26', '#55903a'), 0, -5)
    return o + ''.join(el(1.7, 1.7, R.choice(['#a5d472', '#2c5c1e', '#6fa945']), u(-21, 21), u(-21, 15), 'opacity=".8"') for _ in range(38))
def leaf(c='#3f8a3c', L=30, w=.42):
    d = f'M{-L} 0Q{-L*.3} {-L*w*1.5} {L*.55} {-L*w*.75}Q{L*.9} {-L*.12} {L} 0Q{L*.8} {L*.16} {L*.5} {L*w*.8}Q{-L*.3} {L*w*1.4} {-L} 0Z'
    o = f'<g transform="translate(3 5)">{pa(d,"#0a0508","opacity=\'.35\'")}</g>' + pa(d, D.lin(lite(c, .28), dark(c, .35))) + pa(f'M{-L} 0Q0 {-L*.06} {L*.85} 0', 'none', f'stroke="{lite(c,.5)}" stroke-width="1.6" opacity=".7"')
    return o + ''.join(pa(f'M{f(-L*.5+i*L*.32)} 0q{f(L*.12)} {f(s*L*w*.5)} {f(L*.26)} {f(s*L*w*.72)}', 'none', f'stroke="{lite(c,.45)}" stroke-width="1" opacity=".45"') for i in range(4) for s in (-1, 1))
spinach = lambda: leaf('#2f7a38', u(24, 32), .5)
basil = lambda: leaf('#46a043', u(20, 26), .6)
herb = lambda: leaf('#5aa84c', u(7, 11), .6)
def fleck(): return pa(blob(u(1.8, 3.4), 5, .4), R.choice(['#5cab4a', '#3b8338', '#7cc25f']))
def salad(): return pa(blob(u(24, 34), 13, .24), D.rad('#b4dc78', '#4f8f36', '#7fb950'), 'stroke="#3f7a2c" stroke-opacity=".5"') + pa('M-18 6Q0 -4 20 -8M-4 2L-10 -14M4 -1L10 14', 'none', 'stroke="#e2f3b8" stroke-width="2" opacity=".6"')
def cherry(): return shade(15, 14) + el(15, 14, D.rad('#ff8a66', '#a81d18', '#df3a28')) + el(10.5, 9.5, '#f36a4c') + ''.join(el(2.7, 1.7, '#ffd98c', 6 * math.cos(a), 5.4 * math.sin(a), f'transform="rotate({f(math.degrees(a))} {f(6*math.cos(a))} {f(5.4*math.sin(a))})"') for a in [i * math.pi / 3 for i in range(6)]) + el(4, 1.7, '#fff', -7, -9, 'opacity=".6" transform="rotate(-30)"')
def tomslice(r=30): return shade(r, r * .95) + el(r, r * .95, D.rad('#ef5a42', '#a81f1a', '#d8362a')) + el(r * .84, r * .8, '#f2735a') + ''.join(at(0, 0, el(r * .23, r * .15, '#d63a2c', r * .48) + el(3, 1.6, '#ffdf9c', r * .42, -2) + el(3, 1.6, '#ffdf9c', r * .55, 3), i * 60) for i in range(6))
dice = lambda c, s=9: (lambda: cube(c, s))
def strip(c, L=30, w=8):
    d = f'M{-L} {u(-6,6):.1f}Q0 {f(u(-20,20))} {L} {u(-6,6):.1f}'; b = 'stroke-linecap="round"'
    return f'<g transform="translate(2 5)">{pa(d,"none",f"stroke=\'#0a0508\' stroke-width=\'{w}\' {b} opacity=\'.35\'")}</g>' + pa(d, 'none', f'stroke="{dark(c,.28)}" stroke-width="{w}" {b}') + pa(d, 'none', f'stroke="{c}" stroke-width="{w*.68:.1f}" {b}') + pa(d, 'none', f'stroke="{lite(c,.55)}" stroke-width="{w*.2:.1f}" {b} opacity=".7" transform="translate(-1 -1.6)"')
def coin(c, r=14, core=None): return shade(r, r) + el(r, r, D.rad(lite(c, .35), dark(c, .25), c)) + el(r * .78, r * .78, lite(c, .18), 0, 0, 'opacity=".6"') + (el(r * .3, r * .3, core, 0, 0, 'opacity=".7"') if core else '')
def cucumber(): return shade(19, 18) + el(19, 18, '#3c7a35') + el(17, 16, D.rad('#eef8cf', '#b4d98a')) + ''.join(el(3.4, 1.5, '#d7ecb0', 8 * math.cos(a), 7.6 * math.sin(a), f'transform="rotate({f(math.degrees(a))} {f(8*math.cos(a))} {f(7.6*math.sin(a))})" stroke="#8fb868" stroke-width=".7"') for a in [i * math.pi / 4 for i in range(8)])
def avoslice(): return pa('M-34 10Q-30 -16 2 -18Q32 -16 36 8Q26 -3 2 -4Q-22 -3 -34 10Z', '#0a0508', 'opacity=".35" transform="translate(3 6)"') + pa('M-34 10Q-30 -16 2 -18Q32 -16 36 8Q26 -3 2 -4Q-22 -3 -34 10Z', '#4b7a2c') + pa('M-31 6Q-27 -13 2 -15Q29 -13 33 5Q24 -5 2 -6Q-20 -5 -31 6Z', D.lin('#c9e27e', '#f4efb0'))
def mushroom(): return shade(17, 15) + pa('M-17 0Q-17 -16 0 -16Q17 -16 17 0Q17 5 9 4L6 4L6 14Q0 18 -6 14L-6 4L-9 4Q-17 5 -17 0Z', D.lin('#fbf0dd', '#cfae86')) + pa('M-12 1Q0 -5 12 1', 'none', 'stroke="#8d6844" stroke-width="2.4" opacity=".7"')
def ring(c='#b05aa0', r=17): return pa(f'M{-r} 0A{r} {r*.9} 0 1 1 {-r} .1', 'none', 'stroke="#0a0508" stroke-width="5" opacity=".3" transform="translate(2 4)"') + pa(f'M{-r} 0A{r} {r*.9} 0 1 1 {-r} .1', 'none', f'stroke="{c}" stroke-width="5"') + pa(f'M{-r} 0A{r} {r*.9} 0 1 1 {-r} .1', 'none', f'stroke="{lite(c,.75)}" stroke-width="2.6"')
def olive(): return shade(10, 9) + el(10, 9.5, D.rad('#6d5a70', '#17101c', '#332638')) + el(3.8, 3.4, '#0d080f') + el(2.6, 1.2, '#cbbdd6', -4, -5, 'opacity=".8"')
def bean(c='#8d2c2c'): return el(13, 8, '#0a0508', 2, 4, 'opacity=".35"') + pa('M-13 0Q-13 -9 -2 -7Q6 -9 12 -4Q15 5 6 7Q0 4 -5 7Q-13 7 -13 0Z', D.rad(lite(c, .45), dark(c, .45), c)) + el(3, 1.2, '#fff', -6, -4, 'opacity=".5"')
def chick(): return shade(10, 9.5, .35, 2, 4) + el(10, 9.5, D.rad('#f8e2ae', '#b98a45', '#e2bd77')) + pa('M-2 -7Q2 -2 -1 5', 'none', 'stroke="#a87a3a" stroke-width="1.3" opacity=".6"')
def lentil(c='#6c6a3a'): return el(5.6, 4.4, D.rad(lite(c, .4), dark(c, .4), c))
def corn(): return shade(6, 5, .3, 1, 3) + pa('M-6 -3Q0 -7 6 -3Q6 4 0 6Q-6 4 -6 -3Z', D.rad('#ffeb94', '#d99a1c', '#f9c83c'))
def pea(): return shade(7.5, 7.5, .35, 2, 4) + el(7.5, 7.5, D.rad('#c9ec86', '#3f8230', '#76b84a'))
def feta(): return cube('#f7f2e8', u(8, 12))
def shred(c='#f7cf6a'): return pa(f'M{f(u(-14,-8))} 0Q0 {f(u(-9,9))} {f(u(8,14))} {f(u(-3,3))}', 'none', f'stroke="{c}" stroke-width="3.4" stroke-linecap="round"')
def shave(): return pa(blob(u(9, 14), 6, .3, .55), D.lin('#fff3cc', '#e2c078'), 'opacity=".95"')
def potato(c='#e8b457'): return pa('M-30 8Q-26 -14 0 -15Q26 -14 30 8Q0 18 -30 8Z', '#0a0508', 'opacity=".38" transform="translate(3 6)"') + pa('M-30 8Q-26 -14 0 -15Q26 -14 30 8Q0 18 -30 8Z', D.lin(lite(c, .4), dark(c, .2))) + pa('M-30 8Q0 18 30 8Q0 24 -30 8Z', dark(c, .45)) + ''.join(el(u(1.5, 3.5), u(1, 2), '#a8641f', u(-18, 18), u(-8, 6), 'opacity=".55"') for _ in range(5))
def greenbean(): return strip('#5d9c43', 36, 8.5)
def citrus(c='#f6d34a'): return shade(24, 24) + el(24, 24, dark(c, .1)) + el(21.5, 21.5, '#fdf6dc') + ''.join(at(0, 0, pa('M3 0Q8 -8 18 -7Q20 0 18 7Q8 8 3 0Z', D.lin(lite(c, .3), c, 1, 0)), i * 45) for i in range(8))
def banana(): return shade(18, 17) + el(18, 17, D.rad('#fff6cf', '#e8cd84', '#faeab0')) + el(18, 17, 'none', 0, 0, 'stroke="#d9b45c" stroke-width="1.6"') + ''.join(el(1.5, .9, '#8a6a34', 4 * math.cos(a), 4 * math.sin(a)) for a in [i * math.pi / 3 for i in range(6)])
def blueberry(): return shade(10.5, 10.5) + el(10.5, 10.5, D.rad('#8fa0de', '#1c2150', '#434e96')) + pa('M-3.5 -1L-1 -3.6L1.6 -3.6L3.8 -1L2 2.4L-2 2.4Z', '#171a40') + el(3, 1.6, '#dfe6ff', -4, -6, 'opacity=".6"')
def raspberry(): return shade(15, 15) + el(14, 14, '#9c1838') + ''.join(el(4.5, 4.5, D.rad('#ff8fa2', '#a81640', '#dc3a5e'), r * math.cos(a), r * math.sin(a)) for r, n in ((10.5, 9), (5, 5), (0, 1)) for a in [i * 2 * math.pi / n for i in range(n)])
def almond(): return pa('M-14 0Q-6 -9 6 -7Q14 -4 15 0Q14 4 6 7Q-6 9 -14 0Z', '#0a0508', 'opacity=".35" transform="translate(2 4)"') + pa('M-14 0Q-6 -9 6 -7Q14 -4 15 0Q14 4 6 7Q-6 9 -14 0Z', D.rad('#dba066', '#7c4520', '#b06f38')) + pa('M-10 0Q0 -4 11 -1M-9 2Q0 3 10 2', 'none', 'stroke="#6b3a18" stroke-width="1" opacity=".6"')
def walnut(): return pa(blob(15, 9, .16), '#0a0508', 'opacity=".35" transform="translate(2 5)"') + pa(blob(15, 9, .16), D.rad('#e6bd86', '#83542a', '#bb8650')) + pa('M-11 -2Q-6 -8 -2 -2T7 -3M-9 5Q-4 1 1 5T10 4M0 -11L0 11', 'none', 'stroke="#75471f" stroke-width="2" opacity=".7" stroke-linecap="round"')
def cashew(): return pa('M-12 5A13 13 0 0 1 12 3', 'none', 'stroke="#0a0508" stroke-width="9" stroke-linecap="round" opacity=".3" transform="translate(2 4)"') + pa('M-12 5A13 13 0 0 1 12 3', 'none', 'stroke="#d9ab6c" stroke-width="9" stroke-linecap="round"') + pa('M-12 4A13 13 0 0 1 11 1', 'none', 'stroke="#f6dcae" stroke-width="4" stroke-linecap="round"')
def choc(): return cube('#4a2a1c', u(8, 12), .3)
def apple(): return pa('M-24 6Q-16 -16 4 -15Q22 -13 26 6Q2 -2 -24 6Z', '#0a0508', 'opacity=".35" transform="translate(3 5)"') + pa('M-24 6Q-16 -16 4 -15Q22 -13 26 6Q2 -2 -24 6Z', '#c8382f') + pa('M-22 5Q-14 -12 4 -11.5Q20 -10 24 5Q2 -2 -22 5Z', D.lin('#fff7dc', '#f2dfa8'))
def oatflake(): return pa(blob(u(4, 7), 6, .2, .75), D.rad('#f8e6c0', '#c39a62', '#e4c492'), 'stroke="#a67c46" stroke-opacity=".3" stroke-width=".8"')
def sesame(): return el(3.1, 1.7, R.choice(['#fbeecb', '#eed9a4', '#fff7e2']))
def nutbit(): return pa(blob(u(3, 6), 5, .35), D.lin('#f2d3a0', '#b57e44'))
def gnocchi(): return shade(20, 13) + el(20, 13.5, D.rad('#fdeec2', '#c98d3c', '#efc77c')) + ''.join(pa(f'M{x} -10Q{x+3} 0 {x} 10', 'none', 'stroke="#b87c32" stroke-width="1.8" opacity=".55"') for x in (-11, -4, 3, 10)) + pa(blob(8, 6, .3), '#b3681f', 'opacity=".35"')
def penne(): return pa('M-24 -8L20 -8L26 8L-18 8Z', '#0a0508', 'opacity=".35" transform="translate(3 6)"') + pa('M-24 -8L20 -8L26 8L-18 8Z', D.lin('#fdeab2', '#c9923e')) + ''.join(pa(f'M-21 {y}L22 {y}', 'none', 'stroke="#b8802f" stroke-width="1.2" opacity=".5"') for y in (-4, 0, 4)) + el(3.8, 8, '#8a5a20', -21, 0, 'transform="rotate(-20 -21 0)" opacity=".85"')
def ball(c='#7d3f26', r=30):
    return shade(r, r * .96, .45, 5, 9) + el(r, r * .97, D.rad(lite(c, .35), dark(c, .5), c)) + ''.join(pa(blob(u(2, 5), 6, .3), R.choice([dark(c, .3), lite(c, .2)]), f'opacity=".55" transform="translate({f(u(-r*.6,r*.6))} {f(u(-r*.6,r*.6))})"') for _ in range(16)) + el(r * .28, r * .12, '#fff0dc', -r * .32, -r * .48, 'opacity=".5" transform="rotate(-24)"')

# ── fonds ──
def spread(c, r, o=1, j=.05): return pa(blob(r, 16, j), D.rad(lite(c, .18), dark(c, .28), c), f'opacity="{o}" transform="translate({C} {C})"')
def rice(cx=C, cy=C, r=150, c='#f7f1e4', n=None, gap=0):
    o = at(cx, cy, pa(blob(r, 14, .05), D.rad(c, dark(c, .34), dark(c, .08))))
    for _ in range(n or int(r * r / 26)):
        a, q = u(0, 6.283), math.sqrt(u(0, 1)) * r * .97; w = R.choice([lite(c, .5), c, dark(c, .1), dark(c, .2)])
        o += f'<ellipse cx="{f(cx+q*math.cos(a))}" cy="{f(cy+q*math.sin(a))}" rx="6.4" ry="2" fill="{w}" transform="rotate({f(u(0,180))} {f(cx+q*math.cos(a))} {f(cy+q*math.sin(a))})"/>'
    return o
def grains(c, cx=C, cy=C, r=150, s=3.2, n=None):
    o = at(cx, cy, pa(blob(r, 14, .05), D.rad(c, dark(c, .45), dark(c, .15))))
    return o + ''.join(el(u(s * .8, s * 1.2), u(s * .7, s), R.choice([lite(c, .45), c, dark(c, .22), lite(c, .2)]), x, y) for x, y in [(cx + q * math.cos(a), cy + q * math.sin(a)) for a, q in [(u(0, 6.283), math.sqrt(u(0, 1)) * r * .98) for _ in range(n or int(r * r / 16))]])
def strands(c, r=150, n=70, w=7):
    o = at(C, C, el(r, r, dark(c, .55)))
    for i in range(n):
        a = u(0, 360); q = u(.1, .82) * r; L = u(.5, 1.1) * r; bend = u(-.7, .7) * r
        d = f'M{f(-L*.6)} {f(u(-14,14))}Q0 {f(bend*.5)} {f(L*.6)} {f(u(-14,14))}'; k = c if i % 3 else lite(c, .3)
        o += at(C + q * .55 * math.cos(math.radians(a)), C + q * .55 * math.sin(math.radians(a)), pa(d, 'none', f'stroke="{dark(c,.5)}" stroke-width="{w+2}" stroke-linecap="round" opacity=".7"') + pa(d, 'none', f'stroke="{k}" stroke-width="{w}" stroke-linecap="round"') + pa(d, 'none', f'stroke="{lite(c,.75)}" stroke-width="{w*.25:.1f}" stroke-linecap="round" opacity=".7" transform="translate(-1 -1.6)"'), u(0, 360))
    return o
def gloss(n=10, r=130, c='#fff'): return ''.join(at(x, y, el(u(5, 13), u(1.6, 3), c, 0, 0, f'opacity="{u(.18,.42):.2f}"'), u(-40, 10)) for x, y in disc(n, r, 24))
def swirl(c, r=70, w=9): 
    n = 5; pts = [(C + (-1) ** i * r * (1 - abs(i - n / 2 + .5) / n * .9), C - r * .62 + i * r * 1.24 / (n - 1)) for i in range(n)]
    d = f'M{f(pts[0][0])} {f(pts[0][1])}' + ''.join(f'C{f(a[0]+(-1)**i*r*.32)} {f(a[1]+r*.16)} {f(b[0]+(-1)**i*r*.32)} {f(b[1]-r*.16)} {f(b[0])} {f(b[1])}' for i, (a, b) in enumerate(zip(pts, pts[1:])))
    return pa(d, 'none', f'stroke="{dark(c,.35)}" stroke-width="{w+2}" stroke-linecap="round" opacity=".6" transform="translate(1 3)"') + pa(d, 'none', f'stroke="{c}" stroke-width="{w}" stroke-linecap="round"') + pa(d, 'none', f'stroke="{lite(c,.7)}" stroke-width="{w*.25:.1f}" stroke-linecap="round" opacity=".7" transform="translate(-1 -2)"')
def dust(c, n=90, r=140): return ''.join(el(u(.8, 1.9), u(.8, 1.9), c, x, y, f'opacity="{u(.4,.9):.2f}"') for x, y in [(C + q * math.cos(a), C + q * math.sin(a)) for a, q in [(u(0, 6.283), u(0, r)) for _ in range(n)]])
flecks = lambda n=26, r=140: put(fleck, disc(n, r, 10))
seeds = lambda n=40, r=140: put(sesame, disc(n, r, 7))

# ── vaisselle ──
def under(): return f'<ellipse cx="{C}" cy="{C+16}" rx="214" ry="210" fill="{D.rad("#000000","#000000",None,.5,.5,.5).replace("url","url")}" opacity=".0"/>'
def bowl(food, r=166):
    o = el(222, 222, '#05040a', C, C + 9, 'opacity=".45"') + el(220, 220, D.lin('#4a4260', '#17131f', .5, 1), C, C) + el(216, 216, D.lin('#2d2740', '#1c1828', .5, 1), C, C)
    o += el(r + 24, r + 24, D.lin('#120f1a', '#3a3350', .4, 1), C, C) + el(r + 16, r + 16, D.lin('#15111d', '#262036', .4, 1), C, C)
    o += f'<clipPath id="cp"><circle cx="{C}" cy="{C}" r="{r+14}"/></clipPath><g clip-path="url(#cp)">{food}' + f'<radialGradient id="bs" gradientUnits="userSpaceOnUse" cx="{C+10}" cy="{C+20}" r="{r+34}"><stop offset=".7" stop-color="#07040b" stop-opacity="0"/><stop offset="1" stop-color="#07040b" stop-opacity=".72"/></radialGradient>' + el(r + 16, r + 16, 'url(#bs)', C, C) + '</g>'
    return o + pa(f'M{C-150} {C-155}A215 215 0 0 1 {C+40} {C-211}', 'none', 'stroke="#d9ccff" stroke-width="3" stroke-linecap="round" opacity=".55"') + pa(f'M{C+205} {C+66}A215 215 0 0 1 {C+110} {C+185}', 'none', 'stroke="#9b7bff" stroke-width="3" stroke-linecap="round" opacity=".5"')
def plate(food, r=172):
    o = el(222, 222, '#05040a', C, C + 8, 'opacity=".45"') + el(221, 221, D.lin('#4d4564', '#1a1524', .5, 1), C, C) + el(217, 217, D.lin('#2f2942', '#211c2f', .5, 1), C, C) + el(r + 8, r + 8, D.lin('#17131f', '#40385a', .4, 1), C, C) + el(r + 4, r + 4, D.lin('#231e32', '#2b253c', .4, 1), C, C)
    return o + food + pa(f'M{C-150} {C-155}A215 215 0 0 1 {C+40} {C-211}', 'none', 'stroke="#d9ccff" stroke-width="3" stroke-linecap="round" opacity=".5"') + pa(f'M{C+205} {C+66}A215 215 0 0 1 {C+110} {C+185}', 'none', 'stroke="#9b7bff" stroke-width="3" stroke-linecap="round" opacity=".45"')
def board(food):
    o = f'<rect x="28" y="50" width="424" height="396" rx="46" fill="#05040a" opacity=".45"/><rect x="28" y="40" width="424" height="396" rx="46" fill="{D.lin("#6b4a36","#2e1d18",.4,1)}"/><rect x="34" y="46" width="412" height="384" rx="41" fill="{D.lin("#573a2b","#3a261e",.4,1)}"/>'
    for i in range(11): y = 66 + i * 34 + u(-7, 7); o += pa(f'M38 {f(y)}Q{f(u(120,200))} {f(y+u(-12,12))} 240 {f(y+u(-5,5))}T442 {f(y+u(-8,8))}', 'none', f'stroke="#20120d" stroke-width="{u(1,2.6):.1f}" opacity=".32"')
    return o + food
def glass(c, top, garnish, fleckc=None):
    o = el(92, 16, '#05040a', C, 446, 'opacity=".5"') + pa('M140 70L168 420Q170 442 196 442L284 442Q310 442 312 420L340 70Z', D.lin('#4b4364', '#1d1829'), 'opacity=".55"')
    o += pa('M150 112L173 414Q175 430 196 430L284 430Q305 430 307 414L330 112Z', D.lin(lite(c, .3), dark(c, .25), .5, 1)) + el(90, 17, lite(c, .5), C, 112) + el(82, 13, lite(c, .22), C, 114)
    if fleckc: o += ''.join(el(u(1.4, 3.4), u(1.4, 3), fleckc, u(178, 302), u(140, 415), f'opacity="{u(.35,.8):.2f}"') for _ in range(60))
    o += garnish + pa('M160 88L186 404', 'none', 'stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".28"') + pa('M322 110L300 396', 'none', 'stroke="#c9b8ff" stroke-width="4" stroke-linecap="round" opacity=".4"') + el(100, 19, 'none', C, 70, 'stroke="#d9ccff" stroke-width="3" opacity=".6"')
    return o
def straw(x=270, c='#9b7bff'): return f'<g transform="rotate(13 {x} 120)"><rect x="{x-7}" y="4" width="14" height="112" rx="6" fill="{D.lin(lite(c,.4),dark(c,.2),1,0)}"/></g>'
def tortilla(r=150): return pa(blob(r, 18, .03), D.rad('#fbeccb', '#d3ab6e', '#f0d6a3')) + ''.join(pa(blob(u(4, 13), 7, .3), '#a8692c', f'opacity="{u(.25,.6):.2f}" transform="translate({f(u(-r*.7,r*.7))} {f(u(-r*.7,r*.7))})"') for _ in range(26))
def wrapcut(fill, x, y, rot):
    """un demi-wrap couché, la coupe tournée vers nous"""
    b = pa('M-52 -118Q-58 -132 -30 -134L30 -134Q58 -132 52 -118L56 40L-56 40Z', '#0a0508', 'opacity=".42" transform="translate(7 11)"') + pa('M-52 -118Q-58 -132 -30 -134L30 -134Q58 -132 52 -118L56 40L-56 40Z', D.lin('#c99c60', '#f6dfb2', 1, .2)) + pa('M-30 -128Q-20 -40 -34 36M22 -130Q36 -50 28 36', 'none', 'stroke="#a5743a" stroke-width="2.4" opacity=".45"')
    b += ''.join(pa(blob(u(5, 12), 7, .3), '#99602a', f'opacity="{u(.25,.55):.2f}" transform="translate({f(u(-36,36))} {f(u(-110,10))})"') for _ in range(9))
    b += el(57, 37, '#e9c892', 0, 40) + el(50, 31, '#2a1a14', 0, 40) + f'<g transform="translate(0 40) scale(1 .62)">{fill}</g>' + el(53.5, 34, 'none', 0, 40, 'stroke="#f7e3ba" stroke-width="7"') + el(57, 37, 'none', 0, 40, 'stroke="#b98848" stroke-width="1.6" opacity=".7"')
    return at(x, y, b, rot)
def inside(*fns): return ''.join(at(x, y, fn(), u(0, 360), .8) for (x, y), fn in zip(disc(16, 42, 15, 0, 0), [fns[i % len(fns)] for i in range(16)]))
def toast(top, x, y, rot=0, k=1):
    d = 'M-70 -62Q-92 -70 -84 -96Q-70 -122 0 -122Q70 -122 84 -96Q92 -70 70 -62L72 84Q72 100 54 100L-54 100Q-72 100 -72 84Z'
    return at(x, y, pa(d, '#0a0508', 'opacity=".45" transform="translate(7 11)"') + pa(d, D.lin('#a8672f', '#6d3d1b')) + f'<g transform="translate(0 -1) scale(.9 .92)">{pa(d, D.rad("#f1cd8f","#c08643","#e0b06a"))}</g>' + top, rot, k)

def seg(fn, n, a, R0=112, k=1, spread_=52, gap=26, **kw):
    """un tas d'ingrédients posé dans une direction de l'assiette"""
    x, y = C + R0 * math.cos(math.radians(a)), C + R0 * math.sin(math.radians(a)); return put(fn, disc(n, spread_, gap, x, y), k, **kw)
def fan(fn, n, x, y, rot, step=17, k=1): return at(x, y, ''.join(at((i - n / 2) * step, abs(i - n / 2) * 2, fn(), 78 + i * 5) for i in range(n)), rot, k)
def halves(c, x, y, r=150): return rice(x, y, r, c)

# ── les plats ──
P = {}
def plat(fn): P[fn.__name__.replace('_', '-')] = fn; return fn
oat = lambda c='#ead3a6': spread(c, 182) + put(oatflake, disc(230, 172, 7)) + gloss(12)
@plat
def porridge_banane(): return bowl(oat() + swirl('#b9763a', 88, 13) + fan(banana, 6, 175, 300, -24, 27, 1.15) + dust('#8a4a1c', 120, 150) + put(nutbit, disc(16, 90, 14, 300, 190)))
@plat
def overnight_fruits():
    jar = el(100, 16, '#05040a', C, 448, 'opacity=".5"') + pa('M150 84Q150 100 140 116L140 412Q140 442 172 442L308 442Q340 442 340 412L340 116Q330 100 330 84Z', D.lin('#4b4364', '#1d1829'), 'opacity=".6"')
    jar += pa('M150 190L150 408Q150 432 174 432L306 432Q330 432 330 408L330 190Z', D.lin('#f6ead2', '#d8c096', .4, 1)) + ''.join(put(oatflake, [(u(156, 324), u(205, 424))]) for _ in range(120)) + dust('#3a2c28', 0) + ''.join(el(1.8, 1.4, '#3b2c2c', u(156, 324), u(205, 424), 'opacity=".7"') for _ in range(70))
    jar += pa('M150 180Q170 196 190 186T236 190T282 184T330 188L330 232Q300 246 270 234T210 240T150 232Z', D.lin('#e2567a', '#a32450')) + put(raspberry, [(172, 172), (206, 158), (240, 170), (274, 156), (308, 172), (190, 142), (224, 134), (258, 138), (290, 142)], 1.15) + put(almond, [(210, 118), (252, 112), (284, 124)], 1.1) + put(basil, [(238, 92)], .9)
    return jar + pa('M158 120L158 404', 'none', 'stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".25"') + el(92, 14, 'none', C, 84, 'stroke="#d9ccff" stroke-width="3" opacity=".55"')
@plat
def pancakes_avoine():
    o = ''
    for i in range(6):
        y = 340 - i * 27; x = C + u(-7, 7)
        o += el(126, 47, '#0a0508', x + 4, y + 12, 'opacity=".35"') + pa(f'M{x-124} {y}Q{x-126} {y+26} {x-100} {y+34}Q{x} {y+58} {x+100} {y+34}Q{x+126} {y+26} {x+124} {y}Z', D.lin('#f8dda0', '#d8a052')) + el(124, 44, D.rad('#d9914a', '#8f4c1c', '#bf7431'), x, y) + el(106, 36, '#cf8740', x, y, 'opacity=".55"')
    return plate('') + o + pa('M150 200Q180 176 250 178Q330 182 336 206Q342 240 338 268Q334 284 326 268Q324 238 310 234Q296 262 300 296Q296 312 288 296Q284 250 262 240Q226 246 196 238Q184 262 184 284Q178 298 172 282Q172 240 156 226Q144 212 150 200Z', D.lin('#e8a24a', '#9a4f14'), 'opacity=".9"') + put(blueberry, [(190, 186), (214, 172), (240, 184), (266, 170), (292, 188), (228, 198), (262, 200), (246, 158)], 1.35) + put(basil, [(286, 160)], .8) + gloss(5, 60)
@plat
def omelette_feta():
    d = 'M92 262Q96 150 230 142Q372 140 392 236Q398 268 372 276Q240 300 120 292Q92 288 92 262Z'
    o = pa(d, '#0a0508', 'opacity=".45" transform="translate(6 12)"') + pa(d, D.lin('#ffe28a', '#dd9a2c')) + ''.join(pa(blob(u(8, 24), 8, .3, .5), '#b86a1c', f'opacity="{u(.18,.4):.2f}" transform="translate({f(u(140,350))} {f(u(170,260))})"') for _ in range(14))
    return plate(o + put(spinach, [(x, 286 + 7 * math.sin(x)) for x in range(130, 372, 26)], .85) + put(feta, [(x, 290 + 9 * math.sin(x * 2)) for x in range(140, 366, 24)], .9) + pa('M150 178Q230 150 330 176', 'none', 'stroke="#fff3c4" stroke-width="6" stroke-linecap="round" opacity=".5"') + flecks(24, 90) + put(cherry, [(196, 356), (238, 372), (282, 358)], 1.1))
@plat
def toast_avocat():
    t = lambda: pa(blob(62, 12, .08, 1.35), D.rad('#d3e78a', '#7ba53c', '#a9cc5c'), 'transform="translate(0 -8)"') + ''.join(el(u(2, 6), u(2, 4), '#e9f3b4', u(-44, 44), u(-70, 60), 'opacity=".55"') for _ in range(22)) + at(-12, -42, egghalf(1.35), -10) + at(12, 34, egghalf(1.35), 14) + ''.join(at(x, y, cherry(), 0, .85) for x, y in ((44, -8), (-44, 8))) + ''.join(at(u(-52, 52), u(-80, 70), sesame(), u(0, 180), 1.2) for _ in range(34)) + ''.join(at(u(-50, 50), u(-80, 70), fleck()) for _ in range(10))
    return board(toast(t(), 146, 252, -6, 1.2) + toast(t(), 334, 262, 7, 1.2))
@plat
def bowl_skyr(): return bowl(spread('#f6f2f4', 184) + pa(f'M{C-90} {C+10}Q{C-20} {C-60} {C+60} {C-10}T{C+120} {C+60}', 'none', 'stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".6"') + seg(oatflake, 90, 200, 84, 1.5, 72, 8) + seg(almond, 9, 200, 84, 1, 62, 24) + fan(banana, 6, 268, 340, -10, 26, 1.15) + seg(blueberry, 15, -40, 92, 1.25, 62, 22) + pa(f'M150 150Q230 230 330 210', 'none', 'stroke="#e0963a" stroke-width="5" stroke-linecap="round" opacity=".75"'))
@plat
def pain_perdu():
    sl = lambda: ''.join(pa(blob(u(6, 20), 8, .3), '#9a5520', f'opacity="{u(.2,.45):.2f}" transform="translate({f(u(-50,50))} {f(u(-90,80))})"') for _ in range(16))
    return plate(toast(sl(), 178, 250, -16, .98) + toast(sl(), 300, 236, 10, .98) + fan(apple, 7, 236, 304, 4, 22, 1.25) + at(238, 190, pa(blob(46, 12, .1), D.rad('#ffffff', '#cfc6d8', '#f4eff6'))) + swirl('#c9781f', 74, 8) + dust('#8a4a1c', 80, 120))
W = lambda *fns: board(at(148, 272, wrapcut(inside(*fns), 0, 0, -11), 0, 1.36) + at(334, 284, wrapcut(inside(*fns), 0, 0, 10), 0, 1.36))
@plat
def wrap_matin(): return W(scramble, scramble, dice('#e98f8f', 9), dice('#d8402f', 7), shred)
@plat
def poulet_teriyaki(): return bowl(spread('#2a1c16', 186) + rice(172, 176, 122) + seg(broccoli, 7, 10, 112, 1.1, 74, 38) + put(lambda: morsel('#b8621f', u(20, 25), .45), disc(11, 86, 34, 214, 322), 1.12) + gloss(12, 70, '#ffe2b0') + seeds(60, 160))
@plat
def curry_poulet(): return bowl(spread('#d98a2b', 186) + rice(150, 180, 112) + put(chicken, disc(16, 112, 40, 288, 280), 1.3) + put(lambda: strip('#d8402f', 24, 9), disc(7, 100, 38, 292, 280)) + gloss(20, 150, '#ffe9b8') + pa('M230 380Q300 392 360 330', 'none', 'stroke="#fff3da" stroke-width="7" stroke-linecap="round" opacity=".6"') + put(herb, disc(14, 130, 26), 1.3))
@plat
def poulet_roti_patate(): return plate(put(lambda: cube('#ee8433', 15, .45), disc(26, 84, 27, 158, 180)) + put(greenbean, disc(12, 60, 14, 330, 172), 1.05) + at(236, 316, fillet('#cf7430'), -8, 1.4) + dust('#8d2c10', 70, 60) + at(346, 280, el(37, 37, D.lin('#50476a', '#1d1829')) + el(30, 30, D.rad('#ffffff', '#cfc6d8', '#f5f0f6'))) + flecks(18, 150))
@plat
def bolognaise(): return bowl(strands('#f0cd7c', 188, 190, 9) + at(C, C - 4, pa(blob(98, 14, .1), D.rad('#d8492c', '#6e1c10', '#a83019'))) + put(mince, disc(110, 92, 10, C, C - 4), 1.3) + put(dice('#ee8433', 6), disc(9, 78, 24)) + gloss(10, 80, '#ffc9a0') + put(shave, disc(9, 56, 20, C, C - 10), 1.1) + put(basil, [(246, 196), (222, 214)], 1.2))
@plat
def pates_thon(): return bowl(spread('#b5391f', 186) + put(penne, disc(78, 168, 19), 1.2) + put(lambda: morsel('#d9b196', u(13, 19), .25), disc(12, 130, 46)) + put(olive, disc(15, 146, 38), 1.15) + gloss(16, 140, '#ffb090') + flecks(40, 160))
@plat
def pates_pesto(): return bowl(spread('#5d7a2e', 186) + put(lambda: penne().replace('#fdeab2', '#e9eaa0'), disc(74, 168, 19), 1.2) + put(chicken, disc(9, 128, 56), 1.05) + put(cherry, disc(9, 140, 58), 1.15) + put(spinach, disc(6, 130, 70), .9) + flecks(70, 165) + put(shave, disc(7, 90, 34)))
@plat
def dahl(): return bowl(spread('#e09a2c', 186) + put(lambda: lentil('#ef9a3a'), disc(260, 172, 8)) + rice(162, 172, 96) + pa('M200 330Q270 270 340 320T400 250', 'none', 'stroke="#fff3da" stroke-width="9" stroke-linecap="round" opacity=".75"') + put(spinach, disc(6, 80, 40, 310, 320), .8) + put(herb, disc(12, 120, 26), 1.3) + gloss(12, 150, '#ffe9b8'))
@plat
def chili(): return bowl(spread('#8f2616', 186) + rice(158, 168, 100) + put(mince, disc(120, 105, 12, 292, 288), 1.35) + put(bean, disc(20, 115, 27, 288, 286), 1.2) + put(corn, disc(18, 115, 22, 288, 286), 1.25) + put(dice('#d8402f', 8), disc(8, 105, 34, 288, 286)) + gloss(12, 140, '#ffb090') + put(herb, disc(9, 110, 30), 1.4))
@plat
def saumon_quinoa(): return plate(grains('#e8d3a0', 160, 206, 98, 3.4) + flecks(20, 120) + put(broccoli, disc(8, 72, 38, 330, 174), 1.1) + at(248, 330, salmon(1.2), -7, 1.1) + at(366, 300, citrus(), 12, 1.15) + flecks(12, 120))
@plat
def bowl_saumon(): return bowl(rice(C, C, 184) + put(lambda: cube('#ef8150', 20, .3), disc(14, 82, 33, 160, 162), 1.15) + fan(avoslice, 9, 326, 160, 28, 17, 1.3) + put(cucumber, disc(13, 80, 28, 322, 320), 1.4) + put(lambda: strip('#ee8433', 38, 8), disc(26, 66, 9, 158, 324)) + seeds(70, 165) + put(lambda: cube('#ffffff', 1), []) + at(246, 250, citrus('#a8d04a'), 0, .95))
@plat
def cabillaud_tomate(): return plate(rice(150, 190, 92) + at(276, 300, pa(blob(122, 14, .08, .78), D.rad('#e2583a', '#8a2212', '#c0391f'))) + at(272, 288, whitefish(), -9, 1.25) + put(olive, disc(11, 100, 34, 280, 316), 1.2) + put(lambda: ring('#d99a6a', 14), disc(4, 90, 40, 280, 320)) + put(basil, [(262, 270), (290, 276)], 1.15) + gloss(8, 130, '#ffc0a0'))
@plat
def crevettes_nouilles(): return bowl(strands('#efe0c0', 188, 190, 7) + put(lambda: strip('#d8402f', 32, 9), disc(11, 150, 50)) + put(lambda: strip('#ee8433', 28, 6), disc(14, 150, 40)) + put(scramble, disc(6, 130, 66)) + put(shrimp, disc(11, 138, 58), 1.35) + put(cashew, disc(8, 140, 60), 1) + put(herb, disc(10, 140, 40), 1.4) + at(352, 330, citrus('#a8d04a'), 0, 1))
@plat
def boeuf_poivrons(): return bowl(spread('#24150f', 186) + rice(160, 170, 110) + put(beefbit, disc(18, 112, 32, 282, 290), 1.2) + put(lambda: strip('#d8402f', 32, 11), disc(8, 112, 44, 282, 290)) + put(lambda: strip('#f0a83a', 30, 11), disc(5, 112, 56, 282, 290)) + put(lambda: strip('#efd9c2', 22, 6), disc(6, 105, 42, 282, 290)) + gloss(18, 140, '#ffdcb0') + seeds(26, 150))
@plat
def burger_maison():
    o = el(150, 18, '#05040a', 214, 412, 'opacity=".5"')
    o += pa('M78 356L350 356Q356 402 320 408L108 408Q72 402 78 356Z', D.lin('#e2a65a', '#9a5a22')) + pa('M66 336Q90 352 110 340T156 344T204 338T252 346T300 338T362 336Q372 356 344 360L84 360Q56 356 66 336Z', '#7ebb4c')
    o += f'<rect x="70" y="290" width="288" height="50" rx="24" fill="{D.lin("#8a4a2a","#45200f")}"/>' + ''.join(el(u(3, 8), u(2, 4), R.choice(['#3b1a0c', '#a55d36']), u(86, 342), u(298, 334), 'opacity=".6"') for _ in range(34))
    o += pa('M64 282L364 282L340 296L318 322L292 298L214 298L186 330L158 298L104 298L86 312Z', D.lin('#ffd766', '#f0a42c'))
    o += ''.join(f'<rect x="{x}" y="258" width="126" height="24" rx="11" fill="{D.lin("#ec5a40","#b02a1e")}"/>' for x in (84, 220)) + ''.join(pa(f'M{x} 256q22 -14 44 0', 'none', 'stroke="#c56ab2" stroke-width="7" stroke-linecap="round"') for x in (96, 150, 206, 262, 306))
    o += pa('M72 248Q70 118 214 112Q358 118 356 248Q356 260 340 260L88 260Q72 260 72 248Z', D.rad('#f3bd6c', '#9c5620', '#d8903e')) + ''.join(at(x, y, el(5, 3, '#fdf0cc'), r) for x, y, r in ((130, 168, -30), (168, 144, -10), (214, 134, 0), (258, 146, 14), (298, 170, 30), (150, 200, -20), (200, 176, 8), (244, 184, -8), (286, 206, 20), (112, 214, -40), (322, 214, 40))) + pa('M106 200Q126 146 190 132', 'none', 'stroke="#fff2cf" stroke-width="9" stroke-linecap="round" opacity=".45"')
    return o + ''.join(at(x, y, potato(), r, 1.05) for x, y, r in ((392, 392, -20), (420, 350, 40), (384, 356, 8), (412, 404, 14)))
@plat
def fajitas(): return board(at(C, C, pa(blob(186, 18, .03), '#0a0508', 'opacity=".45" transform="translate(5 10)"') + tortilla(184)) + put(chicken, disc(11, 116, 40), 1.2) + put(lambda: strip('#d8402f', 36, 12), disc(9, 118, 40)) + put(lambda: strip('#f0a83a', 32, 12), disc(6, 118, 50)) + put(lambda: ring('#b05aa0', 18), disc(5, 100, 50)) + fan(avoslice, 5, 172, 316, -18, 16, 1) + at(312, 176, pa(blob(32, 9, .14), D.rad('#fff', '#d2c8da', '#f6f2f7'))) + put(herb, disc(12, 130, 30), 1.4) + at(396, 390, citrus('#a8d04a'), 0, 1.1))
def pizza():
    r = 104
    return pa(blob(r, 16, .03), '#0a0508', 'opacity=".45" transform="translate(5 9)"') + pa(blob(r, 16, .03), D.rad('#f6d79c', '#a8682c', '#dca35a')) + pa(blob(r * .84, 14, .05), D.rad('#e2583a', '#962612', '#c63c20')) + ''.join(at(x, y, pa(blob(u(17, 27), 9, .2), D.rad('#fffbe8', '#e6c078', '#fbeec4')), 0) for x, y in disc(8, 66, 32, 0, 0)) + ''.join(at(x, y, fn(), u(0, 360), k) for (x, y), (fn, k) in zip(disc(15, 72, 24, 0, 0), [(lambda: pa(blob(13, 7, .2), D.lin('#f2a6a0', '#d0706c')), 1), (mushroom, .95), (basil, .8)] * 5)) + ''.join(at(u(-70, 70), u(-70, 70), fleck()) for _ in range(16))
@plat
def pizza_pita(): return board(at(158, 180, pizza()) + at(320, 304, pizza()))
@plat
def gnocchis_epinards(): return bowl(spread('#efdfb8', 186) + put(gnocchi, disc(56, 164, 25), 1.25) + put(chicken, disc(9, 140, 60), 1) + put(spinach, disc(14, 150, 46), .9) + put(shave, disc(8, 110, 40)) + flecks(24, 150) + dust('#2a1c14', 50, 160))
@plat
def hachis_patate():
    o = f'<rect x="40" y="62" width="400" height="372" rx="70" fill="#05040a" opacity=".5"/><rect x="40" y="52" width="400" height="372" rx="70" fill="{D.lin("#5a5074","#1b1626",.4,1)}"/><rect x="62" y="74" width="356" height="328" rx="52" fill="{D.lin("#f3a146","#c4641c",.3,1)}"/>'
    for i in range(9): o += pa(f'M82 {104+i*34}q22 -18 44 0t44 0t44 0t44 0t44 0t44 0t44 0', 'none', 'stroke="#ffcf83" stroke-width="7" stroke-linecap="round" opacity=".55"') + pa(f'M82 {112+i*34}q22 -18 44 0t44 0t44 0t44 0t44 0t44 0t44 0', 'none', 'stroke="#a5490f" stroke-width="4" stroke-linecap="round" opacity=".4"')
    o += ''.join(at(u(90, 390), u(100, 380), pa(blob(u(9, 26), 8, .3), R.choice(['#ffd672', '#a8540f', '#f6b340'])), 0).replace('<g ', f'<g opacity="{u(.35,.75):.2f}" ') for _ in range(56))
    d = 'M250 412Q240 330 262 268Q340 262 420 282L420 350Q418 402 366 402Z'
    return o + pa(d, '#5a1f10') + ''.join(at(u(272, 400), u(286, 392), mince(), 0, 1.5) for _ in range(70)) + ''.join(at(u(280, 396), u(290, 388), dice('#ee8433', 6)()) for _ in range(7)) + flecks(24, 150)
@plat
def riz_saute(): return bowl(rice(C, C, 184, '#eed9ae') + put(scramble, disc(13, 150, 42), 1.1) + put(dice('#e98f8f', 10), disc(18, 156, 34)) + put(pea, disc(30, 164, 24), 1.05) + put(dice('#ee8433', 7), disc(20, 160, 28)) + put(lambda: ring('#6fae55', 8), disc(16, 150, 30)) + dust('#5a3414', 60, 165) + gloss(10, 150))
@plat
def salade_lentilles(): return bowl(put(salad, disc(20, 176, 40), 1.3) + put(lambda: lentil('#6f6a3c'), disc(330, 138, 7), 1.15) + put(lambda: strip('#ee8433', 18, 5), disc(14, 125, 28)) + put(lambda: ring('#b05aa0', 14), disc(6, 115, 46)) + put(feta, disc(12, 120, 40), 1.15) + at(180, 200, egghalf(1.5), -20) + at(290, 196, egghalf(1.5), 24) + at(238, 310, egghalf(1.5), 4) + flecks(30, 150))
@plat
def taboule_boulgour(): return bowl(grains('#d9b06c', C, C, 184, 4.2, 1500) + put(chick, disc(24, 162, 34), 1.15) + put(dice('#d8402f', 9), disc(20, 164, 36)) + put(dice('#a9d27c', 9), disc(18, 164, 38)) + put(feta, disc(12, 150, 50), 1.1) + put(herb, disc(40, 170, 20), 1.1) + at(340, 146, citrus(), 0, 1.05))
@plat
def wrap_thon(): return W(lambda: morsel('#d9b196', 13, .2), corn, salad, lambda: strip('#ee8433', 14, 5), dice('#b5d56a', 9))
@plat
def tortilla_(): return None
def _tortilla():
    r = 158; d = pa(blob(r, 18, .02), '#0a0508', 'opacity=".45" transform="translate(6 14)"') + el(r, r, '#b9782c', 0, 8) + pa(blob(r, 18, .015), D.rad('#ffe08a', '#c27a24', '#efb548')) + ''.join(at(x, y, pa(blob(u(16, 30), 8, .25, .75), R.choice(['#f8d98a', '#d9983a', '#fbe6a4'])), u(0, 180)).replace('<g ', '<g opacity=".55" ') for x, y in disc(30, 132, 32, 0, 0)) + ''.join(pa(blob(u(7, 18), 8, .3), '#8f4d14', f'opacity="{u(.15,.4):.2f}" transform="translate({f(u(-105,105))} {f(u(-105,105))})"') for _ in range(18))
    cut = 'M0 0L190 -52L190 70Z'
    return plate(f'<mask id="m"><rect x="-240" y="-240" width="480" height="480" fill="#fff"/><path d="{cut}" fill="#000"/></mask>' + at(232, C, f'<g mask="url(#m)">{d}</g>') + at(266, 246, f'<clipPath id="w"><path d="{cut}"/></clipPath><g clip-path="url(#w)">{d}</g>' + pa('M0 0L156 61L156 79L0 16Z', '#f7dd96') + pa('M10 8L150 63', 'none', 'stroke="#d79a3c" stroke-width="3" opacity=".6"')) + put(salad, [(330, 366), (366, 346), (300, 384)], .85) + flecks(20, 130))
P['tortilla'] = _tortilla; del P['tortilla-']
@plat
def boulettes_semoule(): return bowl(grains('#f0d692', 160, 176, 118, 3) + at(286, 296, pa(blob(124, 14, .07), D.rad('#e2583a', '#8a2212', '#c0391f'))) + put(lambda: cube('#8db85a', 9), disc(12, 105, 38, 288, 296)) + put(ball, disc(7, 86, 58, 286, 292), 1.05) + gloss(12, 150, '#ffc0a0') + put(herb, disc(16, 150, 30), 1.3))
@plat
def porc_moutarde(): return plate(put(lambda: morsel('#edc877', 25, .18), disc(9, 70, 40, 158, 176), 1.05) + put(greenbean, disc(12, 58, 13, 334, 186)) + at(246, 320, pa(blob(112, 14, .08, .62), D.rad('#fbe7b4', '#c08f3c', '#eac97c'))) + ''.join(at(x, y, shade(38, 34) + el(38, 34, D.rad('#d99a62', '#7c4220', '#b26c3c')) + el(29, 25, '#e7b590', 0, 0, 'opacity=".6"'), u(-20, 20), 1.05) for x, y in ((170, 316), (236, 300), (302, 312))) + ''.join(el(2.4, 2, R.choice(['#8a5a1c', '#d9a02c']), u(150, 345), u(290, 372)) for _ in range(60)) + flecks(18, 140))
@plat
def tofu_sesame(): return bowl(spread('#241710', 186) + rice(166, 172, 112) + put(broccoli, disc(6, 66, 38, 336, 200), 1.05) + put(lambda: cube('#c9782e', 18, .5), disc(13, 92, 38, 236, 324), 1.15) + gloss(14, 110, '#ffdcb0') + seeds(110, 165))
@plat
def soupe_chiches(): return bowl(spread('#cf6a2c', 186) + put(chick, disc(26, 158, 38), 1.2) + put(lambda: cube('#edc877', 12), disc(13, 156, 50)) + put(lambda: coin('#ee8433', 12, '#ffb25c'), disc(10, 156, 54)) + put(spinach, disc(9, 150, 56), .95) + pa('M130 250Q200 200 270 250T370 220', 'none', 'stroke="#f7c23c" stroke-width="5" stroke-linecap="round" opacity=".7"') + gloss(20, 160, '#ffd9b0') + dust('#6e2c10', 60, 160))
@plat
def patate_farcie():
    d = 'M58 250Q72 132 236 122Q408 130 424 244Q412 356 240 366Q74 358 58 250Z'
    return plate(pa(d, '#0a0508', 'opacity=".45" transform="translate(6 12)"') + pa(d, D.lin('#b0572c', '#6b2c18')) + pa('M92 246Q110 162 238 154Q372 162 390 242Q374 324 240 334Q108 326 92 246Z', D.rad('#ffb052', '#d0661c', '#f08c30')) + ''.join(at(x, y, fn(), u(0, 360), k) for (x, y), (fn, k) in zip([(C + (a - C) * 1.35, C + (b - C) * .78) for a, b in disc(58, 92, 15)], [(bean, 1.05), (corn, 1.2), (bean, 1.05), (dice('#d8402f', 7), 1)] * 15)) + ''.join(at(u(150, 330), u(190, 300), shred(), u(0, 180), 1.1) for _ in range(34)) + at(238, 232, pa(blob(34, 10, .14), D.rad('#fff', '#cfc6d8', '#f6f2f7'))) + put(herb, disc(12, 90, 24), 1.35))
@plat
def shake_masse(): return glass('#d6a873', 0, straw(276, '#9b7bff') + ''.join(at(x, y, banana(), 0, 1.1) for x, y in ((196, 104), (226, 96))) + pa('M176 116Q220 132 262 116T316 118', 'none', 'stroke="#9c5a24" stroke-width="7" stroke-linecap="round"') + ''.join(el(1.5, 1.5, '#7c3f16', u(170, 312), u(104, 122)) for _ in range(30)), '#a86c34')
@plat
def shake_fruits(): return glass('#dc5a86', 0, straw(280, '#efe8ff') + ''.join(at(x, y, raspberry(), 0, 1.25) for x, y in ((186, 102), (218, 94), (250, 102))) + at(202, 74, basil(), -40, .9), '#8c1c48')
@plat
def energy_balls(): return plate(''.join(at(x, y, ball('#5b3320', 50) + ''.join(at(u(-32, 32), u(-34, 28), R.choice([oatflake, nutbit])(), u(0, 360), 1) for _ in range(20)), 0) for x, y in ((166, 158), (296, 140), (120, 262), (240, 246), (362, 238), (180, 344), (304, 344))))
@plat
def muffins_myrtille():
    def m(): return el(66, 66, '#0a0508', 6, 11, 'opacity=".45"') + ''.join(at(0, 0, pa('M0 -72L9 -60L0 -50L-9 -60Z', '#4a4262'), a) for a in range(0, 360, 15)) + el(64, 64, '#3a3350') + pa(blob(58, 14, .06), D.rad('#f8d490', '#a2622a', '#dc9f52')) + ''.join(at(u(-36, 36), u(-36, 36), oatflake(), u(0, 360), 1.1) for _ in range(12)) + ''.join(at(x, y, pa(blob(14, 8, .2), '#4b2a63', 'opacity=".55"') + blueberry(), 0, 1) for x, y in disc(6, 42, 24, 0, 0))
    return board(''.join(at(x, y, m(), 0, 1.06) for x, y in ((146, 160), (320, 154), (232, 270), (118, 340), (348, 336))))
@plat
def fromage_blanc_noix(): return bowl(spread('#f8f4f5', 184) + pa(f'M{C-110} {C+30}Q{C-30} {C-70} {C+50} {C}T{C+130} {C+40}', 'none', 'stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".7"') + fan(apple, 8, 190, 200, -30, 22, 1.2) + put(walnut, disc(8, 74, 36, 300, 290), 1.25) + swirl('#e0963a', 84, 7) + dust('#8a4a1c', 100, 140))
@plat
def houmous_pita(): return plate(at(214, 226, el(138, 138, D.lin('#50476a', '#1d1829', .4, 1)) + el(128, 128, D.rad('#f8e4b6', '#b98f50', '#e6c88c'))) + ''.join(pa(f'M{214-r} 226A{r} {r*.96} 0 1 1 {214+r*.72:.0f} {226+r*.66:.0f}', 'none', 'stroke="#b98f50" stroke-width="7" stroke-linecap="round" opacity=".5"') + pa(f'M{214-r} 222A{r} {r*.96} 0 1 1 {214+r*.72:.0f} {222+r*.66:.0f}', 'none', 'stroke="#fff3d2" stroke-width="4" stroke-linecap="round" opacity=".6"') for r in (94, 62, 30)) + pa('M150 236Q190 280 260 262T290 190', 'none', 'stroke="#d9a820" stroke-width="13" stroke-linecap="round" opacity=".6"') + put(chick, disc(7, 34, 20, 214, 226), 1.2) + ''.join(el(1.5, 1.5, '#a8301a', u(130, 300), u(140, 310), 'opacity=".8"') for _ in range(50)) + ''.join(at(x, y, pa('M0 -44L44 34Q0 50 -44 34Z', '#0a0508', 'opacity=".4" transform="translate(4 7)"') + pa('M0 -44L44 34Q0 50 -44 34Z', D.rad('#fae2ae', '#b4793a', '#e2b26c')) + ''.join(pa(blob(u(3, 8), 7, .3), '#8a4c1a', f'opacity=".5" transform="translate({f(u(-16,16))} {f(u(-8,30))})"') for _ in range(5)), r) for x, y, r in ((372, 214, 50), (366, 288, 80), (318, 350, 130), (244, 382, 170))) + ''.join(at(150 + i * 13, 372 + i * 2, strip('#ee8433', 34, 10), 80 + i * 5) for i in range(5)))
@plat
def riz_au_lait(): return bowl(spread('#fbf1dc', 184) + ''.join(at(x, y, el(8.5, 3.4, R.choice(['#fffaf0', '#f0dfbe', '#fdf3de']), 0, 0, 'stroke="#cdb488" stroke-width=".8" stroke-opacity=".6"'), u(0, 180)) for x, y in disc(330, 170, 8)) + swirl('#d98f34', 78, 8) + dust('#8a4a1c', 260, 110) + gloss(8, 140))
@plat
def mug_cake():
    o = pa('M388 190Q476 190 468 262Q458 330 372 318', 'none', f'stroke="#05040a" stroke-width="34" opacity=".4" transform="translate(4 10)"') + pa('M388 190Q470 190 462 260Q452 322 372 310', 'none', 'stroke="#3c3452" stroke-width="30"') + pa('M392 182Q462 184 458 246', 'none', 'stroke="#8f7fc0" stroke-width="4" stroke-linecap="round" opacity=".6"')
    f0 = spread('#5a3220', 180) + ''.join(at(x, y, pa(blob(u(9, 22), 8, .28), R.choice(['#6d3f29', '#4a2717', '#7c4a30'])), 0) for x, y in disc(70, 160, 16)) + at(226, 226, pa(blob(56, 12, .16), D.rad('#6b3a22', '#1d0c07', '#381a10'))) + gloss(6, 50) + at(306, 312, pa(blob(42, 10, .12), D.rad('#fff', '#cfc6d8', '#f6f2f7'))) + put(choc, disc(8, 130, 40)) + dust('#2b130b', 120, 160)
    return o + f'<g transform="translate(-14 0) translate({C} {C}) scale(.88) translate({-C} {-C})">{bowl(f0, 178)}</g>'
@plat
def banana_bread():
    def sl(): return pa('M-82 -34Q-88 -78 -44 -80Q0 -96 44 -80Q88 -78 82 -34L76 66Q76 76 64 76L-64 76Q-76 76 -76 66Z', '#0a0508', 'opacity=".45" transform="translate(7 11)"') + pa('M-82 -34Q-88 -78 -44 -80Q0 -96 44 -80Q88 -78 82 -34L76 66Q76 76 64 76L-64 76Q-76 76 -76 66Z', D.lin('#8a4a1e', '#5c2d10')) + pa('M-72 -32Q-76 -68 -42 -69Q0 -84 42 -69Q76 -68 72 -32L67 58Q67 66 58 66L-58 66Q-67 66 -67 58Z', D.rad('#f6d798', '#c98d48', '#e5b46c')) + ''.join(el(u(2, 5), u(1.5, 3), '#a86a2c', u(-56, 56), u(-54, 54), 'opacity=".5"') for _ in range(38)) + ''.join(at(x, y, walnut(), u(0, 360), .8) for x, y in disc(4, 44, 34, 0, 0))
    return board(at(168, 172, sl(), -10, 1.12) + at(306, 262, sl(), 7, 1.12) + ''.join(at(x, y, banana(), 0, 1.35) for x, y in ((132, 352), (178, 372), (156, 396))) + put(walnut, [(362, 130), (392, 164)], 1.25))

def svg(k):
    global R, D
    R = random.Random(k); D = Defs(); b = P[k]()
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{S}" height="{S}" viewBox="0 0 {S} {S}">{D.out()}{b}</svg>'
if __name__ == '__main__':
    ids = sys.argv[1:] or list(P); out = os.path.join(ROOT, 'assets/plats'); os.makedirs(out, exist_ok=True)
    js = "const{Resvg}=require('@resvg/resvg-js');const fs=require('fs');for(const x of JSON.parse(fs.readFileSync(0)))fs.writeFileSync(x[1],new Resvg(x[0],{font:{loadSystemFonts:false}}).render().asPng())"
    import json, tempfile
    tmp = tempfile.mkdtemp(); subprocess.run(['node', '-e', js], input=json.dumps([[svg(k), f'{tmp}/{k}.png'] for k in ids]), text=True, check=True, cwd=ROOT)
    tot = 0
    for k in ids:
        p = f'{out}/{k}.webp'; Image.open(f'{tmp}/{k}.png').save(p, quality=82, method=4); tot += os.path.getsize(p)
    if not sys.argv[1:]: open(os.path.join(ROOT, 'src/cuisine/plats.ts'), 'w').write('// Fichier généré par scripts/cuisine/plats.py : ne pas modifier à la main.\nexport const PLATS: Record<string, number> = {\n' + '\n'.join(f"  '{k}': require('../../assets/plats/{k}.webp')," for k in P) + '\n};\n')
    print(len(ids), 'plats,', tot // 1024, 'Ko')
