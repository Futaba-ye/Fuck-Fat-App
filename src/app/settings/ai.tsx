import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { BackIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies, radii } from '@/theme/tokens';
import { useSettingsStore } from '@/stores/settingsStore';
import { saveAiSettingsPatch } from '@/db/hydrateSettings';
import { AI_PROVIDER_PRESETS, type AiProviderPreset } from '@/ai/providers';
import { getAiApiKey, setAiApiKey } from '@/ai/secretStore';
import { testAiConnection } from '@/ai/client';

export default function AiSettingsScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const ai = useSettingsStore((s) => s.ai);

  const [providerId, setProviderId] = useState(ai.providerId);
  const [baseURL, setBaseURL] = useState(ai.baseURL);
  const [visionModel, setVisionModel] = useState(ai.visionModel);
  const [textModel, setTextModel] = useState(ai.textModel);
  const [apiKey, setApiKeyState] = useState('');
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    void getAiApiKey().then((k) => setApiKeyState(k));
  }, []);

  const handleSelectPreset = (preset: AiProviderPreset) => {
    setProviderId(preset.id);
    if (preset.baseURL) setBaseURL(preset.baseURL);
    if (preset.defaultVisionModel) setVisionModel(preset.defaultVisionModel);
    if (preset.defaultTextModel) setTextModel(preset.defaultTextModel);
    setTestResult(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all([
        saveAiSettingsPatch({
          providerId,
          baseURL: baseURL.trim(),
          visionModel: visionModel.trim(),
          textModel: textModel.trim(),
        }),
        setAiApiKey(apiKey),
      ]);
      triggerHaptic('success');
      Alert.alert('已保存', 'AI 模型配置已保存，API Key 已加密保存在本机安全存储中。');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTestResult(null);
    setTesting(true);
    try {
      const reply = await testAiConnection({
        baseURL: baseURL.trim(),
        apiKey: apiKey.trim(),
        model: textModel.trim() || visionModel.trim(),
      });
      setTestResult({ ok: true, msg: `测试成功！模型回复：${reply}` });
      triggerHaptic('success');
    } catch (err) {
      setTestResult({
        ok: false,
        msg: err instanceof Error ? err.message : '连接失败，请核对配置',
      });
      triggerHaptic('warning');
    } finally {
      setTesting(false);
    }
  };

  const currentPreset = AI_PROVIDER_PRESETS.find((p) => p.id === providerId);

  return (
    <PaperBackground variant="lined">
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top, 14) + 6 },
        ]}>
        <Bouncy onPress={() => router.back()}>
          <View
            style={[
              styles.backBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <BackIcon size={18} color={colors.ink} />
          </View>
        </Bouncy>
        <Text style={[styles.title, { color: colors.ink }]}>AI 识图与模型配置</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
        keyboardShouldPersistTaps="handled">
        {/* Provider Presets */}
        <InkCard style={styles.cardGap}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>
            选择模型服务商（兼容 OpenAI 接口）
          </Text>
          <View style={styles.presetGrid}>
            {AI_PROVIDER_PRESETS.map((p) => {
              const selected = p.id === providerId;
              return (
                <Bouncy
                  key={p.id}
                  onPress={() => handleSelectPreset(p)}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: selected ? colors.accent : colors.accentSoft,
                      borderColor: colors.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.presetText,
                      { color: colors.ink, fontWeight: selected ? '800' : '600' },
                    ]}>
                    {p.name}
                  </Text>
                </Bouncy>
              );
            })}
          </View>
          {currentPreset ? (
            <Text style={[styles.hintText, { color: colors.inkSub }]}>
              💡 {currentPreset.hint}
            </Text>
          ) : null}
        </InkCard>

        {/* Endpoint & Models Form */}
        <InkCard style={styles.cardGap}>
          <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
            接口 Base URL（无需带 /chat/completions）
          </Text>
          <TextInput
            value={baseURL}
            onChangeText={setBaseURL}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://api.openai.com/v1"
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />

          <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
            API Key（仅加密存于手机本地，不会导出到备份）
          </Text>
          <TextInput
            value={apiKey}
            onChangeText={setApiKeyState}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            placeholder="sk-..."
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />

          <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
            视觉模型名（用于拍照识别菜品与热量）
          </Text>
          <TextInput
            value={visionModel}
            onChangeText={setVisionModel}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="例如 gemini-2.5-flash / qwen-vl-max"
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />

          <Text style={[styles.fieldLabel, { color: colors.inkSub }]}>
            文本模型名（用于生成 AI 热量报告与建议）
          </Text>
          <TextInput
            value={textModel}
            onChangeText={setTextModel}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="例如 gemini-2.5-flash / qwen-plus"
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.input,
              { color: colors.ink, borderColor: colors.border, backgroundColor: colors.cardAlt },
            ]}
          />

          {testResult ? (
            <View
              style={[
                styles.testBox,
                {
                  backgroundColor: testResult.ok ? colors.deficitSoft : colors.surplusSoft,
                  borderColor: testResult.ok ? colors.deficit : colors.surplus,
                },
              ]}>
              <Text style={[styles.testText, { color: colors.ink }]}>
                {testResult.msg}
              </Text>
            </View>
          ) : null}

          <View style={styles.btnRow}>
            <PillButton
              label="测试连接"
              variant="soft"
              loading={testing}
              onPress={() => void handleTest()}
              style={styles.flex1}
              fullWidth
            />
            <PillButton
              label="保存配置"
              variant="primary"
              loading={saving}
              onPress={() => void handleSave()}
              style={styles.flex1}
              fullWidth
            />
          </View>
        </InkCard>
      </ScrollView>
    </PaperBackground>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: fontFamilies.comic,
    fontSize: 21,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  cardGap: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1.8,
  },
  presetText: {
    fontSize: 12.5,
  },
  hintText: {
    fontSize: 12,
    marginTop: 10,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  input: {
    borderWidth: 1.8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 12,
  },
  testBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  testText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  flex1: { flex: 1 },
});
