/************************************
 * Global Variables & Helpers
 ************************************/
const STORAGE_KEY = 'boostifyx_services';
const ADMIN_PASSWORD = '1316781hfw1';
let services = [];

// Load services from localStorage
function loadServices() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    services = JSON.parse(stored);
  } else {
    // Default demo services
    services = [
      {
        id: Date.now() - 1000,
        name: 'Instagram Followers',
        logo: 'https://via.placeholder.com/60?text=IG',
        pricePerUnit: 0.02,
        min: 100,
        max: 10000
      },
      {
        id: Date.now(),
        name: 'YouTube Views',
        logo: 'https://via.placeholder.com/60?text=YT',
        pricePerUnit: 0.01,
        min: 500,
        max: 50000
      }
    ];
    saveServices();
  }
}

function saveServices() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(services));
}

/************************************
 * Sidebar & Theme (common on all pages)
 ************************************/
function initSidebar() {
  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  const closeBtn = document.getElementById('closeSidebar');
  const overlay = document.getElementById('overlay');

  if (!hamburger || !sidebar || !closeBtn || !overlay) return;

  function openSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('show');
  }
  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('show');
  }

  hamburger.addEventListener('click', openSidebar);
  closeBtn.addEventListener('click', closeSidebar);
  overlay.addEventListener('click', closeSidebar);
}

function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  if (!themeToggle) return;

  // Check localStorage for saved theme
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
  } else {
    themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
  }

  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    themeToggle.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  });
}

/************************************
 * Index Page Functions
 ************************************/
function renderServicesGrid() {
  const grid = document.getElementById('servicesGrid');
  if (!grid) return; // not on index page
  grid.innerHTML = '';
  services.forEach(service => {
    const card = document.createElement('div');
    card.className = 'service-card';
    card.setAttribute('data-id', service.id);
    card.innerHTML = `
      <img src="${service.logo || 'https://via.placeholder.com/60?text=Logo'}" alt="${service.name}">
      <h3>${service.name}</h3>
      <p>💰 ₹${service.pricePerUnit} / unit</p>
      <p>📊 Min: ${service.min} | Max: ${service.max}</p>
    `;
    // Click on card fills the order form
    card.addEventListener('click', () => fillOrderForm(service.id));
    grid.appendChild(card);
  });
}

function populateServiceDropdown() {
  const select = document.getElementById('serviceSelect');
  if (!select) return;
  select.innerHTML = '<option value="">-- Select a service --</option>';
  services.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = `${s.name} (₹${s.pricePerUnit}/unit)`;
    select.appendChild(opt);
  });
}

function fillOrderForm(serviceId) {
  const select = document.getElementById('serviceSelect');
  if (select) select.value = serviceId;
  // Trigger change event to update min/max hint and total
  const event = new Event('change', { bubbles: true });
  select?.dispatchEvent(event);
}

function initOrderForm() {
  const form = document.getElementById('orderForm');
  const serviceSelect = document.getElementById('serviceSelect');
  const quantityInput = document.getElementById('quantityInput');
  const linkInput = document.getElementById('linkInput');
  const minMaxHint = document.getElementById('minMaxHint');
  const totalSpan = document.getElementById('totalPrice');

  if (!form) return;

  // Update min/max hint and total when service or quantity changes
  function updatePriceAndHint() {
    const selectedId = serviceSelect.value;
    const service = services.find(s => s.id == selectedId);
    if (!service) {
      minMaxHint.textContent = '';
      totalSpan.textContent = '₹0.00';
      return;
    }
    minMaxHint.textContent = `Min: ${service.min} | Max: ${service.max}`;

    const qty = parseInt(quantityInput.value) || 0;
    if (qty < service.min || qty > service.max) {
      quantityInput.style.borderColor = '#ff5e5e';
    } else {
      quantityInput.style.borderColor = '';
    }

    const total = service.pricePerUnit * qty;
    totalSpan.textContent = `₹${total.toFixed(2)}`;
  }

  serviceSelect.addEventListener('change', updatePriceAndHint);
  quantityInput.addEventListener('input', updatePriceAndHint);
  updatePriceAndHint(); // initial

  // Handle form submit (WhatsApp)
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const selectedId = serviceSelect.value;
    const service = services.find(s => s.id == selectedId);
    if (!service) return alert('Please select a service');
    const link = linkInput.value.trim();
    if (!link) return alert('Enter a valid link');
    const qty = parseInt(quantityInput.value);
    if (isNaN(qty) || qty < service.min || qty > service.max) {
      return alert(`Quantity must be between ${service.min} and ${service.max}`);
    }

    const total = service.pricePerUnit * qty;
    const message = `Hello Admin%0ANew Order Request%0A%0AService: ${service.name}%0ALink: ${encodeURIComponent(link)}%0AQuantity: ${qty}%0ATotal Price: ₹${total.toFixed(2)}`;
    const whatsappUrl = `https://wa.me/6282298431688?text=${message}`;
    window.open(whatsappUrl, '_blank');
  });
}

/************************************
 * Admin Page Functions
 ************************************/
let editingId = null; // for edit mode

function initAdmin() {
  const unlockBtn = document.getElementById('unlockBtn');
  const adminLock = document.getElementById('adminLock');
  const adminPanel = document.getElementById('adminPanel');
  const passwordInput = document.getElementById('adminPassword');
  const lockError = document.getElementById('lockError');

  if (!unlockBtn) return; // not admin page

  // Check if already authenticated in this session
  if (sessionStorage.getItem('adminAuth') === 'true') {
    adminLock.style.display = 'none';
    adminPanel.style.display = 'block';
    renderAdminServices();
  } else {
    adminLock.style.display = 'flex';
    adminPanel.style.display = 'none';
  }

  unlockBtn.addEventListener('click', () => {
    if (passwordInput.value === ADMIN_PASSWORD) {
      sessionStorage.setItem('adminAuth', 'true');
      adminLock.style.display = 'none';
      adminPanel.style.display = 'block';
      renderAdminServices();
      lockError.style.display = 'none';
    } else {
      lockError.style.display = 'block';
    }
  });

  // Handle service form (add/edit)
  const serviceForm = document.getElementById('serviceForm');
  const cancelBtn = document.getElementById('cancelEdit');
  const formTitle = document.getElementById('formTitle');

  serviceForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('serviceName').value.trim();
    const price = parseFloat(document.getElementById('servicePrice').value);
    const min = parseInt(document.getElementById('serviceMin').value);
    const max = parseInt(document.getElementById('serviceMax').value);
    const logoInput = document.getElementById('serviceLogo');
    let logo = '';

    if (!name || isNaN(price) || isNaN(min) || isNaN(max)) return alert('Fill all fields');

    // Handle logo: if new file, convert to base64, else keep existing (if editing)
    if (logoInput.files.length > 0) {
      const file = logoInput.files[0];
      const reader = new FileReader();
      reader.onload = function(e) {
        logo = e.target.result;
        saveServiceWithLogo(logo);
      };
      reader.readAsDataURL(file);
    } else {
      // No new file: if editing, keep old logo; else empty
      if (editingId) {
        const existing = services.find(s => s.id === editingId);
        logo = existing ? existing.logo : '';
      }
      saveServiceWithLogo(logo);
    }

    function saveServiceWithLogo(logoUrl) {
      if (editingId) {
        // Edit existing
        const index = services.findIndex(s => s.id === editingId);
        if (index !== -1) {
          services[index] = {
            ...services[index],
            name,
            logo: logoUrl || services[index].logo,
            pricePerUnit: price,
            min,
            max
          };
        }
        editingId = null;
        formTitle.textContent = 'Add New Service';
        cancelBtn.style.display = 'none';
      } else {
        // Add new
        const newService = {
          id: Date.now(),
          name,
          logo: logoUrl || 'https://via.placeholder.com/60?text=New',
          pricePerUnit: price,
          min,
          max
        };
        services.push(newService);
      }
      saveServices();
      renderAdminServices();
      serviceForm.reset();
      document.getElementById('serviceId').value = '';
      document.getElementById('logoPreview').innerHTML = '';
    }
  });

  cancelBtn.addEventListener('click', () => {
    editingId = null;
    formTitle.textContent = 'Add New Service';
    serviceForm.reset();
    document.getElementById('serviceId').value = '';
    cancelBtn.style.display = 'none';
    document.getElementById('logoPreview').innerHTML = '';
  });
}

function renderAdminServices() {
  const container = document.getElementById('servicesAdminList');
  if (!container) return;
  container.innerHTML = '';
  services.forEach(service => {
    const div = document.createElement('div');
    div.className = 'service-item';
    div.innerHTML = `
      <img src="${service.logo || 'https://via.placeholder.com/60'}" alt="logo">
      <div class="info">
        <strong>${service.name}</strong><br>
        ₹${service.pricePerUnit}/unit | Min:${service.min} Max:${service.max}
      </div>
      <div class="actions">
        <button class="editBtn" data-id="${service.id}"><i class="fas fa-edit"></i></button>
        <button class="deleteBtn" data-id="${service.id}"><i class="fas fa-trash"></i></button>
      </div>
    `;
    container.appendChild(div);
  });

  // Attach edit/delete events
  document.querySelectorAll('.editBtn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.dataset.id);
      editService(id);
    });
  });
  document.querySelectorAll('.deleteBtn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = Number(e.currentTarget.dataset.id);
      deleteService(id);
    });
  });
}

function editService(id) {
  const service = services.find(s => s.id === id);
  if (!service) return;
  editingId = id;
  document.getElementById('formTitle').textContent = 'Edit Service';
  document.getElementById('serviceId').value = id;
  document.getElementById('serviceName').value = service.name;
  document.getElementById('servicePrice').value = service.pricePerUnit;
  document.getElementById('serviceMin').value = service.min;
  document.getElementById('serviceMax').value = service.max;
  // Show logo preview if exists
  const preview = document.getElementById('logoPreview');
  preview.innerHTML = service.logo ? `<img src="${service.logo}" style="max-width: 60px; margin-top: 10px;">` : '';
  document.getElementById('cancelEdit').style.display = 'inline-block';
}

function deleteService(id) {
  if (confirm('Delete this service?')) {
    services = services.filter(s => s.id !== id);
    saveServices();
    renderAdminServices();
    // Also if we are on index, update dropdown and grid? Not needed here because admin page separate.
  }
}

/************************************
 * Page-specific initialization
 ************************************/
document.addEventListener('DOMContentLoaded', () => {
  loadServices(); // always load services first
  initSidebar();
  initTheme();

  // Index page specific
  if (document.getElementById('servicesGrid')) {
    renderServicesGrid();
    populateServiceDropdown();
    initOrderForm();
  }

  // Admin page specific
  if (document.getElementById('adminLock')) {
    initAdmin();
  }
});