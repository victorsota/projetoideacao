import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

const emptyForm = {
  id: null,
  name: '',
  category: '',
  shelf: '',
  quantity: '0',
  minQuantity: '0',
  expirationDate: '',
  price: ''
};

function formatDateForInput(isoDate) {
  if (!isoDate) {
    return '';
  }

  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return '';
  }

  return `${match[3]}/${match[2]}/${match[1]}`;
}

function parseInputDateToIso(inputDate) {
  const raw = String(inputDate || '').trim();
  if (!raw) {
    return null;
  }

  const match = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const parsedDate = new Date(year, month - 1, day);

  if (
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null;
  }

  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

export function ProductFormModal({ visible, product, onClose, onSave, theme }) {
  const [form, setForm] = useState(emptyForm);
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    if (visible) {
      setForm({
        id: product?.id ?? null,
        name: product?.name ?? '',
        category: product?.category ?? '',
        shelf: product?.shelf ?? '',
        quantity: String(product?.quantity ?? 0),
        minQuantity: String(product?.minQuantity ?? 0),
        expirationDate: formatDateForInput(product?.expirationDate),
        price: product?.price != null ? String(product.price) : ''
      });
    }
  }, [product, visible]);

  const title = useMemo(() => (product ? 'Editar produto' : 'Novo produto'), [product]);

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = () => {
    const parsedExpirationDate = parseInputDateToIso(form.expirationDate);

    if (form.expirationDate.trim() && !parsedExpirationDate) {
      Alert.alert('Validade inválida', 'Use o formato DD/MM/AAAA. Exemplo: 25/12/2026.');
      return;
    }

    const payload = {
      id: form.id,
      name: form.name.trim(),
      category: form.category.trim(),
      shelf: form.shelf.trim().toUpperCase(),
      quantity: Number(form.quantity || 0),
      minQuantity: Number(form.minQuantity || 0),
      expirationDate: parsedExpirationDate,
      price: Number(String(form.price).replace(',', '.'))
    };

    onSave(payload);
  };

  return (
    <Modal animationType="slide" visible={visible} transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.keyboardView}>
          <View style={styles.sheet}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>Preencha somente o essencial para facilitar o uso.</Text>

            <ScrollView contentContainerStyle={styles.formContent} showsVerticalScrollIndicator={false}>
              <Field label="Nome do produto" value={form.name} onChangeText={(value) => handleChange('name', value)} placeholder="Ex.: Feijão preto" theme={theme} styles={styles} />
              <Field label="Categoria" value={form.category} onChangeText={(value) => handleChange('category', value)} placeholder="Ex.: Mercearia" theme={theme} styles={styles} />
              <Field label="Prateleira" value={form.shelf} onChangeText={(value) => handleChange('shelf', value)} placeholder="Ex.: A2" theme={theme} styles={styles} />
              <Field label="Quantidade atual" value={form.quantity} onChangeText={(value) => handleChange('quantity', value.replace(/[^0-9]/g, ''))} keyboardType="number-pad" theme={theme} styles={styles} />
              <Field label="Aviso de estoque baixo" value={form.minQuantity} onChangeText={(value) => handleChange('minQuantity', value.replace(/[^0-9]/g, ''))} keyboardType="number-pad" theme={theme} styles={styles} />
              <Field
                label="Validade (opcional)"
                value={form.expirationDate}
                onChangeText={(value) => handleChange('expirationDate', value.replace(/[^0-9/]/g, '').slice(0, 10))}
                keyboardType="number-pad"
                placeholder="DD/MM/AAAA"
                theme={theme}
                styles={styles}
              />
              <Field label="Preço" value={form.price} onChangeText={(value) => handleChange('price', value.replace(/[^0-9,.]/g, ''))} keyboardType="decimal-pad" placeholder="Ex.: 12,50" theme={theme} styles={styles} />
            </ScrollView>

            <View style={styles.buttonRow}>
              <Pressable style={styles.cancelButton} onPress={onClose}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
              <Pressable style={styles.saveButton} onPress={handleSubmit}>
                <Text style={styles.saveText}>Salvar</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function Field({ label, theme, styles, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={theme.textMuted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: theme.modalOverlay,
      justifyContent: 'flex-end'
    },
    keyboardView: {
      width: '100%'
    },
    sheet: {
      backgroundColor: theme.background,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 22,
      gap: 16,
      maxHeight: '92%'
    },
    title: {
      color: theme.text,
      fontSize: 28,
      fontWeight: '800'
    },
    subtitle: {
      color: theme.textMuted,
      fontSize: 15,
      fontWeight: '500'
    },
    formContent: {
      gap: 14,
      paddingBottom: 10
    },
    fieldWrap: {
      gap: 8
    },
    label: {
      color: theme.text,
      fontSize: 16,
      fontWeight: '700'
    },
    input: {
      minHeight: 56,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      color: theme.text,
      fontSize: 18,
      paddingHorizontal: 16,
      fontWeight: '600'
    },
    buttonRow: {
      flexDirection: 'row',
      gap: 12,
      paddingTop: 6
    },
    cancelButton: {
      flex: 1,
      minHeight: 54,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      justifyContent: 'center',
      alignItems: 'center'
    },
    saveButton: {
      flex: 1,
      minHeight: 54,
      borderRadius: 16,
      backgroundColor: theme.primary,
      justifyContent: 'center',
      alignItems: 'center'
    },
    cancelText: {
      color: theme.text,
      fontSize: 18,
      fontWeight: '700'
    },
    saveText: {
      color: theme.buttonTextOnPrimary,
      fontSize: 18,
      fontWeight: '800'
    }
  });
}
