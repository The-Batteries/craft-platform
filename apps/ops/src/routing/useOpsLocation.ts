import { useCallback, useEffect, useState } from 'react';
import {
  parseOpsUrl,
  serializeOpsUrl,
  type OpsUrlState,
} from './urlState';

export interface UseOpsLocationResult {
  state: OpsUrlState;
  navigate: (patch: Partial<OpsUrlState>, options?: { replace?: boolean }) => void;
}

export function useOpsLocation(): UseOpsLocationResult {
  const [state, setState] = useState<OpsUrlState>(() =>
    parseOpsUrl(window.location.pathname + window.location.search),
  );

  useEffect(() => {
    const onPopState = () => {
      setState(parseOpsUrl(window.location.pathname + window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback(
    (patch: Partial<OpsUrlState>, options: { replace?: boolean } = {}) => {
      setState((current) => {
        const next: OpsUrlState = { ...current, ...patch };
        const nextUrl = serializeOpsUrl(next);
        const currentUrl = serializeOpsUrl(current);
        if (nextUrl !== currentUrl) {
          if (options.replace) {
            window.history.replaceState(null, '', nextUrl);
          } else {
            window.history.pushState(null, '', nextUrl);
          }
        }
        return next;
      });
    },
    [],
  );

  return { state, navigate };
}

