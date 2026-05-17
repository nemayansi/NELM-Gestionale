// Shared functions for customer and delivery note management
function showSuccessMessage(message) {
    const successMessage = document.createElement('div');
    successMessage.className = 'success-message';
    successMessage.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(successMessage);
    
    // Rimuove il messaggio dopo 3 secondi
    setTimeout(() => {
        successMessage.style.animation = 'slideOut 0.3s ease-in forwards';
        setTimeout(() => successMessage.remove(), 300);
    }, 3000);
}

function showErrorMessage(message) {
    const errorMessage = document.createElement('div');
    errorMessage.className = 'error-message';
    errorMessage.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(errorMessage);
    
    // Rimuove il messaggio dopo 5 secondi
    setTimeout(() => {
        errorMessage.style.animation = 'slideOut 0.3s ease-in forwards';
        setTimeout(() => errorMessage.remove(), 300);
    }, 5000);
}
// Get customers from localStorage
function getCustomers() {
    try {
        const customers = JSON.parse(localStorage.getItem('customers') || '[]');
        return customers;
    } catch (error) {
        console.error('Error getting customers:', error);
        return [];
    }
}

// Populate client select dropdown from customer list
function populateDeliveryClientSelect() {
    try {
        const customers = getCustomers();
        const select = document.getElementById('deliveryClientSelect');
        
        if (!select) {
            return;
        }

        // Clear existing options
        select.innerHTML = '<option value="">Select a client</option>';
        
        if (customers.length === 0) {
            return;
        }
        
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
    } catch (error) {
        console.error('Error populating client select:', error);
    }
}

// Get client name by ID
function getClientName(clientId) {
    try {
        if (!clientId) return 'Unknown Client';
        
        const customers = getCustomers();
        const customer = customers.find(c => c.id === parseInt(clientId));
        if (!customer) {
            return 'Unknown Client';
        }
        
        return `${customer.firstName} ${customer.lastName} - ${customer.company}`;
    } catch (error) {
        console.error('Error getting client name:', error);
        return 'Unknown Client';
    }
}

// Check if client select needs to be populated
function checkAndPopulateClientSelect() {
    const select = document.getElementById('clientSelect');
    if (select && (!select.options || select.options.length <= 1)) {
        console.log('Client select needs population');
        populateDeliveryClientSelect();
    }
}

// Initialize shared functions
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing shared functions...');
    checkAndPopulateClientSelect();
}); 