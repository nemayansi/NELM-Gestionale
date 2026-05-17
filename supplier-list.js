// Suppliers Management
const SUPPLIERS_STORAGE_KEY = 'suppliers';
let currentEditId = null;

// Get suppliers from localStorage
function getSuppliers() {
    return JSON.parse(localStorage.getItem(SUPPLIERS_STORAGE_KEY) || '[]');
}

// Save suppliers to localStorage
function saveSuppliers(suppliers) {
    localStorage.setItem(SUPPLIERS_STORAGE_KEY, JSON.stringify(suppliers));
}

// Funzioni per i Modali (Sincronizzate con home.html)
function showSupplierModal() {
    currentEditId = null;
    document.getElementById('supplierForm').reset();
    document.getElementById('modalTitle').textContent = 'Add New Supplier';
    document.getElementById('supplierModal').style.display = 'flex';
}

function hideSupplierModal() {
    document.getElementById('supplierModal').style.display = 'none';
}
// 1. Funzione per caricare TUTTI i prefissi del mondo
let allCountriesData = []; // Variabile globale per memorizzare i dati dei paesi
async function initCountryCodes() {
    const countrySelect = document.getElementById('supplierCountryCode');
    if (!countrySelect) return;

    try {
        const response = await fetch('https://restcountries.com/v3.1/all?fields=name,idd,flag,cca2');
        const countries = await response.json();

        // Ordiniamo per Prefisso (es: +1, +30, +39) per facilitare la ricerca da tastiera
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
                // Formato pulito e professionale: Bandiera + Prefisso
                option.textContent = `${country.flag} ${prefix}`;
                
                if (country.cca2 === 'IT') option.selected = true;
                countrySelect.appendChild(option);
            }
        });
    } catch (e) {
        countrySelect.innerHTML = '<option value="+39">🇮🇹 +39</option>';
    }
}
// 4. Validazione Telefono
function validatePhoneInput(input) {
    input.value = input.value.replace(/\D/g, '').slice(0, 10);
}
// 5. Funzioni di formattazione (Mancavano e bloccavano il codice)
const capitalize = (str) => str ? str.trim().charAt(0).toUpperCase() + str.trim().slice(1).toLowerCase() : "";
const formatCompany = (str) => str ? str.trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ') : "";

// Gestione Salvataggio
function handleSupplierSubmit(event) {
    event.preventDefault();

    const phoneInput = document.getElementById('supplierPhone');
    const countryCodeInput = document.getElementById('supplierCountryCode');
    
    if (!phoneInput || !countryCodeInput) return false;

    const phoneVal = phoneInput.value;
    const countryCode = countryCodeInput.value;

    if (phoneVal.length !== 10) {
        alert("Il numero deve essere di esattamente 10 cifre.");
        return false;
    }

    const supplierData = {
        firstName: capitalize(document.getElementById('supplierFirstName').value),
        lastName: capitalize(document.getElementById('supplierLastName').value),
        companyName: formatCompany(document.getElementById('supplierCompany').value),
        email: document.getElementById('supplierEmail').value,
        phone: `${countryCode} ${phoneVal}`
    };

    let suppliers = getSuppliers();

    if (currentEditId) {
        const index = suppliers.findIndex(s => s.id === currentEditId);
        if (index !== -1) {
            suppliers[index] = { ...supplierData, id: currentEditId };
        }
    } else {
        const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.id)) + 1 : 1;
        suppliers.push({ ...supplierData, id: newId });
    }

    saveSuppliers(suppliers);
    hideSupplierModal();
    populateTable();
    return false;
}

// Popolamento Tabella
function populateTable() {
    const suppliers = getSuppliers();
    const tbody = document.getElementById('supplierTableBody');
    if (!tbody) return;

    tbody.innerHTML = '';

    suppliers.forEach(supplier => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${supplier.id}</td>
            <td>${supplier.firstName}</td>
            <td>${supplier.lastName}</td>
            <td>${supplier.companyName}</td>
            <td>${supplier.email}</td>
            <td>${supplier.phone}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editSupplier(${supplier.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-delete" onclick="deleteSupplier(${supplier.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// Edit e Delete
function editSupplier(id) {
    const suppliers = getSuppliers();
    const supplier = suppliers.find(s => s.id === id);
    if (supplier) {
        currentEditId = id;
        document.getElementById('modalTitle').textContent = 'Edit Supplier';
        document.getElementById('supplierFirstName').value = supplier.firstName;
        document.getElementById('supplierLastName').value = supplier.lastName;
        document.getElementById('supplierCompany').value = supplier.companyName;
        document.getElementById('supplierEmail').value = supplier.email;
        document.getElementById('supplierPhone').value = supplier.phone;
        document.getElementById('supplierModal').style.display = 'flex';
    }
}
let supplierIdToDelete = null;

function deleteSupplier(id) {
    supplierIdToDelete = id;
    document.getElementById('deleteModal').style.display = 'flex';
}

function hideDeleteModal() {
    document.getElementById('deleteModal').style.display = 'none';
    supplierIdToDelete = null;
}

function confirmDelete() {
    if (supplierIdToDelete) {
        const suppliers = getSuppliers().filter(s => s.id !== supplierIdToDelete);
        saveSuppliers(suppliers);
        populateTable();
        showSuccessMessage('Supplier deleted');
        hideDeleteModal();
    }
}

// Utility Messages (se non presenti in shared-functions.js)
function showSuccessMessage(msg) {
    console.log("Success:", msg);
    // Qui puoi implementare un toast o alert
}

function showErrorMessage(msg) {
    console.error("Error:", msg);
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    // Carica la tabella se l'elemento esiste nel DOM
    initCountryCodes();
    if (document.getElementById('supplierTableBody')) {
        populateTable();
    }
});