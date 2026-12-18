import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { SUPABASE_URL } from '../config';
import { Offer, SEED_OFFERS } from '../data/supplements';

/** Flux d'offres (JSON) publié côté serveur : { updatedAt, offers: Offer[] }. Voir docs/OFFERS.md. */
const FEED = `${SUPABASE_URL}/storage/v1/object/public/offers/offers.json`;
const KEY = 'offers-cache';
export interface Feed { updatedAt?: string; offers: Offer[]; live: boolean }

/** Offres : flux frais si disponible (rafraîchi au plus toutes les 6 h), sinon cache, sinon liens des marques sans prix. */
export function useOffers(): Feed & { loading: boolean } {
  const [f, setF] = useState<Feed>({ offers: SEED_OFFERS, live: false });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let off = false;
    (async () => {
      let cached: (Feed & { at?: number }) | null = null;
      try { const r = await AsyncStorage.getItem(KEY); if (r) cached = JSON.parse(r); } catch {}
      if (cached?.offers?.length && !off) setF({ updatedAt: cached.updatedAt, offers: cached.offers, live: true });
      if (!cached?.at || Date.now() - cached.at > 6 * 3600e3) {
        try {
          const res = await fetch(FEED);
          if (res.ok) { const j = await res.json(); if (Array.isArray(j.offers) && j.offers.length) { await AsyncStorage.setItem(KEY, JSON.stringify({ updatedAt: j.updatedAt, offers: j.offers, live: true, at: Date.now() })); if (!off) setF({ updatedAt: j.updatedAt, offers: j.offers, live: true }); } }
        } catch {}
      }
      if (!off) setLoading(false);
    })();
    return () => { off = true; };
  }, []);
  return { ...f, loading };
}
