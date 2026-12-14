import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { BackIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
import { SlideSheet } from '@/motion/SlideSheet';
import { triggerHaptic } from '@/motion/springs';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontFamilies } from '@/theme/tokens';
import { db } from '@/db';
import { seedSampleWeek } from '@/db/demoSeed';
import { useSettingsStore } from '@/stores/settingsStore';
import { exportBackupToFile, pickAndImportBackup } from '@/services/backup';

export default function DataSettingsScreen() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const bumpDataVersion = useSettingsStore((s) => s.bumpDataVersion);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Two-step confirmation modal state for clearing all records (works identically on iOS/Android/Web!)
  const [clearStep, setClearStep] = useState<0 | 1 | 2>(0);

  const handleExport = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const target = await exportBackupToFile();
      triggerHaptic('success');
      setFeedback({ ok: true, text: `✅ 备份文件已导出：${target}` });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? `导出失败：${err.message}` : '导出失败，请稍后重试',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await pickAndImportBackup();
      if (res) {
        triggerHaptic('success');
        setFeedback({
          ok: true,
          text: `✅ 导入成功，已恢复 ${res.importedCount} 条饮食记录与全部历史数据！`,
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? `导入失败：${err.message}` : '文件格式错误',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDemo = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await seedSampleWeek();
      bumpDataVersion();
      triggerHaptic('success');
      setFeedback({
        ok: true,
        text: '🐷 已填充近 7 天示例记录（含加餐、TDEE 与 AI 报告），快去日历和记录页体验吧！',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleFinalConfirmClear = async () => {
    setClearStep(0);
    setBusy(true);
    setFeedback(null);
    try {
      await db.clearAllRecords();
      bumpDataVersion();
      triggerHaptic('warning');
      setFeedback({
        ok: true,
        text: '🗑️ 已清空全部饮食、活动消耗与 AI 报告记录（BMR 与 AI 密钥不受影响）。',
      });
    } finally {
      setBusy(false);
    }
  };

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
        <Text style={[styles.title, { color: colors.ink }]}>数据备份与管理</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}>
        {feedback ? (
          <View
            style={[
              styles.feedbackBox,
              {
                backgroundColor: feedback.ok ? colors.deficitSoft : colors.surplusSoft,
                borderColor: feedback.ok ? colors.deficit : colors.surplus,
              },
            ]}>
            <Text style={[styles.feedbackText, { color: colors.ink }]}>
              {feedback.text}
            </Text>
          </View>
        ) : null}

        <InkCard style={styles.cardGap}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>
            本地备份与恢复（JSON）
          </Text>
          <Text style={[styles.desc, { color: colors.inkSub }]}>
            所有热量记录、BMR 生效历史、AI 报告均离线保存在手机 SQLite 数据库中。导出的备份文件不包含你的 AI API Key。
          </Text>

          <View style={styles.btnStack}>
            <PillButton
              label="📤 导出 JSON 备份文件"
              variant="primary"
              loading={busy}
              onPress={() => void handleExport()}
              fullWidth
            />
            <PillButton
              label="📥 从备份文件导入恢复"
              variant="soft"
              loading={busy}
              onPress={() => void handleImport()}
              fullWidth
            />
          </View>
        </InkCard>

        <InkCard style={styles.cardGap}>
          <Text style={[styles.sectionTitle, { color: colors.ink }]}>
            快速体验数据
          </Text>
          <Text style={[styles.desc, { color: colors.inkSub }]}>
            一键写入近 7 天包含早/中/晚/加餐与活动 TDEE 的示例记录，方便立刻预览日历、单日报告和趋势图表效果。
          </Text>
          <PillButton
            label="🐷 一键填充近 7 天示例数据"
            variant="soft"
            loading={busy}
            onPress={() => void handleSeedDemo()}
            fullWidth
          />
        </InkCard>

        <InkCard>
          <Text style={[styles.sectionTitle, { color: colors.danger }]}>
            危险操作
          </Text>
          <Text style={[styles.desc, { color: colors.inkSub }]}>
            清空全部饮食与活动记录（保留 BMR 设置和 AI 配置）。需要两步确认以防误触。
          </Text>
          <PillButton
            label="🗑️ 清空全部热量记录"
            variant="danger"
            loading={busy}
            onPress={() => {
              triggerHaptic('warning');
              setClearStep(1);
            }}
            fullWidth
          />
        </InkCard>
      </ScrollView>

      {/* Two-Step Cross-Platform Confirmation Sheet */}
      <SlideSheet visible={clearStep > 0} onClose={() => setClearStep(0)}>
        {clearStep === 1 ? (
          <>
            <Text style={[styles.sheetTitle, { color: colors.danger }]}>
              ⚠️ 确定要清空全部热量记录吗？
            </Text>
            <Text style={[styles.sheetDesc, { color: colors.inkSub }]}>
              此操作将永久删除你的所有饮食记录、每日活动消耗（TDEE）与历史 AI 诊断报告（BMR 与 AI 密钥会被保留）。强烈建议先导出一份 JSON 备份。
            </Text>
            <View style={styles.btnStack}>
              <PillButton
                label="📤 先去导出备份（推荐）"
                variant="primary"
                onPress={() => {
                  setClearStep(0);
                  void handleExport();
                }}
                fullWidth
              />
              <View style={styles.rowBtns}>
                <PillButton
                  label="取消"
                  variant="outline"
                  onPress={() => setClearStep(0)}
                  style={styles.flex1}
                  fullWidth
                />
                <PillButton
                  label="继续清空 (1/2)"
                  variant="danger"
                  onPress={() => {
                    triggerHaptic('warning');
                    setClearStep(2);
                  }}
                  style={styles.flex1}
                  fullWidth
                />
              </View>
            </View>
          </>
        ) : clearStep === 2 ? (
          <>
            <Text style={[styles.sheetTitle, { color: colors.danger }]}>
              🚨 最后确认 (2/2)：清空后无法撤销
            </Text>
            <Text style={[styles.sheetDesc, { color: colors.inkSub }]}>
              请再次确认你要永久清空本机所有热量差与餐食记录。点击下方红色按钮后将立即执行。
            </Text>
            <View style={styles.rowBtns}>
              <PillButton
                label="我再想想"
                variant="outline"
                onPress={() => setClearStep(0)}
                style={styles.flex1}
                fullWidth
              />
              <PillButton
                label="确认永久清空"
                variant="danger"
                onPress={() => void handleFinalConfirmClear()}
                style={styles.flex1}
                fullWidth
              />
            </View>
          </>
        ) : null}
      </SlideSheet>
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
  feedbackBox: {
    borderWidth: 1.6,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  cardGap: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  desc: {
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 14,
  },
  btnStack: {
    gap: 10,
  },
  rowBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: { flex: 1 },
  sheetTitle: {
    fontFamily: fontFamilies.comic,
    fontSize: 20,
    marginBottom: 8,
  },
  sheetDesc: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 18,
  },
});
