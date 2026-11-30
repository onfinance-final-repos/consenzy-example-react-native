// Session-server mode: the app calls the example backend
// (https://github.com/never2average/consenzy-example-session-server) for the two calls that need an org API key.
// The backend answers /session with a cps_… token and the base_url the SDK should use; the app never sees a cdm_ key.
import { DEMO_ORG, type OrgInfo } from '../brand';
import type { ActingAs, AppBackend, ConsentCheckResult, DemoCustomer, SessionInfo, SignUpInput } from './types';

/** A non-2xx answer from the session server; `detail` is its plain-language message, fit to show the customer. */
export class BackendError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly detail: string | null,
  ) {
    super(message);
  }
}

/**
 * Names this app to the session server, which then uses the key of the matching registered application in Consenzy
 * (Settings › Applications), so the sessions, consents and requests made here record "React Native app".
 */
export const APP_HEADERS = { 'x-consenzy-app': 'react_native' } as const;

async function call<T>(serverUrl: string, method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${serverUrl.replace(/\/+$/, '')}${path}`, {
      method,
      headers:
        body === undefined
          ? { ...APP_HEADERS, accept: 'application/json' }
          : { ...APP_HEADERS, accept: 'application/json', 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(`Cannot reach the session server at ${serverUrl}: ${e instanceof Error ? e.message : String(e)}`);
  }
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const detail = typeof json?.detail === 'string' ? json.detail : null;
    throw new BackendError(`${method} ${path} failed with ${res.status}: ${detail ?? text}`, res.status, detail);
  }
  return json as T;
}

export function sessionServerBackend(serverUrl: string): AppBackend {
  return {
    kind: 'session-server',
    description: `Session server at ${serverUrl}`,
    listCustomers: () => call<DemoCustomer[]>(serverUrl, 'GET', '/demo-customers'),
    // Branding only: a server without /organization (or any failure) gets the fictional Demo Bank.
    organization: () => call<OrgInfo>(serverUrl, 'GET', '/organization').catch(() => DEMO_ORG),
    // The server derives nothing from the client in production: it must use YOUR login. This example sends the
    // external_ref because it has no login; the server checks it against an allow-list.
    mintSession: (externalRef: string, actingAs: ActingAs = 'data_principal') =>
      call<SessionInfo>(serverUrl, 'POST', '/session', { external_ref: externalRef, acting_as: actingAs }),
    signUp: (input: SignUpInput) => call<DemoCustomer>(serverUrl, 'POST', '/signup', input),
    checkConsent: (externalRef: string, purposeCode: string) =>
      call<ConsentCheckResult>(serverUrl, 'POST', '/consent-check', { external_ref: externalRef, purpose_code: purposeCode }),
  };
}
