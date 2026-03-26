const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('inventoryApi', {
  getProducts: () => ipcRenderer.invoke('inventory:get-products'),
  saveProduct: (payload) => ipcRenderer.invoke('inventory:save-product', payload),
  adjustProductQuantity: (productId, delta) => ipcRenderer.invoke('inventory:adjust-quantity', productId, delta),
  deleteProduct: (productId) => ipcRenderer.invoke('inventory:delete-product', productId)
});
