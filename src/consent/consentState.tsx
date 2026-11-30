// Shared consent state for the signed-in screens: a revision counter so a change on one tab (Privacy, Offers, Home)
// refreshes the others, the backend consent check for `marketing`, and the one-purpose grant behind "Turn on".
import { useConsentSession } from '@onfinance/consenzy-react-native';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../appContext';
import type { ConsentCheckResult } from '../backend/types';

export const MARKETING = 'marketing';

const RevisionContext = createContext<{ revision: number; bump: () => void }>({ revision: 0, bump: () => undefined });

export function RevisionProvider({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);
  const bump = useCallback(() => setRevision((r) => r + 1), []);
  return <RevisionContext.Provider value={{ revision, bump }}>{children}</RevisionContext.Provider>;
}

export const useRevision = () => useContext(RevisionContext);

/**
 * "May we use this customer's data for marketing?" asked the way a real app must: by its backend, which calls
 * Consenzy's POST /v1/consents/check with the org key. Fails closed: on error `allowed` stays false.
 */
export function useMarketingCheck() {
  const { backend, customer } = useApp();
  const { revision } = useRevision();
  const [nonce, setNonce] = useState(0);
  const key = `${customer.external_ref}:${revision}:${nonce}`;
  const [state, setState] = useState<{ key: string; result: ConsentCheckResult | null; error: unknown }>({ key: '', result: null, error: null });

  useEffect(() => {
    let live = true;
    backend.checkConsent(customer.external_ref, MARKETING).then(
      (result) => live && setState({ key, result, error: null }),
      (error) => live && setState({ key, result: null, error }),
    );
    return () => {
      live = false;
    };
  }, [backend, customer.external_ref, key]);

  const refresh = useCallback(() => setNonce((n) => n + 1), []);
  const loading = state.key !== key;
  return { allowed: !loading && state.result?.allowed === true, result: state.result, error: loading ? null : state.error, loading, refresh };
}

/** Record consent for the `marketing` purpose only, on the current notice (channel mobile_app), then refresh all tabs. */
export function useEnableMarketing() {
  const session = useConsentSession();
  const { bump } = useRevision();
  return useCallback(async () => {
    const notice = await session.currentNotice();
    const purpose = notice.purposes.find((p) => p.code === MARKETING);
    if (!purpose) throw new Error('This notice has no marketing purpose');
    const consents = await session.giveConsent({ noticeId: notice.id, purposeIds: [purpose.id], channel: 'mobile_app' });
    bump();
    return consents;
  }, [session, bump]);
}
