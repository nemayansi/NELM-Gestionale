// Customer List Management
const CUSTOMERS_STORAGE_KEY = 'customers';
let currentCustomerId = null;

// Initialize customers from localStorage
function initializeCustomers() {
    console.log('Initializing customers...');
    refreshCustomerTable();
}

// Get customers from localStorage
function getCustomers() {
    return JSON.parse(localStorage.getItem(CUSTOMERS_STORAGE_KEY) || '[]');
}

// Save customers to localStorage
function saveCustomers(customers) {
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
    // After saving customers, refresh any client selects that might exist
    populateDeliveryClientSelect();
}

// Generate unique ID
function generateCustomerId() {
    const customers = getCustomers();
    return customers.length > 0 ? Math.max(...customers.map(c => c.id)) + 1 : 1;
}

// Refresh customer table
function refreshCustomerTable() {
    const customers = getCustomers();
    const tbody = document.getElementById('customerTableBody');
    if (!tbody) {
        console.error('Customer table body not found');
        return;
    }

    tbody.innerHTML = '';
    customers.forEach(customer => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${customer.id}</td>
            <td>${customer.firstName}</td>
            <td>${customer.lastName}</td>
            <td>${customer.email}</td>
            <td>${customer.phone || ''}</td>
            <td class="action-buttons">
                <button class="btn-edit" onclick="editCustomer(${customer.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-delete" onclick="showDeleteCustomerModal(${customer.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Show add customer modal
function showAddCustomerModal() {
    currentCustomerId = null;
    document.getElementById('customerModalTitle').textContent = 'Add Customer';
    document.getElementById('customerForm').reset();
    document.getElementById('customerModal').style.display = 'flex';
}

// Show edit customer modal
function editCustomer(customerId) {
    const customers = getCustomers();
    const customer = customers.find(c => c.id === customerId);
    if (!customer) return;

    currentCustomerId = customerId;
    document.getElementById('customerModalTitle').textContent = 'Edit Customer';
    
    document.getElementById('customerFirstName').value = customer.firstName;
    document.getElementById('customerLastName').value = customer.lastName;
    document.getElementById('customerEmail').value = customer.email;
    document.getElementById('customerPhone').value = customer.phone;
    
    document.getElementById('customerModal').style.display = 'flex';
}

// Hide customer modal
function hideCustomerModal() {
    document.getElementById('customerModal').style.display = 'none';
}
async function initCustomerCountryCodes() {
    const countrySelect = document.getElementById('customerCountryCode');
    if (!countrySelect) return;

    try {
        const response = await fetch('https://restcountries.com/v3.1/all?fields=name,idd,flag,cca2');
        const countries = await response.json();

        countries.sort((a, b) => {
            const prefA = (a.idd.root || "") + (a.idd.suffixes ? a.idd.suffixes[0] : "");
            const prefB = (b.idd.root || "") + (b.idd.suffixes ? b.idd.suffixes[0] : "");
            return prefA.localeCompare(prefB, undefined, {numeric: true});
        });

        countrySelect.innerHTML = '';
        countries.forEach(country => {
            if (country.idd && country.idd.root) {
                const prefix = country.idd.root + (country.idd.suffixes ? country.idd.suffixes[0] : "");
                const option = document.createElement('option');
                option.value = prefix;
                option.textContent = `${country.flag} ${prefix}`;
                if (country.cca2 === 'IT') option.selected = true;
                countrySelect.appendChild(option);
            }
        });
    } catch (e) {
        countrySelect.innerHTML = '<option value="+39">🇮🇹 +39</option>';
    }
}
function validateCustomerPhone(input) {
    input.value = input.value.replace(/\D/g, '').slice(0, 10);
}

// Handle customer form submit
function handleCustomerSubmit(event) {
   event.preventDefault();

    const phoneInput = document.getElementById('customerPhone');
    const phoneVal = phoneInput.value.trim(); // .trim() rimuove spazi vuoti accidentali
    if (phoneVal !== "" && phoneVal.length !== 10) {
        alert("Il numero di telefono deve essere di esattamente 10 cifre, oppure lascia il campo vuoto.");
        return false; // Blocca il salvataggio
    }
    const countryCode = document.getElementById('customerCountryCode').value;
    const customerData = {
        firstName: capitalize(document.getElementById('customerFirstName').value),
        lastName: capitalize(document.getElementById('customerLastName').value),
        email: document.getElementById('customerEmail').value,
        phone: phoneVal ? `${countryCode} ${phoneVal}` : ""
    };

    let customers = getCustomers();

    // NOTA: Usiamo currentCustomerId (come definito a inizio file) e non currentEditCustomerId
    if (currentCustomerId) {
        const index = customers.findIndex(c => c.id === currentCustomerId);
        if (index !== -1) {
            customers[index] = { ...customerData, id: currentCustomerId };
        }
    } else {
        const newId = generateCustomerId(); // Usiamo la funzione già presente nel file
        customers.push({ ...customerData, id: newId });
    }

    saveCustomers(customers); // Questa funzione salva e aggiorna anche i select
    hideCustomerModal();
    refreshCustomerTable(); // Usiamo refreshCustomerTable (nome corretto nel tuo file)
    
    return false;
}

// Show delete confirmation modal
function showDeleteCustomerModal(customerId) {
    currentCustomerId = customerId;
    document.getElementById('deleteCustomerModal').style.display = 'flex';
}

// Hide delete confirmation modal
function hideDeleteCustomerModal() {
    document.getElementById('deleteCustomerModal').style.display = 'none';
}

// Confirm and delete customer
function confirmCustomerDelete() {
    if (currentCustomerId) {
        const customers = getCustomers().filter(customer => customer.id !== currentCustomerId);
        saveCustomers(customers);
        refreshCustomerTable();
    }
    hideDeleteCustomerModal();
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Carica i prefissi telefonici professionali nel select
    initCustomerCountryCodes(); 
    // CARICA I DATI SALVATI: Questa è la riga che mancava!
    refreshCustomerTable(); 
});