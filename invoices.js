// Invoices Management
const INVOICES_STORAGE_KEY = 'invoices';
let currentInvoiceId = null;
let selectedDeliveryNotes = [];

const INVOICE_STATUS = {
    PENDING: 'Pending Payment',
    PARTIAL: 'Partially Paid',
    PAID: 'Paid',
    OVERDUE: 'Overdue',
    CANCELLED: 'Cancelled'
};

// Get products from localStorage
function getProducts() {
    return JSON.parse(localStorage.getItem('products') || '[]');
}

// Get customers from localStorage
function getCustomers() {
    return JSON.parse(localStorage.getItem('customers') || '[]');
}

// Get client name by ID
function getClientName(clientId) {
    if (!clientId) return 'Unknown Client';

    const customer = getCustomers().find(c => c.id === parseInt(clientId));
    return customer
        ? `${customer.firstName} ${customer.lastName} - ${customer.company}`
        : 'Unknown Client';
}

// Get delivery notes from localStorage
function getDeliveryNotes() {
    return JSON.parse(localStorage.getItem('delivery_notes') || '[]');
}

// Calculate invoice details
function calculateInvoiceDetails(clientId, date) {
    if (!clientId || !date) return { total: 0, currency: 'EUR' };

    // Cerchiamo le note di consegna per quel cliente e quella data
    const deliveryNotes = getDeliveryNotes().filter(note =>
        note.clientId === parseInt(clientId) &&
        note.deliveryDate === date
        // Se vuoi fatturare solo le consegnate, tieni: && note.status === 'Delivered'
    );

    let currency = 'EUR';
    const total = deliveryNotes.reduce((sum, note) => {
        const noteTotal = note.items.reduce((itemSum, item) => {
            // Usiamo il prezzo che abbiamo salvato nella nota di consegna
            const qta = parseFloat(item.quantity) || 0;
            const price = parseFloat(item.price) || 0;
            if (item.currency) currency = item.currency;

            return itemSum + (qta * price);
        }, 0);
        return sum + noteTotal;
    }, 0);

    return { total: total, currency: currency };
}

// Update invoice form
function updateInvoiceForm() {
    const clientSelect = document.getElementById('clientSelectInvoice');
    const invoiceDate = document.getElementById('invoiceDate');
    const totalAmount = document.getElementById('totalAmount');
    const invoiceStatus = document.getElementById('invoiceStatus');

    if (!clientSelect || !invoiceDate || !totalAmount || !invoiceStatus) {
        console.error('Missing form elements');
        return;
    }

    if (!clientSelect.value || !invoiceDate.value) {
        totalAmount.value = formatCurrency(0);
        return;
    }

    const { total, currency } = calculateInvoiceDetails(
        clientSelect.value,
        invoiceDate.value
    );

    console.log('Setting total amount:', total, currency);
    totalAmount.value = formatCurrency(total, currency);
}

// Format currency
function formatCurrency(amount, currency = 'EUR') {
    // Handle null, undefined, or non-numeric values
    const numericAmount = Number(amount);
    if (isNaN(numericAmount)) {
        return `0.00 ${currency}`;
    }

    try {
        const formatted = numericAmount.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        return `${formatted} ${currency}`;
    } catch (error) {
        console.error('Error formatting currency:', error);
        return `0.00 ${currency}`;
    }
}

// Initialize invoice form
function initializeInvoiceForm() {
    console.log('Initializing invoice form');

    const clientSelect = document.getElementById('clientSelectInvoice');
    const invoiceDate = document.getElementById('invoiceDate');
    const form = document.getElementById('invoiceForm');

    // Set default date to today
    if (invoiceDate) {
        invoiceDate.value = new Date().toISOString().split('T')[0];
    }

    // Populate client select
    const customers = getCustomers();
    if (clientSelect && customers.length > 0) {
        clientSelect.innerHTML = '<option value="">Select a client</option>' +
            customers.map(customer => `
                <option value="${customer.id}">
                    ${customer.firstName} ${customer.lastName} - ${customer.company}
                </option>
            `).join('');
    }

    // Add event listeners for real-time updates
    if (clientSelect) {
        clientSelect.addEventListener('change', updateInvoiceForm);
    }

    if (invoiceDate) {
        invoiceDate.addEventListener('change', updateInvoiceForm);
    }

    // Trigger initial update
    updateInvoiceForm();
}

// Show add invoice modal
function showAddInvoiceModal() {
    currentInvoiceId = null;
    selectedDeliveryNotes = [];

    const modal = document.getElementById('invoiceModal');
    if (modal) {
        modal.style.display = 'flex';

        // Initialize form
        initializeInvoiceForm();

        // Setup form submit handler
        const form = document.getElementById('invoiceForm');
        if (form) {
            form.onsubmit = handleInvoiceSubmit;
        }
    }
}

// Edit invoice
function editInvoice(invoiceId) {
    console.log('Editing invoice:', invoiceId);
    currentInvoiceId = invoiceId;

    const invoices = JSON.parse(localStorage.getItem(INVOICES_STORAGE_KEY) || '[]');
    const invoice = invoices.find(inv => inv.id === invoiceId);

    if (!invoice) {
        console.error('Invoice not found:', invoiceId);
        return;
    }

    const modal = document.getElementById('invoiceModal');
    if (modal) {
        modal.style.display = 'flex';

        // Initialize form
        initializeInvoiceForm();

        // Setup form submit handler
        const form = document.getElementById('invoiceForm');
        if (form) {
            form.onsubmit = handleInvoiceSubmit;
        }

        // Set form values
        const clientSelect = document.getElementById('clientSelectInvoice');
        const invoiceDate = document.getElementById('invoiceDate');
        const totalAmount = document.getElementById('totalAmount');
        const invoiceStatus = document.getElementById('invoiceStatus');

        setTimeout(() => {
            if (clientSelect) {
                clientSelect.value = invoice.clientId;
                clientSelect.dispatchEvent(new Event('change'));
            }
            if (invoiceDate) {
                invoiceDate.value = invoice.date;
                invoiceDate.dispatchEvent(new Event('change'));
            }
            if (totalAmount) totalAmount.value = formatCurrency(invoice.totalAmount);
            if (invoiceStatus) invoiceStatus.value = invoice.status;

            selectedDeliveryNotes = invoice.deliveryNotes || [];

            document.getElementById('invoiceModalTitle').textContent = 'Edit Invoice';
        }, 100);
    }
}

// Hide invoice modal
function hideInvoiceModal() {
    const modal = document.getElementById('invoiceModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Validate form data
function validateInvoiceForm(formData) {
    const errors = [];

    // Check required fields
    if (!formData.clientId) {
        errors.push('Please select a client');
    }

    if (!formData.date) {
        errors.push('Please select a date');
    }

    if (!formData.status) {
        errors.push('Please select a status');
    }

    return errors;
}

// Show validation errors
function showValidationErrors(errors) {
    // Remove any existing error messages
    const existingErrors = document.querySelectorAll('.validation-error');
    existingErrors.forEach(error => error.remove());

    if (errors.length > 0) {
        // Highlight fields with errors
        highlightInvalidFields(errors);
    }
}

// Highlight invalid fields
function highlightInvalidFields(errors) {
    // Reset all fields
    const formFields = document.querySelectorAll('#invoiceForm input, #invoiceForm select');
    formFields.forEach(field => {
        field.classList.remove('is-invalid');
    });

    // Add error class to invalid fields
    if (errors.includes('Please select a client')) {
        document.getElementById('clientSelectInvoice').classList.add('is-invalid');
    }
    if (errors.includes('Please select a date')) {
        document.getElementById('invoiceDate').classList.add('is-invalid');
    }
    if (errors.includes('Please select a status')) {
        document.getElementById('invoiceStatus').classList.add('is-invalid');
    }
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

// Handle invoice form submit
function handleInvoiceSubmit(event) {
    event.preventDefault();
    const submitButton = event.target.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;

    try {
        const clientSelect = document.getElementById('clientSelectInvoice');
        const invoiceDate = document.getElementById('invoiceDate');
        const invoiceStatus = document.getElementById('invoiceStatus');

        // FIX: Recupera le note di consegna associate a questo cliente e data
        const allNotes = getDeliveryNotes();
        const deliveryNotesToSave = allNotes.filter(note =>
            note.clientId === parseInt(clientSelect.value) &&
            note.deliveryDate === invoiceDate.value
        );

        if (deliveryNotesToSave.length === 0) {
            alert('Nessuna nota di consegna trovata per questo cliente in questa data.');
            if (submitButton) submitButton.disabled = false;
            return;
        }

        const { total, currency } = calculateInvoiceDetails(clientSelect.value, invoiceDate.value);

        const formData = {
            id: currentInvoiceId || Date.now(),
            clientId: parseInt(clientSelect.value),
            clientName: getClientName(clientSelect.value),
            date: invoiceDate.value,
            totalAmount: total,
            currency: currency,
            status: invoiceStatus.value || 'Pending Payment',
            // SALVIAMO I DATI REALI (Fix Tabella Vuota)
            deliveryNotes: deliveryNotesToSave,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        let invoices = JSON.parse(localStorage.getItem(INVOICES_STORAGE_KEY) || '[]');
        if (currentInvoiceId) {
            const index = invoices.findIndex(inv => inv.id === currentInvoiceId);
            if (index !== -1) invoices[index] = formData;
        } else {
            invoices.push(formData);
        }

        localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));
        refreshInvoicesTable();
        hideInvoiceModal();
        showSuccessMessage('Fattura salvata con successo!');

    } catch (error) {
        console.error('Errore:', error);
    } finally {
        if (submitButton) submitButton.disabled = false;
    }
}
// Update delivery notes status based on invoice status
function updateDeliveryNotesStatus(deliveryNotes, invoiceStatus) {
    if (!deliveryNotes || deliveryNotes.length === 0) return;

    const allNotes = getDeliveryNotes();
    const updatedNotes = allNotes.map(note => {
        if (deliveryNotes.some(dn => dn.id === note.id)) {
            note.invoiceStatus = invoiceStatus;
        }
        return note;
    });

    localStorage.setItem('delivery_notes', JSON.stringify(updatedNotes));
}

// Refresh invoices table
function refreshInvoicesTable() {
    const tableBody = document.getElementById('invoicesTableBody');
    if (!tableBody) return;

    const invoices = JSON.parse(localStorage.getItem(INVOICES_STORAGE_KEY) || '[]');

    tableBody.innerHTML = invoices.map(invoice => {
        const totalAmount = Number(invoice.totalAmount) || 0;
        const currency = invoice.currency || 'EUR';

        return `
            <tr>
                <td>${invoice.id || ''}</td>
                <td>${invoice.clientName || 'Unknown Client'}</td>
                <td>${invoice.date ? new Date(invoice.date).toLocaleDateString('it-IT') : ''}</td>
                <td>${formatCurrency(totalAmount, currency)}</td>
                <td>
                    <span class="status-badge ${(invoice.status || '').toLowerCase().replace(/\s+/g, '-')}">
                        ${invoice.status || 'Unknown'}
                    </span>
                </td>
                <td class="action-buttons-container">
                    <div class="action-row">
                        <button onclick="exportInvoiceToPDF(${invoice.id})" class="btn-action btn-pdf" title="PDF">
                            <i class="fas fa-file-pdf"></i>
                        </button>
                        <button onclick="editInvoice(${invoice.id})" class="btn-action btn-edit" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="showDeleteInvoiceModal(${invoice.id})" class="btn-action btn-delete" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}
function exportInvoiceToPDF(invoiceId) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    const invoices = JSON.parse(localStorage.getItem(INVOICES_STORAGE_KEY) || '[]');
    const invoice = invoices.find(inv => inv.id === invoiceId);

    if (!invoice) return;

    // 1. Logo e Intestazione
    doc.setFontSize(22);
    doc.setTextColor(15, 15, 52);
    doc.text("NELM Solutions", 14, 25);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Fattura N°: #${invoice.id}`, 196, 25, { align: "right" });
    doc.text(`Data: ${new Date(invoice.date).toLocaleDateString('it-IT')}`, 196, 31, { align: "right" });

    // 2. Destinatario
    doc.setTextColor(0);
    doc.setFont(undefined, 'bold');
    doc.text("DESTINATARIO:", 14, 50);
    doc.setFont(undefined, 'normal');
    doc.text(invoice.clientName.toUpperCase(), 14, 58);

    // 3. PREPARAZIONE DATI E CALCOLO RUNNING TOTAL (Fondamentale!)
    const tableRows = [];
    let runningTotal = 0; // Inizializziamo la variabile che mancava

    if (invoice.deliveryNotes && invoice.deliveryNotes.length > 0) {
        invoice.deliveryNotes.forEach(note => {
            if (note.items) {
                note.items.forEach(item => {
                    const qta = Number(item.quantity) || 0;
                    const price = Number(item.price) || 0;
                    const rowTotal = qta * price;
                    runningTotal += rowTotal; // Sommiamo ogni riga

                    tableRows.push([
                        item.name || 'Prodotto',
                        qta.toString(),
                        `${price.toFixed(2)} ${invoice.currency}`,
                        `${rowTotal.toFixed(2)} ${invoice.currency}`
                    ]);
                });
            }
        });
    }

    // Se la tabella è vuota, aggiungiamo una riga di errore visibile
    if (tableRows.length === 0) {
        tableRows.push(["Nessun prodotto trovato", "0", "0.00", "0.00"]);
    }

    // 4. Generazione Tabella
    doc.autoTable({
        startY: 70,
        head: [['Descrizione', 'Q.tà', 'Prezzo Unit.', 'Totale']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [15, 15, 52], textColor: [255, 255, 255] },
        bodyStyles: { textColor: [0, 0, 0] }
    });

    // 5. BLOCCO TOTALE (Quello che avevi modificato)
    const displayTotal = runningTotal > 0 ? runningTotal : (Number(invoice.totalAmount) || 0);
    const finalY = doc.lastAutoTable.finalY + 20;

    doc.setDrawColor(200);
    doc.line(120, finalY - 10, 196, finalY - 10);

    doc.setFontSize(12);
    doc.setTextColor(15, 15, 52);
    doc.setFont(undefined, 'bold');
    doc.text("TOTALE DA PAGARE:", 110, finalY);

    doc.setFontSize(16);
    doc.setTextColor(0);
    const formattedTotal = displayTotal.toFixed(2);
    doc.text(`${formattedTotal} ${invoice.currency}`, 196, finalY, { align: "right" });

    // 6. Salvataggio
    doc.save(`Fattura_NELM_${invoice.id}.pdf`);
}
// Show delete invoice modal
function showDeleteInvoiceModal(invoiceId) {
    currentInvoiceId = invoiceId;
    const modal = document.getElementById('deleteInvoiceModal');
    if (modal) modal.style.display = 'flex';
}

// Hide delete invoice modal
function hideDeleteInvoiceModal() {
    const modal = document.getElementById('deleteInvoiceModal');
    if (modal) modal.style.display = 'none';
}

// Confirm invoice delete
function confirmInvoiceDelete() {
    if (!currentInvoiceId) return;

    let invoices = JSON.parse(localStorage.getItem(INVOICES_STORAGE_KEY) || '[]');
    invoices = invoices.filter(inv => inv.id !== currentInvoiceId);

    localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(invoices));

    refreshInvoicesTable();
    hideDeleteInvoiceModal();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing invoice system');
    refreshInvoicesTable();

});