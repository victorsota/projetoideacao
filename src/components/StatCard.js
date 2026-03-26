import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export function StatCard({ label, value, accentColor, theme }) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  return (
    <View style={[styles.card, { borderColor: accentColor }]}> 
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    card: {
      flex: 1,
      minWidth: 150,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderRadius: 18,
      paddingVertical: 16,
      paddingHorizontal: 18,
      gap: 6
    },
    value: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '800'
    },
    label: {
      color: theme.textMuted,
      fontSize: 17,
      fontWeight: '600'
    }
  });
}
