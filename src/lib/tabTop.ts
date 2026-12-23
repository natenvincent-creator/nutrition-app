/** Second appui sur l'onglet affiché : la page remonte en haut (écouté par KScroll). */
const subs = new Set<() => void>();
export const onTabTop = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const tabTop = () => subs.forEach((f) => f());
