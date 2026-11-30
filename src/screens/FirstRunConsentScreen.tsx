// "Your privacy choices" (../DESIGN.md 4.2): shown right after sign-in to a customer who has never consented. The
// itemised notice in English or Hindi, one card per purpose with a switch that starts OFF (DPDP s.6(1): no pre-ticked
// boxes), and "Allow selected" recording exactly those purposes (channel mobile_app). A child signed in as themselves
// cannot consent (s.9): they see who must, and continue.
import { describeError, isGuardianRequiredError, useCapabilities, useConsentSession, useNotice } from '@onfinance/consenzy-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Switch, View } from 'react-native';
import { useApp } from '../appContext';
import { firstName, neutral } from '../brand';
import { useRevision } from '../consent/consentState';
import { Button, Card, Chip, ErrorText, IconCircle, Segmented, T, useBrand } from '../ui';

type Lang = 'en' | 'hi';

export function FirstRunConsentScreen({ onDone }: { onDone: () => void }) {
  const { org, theme } = useBrand();
  const { customer } = useApp();
  const session = useConsentSession();
  const { me, actingAsGuardian } = useCapabilities();
  const { bump } = useRevision();
  const [language, setLanguage] = useState<Lang>('en');
  const { notice, loading, error } = useNotice(language);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [grantError, setGrantError] = useState<unknown>(null);

  const child = firstName(customer.label);
  const childSelf = me?.acts_through_guardian === true && !actingAsGuardian;
  const guardianRefused = isGuardianRequiredError(grantError);
  const purposeIds = (notice?.purposes ?? []).filter((p) => selected[p.id]).map((p) => p.id);

  const allow = async () => {
    if (!notice || purposeIds.length === 0) return;
    setBusy(true);
    setGrantError(null);
    try {
      await session.giveConsent({ noticeId: notice.id, purposeIds, channel: 'mobile_app' });
      bump();
      onDone();
    } catch (e) {
      setGrantError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: neutral.background }} testID="first-run">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 24 }}>
        <View style={{ alignItems: 'center', marginTop: 12, marginBottom: 20 }}>
          <IconCircle icon="shield-checkmark" size={64} />
          <T v="title" header center style={{ marginTop: 14 }}>
            {actingAsGuardian ? `Privacy choices for ${child}` : 'Your privacy choices'}
          </T>
          <T v="body" color={neutral.secondary} center style={{ marginTop: 6 }}>
            {actingAsGuardian ? `You are giving consent as ${child}'s parent or guardian.` : `${org.name} asks before using your data.`}
          </T>
        </View>

        <Segmented
          testIDPrefix="notice-lang"
          value={language}
          onChange={(l) => {
            setLanguage(l);
            setSelected({});
          }}
          options={[
            { value: 'en', label: 'English' },
            { value: 'hi', label: 'हिन्दी' },
          ]}
        />

        {loading && <ActivityIndicator color={theme.primary} style={{ marginTop: 32 }} />}
        {error ? <ErrorText>{describeError(error)}</ErrorText> : null}

        {notice && (
          <View style={{ marginTop: 16 }}>
            <Card>
              <T v="headline" testID="notice-title">
                {notice.title}
              </T>
              <T v="body" color={neutral.secondary} lines={expanded ? undefined : 3} style={{ marginTop: 6 }}>
                {notice.body}
              </T>
              <Pressable accessibilityRole="button" onPress={() => setExpanded((e) => !e)} hitSlop={8} style={{ marginTop: 8 }}>
                <T v="label" color={theme.primary}>
                  {expanded ? 'Show less' : 'Read full notice'}
                </T>
              </Pressable>
            </Card>

            {childSelf || guardianRefused ? (
              <View testID="guardian-required" style={{ marginTop: 12, backgroundColor: neutral.warningBg, borderRadius: 16, padding: 16, flexDirection: 'row', gap: 12 }}>
                <IconCircle icon="people-outline" size={36} bg="#FDE68A" color={neutral.warningText} />
                <T v="body" color="#78350F" style={{ flex: 1 }}>
                  {`A parent or guardian must give consent for ${child} (DPDP Act s.9).`}
                </T>
              </View>
            ) : (
              notice.purposes.map((p) => (
                <Card key={p.id} style={{ marginTop: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <T v="headline">{p.name}</T>
                      <T v="body" color={neutral.secondary} style={{ marginTop: 4 }}>
                        {p.description}
                      </T>
                    </View>
                    <Switch
                      testID={`consent-switch-${p.code}`}
                      accessibilityLabel={`Allow ${p.name}`}
                      value={!!selected[p.id]}
                      onValueChange={(v) => setSelected((s) => ({ ...s, [p.id]: v }))}
                      trackColor={{ true: theme.primary, false: '#CBD5E1' }}
                      thumbColor="#FFFFFF"
                    />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
                    {p.data_categories.map((c) => (
                      <Chip key={c} text={c.replace(/_/g, ' ')} />
                    ))}
                  </View>
                  {p.retention_days != null && (
                    <T v="caption" color={neutral.secondary}>
                      {`Kept for ${p.retention_days} days`}
                    </T>
                  )}
                </Card>
              ))
            )}
            {grantError && !guardianRefused ? <ErrorText>{describeError(grantError)}</ErrorText> : null}
          </View>
        )}
      </ScrollView>

      <View style={{ padding: 20, paddingTop: 12, backgroundColor: neutral.surface, borderTopWidth: 1, borderTopColor: neutral.hairline, gap: 8 }}>
        {childSelf || guardianRefused ? (
          <Button testID="first-run-continue" label="Continue" onPress={onDone} />
        ) : (
          <>
            <Button testID="allow-selected" label={`Allow selected (${purposeIds.length})`} disabled={purposeIds.length === 0} busy={busy} onPress={() => void allow()} />
            <Button testID="not-now" variant="text" label="Not now" onPress={onDone} />
          </>
        )}
        <T v="caption" color={neutral.secondary} center>
          You can change this anytime in Privacy.
        </T>
      </View>
    </View>
  );
}
