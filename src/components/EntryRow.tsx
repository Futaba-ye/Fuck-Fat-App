import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MealTag, type TagTone } from './MealTag';
import { KcalText } from './KcalText';
import { PencilIcon } from './Icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import { fontSizes } from '@/theme/tokens';

interface EntryRowProps {
  tagLabel: string;
  tagTone?: TagTone;
  title: string;
  subtitle?: string;
  kcal: number;
  showEditIcon?: boolean;
  showDivider?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
}

/**
 * Single calorie row strictly following the spec:
 * [Left: smallest meal tag] [Middle: medium dish name] [Right: plump bold calorie slightly larger than dish name]
 */
export function EntryRow({
  tagLabel,
  tagTone = 'soft',
  title,
  subtitle,
  kcal,
  showEditIcon = false,
  showDivider = false,
  onPress,
  onLongPress,
}: EntryRowProps) {
  const { colors } = useAppTheme();

  const content = (
    <View
      style={[
        styles.row,
        showDivider && {
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
          borderStyle: 'dashed',
        },
      ]}>
      <MealTag label={tagLabel} tone={tagTone} style={styles.tag} />
      <View style={styles.nameWrap}>
        <Text style={[styles.dishName, { color: colors.ink }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.sub, { color: colors.inkSub }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.rightWrap}>
        <KcalText value={kcal} size={fontSizes.kcal} unitSize={12} />
        {showEditIcon ? (
          <View style={styles.editIcon}>
            <PencilIcon size={14} color={colors.inkSub} />
          </View>
        ) : null}
      </View>
    </View>
  );

  if (onPress || onLongPress) {
    return (
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={320}
        style={({ pressed }) => [pressed && { opacity: 0.72 }]}>
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  tag: {
    marginRight: 10,
  },
  nameWrap: {
    flex: 1,
    paddingRight: 8,
  },
  dishName: {
    fontSize: fontSizes.dish,
    fontWeight: '600',
  },
  sub: {
    fontSize: 11,
    marginTop: 2,
  },
  rightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editIcon: {
    marginLeft: 6,
  },
});
