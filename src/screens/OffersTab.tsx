// Offers (../DESIGN.md 4.4): shown only when the backend's consent check (POST /v1/consents/check for `marketing`)
// says allowed; fails closed. "Turn on offers" records consent for marketing alone, then checks again.
import Ionicons from '@expo/vector-icons/Ionicons';
import { describeError } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { neutral } from '../brand';
import { useEnableMarketing, useMarketingCheck } from '../consent/consentState';
import { Button, Card, ErrorText, IconCircle, T, useBrand, useToast } from '../ui';

export function OffersTab() {
  const { theme, content } = useBrand();
  const marketing = useMarketingCheck();
  const enableMarketing = useEnableMarketing();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [grantError, setGrantError] = useState<unknown>(null);

  const turnOn = async () => {
    setBusy(true);
    setGrantError(null);
    try {
      await enableMarketing();
      toast('Offers turned on');
    } catch (e) {
      setGrantError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      testID="offers"
      contentContainerStyle={{ padding: 20, paddingBottom: 32, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={() => void marketing.refresh()} tintColor={theme.primary} />}
    >
      <T v="title" header style={{ marginBottom: 16 }}>
        Offers
      </T>

      {marketing.loading && <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />}

      {!marketing.loading && marketing.error ? (
        <ErrorText testID="offers-error">Could not check your consent. Offers stay off.</ErrorText>
      ) : null}

      {marketing.allowed && (
        <View testID="offers-list" style={{ gap: 12 }}>
          {content.offers.map((o) => (
            <Card key={o.title}>
              <View style={{ flexDirection: 'row', gap: 14 }}>
                <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: theme.tint, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={o.icon} size={24} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="headline">{o.title}</T>
                  <T v="body" color={neutral.secondary} style={{ marginTop: 4 }}>
                    {o.text}
                  </T>
                  <View style={{ alignSelf: 'flex-start', marginTop: 4, marginLeft: -8 }}>
                    <Button variant="text" compact label="View offer" onPress={() => toast(`Demo only: ${o.title}`)} />
                  </View>
                </View>
              </View>
            </Card>
          ))}
          {marketing.result?.ledger_hash ? (
            <T v="caption" color={neutral.secondary} center style={{ marginTop: 8 }} testID="ledger-ref">
              {`Personalised with your consent · ledger ${marketing.result.ledger_hash.slice(0, 10)}…`}
            </T>
          ) : null}
        </View>
      )}

      {!marketing.loading && !marketing.allowed && !marketing.error && (
        <View testID="offers-locked" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingBottom: 40 }}>
          <IconCircle icon="lock-closed-outline" size={72} />
          <T v="title" center style={{ marginTop: 18 }}>
            Personalised offers are off
          </T>
          <T v="body" color={neutral.secondary} center style={{ marginTop: 8 }}>
            We use your data for offers only if you agree (DPDP Act s.6). You can turn this off again anytime.
          </T>
          <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
            <Button testID="turn-on-offers" label="Turn on offers" busy={busy} onPress={() => void turnOn()} />
          </View>
          {grantError ? <ErrorText>{describeError(grantError)}</ErrorText> : null}
        </View>
      )}
    </ScrollView>
  );
}
