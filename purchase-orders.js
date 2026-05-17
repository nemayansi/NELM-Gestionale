// Purchase Orders Management
const ORDERS_STORAGE_KEY = 'purchase_orders';
let currentOrderId = null;


// Initialize purchase orders from localStorage
function initializePurchaseOrders() {
    try {
        const orders = getOrders();
        refreshOrdersTable();
        populateSupplierSelect();
    } catch (error) {
        console.error('Error initializing purchase orders:', error);
        showErrorMessage('Error initializing purchase orders. Please refresh the page.');
    }
}

// Get orders from localStorage
function getOrders() {
    return JSON.parse(localStorage.getItem(ORDERS_STORAGE_KEY) || '[]');
}

// Save orders to localStorage
function saveOrders(orders) {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

// Generate unique ID
function generateOrderId() {
    const orders = getOrders();
    return orders.length > 0 ? Math.max(...orders.map(o => o.id)) + 1 : 1;
}

// Format currency with symbol
function formatCurrency(amount, currency = 'EUR') {
    try {
        // CORREZIONE: Se amount non è un numero, forza a 0
        const safeAmount = isNaN(parseFloat(amount)) ? 0 : parseFloat(amount);

        return new Intl.NumberFormat('it-IT', {
            style: 'currency',
            currency: currency
        }).format(safeAmount);
    } catch (error) {
        return `${currency} 0,00`;
    }
}

// Format date for input field
function formatDateForInput(date) {
    return date ? new Date(date).toISOString().split('T')[0] : '';
}

// Populate supplier select dropdown
function populateSupplierSelect() {
    const suppliers = JSON.parse(localStorage.getItem('suppliers') || '[]');
    const select = document.getElementById('supplierSelect');
    select.innerHTML = '<option value="">Select a supplier</option>';
    suppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.id;
        option.textContent = `${supplier.companyName} (${supplier.firstName} ${supplier.lastName})`;
        select.appendChild(option);
    });
}

// Calculate expected delivery date (7 days from order date)
function calculateDeliveryDate(orderDate) {
    const date = new Date(orderDate);
    date.setDate(date.getDate() + 7);
    return date.toISOString().split('T')[0];
}

// Calculate random total amount (for demo purposes)
function calculateTotalAmount() {
    const quantityInput = document.getElementById('orderQuantity');
    const priceInput = document.getElementById('orderPrice');
    const totalInput = document.getElementById('orderTotal');

    // CORREZIONE: parseFloat con fallback a 0 per evitare NaN
    const quantity = parseFloat(quantityInput.value) || 0;
    const price = parseFloat(priceInput.value) || 0;

    const total = quantity * price;
    totalInput.value = total.toFixed(2);
}

// Get supplier name by ID
function getSupplierName(supplierId) {
    const suppliers = JSON.parse(localStorage.getItem('suppliers') || '[]');
    const supplier = suppliers.find(s => s.id === parseInt(supplierId));
    return supplier ? `${supplier.companyName}` : 'Unknown Supplier';
}

// Refresh orders table
function refreshOrdersTable() {
    const orders = getOrders();
    const tbody = document.getElementById('purchaseOrdersTableBody');
    tbody.innerHTML = '';

    orders.forEach(order => {
        const tr = document.createElement('tr');
        const statusValue = order.status.toLowerCase(); // Trasforma "Pending" in "pending"
        const statusClass = `status-${statusValue}`;   // Diventa "status-pending"
        tr.innerHTML = `
            <td>${order.id}</td>
            <td>${getSupplierName(order.supplierId)}</td>
            <td>${order.orderDate}</td>
            <td>${order.deliveryDate}</td>
            <td>${formatCurrency(order.totalAmount, order.currency)}</td>
            <td>
                <span class="status-tag ${statusClass}">
                    ${order.status}
                </span>
            </td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="editOrder(${order.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-delete" onclick="showDeleteOrderModal(${order.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Show add order modal
function showAddOrderModal() {
    currentOrderId = null;
    document.getElementById('orderModalTitle').textContent = 'New Purchase Order';
    document.getElementById('purchaseOrderForm').reset();

    // Set default values
    document.getElementById('orderDate').value = formatDateForInput(new Date());
    document.getElementById('orderStatus').value = 'Pending';
    document.getElementById('currency').value = 'EUR';

    document.getElementById('purchaseOrderModal').style.display = 'flex';
}

// Show edit order modal
function editOrder(orderId) {
    const orders = getOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    currentOrderId = orderId;
    document.getElementById('orderModalTitle').textContent = 'Edit Purchase Order';

    // Set form values
    document.getElementById('supplierSelect').value = order.supplierId;
    document.getElementById('orderDate').value = formatDateForInput(order.orderDate);
    document.getElementById('deliveryDate').value = formatDateForInput(order.deliveryDate);
    document.getElementById('totalAmount').value = order.totalAmount;
    document.getElementById('currency').value = order.currency || 'EUR';
    document.getElementById('orderStatus').value = order.status;

    document.getElementById('purchaseOrderModal').style.display = 'flex';
}

// Hide order modal
function hideOrderModal() {
    document.getElementById('purchaseOrderModal').style.display = 'none';
}

// Handle order form submit
function handleOrderSubmit(event) {
    event.preventDefault();

    // Disable submit button to prevent double submission
    const submitButton = event.target.querySelector('button[type="submit"]');
    if (submitButton) {
        submitButton.disabled = true;
    }

    try {
        const formData = {
            supplierId: parseInt(document.getElementById('supplierSelect').value),
            orderDate: document.getElementById('orderDate').value,
            deliveryDate: document.getElementById('deliveryDate').value,
            totalAmount: parseFloat(document.getElementById('totalAmount').value),
            currency: document.getElementById('currency').value,
            status: document.getElementById('orderStatus').value
        };

        // Enhanced validation
        const errors = validateOrderForm(formData);
        if (errors.length > 0) {
            showErrorMessage(errors.join('\n'));
            if (submitButton) submitButton.disabled = false;
            return false;
        }

        const orders = getOrders();

        if (currentOrderId) {
            // Update existing order
            const index = orders.findIndex(o => o.id === currentOrderId);
            if (index !== -1) {
                orders[index] = {
                    ...orders[index],
                    ...formData,
                    updatedAt: new Date().toISOString()
                };
            }
        } else {
            // Create new order
            orders.push({
                id: generateOrderId(),
                ...formData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        saveOrders(orders);
        refreshOrdersTable();
        hideOrderModal();
        showSuccessMessage('Purchase order saved successfully!');
    } catch (error) {
        console.error('Error saving order:', error);
        showErrorMessage('Error saving order. Please try again.');
    } finally {
        if (submitButton) {
            submitButton.disabled = false;
        }
    }

    return false;
}

// Validate order form
function validateOrderForm(formData) {
    const errors = [];

    if (!formData.supplierId) {
        errors.push('Please select a supplier');
    }

    if (!formData.orderDate) {
        errors.push('Please select an order date');
    }

    if (!formData.deliveryDate) {
        errors.push('Please select a delivery date');
    }

    if (new Date(formData.deliveryDate) < new Date(formData.orderDate)) {
        errors.push('Delivery date cannot be earlier than order date');
    }

    if (isNaN(formData.totalAmount) || formData.totalAmount <= 0) {
        errors.push('Please enter a valid amount greater than 0');
    }

    if (!formData.currency) {
        errors.push('Please select a currency');
    }

    if (!formData.status) {
        errors.push('Please select a status');
    }

    return errors;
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

    // Remove after 3 seconds
    setTimeout(() => {
        successMessage.remove();
    }, 3000);
}

// Show delete confirmation modal
function showDeleteOrderModal(orderId) {
    currentOrderId = orderId;
    document.getElementById('deleteOrderModal').style.display = 'flex';
}

// Hide delete confirmation modal
function hideDeleteOrderModal() {
    document.getElementById('deleteOrderModal').style.display = 'none';
}

// Confirm and delete order
function confirmOrderDelete() {
    if (currentOrderId) {
        const orders = getOrders().filter(order => order.id !== currentOrderId);
        saveOrders(orders);
        refreshOrdersTable();
    }
    hideDeleteOrderModal();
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

    // Remove after 5 seconds
    setTimeout(() => {
        errorMessage.remove();
    }, 5000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializePurchaseOrders();
}); 