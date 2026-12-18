/** Décor « laboratoire d'analyse délabré » de l'onglet Progrès : papier millimétré, courbes d'oscilloscope, fioles,
 * vitre fêlée, écran de contrôle. Statique, léger. viewBox 360 x 740. */
const L = '#34D399', S = 'rgba(196,181,253,.32)', A = '#FBBF24';
const grid = Array.from({ length: 19 }, (_, i) => `<path d="M${i * 20} 0V740"/>`).join('') + Array.from({ length: 38 }, (_, i) => `<path d="M0 ${i * 20}H360"/>`).join('');
const flask = (x: number, y: number, c: string) => `<g opacity=".65" stroke="${S}" fill="#0B0816"><path d="M${x + 8} ${y}h12v16l12 26a5 5 0 0 1-4 7h-28a5 5 0 0 1-4-7l12-26z"/><path d="M${x + 1} ${y + 52}h30l-5-12h-20z" fill="${c}" fill-opacity=".35" stroke="none"/></g>`;
const wave = (y: number, c: string, o: number) => `<path d="M0 ${y}C30 ${y - 28} 50 ${y + 26} 90 ${y}S150 ${y - 34} 180 ${y}S250 ${y + 30} 290 ${y}S340 ${y - 20} 360 ${y}" stroke="${c}" stroke-opacity="${o}" stroke-width="1.2" fill="none"/>`;
export const LAB_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="740" viewBox="0 0 360 740"><defs><radialGradient id="lp" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${L}" stop-opacity=".18"/><stop offset="1" stop-color="${L}" stop-opacity="0"/></radialGradient></defs>
<g stroke="${S}" stroke-width=".4" opacity=".3">${grid}</g>
<g opacity=".8">${wave(190, L, 0.4)}${wave(214, '#A78BFA', 0.3)}</g>
<g opacity=".7"><rect x="236" y="20" width="108" height="64" rx="5" fill="#0B0816" stroke="${S}"/><path d="M246 64l14-18l12 10l16-26l14 20l12-8l14 10" stroke="${L}" stroke-opacity=".7" fill="none"/><text x="246" y="34" font-family="monospace" font-size="7" letter-spacing="1" fill="${L}" opacity=".7">SIGNAL ▮▮▯</text><path d="M290 84v10M270 94h40" stroke="${S}"/></g>
<g opacity=".75"><path d="M18 560H342" stroke="${S}" stroke-width="2"/>${flask(30, 508, '#A78BFA')}${flask(78, 516, L)}${flask(262, 510, A)}${flask(306, 518, '#F472B6')}</g>
<g opacity=".55" stroke="${S}" fill="none"><path d="M0 330l36 18l-8 24l40 30M360 400l-44 12l10 30l-34 22"/><path d="M36 348l-14 20" /></g>
<g font-family="monospace" font-size="6.5" letter-spacing="2" fill="${A}" opacity=".45"><text x="22" y="596">ÉCHANTILLON 01 · MASSE</text><text x="22" y="608">ÉCHANTILLON 02 · FORCE</text></g>
<path d="M0 0h20M0 0v20M360 0h-20M360 0v20" stroke="${A}" stroke-opacity=".4"/>
<ellipse cx="180" cy="735" rx="230" ry="44" fill="url(#lp)"/></svg>`;
