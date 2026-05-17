// Delivery Notes Management
const DELIVERY_NOTES_STORAGE_KEY = 'delivery_notes';
let currentDeliveryNoteId = null;
let selectedItems = [];
const DELIVERY_STATUS = {
    PENDING: 'Pending',
    IN_TRANSIT: 'In Transit',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled'
};

// Initialize delivery notes from localStorage
function initializeDeliveryNotes() {
    try {
        console.log('Initializing delivery notes...');
        refreshDeliveryNotesTable();
        populateClientSelect();
        populateItemsSelect();
    } catch (error) {
        console.error('Error initializing delivery notes:', error);
        showErrorMessage('Error initializing delivery notes. Please refresh the page.');
    }
}
function processDeliveryNote(productName, quantityRequested) {
    let products = getProducts(); // Dal tuo PRODUCTS_STORAGE_KEY
    let stockItems = getStockItems(); // Dal tuo STOCK_STORAGE_KEY
    
    // Trova i riferimenti
    const productIndex = products.findIndex(p => p.productName === productName);
    const stockIndex = stockItems.findIndex(s => s.productName === productName);
    
    const productQty = productIndex !== -1 ? parseInt(products[productIndex].quantity) : 0;
    const stockQty = stockIndex !== -1 ? parseInt(stockItems[stockIndex].quantityInStock) : 0;
    const totalAvailable = productQty + stockQty;

    // --- CASO 3: Quantità richiesta superiore alla somma totale ---
    if (quantityRequested > totalAvailable) {
        alert(`Quantità superiore alla disponibilità totale! \nDisponibile in lista: ${productQty} \nDisponibile in Stock: ${stockQty} \nTotale: ${totalAvailable}`);
        return false;
    }

    let remainingToSubtract = quantityRequested;

    // --- CASO 1 & 2: Sottrazione a cascata ---
    if (productIndex !== -1) {
        if (remainingToSubtract <= productQty) {
            // Sottraiamo tutto dalla Product List
            products[productIndex].quantity -= remainingToSubtract;
            remainingToSubtract = 0;
        } else {
            // Svuotiamo la Product List e passiamo al resto
            remainingToSubtract -= productQty;
            products[productIndex].quantity = 0;
        }
        
        // Aggiorna lo stato del prodotto se va a 0
        if (products[productIndex].quantity === 0) {
            products[productIndex].status = "Out of Stock";
        }
    }

    // Se rimane ancora qualcosa da sottrarre, attingiamo dallo Stock
    if (remainingToSubtract > 0 && stockIndex !== -1) {
        stockItems[stockIndex].quantityInStock -= remainingToSubtract;
        
        // Ricalcola lo stato dello Stock (usando la tua funzione esistente)
        stockItems[stockIndex].status = calculateStockStatus(
            stockItems[stockIndex].quantityInStock, 
            stockItems[stockIndex].reorderLevel
        );
        remainingToSubtract = 0;
    }

    // --- SALVATAGGIO FINALE ---
    saveProducts(products);
    saveStockItems(stockItems);
    
    // Refresh delle tabelle (se sei nelle pagine corrispondenti)
    if (typeof refreshProductsTable === 'function') refreshProductsTable();
    if (typeof refreshStockTable === 'function') refreshStockTable();

    alert("Consegna elaborata con successo!");
    return true;
}
// Get delivery notes from localStorage
function getDeliveryNotes() {
    return JSON.parse(localStorage.getItem(DELIVERY_NOTES_STORAGE_KEY) || '[]');
}

// Save delivery notes to localStorage
function saveDeliveryNotes(notes) {
    localStorage.setItem(DELIVERY_NOTES_STORAGE_KEY, JSON.stringify(notes));
}

// Generate unique ID
function generateDeliveryNoteId() {
    const notes = getDeliveryNotes();
    return notes.length > 0 ? Math.max(...notes.map(n => n.id)) + 1 : 1;
}

// Generate order reference
function generateOrderReference() {
    const date = new Date();
    const year = date.getFullYear().toString().substr(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `DN${year}${month}-${random}`;
}

// Format date for input field
function formatDateForInput(date) {
    return date ? new Date(date).toISOString().split('T')[0] : '';
}

// Get customers from localStorage
function getCustomers() {
    const customers = JSON.parse(localStorage.getItem('customers') || '[]');
    console.log('Retrieved customers:', customers);
    return customers;
}

// Populate client select dropdown from customer list
function populateClientSelect() {
    console.log('Populating client select...');
    const customers = getCustomers();
    const select = document.getElementById('clientSelect');
    
    if (!select) {
        console.error('Client select element not found');
        return;
    }

    // Clear existing options
    select.innerHTML = '<option value="">Select a client</option>';
    
    // Sort customers by name
    customers.sort((a, b) => {
        const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
        const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
        return nameA.localeCompare(nameB);
    });

    // Add customer options
    customers.forEach(customer => {
        const option = document.createElement('option');
        option.value = customer.id;
        option.textContent = `${customer.firstName} ${customer.lastName} - ${customer.company}`;
        select.appendChild(option);
    });
    
    console.log('Client select populated with', customers.length, 'customers');
}

// Get client name by ID
function getClientName(clientId) {
    if (!clientId) return 'Unknown Client';
    
    const customers = getCustomers();
    const customer = customers.find(c => c.id === parseInt(clientId));
    if (!customer) {
        console.warn('Customer not found for ID:', clientId);
        return 'Unknown Client';
    }
    
    return `${customer.firstName} ${customer.lastName} - ${customer.company}`;
}

// Get products from localStorage
function getProducts() {
    return JSON.parse(localStorage.getItem('products') || '[]');
}

// Populate items select from products
function populateItemsSelect() {
    const itemsSelect = document.getElementById('itemsDelivered');
    if (!itemsSelect) return;

    // Proviamo a prendere i prodotti sia dalla lista prodotti che dallo stock
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const stockItems = JSON.parse(localStorage.getItem('stock_items') || '[]');

    itemsSelect.innerHTML = '<option value="" disabled>Select items...</option>';

    // Se non ci sono prodotti in nessuna delle due tabelle
    if (products.length === 0 && stockItems.length === 0) {
        const opt = document.createElement('option');
        opt.textContent = "No items available in Stock/Products";
        opt.disabled = true;
        itemsSelect.appendChild(opt);
        return;
    }

    // Popoliamo con i prodotti registrati
    products.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        // Usiamo productName o name a seconda di come lo hai salvato
        const name = item.productName || item.name || "Unknown Item";
        option.textContent = `${name} (Available: ${item.quantity || 0})`;
        itemsSelect.appendChild(option);
    });
}

// Handle item selection
function handleItemSelection() {
    const itemsSelect = document.getElementById('itemsDelivered');
    const quantityInput = document.getElementById('itemQuantity');

    if (!itemsSelect || !quantityInput) return;
    if (!itemsSelect.value) {
        alert("Please select an item first");
        return;
    }

    const itemId = itemsSelect.value;
    const quantity = parseInt(quantityInput.value);

    // RECUPERO PREZZO: Cerchiamo il prodotto nel database locale per prenderne il prezzo
    const products = JSON.parse(localStorage.getItem('products') || '[]');
    const productData = products.find(p => p.id == itemId);

    const selectedOption = itemsSelect.options[itemsSelect.selectedIndex];
    const itemName = selectedOption.textContent.split(' (Available:')[0];

    const existingItem = selectedItems.find(item => item.id === itemId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        selectedItems.push({
            id: itemId,
            productId: itemId, // Necessario per invoices.js
            name: itemName,
            quantity: quantity,
            price: productData ? parseFloat(productData.price) : 0, // Salva il prezzo
            currency: productData ? productData.currency : 'EUR'
        });
    }

    quantityInput.value = 1;
    updateSelectedItemsDisplay();
}

// Funzione per visualizzare i prodotti scelti nel modale
function updateSelectedItemsDisplay() {
    const list = document.getElementById('selectedItemsList');
    if (!list) return;
    
    list.innerHTML = '';

    selectedItems.forEach((item) => {
        const li = document.createElement('li');
        li.style = "display: flex; justify-content: space-between; align-items: center; padding: 6px 10px; background: white; margin-bottom: 4px; border-radius: 4px; border: 1px solid #eee; font-size: 14px;";
        
        li.innerHTML = `
            <span><span style="color: rgb(85, 85, 125); font-weight: bold;">${item.quantity}x</span> ${item.name}</span>
            <i class="fas fa-times" onclick="removeSelectedItem('${item.id}')" style="color: #fd1f07; cursor: pointer; padding: 5px;"></i>
        `;
        list.appendChild(li);
    });
}
// Update item quantity
function updateItemQuantity(itemId, newQuantity) {
    const item = selectedItems.find(item => item.id === itemId);
    if (item) {
        item.quantity = Math.max(1, parseInt(newQuantity) || 1);
        item.subtotal = item.price * item.quantity; // Update subtotal when quantity changes
        updateSelectedItemsDisplay();
        updateInvoiceInfo(); // Update invoice info when quantity changes
    }
}
// Funzione per rimuovere un prodotto dalla lista
function removeSelectedItem(itemId) {
    selectedItems = selectedItems.filter(item => item.id !== itemId);
    updateSelectedItemsDisplay();
}

// Calculate invoice details based on delivery notes
function calculateInvoiceDetails(clientId, date) {
    const deliveryNotes = getDeliveryNotes().filter(note => 
        note.clientId === parseInt(clientId) && 
        note.deliveryDate === date
    );
    
    let totalAmount = 0;
    let status = 'No Deliveries';
    let itemDetails = [];
    
    if (deliveryNotes.length > 0) {
        deliveryNotes.forEach(note => {
            if (note.items && note.items.length > 0) {
                note.items.forEach(item => {
                    if (item.price && item.quantity) {
                        const subtotal = parseFloat(item.price) * parseInt(item.quantity);
                        totalAmount += subtotal;
                        
                        itemDetails.push({
                            name: item.name,
                            quantity: parseInt(item.quantity),
                            price: parseFloat(item.price),
                            currency: item.currency,
                            subtotal: subtotal
                        });
                    }
                });
            }
        });
        
        // Determine status based on delivery notes status
        const allDelivered = deliveryNotes.every(note => note.status === 'Delivered');
        const anyDelivered = deliveryNotes.some(note => note.status === 'Delivered');
        const anyPending = deliveryNotes.some(note => note.status === 'Pending');
        const anyInTransit = deliveryNotes.some(note => note.status === 'In Transit');
        
        if (allDelivered) {
            status = 'Ready for Invoice';
        } else if (anyDelivered && (anyPending || anyInTransit)) {
            status = 'Partially Delivered';
        } else if (anyInTransit) {
            status = 'In Transit';
        } else {
            status = 'Pending Delivery';
        }
    }
    
    return {
        totalAmount: totalAmount.toFixed(2),
        status: status,
        itemDetails: itemDetails,
        hasDeliveryNotes: deliveryNotes.length > 0
    };
}

// Update invoice information in real time
function updateInvoiceInfo() {
    // Function removed as it's no longer needed
}

// Show add delivery note modal
function showAddDeliveryNoteModal() {
    currentDeliveryNoteId = null;
    selectedItems = [];
    
    const modal = document.getElementById('deliveryNoteModal');
    const modalContent = modal.querySelector('.modal-content');
    
    if (!modal || !modalContent) {
        console.error('Modal elements not found');
        return;
    }
    
    // Set modal title and content
    modalContent.innerHTML = `
        <h2 id="deliveryNoteModalTitle">New Delivery Note</h2>
        ${getDeliveryNoteFormTemplate()}
    `;
    
    // Initialize form
    populateClientSelect();
    populateItemsSelect();
    initializeFormListeners();
    
    // Set default values
    setTimeout(() => {
        const orderReference = document.getElementById('orderReference');
        const deliveryDate = document.getElementById('deliveryDate');
        
        if (orderReference) orderReference.value = generateOrderReference();
        if (deliveryDate) deliveryDate.value = formatDateForInput(new Date());
    }, 100);
    
    // Show modal
    modal.style.display = 'flex';
}

// Show edit delivery note modal
function editDeliveryNote(noteId) {
    const notes = getDeliveryNotes();
    const note = notes.find(n => n.id === noteId);
    if (!note) {
        showErrorMessage('Delivery note not found');
        return;
    }

    currentDeliveryNoteId = noteId;
    
    const modal = document.getElementById('deliveryNoteModal');
    const modalContent = modal.querySelector('.modal-content');
    
    if (!modal || !modalContent) {
        console.error('Modal elements not found');
        return;
    }
    
    // Set modal title and content
    modalContent.innerHTML = `
        <h2 id="deliveryNoteModalTitle">Edit Delivery Note</h2>
        ${getDeliveryNoteFormTemplate()}
    `;
    
    // Initialize form elements
    populateClientSelect();
    populateItemsSelect();
    
    // Set form values after populating selects
    setTimeout(() => {
        const clientSelect = document.getElementById('clientSelect');
        const deliveryDate = document.getElementById('deliveryDate');
        const orderReference = document.getElementById('orderReference');
        const deliveryStatus = document.getElementById('deliveryStatus');
        const itemsSelect = document.getElementById('itemsDelivered');
        
        if (clientSelect) clientSelect.value = note.clientId;
        if (deliveryDate) deliveryDate.value = formatDateForInput(note.deliveryDate);
        if (orderReference) orderReference.value = note.orderReference;
        if (deliveryStatus) deliveryStatus.value = note.status;
        
        // Select items and update display
        if (itemsSelect && note.items) {
            selectedItems = note.items; // Set selected items first
            note.items.forEach(item => {
                const option = itemsSelect.querySelector(`option[value="${item.id}"]`);
                if (option) {
                    option.selected = true;
                }
            });
            updateSelectedItemsDisplay();
        }
        
        updateInvoiceInfo();
    }, 100);
    
    modal.style.display = 'flex';
}

// Hide delivery note modal
function hideDeliveryNoteModal() {
    const modal = document.getElementById('deliveryNoteModal');
    if (modal) modal.style.display = 'none';
}

// Show error message
function showErrorMessage(message) {
    const errorMessage = document.createElement('div');
    errorMessage.className = 'error-message';
    errorMessage.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        ${message}
    `;
    
    document.body.appendChild(errorMessage);
    
    setTimeout(() => {
        errorMessage.remove();
    }, 5000);
}

// Show success message
function showSuccessMessage(message) {
    const successMessage = document.createElement('div');
    successMessage.className = 'success-message';
    successMessage.innerHTML = `
        <i class="fas fa-check-circle"></i>
        ${message}
    `;
    
    document.body.appendChild(successMessage);
    
    setTimeout(() => {
        successMessage.remove();
    }, 3000);
}

// Validate delivery note data
function validateDeliveryNote(formData) {
    const errors = [];
    
    if (!formData.clientId) {
        errors.push('Please select a client');
    }
    
    if (!formData.deliveryDate) {
        errors.push('Please select a delivery date');
    }
    
    if (!formData.items || formData.items.length === 0) {
        errors.push('Please select at least one item');
    }
    
    if (!formData.status) {
        errors.push('Please select a status');
    }
    
    return errors;
}

// Handle delivery note form submit
function handleDeliveryNoteSubmit(event) {
    if (event) event.preventDefault();

    // 1. Verifica che ci siano prodotti selezionati
    if (selectedItems.length === 0) {
        alert("Please select at least one item using the 'Add' button.");
        return false;
    }

    const products = getProducts(); // Carica la lista prodotti (da products-list.js)
    const stockItems = getStockItems(); // Carica lo stock (da stock-management.js)

    // 2. PRIMA FASE: Controllo disponibilità TOTALE (Product List + Stock)
    for (const item of selectedItems) {
        const pListProduct = products.find(p => p.productName === item.name);
        const stockProduct = stockItems.find(s => s.productName === item.name);

        const qtyInList = pListProduct ? parseInt(pListProduct.quantity) : 0;
        const qtyInStock = stockProduct ? parseInt(stockProduct.quantityInStock) : 0;
        const totalAvailable = qtyInList + qtyInStock;

        if (item.quantity > totalAvailable) {
            alert(`Azione annullata: Quantità insufficiente per "${item.name}".\n` +
                  `Disponibile in Lista: ${qtyInList}\n` +
                  `Disponibile in Stock: ${qtyInStock}\n` +
                  `Totale possibile: ${totalAvailable}`);
            return false; // Blocca tutto il modulo
        }
    }

    // 3. SECONDA FASE: Sottrazione a cascata
    selectedItems.forEach(item => {
        let remainingToSubtract = item.quantity;

        // --- A. Sottrai dalla Product List ---
        const pListIndex = products.findIndex(p => p.productName === item.name);
        if (pListIndex !== -1) {
            const currentQty = parseInt(products[pListIndex].quantity);
            
            if (currentQty >= remainingToSubtract) {
                // Caso: la lista prodotti ha abbastanza pezzi
                products[pListIndex].quantity = currentQty - remainingToSubtract;
                remainingToSubtract = 0;
            } else {
                // Caso: la lista prodotti non basta, la svuotiamo e passiamo allo stock
                remainingToSubtract -= currentQty;
                products[pListIndex].quantity = 0;
            }
            
            // Aggiorna lo stato se arriva a zero
            if (products[pListIndex].quantity === 0) {
                products[pListIndex].status = "Out of Stock";
            }
        }

        // --- B. Sottrai dallo Stock (se rimane ancora qualcosa da togliere) ---
        if (remainingToSubtract > 0) {
            // Usiamo la tua funzione updateStockQuantity esistente
            updateStockQuantity(item.name, remainingToSubtract);
        }
    });

    // 4. SALVATAGGIO E REFRESH
    saveProducts(products); // Salva i cambiamenti alla Product List
    // Nota: saveStockItems viene già chiamato dentro updateStockQuantity

    // Aggiorna le tabelle se le funzioni sono presenti nella pagina
    if (typeof refreshProductsTable === 'function') refreshProductsTable();
    if (typeof refreshStockTable === 'function') refreshStockTable();

    alert("Delivery Note elaborata: Quantità detratte con successo.");
    
    // Svuota l'elenco temporaneo della Delivery Note (resetta l'interfaccia)
    selectedItems = [];
    renderSelectedItems(); 
    
    return true;
}
function checkAvailability(productName, requestedQty) {
    const stockItems = getStockItems();
    const item = stockItems.find(s => s.productName === productName);
    
    if (item && requestedQty > item.quantityInStock) {
        alert(`Attenzione! Hai solo ${item.quantityInStock} pezzi di ${productName} in Stock.`);
        return false;
    }
    return true;
}
// Update stock quantities
function updateStockQuantities(items) {
    try {
        const stockItems = getStockItems();
        const products = getProducts();
        
        items.forEach(item => {
            const product = products.find(p => p.id === item.id);
            if (product) {
                const stockItem = stockItems.find(s => s.id === parseInt(product.stockId));
                if (stockItem) {
                    stockItem.quantityInStock = Math.max(0, stockItem.quantityInStock - item.quantity);
                    stockItem.status = calculateProductStatus(stockItem.quantityInStock);
                }
            }
        });
        
        localStorage.setItem('stock_items', JSON.stringify(stockItems));
    } catch (error) {
        console.error('Error updating stock quantities:', error);
    }
}

// Show delete confirmation modal
function showDeleteDeliveryNoteModal(noteId) {
    currentDeliveryNoteId = noteId;
    const modal = document.getElementById('deleteDeliveryNoteModal');
    if (modal) modal.style.display = 'flex';
}

// Hide delete confirmation modal
function hideDeleteDeliveryNoteModal() {
    const modal = document.getElementById('deleteDeliveryNoteModal');
    if (modal) modal.style.display = 'none';
}

// Confirm and delete delivery note
function confirmDeliveryNoteDelete() {
    if (currentDeliveryNoteId) {
        const notes = getDeliveryNotes().filter(note => note.id !== currentDeliveryNoteId);
        saveDeliveryNotes(notes);
        refreshDeliveryNotesTable();
    }
    hideDeleteDeliveryNoteModal();
}

// Refresh delivery notes table
function refreshDeliveryNotesTable() {
    try {
        const notes = getDeliveryNotes();
        const tbody = document.getElementById('deliveryNotesTableBody');
        
        if (!tbody) return;
        
        tbody.innerHTML = '';
        
        notes.forEach(note => {
            // Creiamo un layout pulito: Nome a sinistra, Quantità in un badge a destra
            const itemsList = note.items.map(item => `
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; padding: 2px 0; border-bottom: 1px solid #f0f0f0;">
                    <span style="font-weight: 500;">${item.name || 'Unknown'}</span>
                    <span style="background: rgb(239, 239, 252); color:  rgb(83, 83, 130); padding: 2px 8px; border-radius: 10px; font-size: 0.85em; font-weight: bold;">
                        Qty: ${item.quantity}
                    </span>
                </div>
            `).join('');
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${note.id}</td>
                <td style="font-weight: 600;">${getClientName(note.clientId)}</td>
                <td>${new Date(note.deliveryDate).toLocaleDateString()}</td>
                <td><code style="background: #eee; padding: 2px 5px; border-radius: 3px;">${note.orderReference}</code></td>
                <td class="items-cell" style="min-width: 200px;">
                    ${itemsList}
                </td>
                <td><span class="status-badge ${note.status.toLowerCase().replace(' ', '-')}">${note.status}</span></td>
                <td class="action-buttons">
                    <button class="btn-edit" onclick="editDeliveryNote(${note.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="showDeleteDeliveryNoteModal(${note.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error refreshing delivery notes table:', error);
    }
}

// Add form HTML template
function getDeliveryNoteFormTemplate() {
    return `
        <form id="deliveryNoteForm" onsubmit="return handleDeliveryNoteSubmit(event)" style="display: flex; flex-direction: column; gap: 15px;">
            <div class="form-group">
                <label for="clientSelect" style="font-weight: 600; margin-bottom: 5px; display: block;">Client</label>
                <select id="clientSelect" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;"></select>
            </div>
            
            <div style="display: flex; gap: 15px;">
                <div class="form-group" style="flex: 1;">
                    <label for="deliveryDate" style="font-weight: 600; margin-bottom: 5px; display: block;">Date</label>
                    <input type="date" id="deliveryDate" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">
                </div>
                <div class="form-group" style="flex: 1;">
                    <label for="orderReference" style="font-weight: 600; margin-bottom: 5px; display: block;">Reference</label>
                    <input type="text" id="orderReference" readonly style="width: 100%; padding: 8px; border: 1px solid #eee; background: #f9f9f9; border-radius: 4px;">
                </div>
            </div>

            <div class="form-group">
                <label style="font-weight: 600; margin-bottom: 5px; display: block;">Add Items</label>
                <div style="display: flex; gap: 8px; align-items: center;">
                    <select id="itemsDelivered" style="flex: 3; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">
                        <option value="">Select item...</option>
                    </select>
                    <input type="number" id="itemQuantity" value="1" min="1" style="flex: 1; width: 60px; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">
                    <button type="button" onclick="handleItemSelection()" class="btn-add-item" 
                            style="padding: 8px 12px; background:  rgb(85, 85, 125); color: white; border: none; border-radius: 4px; cursor: pointer; transition: 0.3s;">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>

            <div class="selected-items-container" style="background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 6px; padding: 10px;">
                <h4 style="margin: 0 0 10px 0; font-size: 13px; color: #666; text-transform: uppercase;">Selected List</h4>
                <ul id="selectedItemsList" style="list-style: none; padding: 0; margin: 0; max-height: 120px; overflow-y: auto;"></ul>
            </div>

            <div class="form-group">
                <label for="deliveryStatus" style="font-weight: 600; margin-bottom: 5px; display: block;">Status</label>
                <select id="deliveryStatus" required style="width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px;">
                    <option value="Pending">Pending</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Delivered">Delivered</option>
                </select>
            </div>
             <div class="form-actions" style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 10px;">
                <button type="button" class="btn-cancel" onclick="hideDeliveryNoteModal()">Cancel</button>
                <button type="submit" class ="btn-save">Save</button>
            </div>
        </form>
    `;
}
// Initialize form event listeners
function initializeFormListeners() {
    const itemsSelect = document.getElementById('itemsDelivered');
    if (itemsSelect) {
        itemsSelect.addEventListener('change', handleItemSelection);
    }
}

// Add event listeners
document.addEventListener('DOMContentLoaded', () => {
    initializeDeliveryNotes();
    
    // Non aggiungiamo listener automatici qui perché il form viene 
    // generato dinamicamente ogni volta che apri il modale.
});