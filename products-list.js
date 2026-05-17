// Products List Management
let currentProductId = null;
const PRODUCTS_STORAGE_KEY = 'products';
const PRODUCT_STATUS = {
    IN_STOCK: 'In Stock',
    LOW_STOCK: 'Low Stock',
    OUT_OF_STOCK: 'Out of Stock',
    DISCONTINUED: 'Discontinued'
};

// Initialize products from localStorage
function initializeProducts() {
    try {
        // Controlla se gli elementi del DOM esistono prima di procedere
        if (document.getElementById('productsTableBody')) {
            refreshProductsTable();
            populateStockProducts();
        }
    } catch (error) {
        console.warn('Silent error handling for products:', error);
        // Non bloccare l'esecuzione globale
    }
}

// Get products from localStorage
function getProducts() {
    return JSON.parse(localStorage.getItem(PRODUCTS_STORAGE_KEY) || '[]');
}

// Save products to localStorage
function saveProducts(products) {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
}
function handleProductSubmit(event) {
    event.preventDefault(); 

    const stockSelect = document.getElementById('productStockSelect');
    const quantityInput = document.getElementById('productQuantity'); 

    if (!stockSelect || !stockSelect.value) {
        alert("Please select a product from stock");
        return false;
    }

    const selectedOption = stockSelect.options[stockSelect.selectedIndex];
    const productName = selectedOption.getAttribute('data-name');
    
    let products = getProducts();

    // --- NUOVO CONTROLLO ANTI-DUPLICATO ---
    // Se NON stiamo modificando (currentProductId è null), controlliamo se il nome esiste già
    if (!currentProductId) {
        const isDuplicate = products.some(p => p.productName.toLowerCase() === productName.toLowerCase());
        
        if (isDuplicate) {
            alert(`Errore: Il prodotto "${productName}" è già presente nella lista dei prodotti.\nSe vuoi cambiare la quantità, modifica quello esistente.`);
            return false; // Blocca tutto e non chiude il modal
        }
    }
    // --------------------------------------

    const availableStock = parseInt(selectedOption.getAttribute('data-stock') || 0);
    const requestedQty = parseInt(quantityInput.value || 0);

    if (requestedQty > availableStock) {
        alert(`Cannot add product. Only ${availableStock} units available in stock.`);
        return false;
    }

    if (requestedQty <= 0) {
        alert("Please enter a valid quantity.");
        return false;
    }
    const stockUpdated = updateStockQuantity(productName, requestedQty);
    if (!stockUpdated) {
    alert("Errore: Impossibile aggiornare le quantità nel magazzino.");
    return false; // Blocca il salvataggio se il magazzino non risponde
    }   

    const productData = {
        productName: productName,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value) || 0,
        quantity: requestedQty,
        status: document.getElementById('productStatus').value,
        currency: document.getElementById('productCurrency') ? document.getElementById('productCurrency').value : 'USD'
    };

    if (currentProductId) {
        const index = products.findIndex(p => p.id === currentProductId);
        if (index !== -1) {
            products[index] = { ...productData, id: currentProductId };
        }
    } else {
        const newId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
        products.push({ ...productData, id: newId });
    }

    saveProducts(products);
    hideProductModal();
    refreshProductsTable();

    populateStockProducts();
    
    return false;
}
// Generate unique ID
function generateProductId() {
    const products = getProducts();
    return products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
}

// Get stock items
function getStockItems() {
    return JSON.parse(localStorage.getItem('stock_items') || '[]');
}
function editProduct(productId) {
    const products = getProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return;

    currentProductId = productId;
    
    // Cambia il titolo del Modal
    document.getElementById('productModalTitle').textContent = 'Edit Product';

    // 1. Seleziona il prodotto corretto nella Select dello Stock
    const stockSelect = document.getElementById('productStockSelect');
    if (stockSelect) {
        stockSelect.value = product.productName; // Assicurati che il value corrisponda al nome salvato
    }

    // 2. Popola gli altri campi presenti nel tuo HTML
    document.getElementById('productCategory').value = product.category || '';
    document.getElementById('productQuantity').value = product.quantity || '';
    document.getElementById('productPrice').value = product.price || '';
    document.getElementById('productStatus').value = product.status || '';

    // Gestione valuta (se presente)
    const currencySelect = document.getElementById('productCurrency');
    if (currencySelect && product.currency) {
        currencySelect.value = product.currency;
    }

    // Mostra il modal
    const modal = document.getElementById('productModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

// CORREZIONE PUNTO 4: Controllo Magazzino Vuoto
function populateStockProducts() {
    const stockItems = getStockItems(); 
    const select = document.getElementById('productStockSelect');
    
    console.log("NELM Debug - Dati pronti per il popolamento:", stockItems);

    if (!select) return;

    select.innerHTML = '';
    select.disabled = false;

    if (!Array.isArray(stockItems) || stockItems.length === 0) {
        const option = document.createElement('option');
        option.value = "";
        option.textContent = "-- No stock items available --";
        select.appendChild(option);
        select.disabled = true;
        return; 
    }

    const defaultOption = document.createElement('option');
    defaultOption.value = "";
    defaultOption.textContent = "Select a product from stock";
    select.appendChild(defaultOption);

    stockItems.forEach(item => {
    if (item && item.productName) {
        const option = document.createElement('option');
        option.value = item.id; // L'ID serve per la sincronizzazione categoria/status
        option.textContent = `${item.productName} (Disponibili: ${item.quantityInStock})`;
        
        // AGGIUNGI QUESTA RIGA FONDAMENTALE
        option.setAttribute('data-name', item.productName);
        
        option.setAttribute('data-stock', item.quantityInStock);
        option.setAttribute('data-category', item.category || '');
        option.setAttribute('data-status', item.status || '');
        select.appendChild(option);
    }
    });

    console.log("NELM: Select popolata con successo.");
    return true; // Ritorna true per far capire a showAddProductModal che è tutto ok
}
// Show add product modal con controllo preventivo
function showAddProductModal() {
    // 1. Controlliamo DIRETTAMENTE lo stock prima di fare altro
    const stockItems = getStockItems(); 
    
    if (!stockItems || stockItems.length === 0) {
        alert('Cannot add product: Stock Management is empty. Please add items to Stock first.');
        return;
    }

    // 2. Se lo stock esiste, allora popoliamo la select
    populateStockProducts(); 

    // 3. Reset e apertura del Modal
    currentProductId = null;
    const modal = document.getElementById('productModal');
    const form = document.getElementById('productForm');
    const modalTitle = document.getElementById('productModalTitle'); 
    
    if (form) {
        form.reset();
        // Reset manuale dei campi readonly che il form.reset() a volte non pulisce bene
        document.getElementById('productCategory').value = '';
        document.getElementById('productStatus').value = '';
    }
    
    if (modalTitle) modalTitle.textContent = 'Add New Product';
    if (modal) modal.style.display = 'flex';
}

// Update product category and status based on selected stock item
function updateProductFromStock() {
    const stockSelect = document.getElementById('productStockSelect');
    const categoryInput = document.getElementById('productCategory');
    const statusInput = document.getElementById('productStatus');
    
    // Leggiamo l'ID dall'opzione selezionata
    const stockId = parseInt(stockSelect.value);
    
    if (!stockId) {
        categoryInput.value = '';
        statusInput.value = '';
        return;
    }

    const stockItems = getStockItems();
    const selectedItem = stockItems.find(item => item.id === stockId);
    
    if (selectedItem) {
        categoryInput.value = selectedItem.category || '';
        statusInput.value = selectedItem.status || '';
    }
}

function checkStockLimit(input) {
    const stockSelect = document.getElementById('productStockSelect');
    const selectedOption = stockSelect.options[stockSelect.selectedIndex];
    
    // Recuperiamo la quantità disponibile nello Stock dai dati dell'opzione selezionata
    // Nota: Assicurati che quando popoli la select dello stock, salvi la quantità in un attributo data
    const availableStock = parseInt(selectedOption.getAttribute('data-stock') || 0);
    const requestedQty = parseInt(input.value);

    if (requestedQty > availableStock) {
        // Se l'utente esagera, riportiamo il numero al massimo possibile
        alert(`Attenzione! Disponibilità massima in Stock: ${availableStock}`);
        input.value = availableStock;
        input.style.borderColor = "red";
    } else {
        input.style.borderColor = "#ccc";
    }
}
// Refresh products table
function refreshProductsTable() {
    const products = getProducts();
    const tbody = document.getElementById('productsTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No products found.</td></tr>';
        return;
    }

    products.forEach(product => {
        // Protezione contro valori undefined o null
        const currentStatus = product.status || 'Out of Stock';
        const statusClass = currentStatus.toLowerCase().replace(/\s+/g, '-');

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${product.id}</td>
            <td>${product.productName}</td>
            <td>${product.category}</td>
            <td>${product.quantity}</td>
            <td>${product.price} ${product.currency}</td>
            <td><span class="status-badge ${statusClass}">${currentStatus}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editProduct(${product.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn-delete" onclick="showDeleteProductModal(${product.id})"><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// ... (Resto delle funzioni edit, delete, confirm invariate) ...

function hideProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) modal.style.display = 'none';
}

function showDeleteProductModal(productId) {
    currentProductId = productId;
    const modal = document.getElementById('deleteProductModal');
    if (modal) modal.style.display = 'flex';
}

function hideDeleteProductModal() {
    const modal = document.getElementById('deleteProductModal');
    if (modal) modal.style.display = 'none';
}

function confirmProductDelete() {
    if (currentProductId) {
        const products = getProducts().filter(product => product.id !== currentProductId);
        saveProducts(products);
        refreshProductsTable();
        if (typeof showSuccessMessage === 'function') showSuccessMessage('Product deleted successfully');
    }
    hideDeleteProductModal();
}
function checkStockLimit(input) {
    const stockSelect = document.getElementById('productStockSelect');
    if (!stockSelect) return;
    
    const selectedOption = stockSelect.options[stockSelect.selectedIndex];
    const availableStock = parseInt(selectedOption.getAttribute('data-stock') || 9999);
    
    if (parseInt(input.value) > availableStock) {
        alert("Attenzione: Quantità superiore alla disponibilità in Stock!");
        input.value = availableStock;
    }
}
// Add event listeners
document.addEventListener('DOMContentLoaded', initializeProducts);

const stockSelectElement = document.getElementById('productStockSelect');
if (stockSelectElement) {
    stockSelectElement.addEventListener('change', updateProductFromStock);
}
window.addEventListener('storage', (event) => {
    if (event.key === 'stock_items') {
        if (typeof refreshStockTable === 'function') refreshStockTable();
        if (typeof populateStockProducts === 'function') populateStockProducts();
    }
    if (event.key === 'products') {
        if (typeof refreshProductsTable === 'function') refreshProductsTable();
    }
});