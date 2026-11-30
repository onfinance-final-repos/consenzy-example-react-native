// Home (../DESIGN.md 4.3): greeting, the organisation's hero card, quick actions, an offers nudge while marketing
// consent is off (asked of the backend, which checks the Consenzy ledger), and recent activity. All banking figures are
// fictional and local to the app.
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeError, useCapabilities } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useApp } from '../appContext';
import { firstName, greeting, initialsOf, neutral, signedINR } from '../brand';
import { useEnableMarketing, useMarketingCheck } from '../consent/consentState';
import { Avatar, Button, Card, IconCircle, SectionTitle, T, useBrand, useToast } from '../ui';

export function HomeTab() {
  const { theme, content } = useBrand();
  const { customer } = useApp();
  const { actingAsGuardian } = useCapabilities();
  const toast = useToast();
  const marketing = useMarketingCheck();
  const enableMarketing = useEnableMarketing();
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const name = firstName(customer.label);

  const turnOn = async () => {
    setBusy(true);
    try {
      await enableMarketing();
      toast('Marketing messages turned on');
    } catch (e) {
      toast(describeError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      testID="home"
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void marketing.refresh()} tintColor={theme.primary} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
        <Avatar initials={actingAsGuardian ? 'G' : initialsOf(customer.label)} size={44} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <T v="caption" color={neutral.secondary}>
            {greeting()}
          </T>
          <T v="headline" testID="greeting-name">
            {actingAsGuardian ? `${name}'s guardian` : name}
          </T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Notifications" hitSlop={10} onPress={() => toast('No new notifications')} style={{ padding: 8 }}>
          <Ionicons name="notifications-outline" size={24} color={neutral.text} />
        </Pressable>
      </View>

      {actingAsGuardian && (
        <View testID="guardian-banner" style={{ backgroundColor: theme.tint, borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Ionicons name="people-outline" size={18} color={theme.primary} />
          <T v="label" color={theme.primary}>{`Managing ${name}'s account as guardian`}</T>
        </View>
      )}

      <View testID="hero" style={{ backgroundColor: theme.primary, borderRadius: 20, padding: 20, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.08)', top: -70, right: -50 }} />
        <View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)', top: -20, right: -40 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="label" color="rgba(255,255,255,0.85)">
            {content.hero.label}
          </T>
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Show amount' : 'Hide amount'} hitSlop={10} onPress={() => setHidden((h) => !h)}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color="#FFFFFF" />
          </Pressable>
        </View>
        <T v="display" color="#FFFFFF" style={{ marginTop: 10 }} testID="hero-amount">
          {hidden ? '₹ ••••••' : content.hero.amount}
        </T>
        <T v="caption" color="rgba(255,255,255,0.85)" style={{ marginTop: 6 }}>
          {content.hero.sub(name)}
        </T>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
        {content.actions.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            accessibilityLabel={a.label}
            onPress={() => toast(`Demo only: ${a.label}`)}
            style={({ pressed }) => ({ width: '24%', alignItems: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <IconCircle icon={a.icon} size={52} />
            <T v="caption" center style={{ marginTop: 8 }} lines={2}>
              {a.label}
            </T>
          </Pressable>
        ))}
      </View>

      {!marketing.loading && !marketing.allowed && !marketing.error && (
        <Card tint style={{ marginTop: 20 }} testID="offers-nudge">
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <IconCircle icon="sparkles-outline" size={40} bg="#FFFFFF" />
            <View style={{ flex: 1 }}>
              <T v="headline">Offers picked for you</T>
              <T v="body" color={neutral.secondary} style={{ marginTop: 2 }}>
                Turn on marketing messages to see personalised offers.
              </T>
              <View style={{ alignSelf: 'flex-start', marginTop: 12 }}>
                <Button testID="nudge-turn-on" compact label="Turn on" busy={busy} onPress={() => void turnOn()} />
              </View>
            </View>
          </View>
        </Card>
      )}

      <SectionTitle>Recent activity</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {content.activity.map((a, i) => {
          const credit = a.amount != null && a.amount > 0;
          const icon = a.amount == null ? 'calendar-outline' : credit ? 'arrow-down-outline' : 'arrow-up-outline';
          return (
            <View
              key={`${a.title}-${i}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: i < content.activity.length - 1 ? 1 : 0,
                borderBottomColor: neutral.hairline,
              }}
            >
              <IconCircle icon={icon} size={36} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <T v="body" style={{ fontWeight: '500' }} lines={1}>
                  {a.title}
                </T>
                <T v="caption" color={neutral.secondary}>
                  {a.when}
                </T>
              </View>
              {a.amount != null && (
                <T v="body" color={credit ? neutral.success : neutral.text} style={{ fontWeight: '600' }}>
                  {signedINR(a.amount)}
                </T>
              )}
            </View>
          );
        })}
      </Card>
    </ScrollView>
  );
}
