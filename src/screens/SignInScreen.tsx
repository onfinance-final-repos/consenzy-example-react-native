// Sign-in (../DESIGN.md 4.1): the organisation's logo and tagline, "Log in as" one of the synthetic customers, and
// Developer settings (in-app demo or session server, and its URL). In a real app this is your own login; afterwards
// your backend mints the Consenzy principal session for the signed-in customer.
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeError } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { firstName, initialsOf, logoInitials, neutral } from '../brand';
import type { ActingAs, DemoCustomer, SignUpInput } from '../backend/types';
import { SignUpScreen } from './SignUpScreen';
import { Avatar, Button, Card, ErrorText, Field, ListRow, Logo, Pill, Segmented, Sheet, T, useBrand } from '../ui';

export type Mode = 'in-app-demo' | 'session-server';

/** "Asha Verma (adult customer, English) · OnFi Demo Bank" → "Asha Verma"; "Kabir, 12 (minor: …)" → "Kabir, 12". */
function customerTitle(label: string): string {
  return label.split(' · ')[0]!.replace(/\s*\(.*\)\s*$/, '').trim();
}

/** "adult customer, English · CUST-DEMO-0001", or just the reference for the minor (the pill says the rest). */
function customerSubtitle(c: DemoCustomer): string {
  const paren = /\(([^)]*)\)/.exec(c.label.split(' · ')[0]!)?.[1];
  return paren && !c.acts_through_guardian ? `${paren[0]!.toUpperCase()}${paren.slice(1)} · ${c.external_ref}` : c.external_ref;
}

export function SignInScreen({
  customers,
  loading,
  loadError,
  mode,
  serverUrl,
  onConnect,
  onSignIn,
  signUp,
}: {
  customers: DemoCustomer[];
  loading: boolean;
  loadError: unknown;
  mode: Mode;
  serverUrl: string;
  onConnect: (mode: Mode, serverUrl: string) => void;
  onSignIn: (customer: DemoCustomer, actingAs: ActingAs) => Promise<void>;
  /** "Open an account" (session server only). */
  signUp?: (input: SignUpInput) => Promise<DemoCustomer>;
}) {
  const { org, theme } = useBrand();
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [minor, setMinor] = useState<DemoCustomer | null>(null);
  const [devOpen, setDevOpen] = useState(false);
  const [signingUp, setSigningUp] = useState(false);

  const signIn = async (customer: DemoCustomer, actingAs: ActingAs) => {
    setMinor(null);
    setBusyRef(customer.external_ref);
    setError(null);
    try {
      await onSignIn(customer, actingAs);
    } catch (e) {
      setError(e);
      setBusyRef(null);
    }
  };

  if (signingUp && signUp) {
    return <SignUpScreen signUp={signUp} onBack={() => setSigningUp(false)} onCreated={(c) => onSignIn(c, 'data_principal')} />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: neutral.background }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 48, flexGrow: 1 }}>
        <View style={{ alignItems: 'center', marginBottom: 28 }}>
          <Logo initials={logoInitials(org.name)} size={64} />
          <T v="title" header style={{ marginTop: 16 }} testID="org-name">
            {org.name}
          </T>
          <T v="body" color={neutral.secondary} style={{ marginTop: 4 }}>
            {theme.tagline}
          </T>
        </View>

        <Card>
          <T v="label" color={neutral.secondary} style={{ marginBottom: 4 }}>
            LOG IN AS
          </T>
          {loading && <ActivityIndicator color={theme.primary} style={{ marginVertical: 24 }} />}
          {!loading &&
            customers.map((c, i) => (
              <ListRow
                key={c.external_ref}
                testID={`customer-${c.external_ref}`}
                leading={<Avatar initials={initialsOf(c.label)} />}
                title={customerTitle(c.label)}
                subtitle={customerSubtitle(c)}
                onPress={() => (c.acts_through_guardian ? setMinor(c) : void signIn(c, 'data_principal'))}
                last={i === customers.length - 1}
                badge={c.acts_through_guardian ? <Pill text="Minor · guardian consent" tone="warning" /> : undefined}
                right={busyRef === c.external_ref ? <ActivityIndicator color={theme.primary} /> : undefined}
              />
            ))}
          {!loading && customers.length === 0 && !loadError && (
            <T v="body" color={neutral.secondary} style={{ marginVertical: 16 }}>
              No customers to show.
            </T>
          )}
          {loadError ? <ErrorText testID="load-error">{describeError(loadError)}</ErrorText> : null}
          {error ? <ErrorText testID="signin-error">{describeError(error)}</ErrorText> : null}
        </Card>

        <View style={{ marginTop: 16 }}>
          {mode === 'session-server' && signUp ? (
            <Button testID="open-account" label="Open an account" icon="person-add-outline" onPress={() => setSigningUp(true)} />
          ) : (
            <T v="caption" color={neutral.secondary} center testID="open-account-unavailable">
              Opening an account needs a session server (Developer settings).
            </T>
          )}
        </View>

        <View style={{ flex: 1 }} />
        <View style={{ alignItems: 'center', marginTop: 32, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="lock-closed" size={13} color={neutral.secondary} />
            <T v="caption" color={neutral.secondary}>
              Secured by Consenzy · DPDP Act, 2023
            </T>
          </View>
          <Pressable
            testID="developer-settings"
            accessibilityRole="button"
            accessibilityLabel="Developer settings"
            onPress={() => setDevOpen(true)}
            hitSlop={12}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 }}
          >
            <Ionicons name="settings-outline" size={15} color={theme.primary} />
            <T v="label" color={theme.primary}>
              Developer settings
            </T>
          </Pressable>
        </View>
      </ScrollView>

      <Sheet visible={minor != null} onClose={() => setMinor(null)} title={`Log in to ${minor ? firstName(minor.label) : ''}'s account`}>
        {minor && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }}>
              <Avatar initials={initialsOf(minor.label)} />
              <T v="body" color={neutral.secondary} style={{ flex: 1 }}>
                {`${firstName(minor.label)} is under 18. Under the DPDP Act (s.9) only a verified parent or guardian can give consent.`}
              </T>
            </View>
            <Button testID="minor-as-child" variant="secondary" label={`Continue as ${firstName(minor.label)} (child)`} onPress={() => void signIn(minor, 'data_principal')} />
            <Button testID="minor-as-guardian" label="Continue as parent or guardian" onPress={() => void signIn(minor, 'guardian')} />
          </View>
        )}
      </Sheet>

      <DeveloperSettings visible={devOpen} onClose={() => setDevOpen(false)} mode={mode} serverUrl={serverUrl} onConnect={onConnect} />
    </View>
  );
}

function DeveloperSettings({
  visible,
  onClose,
  mode,
  serverUrl,
  onConnect,
}: {
  visible: boolean;
  onClose: () => void;
  mode: Mode;
  serverUrl: string;
  onConnect: (mode: Mode, serverUrl: string) => void;
}) {
  const [m, setM] = useState<Mode>(mode);
  const [url, setUrl] = useState(serverUrl);
  return (
    <Sheet visible={visible} onClose={onClose} title="Developer settings" testID="developer-sheet">
      <T v="body" color={neutral.secondary} style={{ marginBottom: 12 }}>
        Where sessions come from. The in-app demo needs no network; the session server mints real cps_ sessions and
        checks consent with your organisation&apos;s key.
      </T>
      <Segmented
        testIDPrefix="mode"
        value={m}
        onChange={setM}
        options={[
          { value: 'in-app-demo', label: 'In-app demo' },
          { value: 'session-server', label: 'Session server' },
        ]}
      />
      {m === 'session-server' && (
        <View style={{ marginTop: 16 }}>
          <Field
            testID="server-url"
            label="Session server URL"
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://…/o/onfi-demo-bank"
          />
        </View>
      )}
      <View style={{ marginTop: 16 }}>
        <Button
          testID="connect"
          label="Connect"
          onPress={() => {
            onConnect(m, url.trim());
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
