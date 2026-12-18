"""Holmos — génère la police maison (squelettes géométriques + fente de lumière)."""
import math, sys
from shapely.geometry import LineString, Point, Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely.geometry.polygon import orient
from shapely import affinity

CAP, XH, ASC, DESC = 700, 520, 740, -210
OV = 12        # dépassement optique des rondeurs
N = 2.9       # exposant de super-ellipse (rondeurs légèrement tendues)

def se(cx, cy, rx, ry, a0, a1, n=N, steps=None):
    """Arc de super-ellipse de a0 à a1 (degrés, 0 = droite, 90 = haut)."""
    steps = steps or max(8, int(abs(a1 - a0) / 2.5))
    pts = []
    for i in range(steps + 1):
        a = math.radians(a0 + (a1 - a0) * i / steps)
        c, s = math.cos(a), math.sin(a)
        pts.append((cx + rx * math.copysign(abs(c) ** (2 / n), c), cy + ry * math.copysign(abs(s) ** (2 / n), s)))
    return pts

class G:
    def __init__(self, s):
        self.s, self.h = s, s / 2
        self.parts = []
        self.clip = None
    def line(self, *pts, join=2):
        self.parts.append(LineString(pts).buffer(self.h, cap_style=2, join_style=join, mitre_limit=3)); return self
    def path(self, pts, join=1):
        self.parts.append(LineString(pts).buffer(self.h, cap_style=2, join_style=join, mitre_limit=3)); return self
    def ring(self, cx, cy, rx, ry, n=N):
        p = se(cx, cy, rx, ry, 0, 360, n, 180)
        outer = Polygon(se(cx, cy, rx + self.h, ry + self.h, 0, 360, n, 180))
        inner = Polygon(se(cx, cy, max(1, rx - self.h), max(1, ry - self.h), 0, 360, n, 180))
        self.parts.append(outer.difference(inner)); return self
    def dot(self, cx, cy, r=None):
        r = r or self.s * 0.62
        self.parts.append(Point(cx, cy).buffer(r, 32)); return self
    def shape(self):
        g = unary_union(self.parts)
        if self.clip is not None: g = g.intersection(self.clip)
        return g

# ---------------------------------------------------------------- glyphes
def glyphs(s):
    h = s / 2
    o = {}
    def ob(cx, cy, rx, ry):  # bowl as ring centerline radii
        return (cx, cy, rx, ry)
    # ---------- chiffres (chasse fixe 600) ----------
    W = 600; L, R = 50 + h, 550 - h
    cx = 300
    g = G(s).ring(cx, CAP / 2, (R - L) / 2, CAP / 2 - h + OV); o['zero'] = (g, W)
    g = G(s).line((330, 0), (330, CAP - h), (175, CAP - 150), join=2); g.clip = box(-50, -50, 700, CAP); o['one'] = (g, W)
    # 2
    t = se(cx - 5, 515, (R - L) / 2 - 5, 185 - h + OV, 168, -38)
    g = G(s).path(t + [(L, h)]).line((L - h, h), (R + h, h)); o['two'] = (g, W)
    # 3
    ry1 = (CAP - h + OV - 372) / 2; c1 = 372 + ry1
    ry2 = (372 + h - (h - OV)) / 2 - h; c2 = 372 - ry2 - 0
    ry2 = (372 - (h - OV)) / 2; c2 = 372 - ry2
    top = se(cx - 8, c1, (R - L) / 2 - 22, ry1, 160, -90)
    bot = se(cx, c2, (R - L) / 2, ry2, 90, -162)
    g = G(s).path(top).path(bot).line((top[-1][0] - 60, 372), (top[-1][0], 372)); o['three'] = (g, W)
    # 4
    sx = 425
    g = G(s).line((sx, 0), (sx, CAP - h)).line((sx, CAP - h), (L, 225), (R + h - 5, 225), join=2); g.clip = box(-50, -50, 700, CAP); o['four'] = (g, W)
    # 5
    bry = (430 - (h - OV)) / 2; bcy = 430 - bry
    bowl = se(cx + 5, bcy - 5, (R - L) / 2 - 5, bry, 140, -160)
    g = G(s).line((R - 10, CAP - h), (L + 22, CAP - h), (L + 10, bowl[0][1] + 6), join=2).path(bowl); o['five'] = (g, W)
    # 6
    bry = (440 - (h - OV)) / 2; bcy = h - OV + bry
    g6 = G(s).ring(cx, bcy, (R - L) / 2, bry)
    p = se(cx, bcy, (R - L) / 2, bry, 150, 150, steps=1)[0]
    g6.line((p[0] + 4, p[1]), (395, CAP - h + 4)); g6.clip = box(-50, -50, 700, CAP); o['six'] = (g6, W)
    # 9 = 6 tourné
    o['nine'] = ('rot', 'six', W)
    # 7
    g = G(s).line((L - h, CAP - h), (R, CAP - h), (215, 0), join=2); g.clip = box(-50, 0, 700, CAP); o['seven'] = (g, W)
    # 8
    mid = 385
    ry1 = (CAP - h + OV - mid) / 2; ry2 = (mid - (h - OV)) / 2
    g = G(s).ring(cx, mid + ry1, (R - L) / 2 - 30, ry1).ring(cx, mid - ry2, (R - L) / 2, ry2); o['eight'] = (g, W)

    # ---------- capitales ----------
    def cap(name, w, build):
        g = G(s); build(g, 40 + h, w - 40 - h); o[name] = (g, w)
    CH = CAP - h
    cap('H', 640, lambda g, l, r: g.line((l, 0), (l, CAP)).line((r, 0), (r, CAP)).line((l, 385), (r, 385)))
    cap('I', 220, lambda g, l, r: g.line(((l + r) / 2, 0), ((l + r) / 2, CAP)))
    def O_(g, l, r): g.ring((l + r) / 2, CAP / 2, (r - l) / 2, CAP / 2 - h + OV)
    cap('O', 700, O_)
    cap('L', 500, lambda g, l, r: g.line((l, CAP), (l, h), (r + h, h), join=2))
    def M_(g, l, r):
        g.line((l, 0), (l, CH), ((l + r) / 2, 130), (r, CH), (r, 0), join=2); g.clip = box(-50, -50, 2000, CAP)
    cap('M', 800, M_)
    def S_(g, l, r):
        mid = 372
        ry1 = (CAP - h + OV - mid) / 2; ry2 = (mid - (h - OV)) / 2
        g.path(se((l + r) / 2, mid + ry1, (r - l) / 2 - 12, ry1, 15, 270) + se((l + r) / 2, mid - ry2, (r - l) / 2, ry2, 90, -195)[1:])
    cap('S', 560, S_)
    cap('E', 520, lambda g, l, r: g.line((r + h, CH), (l, CH), (l, h), (r + h, h), join=2).line((l, 385), (r - 20, 385)))
    cap('F', 500, lambda g, l, r: g.line((r + h, CH), (l, CH), (l, 0), join=2).line((l, 370), (r - 30, 370)))
    def T_(g, l, r): g.line((l - h, CH), (r + h, CH)).line(((l + r) / 2, 0), ((l + r) / 2, CH))
    cap('T', 540, T_)
    def A_(g, l, r):
        c = (l + r) / 2
        g.line((l - 15, 0), (c, CAP + 60), (r + 15, 0), join=2).line((l + 95, 215), (r - 95, 215)); g.clip = box(-50, 0, 2000, CAP)
    cap('A', 660, A_)
    def V_(g, l, r):
        c = (l + r) / 2
        g.line((l - 15, CAP), (c, -60), (r + 15, CAP), join=2); g.clip = box(-50, 0, 2000, CAP)
    cap('V', 640, V_)
    def W_(g, l, r):
        q = (r - l) / 4
        g.line((l - 10, CAP), (l + q, -60), (l + 2 * q, CAP - 40), (l + 3 * q, -60), (r + 10, CAP), join=2); g.clip = box(-50, 0, 2000, CAP)
    cap('W', 900, W_)
    def N_(g, l, r):
        g.line((l, 0), (l, CH + 50), (r, -50 + h), (r, CAP), join=2); g.clip = box(-50, 0, 2000, CAP)
    cap('N', 650, N_)
    def U_(g, l, r):
        rr = (r - l) / 2; g.path([(l, CAP)] + se((l + r) / 2, 260, rr, 260 - h + OV, 180, 360)[0:] + [(r, CAP)])
    cap('U', 640, U_)
    def C_(g, l, r):
        g.path(se((l + r) / 2, CAP / 2, (r - l) / 2, CAP / 2 - h + OV, 42, 318))
    cap('C', 620, C_)
    def G_(g, l, r):
        cxx = (l + r) / 2
        arc = se(cxx, CAP / 2, (r - l) / 2, CAP / 2 - h + OV, 42, 360)
        g.path(arc).line((cxx + 25, 330), (r + h, 330))
        g.line((r, 330), (r, 140))
    cap('G', 660, G_)
    def D_(g, l, r):
        k = 0.42 * (r - l)
        g.path([(l + k, CH), (l, CH), (l, h), (l + k, h)] , join=2)
        g.path(se(l + k, CAP / 2, (r - l) - k, CAP / 2 - h, 90, -90))
    cap('D', 660, D_)
    def P_(g, l, r):
        k = 0.45 * (r - l); top = CH; bot = 300
        g.line((l, 0), (l, CH), (l + k, CH), join=2).line((l, bot), (l + k, bot))
        g.path(se(l + k, (top + bot) / 2, (r - l) - k, (top - bot) / 2, 90, -90))
    cap('P', 580, P_)
    def R_(g, l, r):
        P_(g, l, r - 10); g.line((l + 0.45 * (r - l), 300), (r + 10, 0)); g.clip = box(-50, 0, 2000, CAP)
    cap('R', 600, R_)
    def B_(g, l, r):
        k = 0.4 * (r - l); mid = 390
        g.line((l, h), (l, CH), (l + k, CH), join=2).line((l, mid), (l + k + 20, mid)).line((l, h), (l + k + 20, h))
        g.path(se(l + k, (CH + mid) / 2, (r - l) - k - 40, (CH - mid) / 2, 90, -90))
        g.path(se(l + k + 20, (mid + h) / 2, (r - l) - k - 20, (mid - h) / 2, 90, -90))
    cap('B', 600, B_)
    def J_(g, l, r):
        g.path([(r, CAP)] + se((l + r) / 2, 250, (r - l) / 2, 250 - h + OV, 0, -170))
    cap('J', 480, J_)
    def K_(g, l, r):
        g.line((l, 0), (l, CAP)).line((r + 10, CAP), (l + h, 250), join=2).line((l + 0.38 * (r - l) + 20, 395), (r + 20, 0)); g.clip = box(-50, 0, 2000, CAP)
    cap('K', 600, K_)
    def X_(g, l, r):
        g.line((l - 10, CAP), (r + 10, 0)).line((r + 10, CAP), (l - 10, 0)); g.clip = box(-50, 0, 2000, CAP)
    cap('X', 620, X_)
    def Y_(g, l, r):
        c = (l + r) / 2
        g.line((l - 10, CAP), (c, 330), (r + 10, CAP), join=2).line((c, 0), (c, 335)); g.clip = box(-50, 0, 2000, CAP)
    cap('Y', 620, Y_)
    def Z_(g, l, r):
        g.line((l, CH), (r, CH), (l, h), (r + h, h), join=2).line((l - h, CH), (l, CH))
    cap('Z', 560, Z_)
    def Q_(g, l, r):
        O_(g, l, r); g.line((l + 0.62 * (r - l), 170), (r + 30, -40)); g.clip = box(-50, -60, 2000, CAP + OV)
    cap('Q', 700, Q_)

    # ---------- minuscules ----------
    def low(name, w, build):
        g = G(s); build(g, 40 + h, w - 40 - h); o[name] = (g, w)
    XB = XH / 2
    def bowl(g, l, r): g.ring((l + r) / 2, XB, (r - l) / 2, XB - h + OV)
    low('o', 570, bowl)
    low('a', 580, lambda g, l, r: (bowl(g, l, r), g.line((r, 0), (r, XH))))
    low('d', 580, lambda g, l, r: (bowl(g, l, r), g.line((r, 0), (r, ASC))))
    low('b', 580, lambda g, l, r: (bowl(g, l, r), g.line((l, 0), (l, ASC))))
    low('p', 580, lambda g, l, r: (bowl(g, l, r), g.line((l, DESC), (l, XH))))
    low('q', 580, lambda g, l, r: (bowl(g, l, r), g.line((r, DESC), (r, XH))))
    def g_(g, l, r):
        bowl(g, l, r); g.path([(r, XH)] + [(r, 0)] + se((l + r) / 2, 0, (r - l) / 2, 175 - h + OV + 25, 0, -165)[1:])
    low('g', 580, g_)
    low('c', 520, lambda g, l, r: g.path(se((l + r) / 2, XB, (r - l) / 2, XB - h + OV, 45, 315)))
    def e_(g, l, r):
        cxx = (l + r) / 2
        g.path([(l + 5, 250)] + [(r, 250)] + se(cxx, XB, (r - l) / 2, XB - h + OV, 0, 318)[1:], join=2)
    low('e', 560, e_)
    def sh(g, x0, x1, top=XH):  # épaule n
        rr = (x1 - x0) / 2
        g.path([(x0, 330)] + se(x0 + rr, 300, rr, top - h - 300 + OV, 180, 0) + [(x1, 0)])
    low('n', 580, lambda g, l, r: (g.line((l, 0), (l, XH)), sh(g, l, r)))
    low('h', 580, lambda g, l, r: (g.line((l, 0), (l, ASC)), sh(g, l, r)))
    def m_(g, l, r):
        mm = (l + r) / 2
        g.line((l, 0), (l, XH)); sh(g, l, mm); sh(g, mm, r)
    low('m', 860, m_)
    def u_(g, l, r):
        rr = (r - l) / 2
        g.path([(l, XH), (l, 220)] + se(l + rr, 220, rr, 220 - h + OV, 180, 360)).line((r, 0), (r, XH))
    low('u', 580, u_)
    low('l', 200, lambda g, l, r: g.line(((l + r) / 2, 0), ((l + r) / 2, ASC)))
    def i_(g, l, r):
        c = (l + r) / 2; g.line((c, 0), (c, XH)); g.dot(c, 650)
    low('i', 200, i_)
    def j_(g, l, r):
        c = r; g.path([(c, XH), (c, 0)] + se(c - 90, 0, 90, 190 - h, 0, -130)); g.dot(c, 650)
    low('j', 240, j_)
    def r_(g, l, r):
        g.line((l, 0), (l, XH)); g.path([(l, 300)] + se(l + 160, 300, 160, XH - h - 300 + OV, 180, 70))
    low('r', 380, r_)
    def f_(g, l, r):
        x = l + 60; g.path([(x, 0), (x, 560)] + se(x + 110, 560, 110, ASC - h - 560 + OV, 180, 40)).line((l - h, XH - h), (r, XH - h))
    low('f', 350, f_)
    def t_(g, l, r):
        x = l + 70; g.line((x, 0), (x, 670)).line((l - h, XH - h), (r, XH - h))
    low('t', 330, t_)
    def s_(g, l, r):
        mid = 268
        ry1 = (XH - h + OV - mid) / 2; ry2 = (mid - (h - OV)) / 2
        g.path(se((l + r) / 2, mid + ry1, (r - l) / 2 - 10, ry1, 20, 270) + se((l + r) / 2, mid - ry2, (r - l) / 2, ry2, 90, -195)[1:])
    low('s', 480, s_)
    def v_(g, l, r):
        g.line((l - 10, XH), ((l + r) / 2, -50), (r + 10, XH), join=2); g.clip = box(-50, 0, 2000, XH)
    low('v', 540, v_)
    def w_(g, l, r):
        q = (r - l) / 4
        g.line((l - 10, XH), (l + q, -50), (l + 2 * q, XH - 20), (l + 3 * q, -50), (r + 10, XH), join=2); g.clip = box(-50, 0, 2000, XH)
    low('w', 780, w_)
    def x_(g, l, r):
        g.line((l - 10, XH), (r + 10, 0)).line((r + 10, XH), (l - 10, 0)); g.clip = box(-50, 0, 2000, XH)
    low('x', 520, x_)
    def y_(g, l, r):
        c = (l + r) / 2
        g.line((l - 10, XH), (c + 8, 0)).line((r + 10, XH), (l + 20, DESC)); g.clip = box(-50, DESC, 2000, XH)
    low('y', 540, y_)
    def z_(g, l, r):
        g.line((l, XH - h), (r, XH - h), (l, h), (r + h, h), join=2).line((l - h, XH - h), (l, XH - h))
    low('z', 480, z_)
    def k_(g, l, r):
        g.line((l, 0), (l, ASC)).line((r + 10, XH), (l + h, 180), join=2).line((l + 0.4 * (r - l) + 10, 300), (r + 20, 0)); g.clip = box(-50, 0, 2000, ASC)
    low('k', 520, k_)

    # ---------- ponctuation ----------
    def P(name, w, build):
        g = G(s); build(g, w); o[name] = (g, w)
    P('period', 240, lambda g, w: g.dot(w / 2, s * 0.62))
    P('comma', 240, lambda g, w: (g.dot(w / 2, s * 0.62), g.line((w / 2 + s * 0.3, s * 0.5), (w / 2 - 40, -150))))
    P('colon', 240, lambda g, w: (g.dot(w / 2, s * 0.62), g.dot(w / 2, XH - s * 0.62)))
    P('semicolon', 240, lambda g, w: (g.dot(w / 2, XH - s * 0.62), g.dot(w / 2, s * 0.62), g.line((w / 2 + s * 0.3, s * 0.5), (w / 2 - 40, -150))))
    P('periodcentered', 240, lambda g, w: g.dot(w / 2, 330))
    P('hyphen', 380, lambda g, w: g.line((70, 290), (w - 70, 290)))
    P('endash', 560, lambda g, w: g.line((60, 290), (w - 60, 290)))
    P('minus', 600, lambda g, w: g.line((90, 330), (w - 90, 330)))
    P('plus', 600, lambda g, w: g.line((90, 330), (w - 90, 330)).line((300, 330 - 210), (300, 330 + 210)))
    P('quotesingle', 200, lambda g, w: g.line((100, CAP), (100, 500)))
    P('quoteright', 220, lambda g, w: g.line((130, CAP), (80, 500)))
    P('slash', 420, lambda g, w: g.line((40, -60), (380, CAP + 30)))
    P('parenleft', 300, lambda g, w: g.path(se(260, 280, 160, 440, 120, 240)))
    P('parenright', 300, lambda g, w: g.path(se(40, 280, 160, 440, 60, -60)))
    def pct(g, w):
        g.ring(170, 545, 110, 150).ring(w - 170, 155, 110, 150).line((w - 140, CAP + 10), (140, -10))
    P('percent', 800, pct)
    P('exclam', 240, lambda g, w: (g.line((w / 2, 200), (w / 2, CAP)), g.dot(w / 2, s * 0.62)))
    def q_(g, w):
        g.path(se(w / 2, 520, w / 2 - 70, 180 - h, 160, -90) + [(w / 2, 200)]); g.dot(w / 2, s * 0.62)
    P('question', 520, q_)
    P('guillemotleft', 520, lambda g, w: g.line((230, 470), (90, 290), (230, 110), join=2).line((430, 470), (290, 290), (430, 110), join=2))
    P('guillemotright', 520, lambda g, w: g.line((90, 470), (230, 290), (90, 110), join=2).line((290, 470), (430, 290), (290, 110), join=2))
    P('degree', 360, lambda g, w: g.ring(180, 590, 100, 110))
    P('ellipsis', 720, lambda g, w: (g.dot(120, s * 0.62), g.dot(360, s * 0.62), g.dot(600, s * 0.62)))
    P('quoteleft', 220, lambda g, w: g.line((90, 500), (140, CAP)))
    P('quotedblleft', 380, lambda g, w: (g.line((90, 500), (140, CAP)), g.line((230, 500), (280, CAP))))
    P('quotedblright', 380, lambda g, w: (g.line((140, CAP), (90, 500)), g.line((280, CAP), (230, 500))))
    P('quotedbl', 340, lambda g, w: (g.line((110, CAP), (110, 500)), g.line((230, CAP), (230, 500))))
    P('multiply', 560, lambda g, w: (g.line((120, 150), (440, 470)), g.line((440, 150), (120, 470))))
    P('equal', 600, lambda g, w: (g.line((90, 240), (510, 240)), g.line((90, 420), (510, 420))))
    P('asterisk', 480, lambda g, w: (g.line((240, 380), (240, CAP)), g.line((100, 590), (380, 490)), g.line((380, 590), (100, 490))))
    P('arrowright', 760, lambda g, w: (g.line((80, 330), (660, 330)), g.line((480, 500), (670, 330), (480, 160), join=2)))
    P('bracketleft', 300, lambda g, w: g.line((240, CAP + 60), (90, CAP + 60), (90, -140), (240, -140), join=2))
    P('bracketright', 300, lambda g, w: g.line((60, CAP + 60), (210, CAP + 60), (210, -140), (60, -140), join=2))
    def euro(g, w):
        g.path(se(370, CAP / 2, 270, CAP / 2 - s / 2 + OV, 50, 310)).line((40, 420), (420, 420)).line((40, 280), (400, 280))
    P('Euro', 640, euro)
    return o

ACC = {  # composites : base, accent
    'eacute': ('e', 'acute'), 'egrave': ('e', 'grave'), 'ecircumflex': ('e', 'circ'), 'edieresis': ('e', 'diaer'),
    'agrave': ('a', 'grave'), 'acircumflex': ('a', 'circ'), 'ocircumflex': ('o', 'circ'), 'ucircumflex': ('u', 'circ'),
    'ugrave': ('u', 'grave'), 'icircumflex': ('dotlessi', 'circ'), 'idieresis': ('dotlessi', 'diaer'),
    'Eacute': ('E', 'acuteC'), 'Egrave': ('E', 'graveC'), 'Ecircumflex': ('E', 'circC'), 'Agrave': ('A', 'graveC'),
    'ccedilla': ('c', 'ced'), 'Ccedilla': ('C', 'ced'),
    'Acircumflex': ('A', 'circC'), 'Ocircumflex': ('O', 'circC'), 'Icircumflex': ('I', 'circC'), 'Ucircumflex': ('U', 'circC'), 'Ugrave': ('U', 'graveC'),
    'Edieresis': ('E', 'diaerC'), 'Idieresis': ('I', 'diaerC'), 'adieresis': ('a', 'diaer'), 'odieresis': ('o', 'diaer'), 'udieresis': ('u', 'diaer'),
    'aacute': ('a', 'acute'), 'oacute': ('o', 'acute'), 'iacute': ('dotlessi', 'acute'), 'uacute': ('u', 'acute'), 'igrave': ('dotlessi', 'grave'), 'ograve': ('o', 'grave'),
}
UNI = {**{c: ord(c) for c in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'},
       'zero': 0x30, 'one': 0x31, 'two': 0x32, 'three': 0x33, 'four': 0x34, 'five': 0x35, 'six': 0x36, 'seven': 0x37, 'eight': 0x38, 'nine': 0x39,
       'period': 0x2E, 'comma': 0x2C, 'colon': 0x3A, 'semicolon': 0x3B, 'periodcentered': 0xB7, 'hyphen': 0x2D, 'endash': 0x2013, 'minus': 0x2212,
       'plus': 0x2B, 'quotesingle': 0x27, 'quoteright': 0x2019, 'slash': 0x2F, 'parenleft': 0x28, 'parenright': 0x29, 'percent': 0x25,
       'exclam': 0x21, 'question': 0x3F, 'guillemotleft': 0xAB, 'guillemotright': 0xBB, 'degree': 0xB0,
       'eacute': 0xE9, 'egrave': 0xE8, 'ecircumflex': 0xEA, 'edieresis': 0xEB, 'agrave': 0xE0, 'acircumflex': 0xE2, 'ocircumflex': 0xF4,
       'ucircumflex': 0xFB, 'ugrave': 0xF9, 'icircumflex': 0xEE, 'idieresis': 0xEF, 'Eacute': 0xC9, 'Egrave': 0xC8, 'Ecircumflex': 0xCA,
       'Agrave': 0xC0, 'ccedilla': 0xE7, 'Ccedilla': 0xC7, 'space': 0x20, 'ellipsis': 0x2026, 'quoteleft': 0x2018, 'quotedblleft': 0x201C, 'quotedblright': 0x201D, 'quotedbl': 0x22, 'multiply': 0xD7, 'equal': 0x3D, 'asterisk': 0x2A, 'arrowright': 0x2192, 'bracketleft': 0x5B, 'bracketright': 0x5D, 'Euro': 0x20AC,
       'Acircumflex': 0xC2, 'Ocircumflex': 0xD4, 'Icircumflex': 0xCE, 'Ucircumflex': 0xDB, 'Ugrave': 0xD9, 'Edieresis': 0xCB, 'Idieresis': 0xCF, 'adieresis': 0xE4, 'odieresis': 0xF6, 'udieresis': 0xFC,
       'aacute': 0xE1, 'oacute': 0xF3, 'iacute': 0xED, 'uacute': 0xFA, 'igrave': 0xEC, 'ograve': 0xF2, 'nbspace': 0xA0, 'nnbspace': 0x202F, 'thinspace': 0x2009}

def accent(kind, s, cx, base_top):
    g = G(s * 0.92); y = base_top + 70
    if kind.startswith('acute'): g.line((cx - 50, y), (cx + 70, y + 150))
    elif kind.startswith('grave'): g.line((cx + 50, y), (cx - 70, y + 150))
    elif kind.startswith('circ'): g.line((cx - 110, y), (cx, y + 130), (cx + 110, y), join=2)
    elif kind.startswith('diaer'): g.dot(cx - 100, y + 50); g.dot(cx + 100, y + 50)
    elif kind == 'ced': g = G(s * 0.8); g.path([(cx + 10, 0), (cx + 10, -60)] + se(cx - 20, -110, 60, 50, 90, -120))
    return g.shape()

def build(style, s, seam, out):
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen
    gl = glyphs(s)
    shapes, adv = {}, {}
    for name, v in gl.items():
        if v[0] == 'rot': continue
        g, w = v; shapes[name] = g.shape(); adv[name] = w
    shapes['nine'] = affinity.rotate(shapes['six'], 180, origin=(300, CAP / 2)); adv['nine'] = 600
    # i sans point
    gi = G(s); gi.line((100, 0), (100, XH)); shapes['dotlessi'] = gi.shape(); adv['dotlessi'] = 200
    for name, (b, a) in ACC.items():
        bs = shapes[b]; minx, miny, maxx, maxy = bs.bounds
        cx = adv[b] / 2 + (40 if b in ('a',) else 0) if b != 'dotlessi' else 100
        if a == 'ced': cx = adv[b] / 2 + 20
        top = CAP if b.isupper() else XH
        shapes[name] = unary_union([bs, accent(a, s, cx, top)]); adv[name] = adv[b]
    SB = int(8 + s * 0.22)
    for k in list(shapes):
        shapes[k] = affinity.translate(shapes[k], SB, 0); adv[k] += 2 * SB if not k[0].isdigit() and k not in ('zero','one','two','three','four','five','six','seven','eight','nine') else SB
    for sp, w in (('space', 230), ('nbspace', 230), ('nnbspace', 150), ('thinspace', 150)):
        shapes[sp] = None; adv[sp] = w
    if seam:
        # La fente de lumière : une ligne horizontale qui traverse tous les signes, comme le scan de l'intro.
        y0, gap = 300, max(22, s * 0.3)
        cut = box(-500, y0, 3000, y0 + gap)
        for k, v in shapes.items():
            if v is not None and k not in ('period', 'comma', 'colon', 'semicolon', 'periodcentered', 'hyphen', 'endash', 'minus', 'quotesingle', 'quoteright', 'degree', 'exclam', 'question', 'ellipsis', 'quoteleft', 'quotedblleft', 'quotedblright', 'quotedbl', 'multiply', 'equal', 'asterisk'):
                shapes[k] = v.difference(cut)
    order = ['.notdef'] + sorted(shapes)
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    cmap = {UNI[n]: n for n in shapes if n in UNI}
    fb.setupCharacterMap(cmap)
    glyf, metrics = {}, {}
    def draw(geom):
        pen = TTGlyphPen(None)
        if geom is None or geom.is_empty: return pen.glyph()
        geoms = list(geom.geoms) if hasattr(geom, 'geoms') else [geom]
        for poly in geoms:
            if not isinstance(poly, Polygon) or poly.area < 4: continue
            poly = orient(poly.simplify(0.8), sign=-1.0)
            for ring, rev in [(poly.exterior, False)] + [(r, False) for r in poly.interiors]:
                pts = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
                clean = [p for i, p in enumerate(pts) if p != pts[i - 1]]
                if len(clean) < 3: continue
                pen.moveTo(clean[0])
                for p in clean[1:]: pen.lineTo(p)
                pen.closePath()
        return pen.glyph()
    nd = G(60); nd.line((60, 0), (60, CAP), (440, CAP), (440, 0), (60, 0), join=2)
    glyf['.notdef'] = draw(nd.shape()); metrics['.notdef'] = (500, 30)
    for n in shapes:
        glyf[n] = draw(shapes[n])
        lsb = int(shapes[n].bounds[0]) if shapes[n] is not None and not shapes[n].is_empty else 0
        metrics[n] = (adv[n], lsb)
    fb.setupGlyf(glyf)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=900, descent=-260)
    fam = 'Holmos'
    fb.setupNameTable({'familyName': f'{fam} {style}', 'styleName': 'Regular', 'uniqueFontIdentifier': f'{fam}-{style}', 'fullName': f'{fam} {style}', 'psName': f'{fam}-{style.replace(" ", "")}', 'version': 'Version 1.000'})
    fb.setupOS2(sTypoAscender=900, sTypoDescender=-260, sTypoLineGap=0, usWinAscent=920, usWinDescent=280, sxHeight=XH, sCapHeight=CAP, achVendID='HLMS', fsType=0)
    fb.setupPost()
    fb.save(out)
    print('ok', out, len(shapes))

if __name__ == '__main__':
    import os; out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'fonts'); os.makedirs(out, exist_ok=True); os.chdir(out)
    build('Lumen', 44, True, 'HolmosLumen-Light.ttf')
    build('Lumen Medium', 74, True, 'HolmosLumen-Medium.ttf')
    build('Display', 74, False, 'HolmosDisplay-Medium.ttf')
    build('Display Light', 44, False, 'HolmosDisplay-Light.ttf')
