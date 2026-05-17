// Stock Management

const STOCK_STORAGE_KEY = 'stock_items';
let currentStockId = null;

// Initialize stock management
function initializeStock() {
    refreshStockTable();
}
// FUNZIONE INTELLIGENTE: Aggiorna lo stock dopo una vendita/consegna
function updateStockQuantity(productName, quantitySold) {
    let stockItems = getStockItems();
    const itemIndex = stockItems.findIndex(item => item.productName === productName);
    
    if (itemIndex !== -1) {
        // Sottraiamo la quantità
        stockItems[itemIndex].quantityInStock = parseInt(stockItems[itemIndex].quantityInStock) - parseInt(quantitySold);
        
        // Impediamo che lo stock vada sotto zero
        if (stockItems[itemIndex].quantityInStock < 0) stockItems[itemIndex].quantityInStock = 0;
        
        // Ricalcoliamo lo stato usando la tua funzione
        stockItems[itemIndex].status = calculateStockStatus(
            stockItems[itemIndex].quantityInStock, 
            stockItems[itemIndex].reorderLevel
        );
        
        saveStockItems(stockItems);
        return true;
    }
    return false;
}
// Get stock items from localStorage
function getStockItems() {
    return JSON.parse(localStorage.getItem(STOCK_STORAGE_KEY) || '[]');
}

// Save stock items to localStorage
function saveStockItems(items) {
    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(items));
}

// Generate unique ID for stock items
function generateStockId() {
    const items = getStockItems();
    return items.length > 0 ? Math.max(...items.map(item => item.id)) + 1 : 1;
}

// Calculate stock status based on quantity and reorder level
function calculateStockStatus(quantity, reorderLevel) {
    if (quantity <= 0) {
        return 'Out of Stock';
    } else if (quantity <= reorderLevel) {
        return 'Low Stock';
    } else {
        return 'In Stock';
    }
}

// Refresh stock table
function refreshStockTable() {
    const items = getStockItems();
    const tbody = document.getElementById('stockTableBody');
    
    if (!tbody) return;
    tbody.innerHTML = '';

    items.forEach(item => {
        const tr = document.createElement('tr');
        
        // Calcolo dello stato e della classe CSS
        const status = calculateStockStatus(item.quantityInStock, item.reorderLevel);
        const statusClass = status.toLowerCase().replace(/\s+/g, '-');
        
        tr.innerHTML = `
            <td>${item.id}</td> <td>${item.productName}</td> <td>${item.category}</td> <td style="text-align: right;">${item.quantityInStock}</td> <td style="text-align: right;">${item.reorderLevel}</td> <td style="text-align: center;"> <span class="status-badge ${statusClass}">
                    ${status}
                </span>
            </td>
            <td class="action-buttons-container">
                <div class="action-row">
                    <button class="btn-action btn-edit" onclick="editStockItem(${item.id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-action btn-delete" onclick="showDeleteStockModal(${item.id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}
// Show add stock modal
function showAddStockModal() {
    currentStockId = null;
    
    const form = document.getElementById('stockForm');
    const modalTitle = document.getElementById('stockModalTitle');
    const modal = document.getElementById('stockModal');
    
    if (!form || !modalTitle || !modal) {
        console.error('Required elements not found');
        return;
    }
    
    modalTitle.textContent = 'Add Stock Item';
    form.reset();
    
    modal.style.display = 'flex';
}

// Show edit stock modal
function editStockItem(itemId) {
    const items = getStockItems();
    const item = items.find(i => i.id === itemId);
    if (!item) {
        console.error('Stock item not found:', itemId);
        return;
    }

    currentStockId = itemId;
    
    const modalTitle = document.getElementById('stockModalTitle');
    const productName = document.getElementById('stockProductName');
    const stockCategory = document.getElementById('stockCategory');
    const quantityInStock = document.getElementById('quantityInStock');
    const reorderLevel = document.getElementById('reorderLevel');
    const stockStatus = document.getElementById('stockStatus');
    const modal = document.getElementById('stockModal');
    
    if (!modalTitle || !productName || !stockCategory || !quantityInStock || 
        !reorderLevel || !stockStatus || !modal) {
        console.error('Required elements not found');
        return;
    }
    
    modalTitle.textContent = 'Edit Stock Item';
    
    // Set form values
    productName.value = item.productName;
    stockCategory.value = item.category;
    quantityInStock.value = item.quantityInStock;
    reorderLevel.value = item.reorderLevel;
    stockStatus.value = item.status;
    
    modal.style.display = 'flex';
}

// Hide stock modal
function hideStockModal() {
    const modal = document.getElementById('stockModal');
    if (modal) modal.style.display = 'none';
}

// Handle stock form submit
function handleStockSubmit(event) {
    event.preventDefault();
    
    const productName = document.getElementById('stockProductName');
    const stockCategory = document.getElementById('stockCategory');
    const quantityInStock = document.getElementById('quantityInStock');
    const reorderLevel = document.getElementById('reorderLevel');
    const stockStatus = document.getElementById('stockStatus');
    
    if (!productName || !stockCategory || !quantityInStock || !reorderLevel || !stockStatus) {
        console.error('Required form elements not found');
        return false;
    }
    
    const formData = {
        productName: productName.value,
        category: stockCategory.value,
        quantityInStock: parseInt(quantityInStock.value),
        reorderLevel: parseInt(reorderLevel.value),
        status: stockStatus.value
    };

    const items = getStockItems();
    
    if (currentStockId) {
        // Update existing item
        const index = items.findIndex(i => i.id === currentStockId);
        if (index !== -1) {
            items[index] = { ...items[index], ...formData };
        }
    } else {
        // Create new item
        items.push({
            id: generateStockId(),
            ...formData
        });
    }

    saveStockItems(items);
    refreshStockTable();
    hideStockModal();
    return false;
}

// Show delete confirmation modal
function showDeleteStockModal(itemId) {
    currentStockId = itemId;
    const modal = document.getElementById('deleteStockModal');
    if (modal) modal.style.display = 'flex';
}

// Hide delete confirmation modal
function hideDeleteStockModal() {
    const modal = document.getElementById('deleteStockModal');
    if (modal) modal.style.display = 'none';
}

// Confirm and delete stock item
function confirmStockDelete() {
    if (currentStockId) {
        const items = getStockItems().filter(item => item.id !== currentStockId);
        saveStockItems(items);
        refreshStockTable();
    }
    hideDeleteStockModal();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initializeStock); 
window.addEventListener('storage', (event) => {
    if (event.key === 'stock_items') {
        if (typeof refreshStockTable === 'function') refreshStockTable();
        if (typeof populateStockProducts === 'function') populateStockProducts();
    }
    if (event.key === 'products') {
        if (typeof refreshProductsTable === 'function') refreshProductsTable();
    }
});