import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) {
    return 'Não informada';
  }

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }

  return 'Não informada';
}

function getDaysUntilDate(value) {
  if (!value) {
    return null;
  }

  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const target = new Date(year, month - 1, day);
  const today = new Date();

  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function ProductCard({ product, onEdit, onDelete, onAdjustQuantity, theme }) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const quantity = Number(product.quantity || 0);
  const lowStockLimit = Number(product.minQuantity || 0);
  const isLowStock = quantity <= lowStockLimit;
  const daysUntilExpiration = getDaysUntilDate(product.expirationDate);
  const isExpired = daysUntilExpiration != null && daysUntilExpiration < 0;
  const isExpiringSoon = daysUntilExpiration != null && daysUntilExpiration >= 0 && daysUntilExpiration <= 7;
  const shouldWarn = isLowStock || isExpired || isExpiringSoon;

  const warningMessage = useMemo(() => {
    if (isExpired) {
      return 'Produto com validade vencida.';
    }

    if (isExpiringSoon && isLowStock) {
      return `Estoque baixo e validade próxima (${daysUntilExpiration} dia(s)).`;
    }

    if (isExpiringSoon) {
      return `Validade próxima de vencer em ${daysUntilExpiration} dia(s).`;
    }

    if (isLowStock) {
      return 'Atenção: o estoque está acabando.';
    }

    return '';
  }, [daysUntilExpiration, isExpired, isExpiringSoon, isLowStock]);

  const handleDelete = () => {
    Alert.alert('Excluir produto', `Deseja remover ${product.name}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => onDelete(product.id)
      }
    ]);
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.subtitle}>
            {product.category ? `Categoria: ${product.category}` : 'Categoria não informada'}
          </Text>
          <Text style={styles.subtitle}>Prateleira: {product.shelf || 'Não informada'}</Text>
        </View>
        <View style={[styles.badge, shouldWarn ? styles.badgeWarning : styles.badgeOk]}>
          <Text style={styles.badgeText}>{shouldWarn ? 'Atenção' : 'Tudo certo'}</Text>
        </View>
      </View>

      {shouldWarn ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>{warningMessage}</Text>
        </View>
      ) : null}

      <View style={styles.infoList}>
        <Text style={styles.infoLine}>Em estoque: {quantity} unidade(s)</Text>
        <Text style={styles.infoLine}>Aviso de estoque baixo: {lowStockLimit} unidade(s)</Text>
        <Text style={styles.infoLine}>Validade: {formatDate(product.expirationDate)}</Text>
        <Text style={styles.infoLine}>Preço unitário: {formatCurrency(product.price)}</Text>
      </View>

      <View style={styles.adjustRow}>
        <Pressable style={styles.adjustButton} onPress={() => onAdjustQuantity(product.id, -1)}>
          <Text style={styles.adjustButtonText}>Saída -1</Text>
        </Pressable>
        <Pressable style={[styles.adjustButton, styles.adjustButtonPrimary]} onPress={() => onAdjustQuantity(product.id, 1)}>
          <Text style={styles.adjustButtonText}>Entrada +1</Text>
        </Pressable>
      </View>

      <View style={styles.actionRow}>
        <Pressable style={styles.secondaryAction} onPress={() => onEdit(product)}>
          <Text style={styles.secondaryActionText}>Editar</Text>
        </Pressable>
        <Pressable style={styles.dangerAction} onPress={handleDelete}>
          <Text style={styles.dangerActionText}>Excluir</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: theme.border,
      padding: 18,
      gap: 16
    },
    topRow: {
      flexDirection: 'row',
      gap: 12,
      justifyContent: 'space-between'
    },
    titleBlock: {
      flex: 1,
      gap: 4
    },
    title: {
      color: theme.text,
      fontSize: 24,
      fontWeight: '800'
    },
    subtitle: {
      color: theme.textMuted,
      fontSize: 16,
      fontWeight: '600'
    },
    badge: {
      alignSelf: 'flex-start',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 999
    },
    badgeWarning: {
      backgroundColor: theme.warningSoft
    },
    badgeOk: {
      backgroundColor: theme.successSoft
    },
    badgeText: {
      color: theme.text,
      fontSize: 14,
      fontWeight: '700'
    },
    warningBox: {
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.danger,
      backgroundColor: theme.dangerSoft,
      paddingHorizontal: 14,
      paddingVertical: 10
    },
    warningText: {
      color: theme.danger,
      fontSize: 16,
      fontWeight: '800'
    },
    infoList: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      padding: 14,
      gap: 8
    },
    infoLine: {
      color: theme.text,
      fontSize: 17,
      fontWeight: '700'
    },
    adjustRow: {
      flexDirection: 'row',
      gap: 10
    },
    adjustButton: {
      flex: 1,
      backgroundColor: theme.surfaceAlt,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: 'center'
    },
    adjustButtonPrimary: {
      backgroundColor: theme.primaryDark
    },
    adjustButtonText: {
      color: theme.text,
      fontSize: 16,
      fontWeight: '700'
    },
    actionRow: {
      flexDirection: 'row',
      gap: 10
    },
    secondaryAction: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      paddingVertical: 14,
      alignItems: 'center'
    },
    secondaryActionText: {
      color: theme.text,
      fontSize: 16,
      fontWeight: '700'
    },
    dangerAction: {
      flex: 1,
      borderRadius: 16,
      backgroundColor: theme.dangerSoft,
      paddingVertical: 14,
      alignItems: 'center'
    },
    dangerActionText: {
      color: theme.danger,
      fontSize: 16,
      fontWeight: '700'
    }
  });
}
