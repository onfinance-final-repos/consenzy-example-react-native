// The signed-in app: four tabs (Home, Offers, Privacy, Profile) with a bottom tab bar (../DESIGN.md 2 and 4.6).
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeError, useCapabilities, useConsentSession } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../appContext';
import { displayName, firstName, initialsOf, neutral, type IconName } from '../brand';
import { Avatar, Card, ErrorText, ListRow, Pill, Sheet, T, useBrand } from '../ui';
import { HomeTab } from './HomeTab';
import { OffersTab } from './OffersTab';
import { PrivacyTab } from './PrivacyTab';

type Tab = 'home' | 'offers' | 'privacy' | 'profile';
const TABS: { key: Tab; label: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'home', label: 'Home', icon: 'home-outline', iconOn: 'home' },
  { key: 'offers', label: 'Offers', icon: 'pricetag-outline', iconOn: 'pricetag' },
  { key: 'privacy', label: 'Privacy', icon: 'shield-checkmark-outline', iconOn: 'shield-checkmark' },
  { key: 'profile', label: 'Profile', icon: 'person-circle-outline', iconOn: 'person-circle' },
];

export function MainTabs({ onSignedOut }: { onSignedOut: () => void }) {
  const { theme } = useBrand();
  const [tab, setTab] = useState<Tab>('home');
  return (
    <View style={{ flex: 1, backgroundColor: neutral.background }}>
      <View style={{ flex: 1 }}>
        {tab === 'home' && <HomeTab />}
        {tab === 'offers' && <OffersTab />}
        {tab === 'privacy' && <PrivacyTab />}
        {tab === 'profile' && <ProfileTab onOpenPrivacy={() => setTab('privacy')} onSignedOut={onSignedOut} />}
      </View>
      <View style={styles.tabBar} accessibilityRole="tablist">
        {TABS.map((t) => {
          const on = t.key === tab;
          return (
            <Pressable
              key={t.key}
              testID={`tab-${t.key}`}
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              accessibilityState={{ selected: on }}
              onPress={() => setTab(t.key)}
              style={styles.tabItem}
            >
              <Ionicons name={on ? t.iconOn : t.icon} size={24} color={on ? theme.primary : neutral.secondary} />
              <Text style={{ fontSize: 11, marginTop: 2, fontWeight: on ? '700' : '500', color: on ? theme.primary : neutral.secondary }}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function ProfileTab({ onOpenPrivacy, onSignedOut }: { onOpenPrivacy: () => void; onSignedOut: () => void }) {
  const { org } = useBrand();
  const { customer, info, backend } = useApp();
  const session = useConsentSession();
  const { me, actingAsGuardian } = useCapabilities();
  const [details, setDetails] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Logout revokes the cps_ token server-side (POST /v1/me/logout).
  const logOut = async () => {
    setBusy(true);
    setError(null);
    try {
      await session.logout();
      onSignedOut();
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };

  return (
    <ScrollView testID="profile" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <T v="title" header style={{ marginBottom: 16 }}>
        Profile
      </T>
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Avatar initials={initialsOf(customer.label)} size={72} inverse />
        <T v="title" style={{ marginTop: 12 }}>
          {actingAsGuardian ? `${firstName(customer.label)}'s guardian` : displayName(customer.label)}
        </T>
        <T v="caption" color={neutral.secondary} style={{ marginTop: 2 }}>
          {customer.external_ref}
        </T>
        {actingAsGuardian && (
          <View style={{ marginTop: 10 }}>
            <Pill text="Guardian" tone="brand" />
          </View>
        )}
      </Card>

      <Card style={{ marginTop: 16, paddingVertical: 4 }}>
        <ListRow icon="shield-checkmark-outline" title="Privacy centre" onPress={onOpenPrivacy} testID="profile-privacy" />
        <ListRow icon="help-circle-outline" title="Help and support" subtitle="Requests about your data" onPress={onOpenPrivacy} />
        <ListRow icon="information-circle-outline" title="Session details" onPress={() => setDetails(true)} testID="profile-session" />
        <ListRow icon="log-out-outline" title={busy ? 'Logging out…' : 'Log out'} danger onPress={() => void logOut()} testID="logout" last />
      </Card>
      {error ? <ErrorText>{describeError(error)}</ErrorText> : null}

      <T v="caption" color={neutral.secondary} center style={{ marginTop: 24 }}>
        {`${org.name} · demo app · consents are recorded in Consenzy`}
      </T>

      <Sheet visible={details} onClose={() => setDetails(false)} title="Session details" testID="session-details">
        {[
          ['Mode', backend.kind === 'in-app-demo' ? 'In-app demo (no network)' : `Session server (${info.mode})`],
          ['Connected to', backend.description],
          ['Acting as', me?.acting_as ?? info.acting_as],
          ['Capabilities', (me?.capabilities ?? info.capabilities).join(', ') || 'none'],
          ['Session expires', new Date(info.expires_at).toLocaleString()],
          ['Consenzy API', info.base_url],
        ].map(([k, v]) => (
          <View key={k} style={{ paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: neutral.hairline }}>
            <T v="caption" color={neutral.secondary}>
              {k}
            </T>
            <T v="body">{v}</T>
          </View>
        ))}
      </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: neutral.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: neutral.hairline,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
});
