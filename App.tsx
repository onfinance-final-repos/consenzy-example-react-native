// The app shell: picks the backend (in-app demo or session server), brands itself for the organisation it is
// connected to, signs a customer in, asks for privacy choices on first sign-in, then shows the tabs.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AppContext, type SignedIn } from './src/appContext';
import type { ActingAs, AppBackend, DemoCustomer } from './src/backend/types';
import { sessionServerBackend } from './src/backend/sessionServer';
import { DEMO_ORG, neutral, type OrgInfo } from './src/brand';
import { DEFAULT_SESSION_SERVER_URL, SESSION_SERVER_URL_FROM_BUILD } from './src/config';
import { AppConsentProvider } from './src/consent/AppConsentProvider';
import { RevisionProvider } from './src/consent/consentState';
import { startConsentSession, type StartedSession } from './src/consent/startSession';
import { inAppDemoBackend } from './src/demo/demoBackend';
import { FirstRunConsentScreen } from './src/screens/FirstRunConsentScreen';
import { MainTabs } from './src/screens/MainTabs';
import { SignInScreen, type Mode } from './src/screens/SignInScreen';
import { BrandProvider, ToastHost, brandFor } from './src/ui';

export default function App() {
  // One in-memory demo per app launch, so demo data survives logout / sign-in until the app restarts.
  const demoBackend = useMemo(() => inAppDemoBackend({ latencyMs: 250 }), []);
  // A session server URL given at build time (EXPO_PUBLIC_SESSION_SERVER_URL) makes it the default.
  const [mode, setMode] = useState<Mode>(SESSION_SERVER_URL_FROM_BUILD ? 'session-server' : 'in-app-demo');
  const [serverUrl, setServerUrl] = useState(DEFAULT_SESSION_SERVER_URL);
  const backend: AppBackend = useMemo(() => (mode === 'in-app-demo' ? demoBackend : sessionServerBackend(serverUrl)), [mode, serverUrl, demoBackend]);

  // What the sign-in screen shows, and for which backend it was loaded (loading = not yet for this backend).
  const [loaded, setLoaded] = useState<{ for: AppBackend | null; org: OrgInfo; customers: DemoCustomer[]; error: unknown }>({
    for: null,
    org: DEMO_ORG,
    customers: [],
    error: null,
  });
  const loading = loaded.for !== backend;
  // Reload the customer list on returning to sign-in, so an account opened in the app shows under "Log in as".
  const [reload, setReload] = useState(0);
  const [signedIn, setSignedIn] = useState<(SignedIn & { started: StartedSession }) | null>(null);
  const [firstRun, setFirstRun] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([backend.organization(), backend.listCustomers()]).then(
      ([org, customers]) => live && setLoaded({ for: backend, org, customers, error: null }),
      (error) => live && setLoaded((l) => ({ for: backend, org: l.org, customers: [], error })),
    );
    return () => {
      live = false;
    };
  }, [backend, reload]);

  const signIn = async (customer: DemoCustomer, actingAs: ActingAs) => {
    const started = await startConsentSession(backend, customer.external_ref, actingAs);
    // First sign-in for this customer (no consent ever, in any state): ask for their privacy choices.
    const history = await started.session.listConsents({ activeOnly: false }).catch(() => []);
    setFirstRun(history.length === 0);
    setSignedIn({ backend, customer, info: started.info, started });
  };

  const brand = useMemo(() => brandFor(loaded.org), [loaded.org]);

  return (
    <SafeAreaProvider>
      <BrandProvider value={brand}>
        <ToastHost>
          <SafeAreaView style={{ flex: 1, backgroundColor: neutral.background }}>
            {signedIn ? (
              <AppContext.Provider value={signedIn}>
                <AppConsentProvider backend={signedIn.backend} started={signedIn.started}>
                  <RevisionProvider>
                    {firstRun ? (
                      <FirstRunConsentScreen onDone={() => setFirstRun(false)} />
                    ) : (
                      <MainTabs
                        onSignedOut={() => {
                          setSignedIn(null);
                          setReload((r) => r + 1);
                        }}
                      />
                    )}
                  </RevisionProvider>
                </AppConsentProvider>
              </AppContext.Provider>
            ) : (
              <SignInScreen
                customers={loading ? [] : loaded.customers}
                loading={loading}
                loadError={loading ? null : loaded.error}
                mode={mode}
                serverUrl={serverUrl}
                onConnect={(m, url) => {
                  setMode(m);
                  if (url) setServerUrl(url);
                }}
                onSignIn={signIn}
                signUp={backend.signUp ? (input) => backend.signUp!(input) : undefined}
              />
            )}
            <StatusBar style="dark" />
          </SafeAreaView>
        </ToastHost>
      </BrandProvider>
    </SafeAreaProvider>
  );
}
