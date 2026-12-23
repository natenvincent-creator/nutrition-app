/**
 * Marge sous le dernier élément d'une page qui défile. Une seule règle pour toute l'app :
 * - PAGE_END : pages empilées. Le cadre réserve déjà la place d'Olos (StackFrame), ne pas la compter une deuxième fois.
 * - TAB_END : onglets. Olos flotte au-dessus de la barre ; on laisse juste sa hauteur, pour qu'il ne couvre pas la dernière ligne.
 */
export const PAGE_END = 20;
export const TAB_END = 74;
