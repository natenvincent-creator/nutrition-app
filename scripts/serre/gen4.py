import math, random, gen2
from gen2 import monstera, frond, vine
W, H = 390, 600
SWAY = []

def compte():
    """Mon compte : la verrière de nuit, éclairée de l'intérieur. La cloche d'Olos est posée au centre (195, 100)."""
    gen2.OX, gen2.OY = 195, 110; gen2.gid[0] = 61000
    rnd = random.Random(61); D = []; O = []
    D.append('''<linearGradient id="cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A78"/><stop offset=".3" stop-color="#33306F"/><stop offset=".56" stop-color="#1C3A4E"/><stop offset=".8" stop-color="#0F2A28"/><stop offset="1" stop-color="#0A1512"/></linearGradient>
<radialGradient id="cl" cx="195" cy="110" r="250" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#D9CBFF" stop-opacity=".62"/><stop offset=".35" stop-color="#9B7BFF" stop-opacity=".34"/><stop offset="1" stop-color="#6C47E8" stop-opacity="0"/></radialGradient>
<linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFC2F5" stop-opacity=".75"/><stop offset=".7" stop-color="#8E83BD" stop-opacity=".4"/><stop offset="1" stop-color="#8E83BD" stop-opacity="0"/></linearGradient>
<linearGradient id="cp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EDE6FF" stop-opacity=".16"/><stop offset=".5" stop-color="#EDE6FF" stop-opacity=".02"/><stop offset="1" stop-color="#EDE6FF" stop-opacity=".09"/></linearGradient>
<radialGradient id="ch" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFDDA0" stop-opacity=".75"/><stop offset=".3" stop-color="#FFB85C" stop-opacity=".25"/><stop offset="1" stop-color="#FFB85C" stop-opacity="0"/></radialGradient>
<radialGradient id="ct" cx="195" cy="262" r="150" gradientTransform="translate(0 157) scale(1 .4)" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0B0A14" stop-opacity=".62"/><stop offset="1" stop-color="#0B0A14" stop-opacity="0"/></radialGradient>''')
    O.append(f'<rect width="{W}" height="{H}" fill="url(#cs)"/>')
    # collines boisées derrière les vitres
    for yb, col, amp, sd in ((250, '#23406A', 34, 3), (300, '#1B4A4C', 30, 5), (350, '#123830', 26, 8)):
        r = random.Random(sd)
        pts = ' '.join(f'L{x} {yb - amp * abs(math.sin(x / 47 + sd)) - r.uniform(0, amp * .5):.0f}' for x in range(-10, W + 20, 9))
        O.append(f'<path d="M-10 {H} L-10 {yb} {pts} L{W + 10} {H}Z" fill="{col}" opacity=".8"/>')
    for _ in range(26):
        x, y = rnd.uniform(8, 382), rnd.uniform(4, 190); O.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{rnd.uniform(.5, 1.3):.1f}" fill="#fff" opacity="{rnd.uniform(.3, .8):.2f}"/>')
    O.append(f'<rect width="{W}" height="{H}" fill="url(#cl)"/>')
    # verrière : grande arche au centre, demi-arches sur les côtés
    def arch(x0, x1, top, bars):
        m, w = (x0 + x1) / 2, (x1 - x0) / 2
        O.append(f'<path d="M{x0} 430 V{top + w} A{w} {w} 0 0 1 {x1} {top + w} V430" fill="url(#cp)" stroke="url(#cr)" stroke-width="2.4"/>')
        for b in bars:
            dx = b * w; y = top + w - math.sqrt(max(0, w * w - dx * dx)); O.append(f'<path d="M{m + dx:.0f} 430 L{m + dx + .01:.2f} {y:.0f}" stroke="url(#cr)" stroke-width="1.1"/>')
        O.append(f'<path d="M{x0} {top + w} H{x1} M{x0} 330 H{x1}" stroke="#CFC2F5" stroke-opacity=".3" stroke-width="1.1"/>')
        O.append(f'<path d="M{m - w * .6:.0f} {top + w} A{w * .6:.0f} {w * .6:.0f} 0 0 1 {m + w * .6:.0f} {top + w}" fill="none" stroke="#CFC2F5" stroke-opacity=".28"/>')
    arch(62, 328, -14, (-.6, 0, .6)); arch(-92, 54, 40, (0, .5)); arch(336, 482, 40, (-.5, 0))
    # deux lampes chaudes
    for x, y in ((30, 96), (360, 74)):
        O.append(f'<path d="M{x} 0 V{y - 12}" stroke="#CFC2F5" stroke-opacity=".5"/><circle cx="{x}" cy="{y}" r="58" fill="url(#ch)"/><path d="M{x - 11} {y} Q{x - 10} {y - 13} {x} {y - 13} Q{x + 10} {y - 13} {x + 11} {y}Z" fill="#5B5474" stroke="#D6CDEE" stroke-width=".8"/><circle cx="{x}" cy="{y + 2}" r="4.4" fill="#FFE9C2"/>')
    O.append(f'<rect width="{W}" height="{H}" fill="url(#ct)"/>')
    add = lambda t: (D.append(t[0]), O.append(t[1]))
    add(vine(8, 0, 150, rnd, '#5FC79B', '#1D5A45')); add(vine(330, 0, 110, rnd, '#5FC79B', '#1D5A45'))
    # feuillage : au fond bleuté, devant vert éclairé
    for x, y, L, a in ((-6, 340, 170, -62), (396, 330, 180, -120)): add(frond(x, y, L, a, '#4F8FA0', '#1B3F55', rnd, .3 if x < 0 else -.3))
    for x, y, L, a, cu in ((-10, 380, 160, -38, .5), (-8, 400, 130, -15, .4), (402, 380, 160, -142, -.5), (400, 404, 130, -165, -.4)): add(frond(x, y, L, a, '#6FDCAB', '#17503C', rnd, cu))
    for x, y, s, a in ((-30, 440, 120, -42), (420, 446, 124, -138)): add(monstera(x, y, s, a, '#3FAE82', '#0F3A2C', '#A6F0CF', rnd))
    for _ in range(12):
        x, y = rnd.choice((rnd.uniform(10, 95), rnd.uniform(295, 380))), rnd.uniform(130, 420); O.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="5" fill="#C9FFE6" opacity=".14"/><circle cx="{x:.0f}" cy="{y:.0f}" r="1.5" fill="#E9FFF5"/>')
    return '<defs>' + ''.join(D) + '</defs>' + ''.join(O)
