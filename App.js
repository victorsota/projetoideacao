import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard } from './src/components/ProductCard';
import { ProductFormModal } from './src/components/ProductFormModal';
import { StatCard } from './src/components/StatCard';
import {
  adjustProductQuantity,
  deleteProduct,
  getProducts,
  initializeDatabase,
  saveProduct
} from './src/database/inventoryDb';
import { darkTheme, nightWhiteTheme } from './src/theme/themes';

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(value || 0));
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState('');
  const [showOnlyLowStock, setShowOnlyLowStock] = useState(false);
  const [isNightWhite, setIsNightWhite] = useState(false);

  const theme = useMemo(() => (isNightWhite ? nightWhiteTheme : darkTheme), [isNightWhite]);
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      await initializeDatabase();
      const result = await getProducts();
      setProducts(result);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível abrir o banco de dados local.');
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        (product.category || '').toLowerCase().includes(normalizedSearch) ||
        (product.shelf || '').toLowerCase().includes(normalizedSearch);

      const matchesStockFilter = !showOnlyLowStock || product.quantity <= product.minQuantity;

      return matchesSearch && matchesStockFilter;
    });
  }, [products, search, showOnlyLowStock]);

  const stats = useMemo(() => {
    const lowStock = products.filter((item) => item.quantity <= item.minQuantity).length;
    const totalItems = products.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    const totalValue = products.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0);

    return { lowStock, totalItems, totalValue };
  }, [products]);

  const openCreateModal = () => {
    setSelectedProduct(null);
    setModalVisible(true);
  };

  const openEditModal = (product) => {
    setSelectedProduct(product);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedProduct(null);
  };

  const handleSave = async (product) => {
    if (!product.name) {
      Alert.alert('Campo obrigatório', 'Informe o nome do produto.');
      return;
    }

    if (Number.isNaN(product.price)) {
      Alert.alert('Preço inválido', 'Digite um preço válido.');
      return;
    }

    try {
      await saveProduct(product);
      closeModal();
      await loadProducts();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível salvar o produto.');
    }
  };

  const handleDelete = async (productId) => {
    try {
      await deleteProduct(productId);
      await loadProducts();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível excluir o produto.');
    }
  };

  const handleAdjustQuantity = async (productId, delta) => {
    try {
      await adjustProductQuantity(productId, delta);
      await loadProducts();
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o estoque.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={theme.statusBar} />
      <View style={styles.container}>
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View style={styles.headerSection}>
              <View style={styles.headerCard}>
                <View style={styles.headerTextBlock}>
                  <Text style={styles.eyebrow}>Mercadinho Maria</Text>
                  <Text style={styles.title}>Controle simples de estoque e preços</Text>
                  <Text style={styles.description}>
                    Feito para uso fácil, com letras grandes, botões claros e informações visíveis.
                  </Text>
                </View>
                <Pressable
                  style={styles.themeToggleButton}
                  onPress={() => setIsNightWhite((current) => !current)}
                  accessibilityLabel="Alternar tema"
                >
                  <Ionicons name={isNightWhite ? 'moon' : 'sunny'} size={20} color={theme.text} />
                </Pressable>
                <Pressable style={styles.addButton} onPress={openCreateModal}>
                  <Ionicons name="add" size={24} color={theme.buttonTextOnPrimary} />
                  <Text style={styles.addButtonText}>Novo produto</Text>
                </Pressable>
              </View>

              <View style={styles.statsRow}>
                <StatCard label="Itens no estoque" value={stats.totalItems} accentColor={theme.primary} theme={theme} />
                <StatCard label="Produtos em alerta" value={stats.lowStock} accentColor={theme.warning} theme={theme} />
              </View>

              <StatCard label="Valor estimado em estoque" value={formatCurrency(stats.totalValue)} accentColor={theme.secondary} theme={theme} />

              <View style={styles.searchCard}>
                <View style={styles.searchInputWrap}>
                  <Ionicons name="search" size={20} color={theme.textMuted} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Buscar produto"
                    placeholderTextColor={theme.textMuted}
                    style={styles.searchInput}
                  />
                </View>

                <Pressable
                  style={[styles.filterButton, showOnlyLowStock && styles.filterButtonActive]}
                  onPress={() => setShowOnlyLowStock((current) => !current)}
                >
                  <Text style={styles.filterButtonText}>
                    {showOnlyLowStock ? 'Mostrando produtos em alerta' : 'Mostrar só produtos em alerta'}
                  </Text>
                </Pressable>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onEdit={openEditModal}
              onDelete={handleDelete}
              onAdjustQuantity={handleAdjustQuantity}
              theme={theme}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            loading ? (
              <View style={styles.emptyState}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={styles.emptyText}>Carregando produtos...</Text>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="cube-outline" size={48} color={theme.textMuted} />
                <Text style={styles.emptyTitle}>Nenhum produto encontrado</Text>
                <Text style={styles.emptyText}>Cadastre um item para começar o controle do mercadinho.</Text>
              </View>
            )
          }
        />
      </View>

      <ProductFormModal
        visible={modalVisible}
        product={selectedProduct}
        onClose={closeModal}
        onSave={handleSave}
        theme={theme}
      />
    </SafeAreaView>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
      backgroundColor: theme.background
    },
    container: {
      flex: 1,
      backgroundColor: theme.background
    },
    content: {
      padding: 18,
      paddingBottom: 34
    },
    headerSection: {
      gap: 16,
      marginBottom: 18
    },
    headerCard: {
      backgroundColor: theme.card,
      borderRadius: 28,
      padding: 20,
      gap: 18,
      borderWidth: 1,
      borderColor: theme.border
    },
    headerTextBlock: {
      gap: 8
    },
    eyebrow: {
      color: theme.secondary,
      fontSize: 15,
      fontWeight: '800',
      textTransform: 'uppercase'
    },
    title: {
      color: theme.text,
      fontSize: 30,
      fontWeight: '900',
      lineHeight: 36
    },
    description: {
      color: theme.textMuted,
      fontSize: 18,
      fontWeight: '500',
      lineHeight: 28
    },
    themeToggleButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
      alignItems: 'center',
      justifyContent: 'center'
    },
    addButton: {
      minHeight: 58,
      borderRadius: 18,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 10
    },
    addButtonText: {
      color: theme.buttonTextOnPrimary,
      fontSize: 18,
      fontWeight: '800'
    },
    statsRow: {
      flexDirection: 'row',
      gap: 12
    },
    searchCard: {
      backgroundColor: theme.card,
      borderRadius: 22,
      padding: 16,
      gap: 14,
      borderWidth: 1,
      borderColor: theme.border
    },
    searchInputWrap: {
      minHeight: 56,
      borderRadius: 16,
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },
    searchInput: {
      flex: 1,
      color: theme.text,
      fontSize: 19,
      fontWeight: '600'
    },
    filterButton: {
      minHeight: 52,
      borderRadius: 16,
      backgroundColor: theme.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 12
    },
    filterButtonActive: {
      backgroundColor: theme.primaryDark
    },
    filterButtonText: {
      color: theme.text,
      fontSize: 18,
      fontWeight: '700',
      textAlign: 'center'
    },
    separator: {
      height: 14
    },
    emptyState: {
      marginTop: 32,
      padding: 28,
      gap: 12,
      alignItems: 'center',
      backgroundColor: theme.card,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: theme.border
    },
    emptyTitle: {
      color: theme.text,
      fontSize: 22,
      fontWeight: '800'
    },
    emptyText: {
      color: theme.textMuted,
      fontSize: 18,
      fontWeight: '500',
      textAlign: 'center'
    }
  });
}
