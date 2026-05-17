// Sidebar toggle
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('main-content');
    const sidebarToggleIcon = document.querySelector('#sidebarToggle i');

    // Toggle delle classi
    sidebar.classList.toggle('expanded');
    mainContent.classList.toggle('expanded');

    // Cambio Icona
    if (sidebar.classList.contains('expanded')) {
        sidebarToggleIcon.className = 'fas fa-times';
    } else {
        sidebarToggleIcon.className = 'fas fa-bars';
    }

    // Questo comando "sveglia" il browser e lo obbliga a 
    // ricalcolare la larghezza della tabella istantaneamente
    window.dispatchEvent(new Event('resize'));
}
// Menu toggle
function toggleMenu(menuId) {
    console.log('Toggling menu:', menuId);
    
    // Get all menu items containers
    const allMenus = document.querySelectorAll('.menu-items');
    const allMenuIcons = document.querySelectorAll('.menu-header i');
    
    // Reset all other menus
    allMenus.forEach(m => {
        if (m.id !== menuId + '-menu') {
            m.classList.remove('expanded');
        }
    });
    
    // Reset all other icons
    allMenuIcons.forEach(icon => {
        if (!icon.closest('.menu-header').nextElementSibling.id.includes(menuId)) {
            icon.style.transform = 'rotate(0deg)';
        }
    });
    
    // Toggle current menu
    const currentMenu = document.getElementById(menuId + '-menu');
    const currentHeader = currentMenu.previousElementSibling;
    const currentIcon = currentHeader.querySelector('i');
    
    currentMenu.classList.toggle('expanded');
    
    // Rotate chevron icon
    if (currentMenu.classList.contains('expanded')) {
        currentIcon.style.transform = 'rotate(180deg)';
    } else {
        currentIcon.style.transform = 'rotate(0deg)';
    }
}

// Section management
function showSection(sectionId) {
    console.log('Showing section:', sectionId);
    
    // Hide all sections
    document.querySelectorAll('.section-content').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show the requested section
    const section = document.getElementById(sectionId);
    if (section) {
        section.style.display = 'block';
    } else {
        console.error('Section not found:', sectionId);
    }
    
    // Update active menu item
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(sectionId)) {
            item.classList.add('active');
        }
    });
}

// Logout functions
function showLogoutConfirmation() {
    document.getElementById('logoutModal').style.display = 'flex';
}

function hideLogoutConfirmation() {
    document.getElementById('logoutModal').style.display = 'none';
}

function logout() {
    window.location.href = 'login.html';
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('logoutModal');
    if (event.target === modal) {
        hideLogoutConfirmation();
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing page...');
    
    // Show dashboard by default
    showSection('dashboard-section');
    
    // Expand sidebar by default
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('main-content');
    const sidebarToggleIcon = document.querySelector('#sidebarToggle i');
    
    sidebar.classList.add('expanded');
    mainContent.classList.add('expanded');
    sidebarToggleIcon.classList.remove('fa-bars');
    sidebarToggleIcon.classList.add('fa-times');
    
    // Expand management menu by default
    const managementMenu = document.getElementById('management-menu');
    if (managementMenu) {
        const managementHeader = managementMenu.previousElementSibling;
        const managementIcon = managementHeader.querySelector('i');
        
        managementMenu.classList.add('expanded');
        if (managementIcon) {
            managementIcon.style.transform = 'rotate(180deg)';
        }
        
        console.log('Management menu initialized');
    }
    
    console.log('Page initialization complete');
}); 