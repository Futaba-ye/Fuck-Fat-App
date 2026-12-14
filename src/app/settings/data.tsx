import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { PaperBackground } from '@/components/PaperBackground';
import { InkCard } from '@/components/InkCard';
import { PillButton } from '@/components/PillButton';
import { BackIcon } from '@/components/Icons';
import { Bouncy } from '@/motion/Bouncy';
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

  const handleExport = async () => {
    setBusy(true);
    try {
      const target = await exportBackupToFile();
      triggerHaptic('success');
      Alert.alert('导出成功', `备份文件已准备好：${target}`);
    } catch (err) {
      Alert.alert('导出失败', err instanceof Error ? err.message : '请稍后重试');
    } finally {
      setBusy(false);
    }
  };

  const handleImport = async () => {
    setBusy(true);
    try {
      const res = await pickAndImportBackup();
      if (res) {
        triggerHaptic('success');
        Alert.alert('导入成功', `已恢复 ${res.importedCount} 条饮食记录与全部历史数据！`);
      }
    } catch (err) {
      Alert.alert('导入失败', err instanceof Error ? err.message : '文件格式错误');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedDemo = async () => {
    setBusy(true);
    try {
      await seedSampleWeek();
      bumpDataVersion();
      triggerHaptic('success');
      Alert.alert('已填充示例数据', '已写入近 7 天的餐食、TDEE 与 AI 报告示例，快去日历和记录页体验吧！');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = () => {
    const run = async () => {
      setBusy(true);
      try {
        await db.clearAllRecords();
        bumpDataVersion();
        triggerHaptic('warning');
        Alert.alert('已清空', '饮食记录、活动消耗与 AI 报告已清空（BMR 与 AI 密钥不受影响）。');
      } finally {
        setBusy(false);
      }
    };
    if (Platform.OS === 'web') {
      void run();
      return;
    }
    Alert.alert('清空所有记录', '此操作会删除所有饮食和活动记录，建议先导出备份。确定继续？', [
      { text: '取消', style: 'cancel' },
      { text: '确定清空', style: 'destructive', onPress: () => void run() },
    ]);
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
            清空全部饮食与活动记录（保留 BMR 设置和 AI 配置）。
          </Text>
          <PillButton
            label="🗑️ 清空全部热量记录"
            variant="danger"
            loading={busy}
            onPress={handleClear}
            fullWidth
          />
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
});
