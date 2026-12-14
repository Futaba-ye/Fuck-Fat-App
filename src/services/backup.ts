import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import dayjs from 'dayjs';
import { db } from '@/db';
import { hydrateAppSettings } from '@/db/hydrateSettings';
import { useSettingsStore } from '@/stores/settingsStore';
import type { BackupPayload } from '@/domain/types';

export async function exportBackupToFile(): Promise<string> {
  const payload = await db.exportBackup();
  const filename = `calorie-backup-${dayjs().format('YYYYMMDD-HHmm')}.json`;
  const json = JSON.stringify(payload, null, 2);

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    return filename;
  }

  const outFile = new File(Paths.cache, filename);
  if (!outFile.exists) {
    outFile.create({ overwrite: true });
  }
  outFile.write(json);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(outFile.uri, {
      mimeType: 'application/json',
      dialogTitle: '导出热量差日记备份',
    });
  }
  return outFile.uri;
}

export async function pickAndImportBackup(): Promise<{ importedCount: number } | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  let rawText = '';

  if (Platform.OS === 'web') {
    const res = await fetch(asset.uri);
    rawText = await res.text();
  } else {
    const file = new File(asset.uri);
    rawText = await file.text();
  }

  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(rawText) as BackupPayload;
  } catch {
    throw new Error('所选文件不是有效的 JSON 备份文件');
  }

  if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.foodEntries)) {
    throw new Error('备份文件格式或版本不兼容');
  }

  // Auto-save a safety snapshot of current data in cache before overwriting (native)
  if (Platform.OS !== 'web') {
    try {
      const preBackup = await db.exportBackup();
      const safeFile = new File(Paths.cache, `pre-import-safety-${Date.now()}.json`);
      safeFile.create({ overwrite: true });
      safeFile.write(JSON.stringify(preBackup));
    } catch {
      // non-fatal
    }
  }

  await db.importBackup(parsed);
  await hydrateAppSettings();
  useSettingsStore.getState().bumpDataVersion();

  return { importedCount: parsed.foodEntries.length };
}
