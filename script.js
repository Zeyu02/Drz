// Inventory System with POS
class InventorySystem {
    constructor() {
        this.inventory = this.loadFromStorage('inventory') || [];
        this.history = this.loadFromStorage('history') || [];
        this.sales = this.loadFromStorage('sales') || [];
        this.customCategories = this.loadFromStorage('customCategories') || [];
        this.cart = [];
        this.editingItemId = null;
        this.analyticsPeriod = 'today';
        this.hasUnsavedChanges = false;
        this.undoStack = [];
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.viewCurrentPage = 1;
        this.viewItemsPerPage = 12;
        this.initializeEventListeners();
        this.initializeNavigation();
        this.initializeUnsavedChangesWarning();
        this.loadCategoriesIntoDropdown();
        this.render();
        this.renderPOS();
        
        // Update low stock banner on startup
        setTimeout(() => this.updateGlobalLowStockBanner(), 500);
    }

    // Load data from localStorage
    loadFromStorage(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error loading from storage:', error);
            return null;
        }
    }

    // Save data to localStorage
    saveToStorage(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {
            console.error('Error saving to storage:', error);
        }
    }

    // Initialize unsaved changes warning
    initializeUnsavedChangesWarning() {
        // Track form changes
        ['itemName', 'itemQuantity', 'itemPrice', 'itemSellPrice'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('input', () => {
                    this.hasUnsavedChanges = true;
                });
            }
        });

        // Warn before leaving page
        window.addEventListener('beforeunload', (e) => {
            if (this.hasUnsavedChanges) {
                e.preventDefault();
                e.returnValue = '';
                return '';
            }
        });
    }

    // Initialize navigation
    initializeNavigation() {
        // Navigation menu items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                
                // Check for unsaved changes
                if (this.hasUnsavedChanges && page !== 'items') {
                    if (!confirm('You have unsaved changes. Do you want to leave without saving?')) {
                        return;
                    }
                    this.hasUnsavedChanges = false;
                }
                
                this.navigateToPage(page);
            });
        });

        // Dashboard cards
        document.querySelectorAll('.dashboard-card').forEach(card => {
            card.addEventListener('click', () => {
                const page = card.dataset.navigate;
                
                // Check for unsaved changes
                if (this.hasUnsavedChanges && page !== 'items') {
                    if (!confirm('You have unsaved changes. Do you want to leave without saving?')) {
                        return;
                    }
                    this.hasUnsavedChanges = false;
                }
                
                this.navigateToPage(page);
            });
        });
    }

    // Navigate to specific page
    navigateToPage(pageName) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        // Show selected page
        document.getElementById(`${pageName}-page`).classList.add('active');

        // Update active nav item
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.dataset.page === pageName) {
                item.classList.add('active');
            }
        });

        // Render based on page
        if (pageName === 'home') {
            this.renderHome();
        } else if (pageName === 'overview') {
            this.renderOverview();
        } else if (pageName === 'pos') {
            this.renderPOS();
        } else if (pageName === 'items') {
            this.renderInventory();
        } else if (pageName === 'view-inventory') {
            this.renderViewInventory();
        } else if (pageName === 'history') {
            this.renderHistory();
        }

        // Update global low stock banner on every page
        this.updateGlobalLowStockBanner();
    }

    // Initialize event listeners
    initializeEventListeners() {
        document.getElementById('addItemBtn').addEventListener('click', () => this.saveItem());
        document.getElementById('cancelEditBtn').addEventListener('click', () => this.cancelEdit());
        document.getElementById('clearHistoryBtn').addEventListener('click', () => this.clearHistory());
        document.getElementById('exportHistoryBtn').addEventListener('click', () => this.exportHistory());
        document.getElementById('addCategoryBtn').addEventListener('click', () => this.openCustomCategoryModal());

        // Global search
        const globalSearch = document.getElementById('globalSearch');
        const globalSearchClear = document.getElementById('globalSearchClear');
        
        globalSearch.addEventListener('input', (e) => {
            this.handleGlobalSearch(e.target.value);
            globalSearchClear.style.display = e.target.value ? 'flex' : 'none';
        });
        
        globalSearchClear.addEventListener('click', () => {
            globalSearch.value = '';
            globalSearchClear.style.display = 'none';
            document.getElementById('globalSearchResults').style.display = 'none';
        });

        // Close search results when clicking outside
        document.addEventListener('click', (e) => {
            const searchContainer = document.querySelector('.global-search-container');
            if (!searchContainer.contains(e.target)) {
                document.getElementById('globalSearchResults').style.display = 'none';
            }
        });

        // Search and filter
        document.getElementById('searchInventory').addEventListener('input', (e) => {
            this.currentPage = 1;
            this.filterInventory();
        });
        document.getElementById('filterCategory').addEventListener('change', (e) => {
            this.currentPage = 1;
            this.filterInventory();
        });
        document.getElementById('filterStockStatus').addEventListener('change', (e) => {
            this.currentPage = 1;
            this.filterInventory();
        });

        // Pagination controls
        document.getElementById('prevPageBtn')?.addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.filterInventory();
            }
        });
        document.getElementById('nextPageBtn')?.addEventListener('click', () => {
            this.currentPage++;
            this.filterInventory();
        });

        // View Inventory page event listeners
        document.getElementById('viewSearchInventory')?.addEventListener('input', () => {
            this.viewCurrentPage = 1;
            this.filterViewInventory();
        });
        document.getElementById('viewFilterCategory')?.addEventListener('change', () => {
            this.viewCurrentPage = 1;
            this.filterViewInventory();
        });
        document.getElementById('viewFilterStockStatus')?.addEventListener('change', () => {
            this.viewCurrentPage = 1;
            this.filterViewInventory();
        });
        document.getElementById('viewSortBy')?.addEventListener('change', () => {
            this.viewCurrentPage = 1;
            this.filterViewInventory();
        });
        document.getElementById('viewPrevPageBtn')?.addEventListener('click', () => {
            if (this.viewCurrentPage > 1) {
                this.viewCurrentPage--;
                this.filterViewInventory();
            }
        });
        document.getElementById('viewNextPageBtn')?.addEventListener('click', () => {
            this.viewCurrentPage++;
            this.filterViewInventory();
        });

        // POS event listeners
        document.getElementById('searchPOS').addEventListener('input', (e) => this.filterPOSProducts(e.target.value));
        document.getElementById('searchPOS').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                // Try to add first search result to cart
                const firstProduct = document.querySelector('.pos-product-card:not(.out-of-stock)');
                if (firstProduct) {
                    firstProduct.click();
                    document.getElementById('searchPOS').value = '';
                    this.filterPOSProducts('');
                }
            }
        });
        document.getElementById('clearCartBtn').addEventListener('click', () => this.clearCart());
        document.getElementById('checkoutBtn').addEventListener('click', () => this.checkout());
        document.getElementById('addLaborBtn')?.addEventListener('click', () => this.addLaborService());

        // POS keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            const activePage = document.querySelector('.page.active');
            if (activePage && activePage.id === 'pos-page') {
                // F9 to checkout
                if (e.key === 'F9' && this.cart.length > 0) {
                    e.preventDefault();
                    this.checkout();
                }
                // F10 to clear cart
                if (e.key === 'F10') {
                    e.preventDefault();
                    this.clearCart();
                }
            }
        });

        // Analytics period buttons
        document.querySelectorAll('.analytics-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.analytics-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.analyticsPeriod = e.target.dataset.period;
                this.renderAnalytics();
            });
        });

        // Image upload
        this.handleImageUpload();

        // Allow Enter key to add item
        ['itemName', 'itemBarcode', 'itemQuantity', 'itemPrice', 'itemSellPrice'].forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        this.saveItem();
                    }
                });
            }
        });

        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // ESC to cancel edit mode
            if (e.key === 'Escape') {
                const editId = document.getElementById('editItemId').value;
                if (editId) {
                    this.cancelEdit();
                }
                // Also close modal if open
                this.closeModal();
            }

            // Ctrl/Cmd + S to save item (prevent browser save dialog)
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                const editId = document.getElementById('editItemId').value;
                if (editId || document.getElementById('itemName').value) {
                    this.saveItem();
                }
            }

            // Ctrl/Cmd + K for global search
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('globalSearch').focus();
            }

            // Ctrl/Cmd + F to focus search
            if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                e.preventDefault();
                document.getElementById('globalSearch').focus();
            }

            // Number keys 1-5 for quick navigation
            if (e.altKey && !isNaN(e.key)) {
                const pages = ['home', 'items', 'pos', 'overview', 'history'];
                const pageIndex = parseInt(e.key) - 1;
                if (pageIndex >= 0 && pageIndex < pages.length) {
                    e.preventDefault();
                    this.navigateToPage(pages[pageIndex]);
                }
            }
        });
    }

    // Generate unique ID
    generateId() {
        return Date.now() + Math.random().toString(36).substr(2, 9);
    }

    // Format timestamp
    formatTimestamp(date) {
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        };
        return new Date(date).toLocaleString('en-US', options);
    }

    // Add history entry
    addHistory(action, itemName, quantity, price, sellPrice, category = '') {
        const historyEntry = {
            id: this.generateId(),
            action: action,
            itemName: itemName,
            quantity: quantity,
            price: price,
            sellPrice: sellPrice,
            category: category,
            timestamp: new Date().toISOString()
        };

        this.history.unshift(historyEntry);
        this.saveToStorage('history', this.history);
        this.renderHistory();
    }

    // Show loading
    showLoading(text = 'Processing...') {
        const overlay = document.getElementById('loadingOverlay');
        const loadingText = document.querySelector('.loading-text');
        loadingText.textContent = text;
        overlay.style.display = 'flex';
    }

    // Hide loading
    hideLoading() {
        const overlay = document.getElementById('loadingOverlay');
        overlay.style.display = 'none';
    }

    // Show message
    showMessage(message, type = 'success') {
        const messageBox = document.getElementById('itemMessage');
        messageBox.textContent = message;
        messageBox.className = `message-box ${type}`;
        messageBox.style.display = 'block';

        // Auto-hide after 4 seconds
        setTimeout(() => {
            messageBox.style.display = 'none';
        }, 4000);
    }

    // Fuzzy search function
    fuzzySearch(searchTerm, text) {
        searchTerm = searchTerm.toLowerCase();
        text = text.toLowerCase();
        
        let searchIndex = 0;
        let textIndex = 0;
        let score = 0;
        
        while (searchIndex < searchTerm.length && textIndex < text.length) {
            if (searchTerm[searchIndex] === text[textIndex]) {
                score++;
                searchIndex++;
            }
            textIndex++;
        }
        
        return searchIndex === searchTerm.length ? score / searchTerm.length : 0;
    }

    // Show modal
    showModal(icon, title, message, buttons = []) {
        const overlay = document.getElementById('modalOverlay');
        const modalIcon = document.getElementById('modalIcon');
        const modalTitle = document.getElementById('modalTitle');
        const modalMessage = document.getElementById('modalMessage');
        const modalActions = document.getElementById('modalActions');

        // Check if all elements exist
        if (!overlay || !modalIcon || !modalTitle || !modalMessage || !modalActions) {
            console.error('Modal elements not found:', { overlay, modalIcon, modalTitle, modalMessage, modalActions });
            alert(`${icon} ${title}\n${message}`);
            return;
        }

        modalIcon.textContent = icon;
        modalTitle.textContent = title;
        modalMessage.textContent = message;

        // Clear previous buttons
        modalActions.innerHTML = '';

        // Add buttons
        if (buttons.length === 0) {
            // Default OK button
            const okBtn = document.createElement('button');
            okBtn.className = 'modal-btn modal-btn-primary';
            okBtn.textContent = 'OK';
            okBtn.onclick = () => this.closeModal();
            modalActions.appendChild(okBtn);
        } else {
            buttons.forEach(btn => {
                const button = document.createElement('button');
                button.className = `modal-btn ${btn.className || 'modal-btn-primary'}`;
                button.textContent = btn.text;
                button.onclick = () => {
                    if (btn.onClick) btn.onClick();
                    this.closeModal();
                };
                modalActions.appendChild(button);
            });
        }

        overlay.classList.add('active');
    }

    // Close modal
    closeModal() {
        const overlay = document.getElementById('modalOverlay');
        overlay.classList.remove('active');
    }

    // Check and show low stock modal
    updateGlobalLowStockBanner() {
        const lowStockItems = this.inventory.filter(item => {
            const qty = parseInt(item.quantity) || 0;
            return qty >= 0 && qty <= 5;
        });

        const banner = document.getElementById('globalLowStockBanner');
        const countEl = document.getElementById('globalLowStockCount');

        if (lowStockItems.length > 0) {
            countEl.textContent = lowStockItems.length;
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }

    // Add labor/service charge
    addLaborService() {
        document.getElementById('laborModal').style.display = 'flex';
        document.getElementById('laborServiceName').value = '';
        document.getElementById('laborServicePrice').value = '';
        document.getElementById('laborServiceName').focus();
    }

    // Close labor modal
    closeLaborModal() {
        document.getElementById('laborModal').style.display = 'none';
    }

    // Quick add labor service
    quickAddLabor(serviceName, price) {
        const laborItem = {
            id: 'labor-' + Date.now(),
            name: serviceName,
            price: price,
            sellPrice: price,
            quantity: 1,
            isLabor: true
        };

        this.cart.push(laborItem);
        this.renderCart();
        this.saveToStorage('cart', this.cart);
        this.closeLaborModal();
        
        // Show success message
        setTimeout(() => {
            this.showModal('✅', 'Service Added!', `${serviceName} (₱${price.toFixed(2)}) added to cart.`);
        }, 300);
    }

    // Submit custom labor service
    submitLaborService() {
        const serviceName = document.getElementById('laborServiceName').value.trim();
        const servicePrice = parseFloat(document.getElementById('laborServicePrice').value);

        if (!serviceName) {
            alert('Please enter a service name!');
            document.getElementById('laborServiceName').focus();
            return;
        }

        if (isNaN(servicePrice) || servicePrice <= 0) {
            alert('Please enter a valid price!');
            document.getElementById('laborServicePrice').focus();
            return;
        }

        const laborItem = {
            id: 'labor-' + Date.now(),
            name: serviceName,
            price: servicePrice,
            sellPrice: servicePrice,
            quantity: 1,
            isLabor: true
        };

        this.cart.push(laborItem);
        this.renderCart();
        this.saveToStorage('cart', this.cart);
        
        // Close modal immediately
        document.getElementById('laborModal').style.display = 'none';
        
        // Clear inputs
        document.getElementById('laborServiceName').value = '';
        document.getElementById('laborServicePrice').value = '';
        
        // No success modal - just close and done!
    }

    // Handle image upload
    handleImageUpload() {
        const imageInput = document.getElementById('itemImage');
        const imagePreview = document.getElementById('imagePreview');
        const previewImg = document.getElementById('previewImg');
        const removeBtn = document.getElementById('removeImageBtn');
        const imageDataInput = document.getElementById('itemImageData');

        imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    previewImg.src = event.target.result;
                    previewImg.style.display = 'block';
                    imagePreview.querySelector('.image-placeholder').style.display = 'none';
                    imageDataInput.value = event.target.result;
                    removeBtn.style.display = 'block';
                };
                reader.readAsDataURL(file);
            }
        });

        imagePreview.addEventListener('click', () => {
            imageInput.click();
        });

        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            previewImg.src = '';
            previewImg.style.display = 'none';
            imagePreview.querySelector('.image-placeholder').style.display = 'block';
            imageInput.value = '';
            imageDataInput.value = '';
            removeBtn.style.display = 'none';
        });
    }

    // Save item (Add or Edit)
    saveItem() {
        const nameInput = document.getElementById('itemName');
        const barcodeInput = document.getElementById('itemBarcode');
        const quantityInput = document.getElementById('itemQuantity');
        const priceInput = document.getElementById('itemPrice');
        const sellPriceInput = document.getElementById('itemSellPrice');
        const categoryInput = document.getElementById('itemCategory');
        const imageDataInput = document.getElementById('itemImageData');
        const editIdInput = document.getElementById('editItemId');

        const name = nameInput.value.trim();
        const barcode = barcodeInput.value.trim();
        const quantity = parseInt(quantityInput.value);
        const price = parseFloat(priceInput.value);
        const sellPrice = parseFloat(sellPriceInput.value);
        const category = categoryInput.value.trim();
        const imageData = imageDataInput.value;
        const editId = editIdInput.value;

        if (!name) {
            this.showMessage('Please enter an item name!', 'error');
            nameInput.focus();
            return;
        }

        if (!category) {
            this.showMessage('Please select a category!', 'error');
            categoryInput.focus();
            return;
        }

        if (!quantity || quantity < 1) {
            this.showMessage('Please enter a valid quantity!', 'error');
            quantityInput.focus();
            return;
        }

        if (isNaN(price) || price < 0) {
            this.showMessage('Please enter a valid cost price!', 'error');
            priceInput.focus();
            return;
        }

        if (isNaN(sellPrice) || sellPrice < 0) {
            this.showMessage('Please enter a valid selling price!', 'error');
            sellPriceInput.focus();
            return;
        }

        this.showLoading('Saving item...');

        // Simulate async operation
        setTimeout(() => {
            if (editId) {
                // Edit existing item
                const item = this.inventory.find(i => i.id === editId);
                if (item) {
                    item.name = name;
                    item.barcode = barcode;
                    item.quantity = quantity;
                    item.price = price;
                    item.sellPrice = sellPrice;
                    item.category = category;
                    if (imageData) {
                        item.image = imageData;
                    }
                    this.addHistory('EDIT', name, quantity, price, sellPrice, category);
                    this.hideLoading();
                    this.showModal('✅', 'Item Updated!', `"${name}" has been successfully updated.`);
                }
                this.cancelEdit();
            } else {
                // Add new item
                const newItem = {
                    id: this.generateId(),
                    name: name,
                    barcode: barcode,
                    quantity: quantity,
                    price: price,
                    sellPrice: sellPrice,
                    category: category,
                    image: imageData || null,
                    addedDate: new Date().toISOString()
                };

                this.inventory.push(newItem);
                this.addHistory('ADD', name, quantity, price, sellPrice, category);
                this.hideLoading();
                this.showModal('✅', 'Item Added!', `"${name}" has been added to inventory successfully!`);
            }

            this.hasUnsavedChanges = false;
            this.saveToStorage('inventory', this.inventory);
        
        // Render all views immediately
        this.renderInventory();
        this.renderViewInventory();
        this.renderHistory();
        this.renderPOS();
        this.renderOverview();
        this.renderHome();
        this.updateCategoryFilters();
        this.updateGlobalLowStockBanner();

        // Clear inputs
        nameInput.value = '';
        barcodeInput.value = '';
        quantityInput.value = '1';
        priceInput.value = '';
        sellPriceInput.value = '';
        categoryInput.value = '';
        imageDataInput.value = '';
        
        // Reset image preview
        const previewImg = document.getElementById('previewImg');
        previewImg.src = '';
        previewImg.style.display = 'none';
        document.getElementById('imagePreview').querySelector('.image-placeholder').style.display = 'block';
        document.getElementById('removeImageBtn').style.display = 'none';
        
        nameInput.focus();

            // Scroll to inventory list to see the added item
            setTimeout(() => {
                const inventoryList = document.querySelector('.inventory-list');
                if (inventoryList) {
                    inventoryList.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            }, 150);
        }, 500); // Simulate network delay
    }

    // Edit item
    editItem(id) {
        const item = this.inventory.find(i => i.id === id);
        if (!item) return;

        document.getElementById('editItemId').value = item.id;
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemBarcode').value = item.barcode || '';
        document.getElementById('itemQuantity').value = item.quantity;
        document.getElementById('itemPrice').value = item.price;
        document.getElementById('itemSellPrice').value = item.sellPrice || item.price;
        document.getElementById('itemCategory').value = item.category;
        
        // Load image if exists
        const imageDataInput = document.getElementById('itemImageData');
        const previewImg = document.getElementById('previewImg');
        const removeBtn = document.getElementById('removeImageBtn');
        
        if (item.image) {
            imageDataInput.value = item.image;
            previewImg.src = item.image;
            previewImg.style.display = 'block';
            document.getElementById('imagePreview').querySelector('.image-placeholder').style.display = 'none';
            removeBtn.style.display = 'block';
        }

        document.getElementById('formTitle').textContent = '✏️ Edit Item';
        document.getElementById('addItemBtn').innerHTML = '<span class="btn-icon">💾</span> Update Item';
        document.getElementById('cancelEditBtn').style.display = 'inline-block';

        document.getElementById('itemName').focus();
        
        // Scroll to form
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Cancel edit
    cancelEdit() {
        document.getElementById('editItemId').value = '';
        document.getElementById('itemName').value = '';
        document.getElementById('itemBarcode').value = '';
        document.getElementById('itemQuantity').value = '1';
        document.getElementById('itemPrice').value = '';
        document.getElementById('itemSellPrice').value = '';
        document.getElementById('itemCategory').value = '';
        document.getElementById('itemImageData').value = '';
        
        // Reset image preview
        const previewImg = document.getElementById('previewImg');
        previewImg.src = '';
        previewImg.style.display = 'none';
        document.getElementById('imagePreview').querySelector('.image-placeholder').style.display = 'block';
        document.getElementById('removeImageBtn').style.display = 'none';

        document.getElementById('formTitle').textContent = 'Add New Item';
        document.getElementById('addItemBtn').innerHTML = '<span class="btn-icon">➕</span> Add Item';
        document.getElementById('cancelEditBtn').style.display = 'none';
    }

    // Quick Add Stock to existing item
    quickAddStock(id) {
        const item = this.inventory.find(i => i.id === id);
        if (!item) return;

        const currentQty = parseInt(item.quantity) || 0;
        
        // Show input modal
        const modalOverlay = document.getElementById('modalOverlay');
        const modalContent = modalOverlay.querySelector('.modal-content');
        
        modalContent.innerHTML = `
            <div class="modal-icon">📦</div>
            <h2>Add Stock to "${item.name}"</h2>
            <p style="color: #666; margin-bottom: 20px;">Current Stock: <strong>${currentQty}</strong> units</p>
            <div style="margin-bottom: 25px;">
                <input type="number" id="addStockQuantity" 
                       placeholder="Enter quantity to add" 
                       min="1" 
                       value="1"
                       style="width: 100%; padding: 12px 15px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 1rem; text-align: center;"
                       autofocus>
            </div>
            <div class="modal-actions">
                <button class="modal-btn modal-btn-secondary" onclick="inventorySystem.closeModal()">Cancel</button>
                <button class="modal-btn modal-btn-success" onclick="inventorySystem.confirmAddStock('${id}')">Add Stock</button>
            </div>
        `;
        
        modalOverlay.classList.add('active');
        
        // Focus and select input after modal opens
        setTimeout(() => {
            const input = document.getElementById('addStockQuantity');
            if (input) {
                input.focus();
                input.select();
                
                // Allow Enter key to submit
                input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        this.confirmAddStock(id);
                    }
                });
            }
        }, 100);
    }

    // Confirm adding stock
    confirmAddStock(id) {
        const item = this.inventory.find(i => i.id === id);
        if (!item) return;

        const quantityInput = document.getElementById('addStockQuantity');
        const addQty = parseInt(quantityInput.value);

        if (!addQty || addQty < 1) {
            alert('Please enter a valid quantity (minimum 1)');
            quantityInput.focus();
            return;
        }

        const oldQty = parseInt(item.quantity) || 0;
        const newQty = oldQty + addQty;

        // Update quantity
        item.quantity = newQty;
        
        // Add to history
        this.addHistory('ADD STOCK', item.name, addQty, item.price, item.sellPrice || item.price, item.category);
        
        // Save and update
        this.saveToStorage('inventory', this.inventory);
        this.renderInventory();
        this.renderViewInventory();
        this.renderHistory();
        this.renderOverview();
        this.renderPOS();
        this.renderHome();
        this.updateGlobalLowStockBanner();
        
        // Close modal and show success
        this.closeModal();
        
        setTimeout(() => {
            this.showModal('✅', 'Stock Added!', `Added ${addQty} units to "${item.name}"\n\nPrevious: ${oldQty} → New: ${newQty}`);
        }, 300);
    }

    // Delete item
    deleteItem(id) {
        const item = this.inventory.find(i => i.id === id);
        
        if (!item) return;

        this.showModal('⚠️', 'Delete Item?', `Are you sure you want to delete "${item.name}"? Quantity: ${item.quantity}. This action cannot be undone.`, [
            {
                text: 'Cancel',
                className: 'modal-btn-secondary',
                onClick: () => {}
            },
            {
                text: 'Delete',
                className: 'modal-btn-danger',
                onClick: () => {
                    this.inventory = this.inventory.filter(i => i.id !== id);
                    this.addHistory('DELETE', item.name, item.quantity, item.price, item.sellPrice || item.price, item.category);
                    this.saveToStorage('inventory', this.inventory);
                    this.renderInventory();
                    this.renderViewInventory();
                    this.renderHistory();
                    this.renderOverview();
                    this.renderPOS();
                    this.renderHome();
                    this.updateCategoryFilters();
                    this.updateGlobalLowStockBanner();
                    setTimeout(() => {
                        this.showModal('🗑️', 'Item Deleted', `"${item.name}" has been removed from inventory.`);
                    }, 300);
                }
            }
        ]);
    }

    // Clear history
    clearHistory() {
        if (this.history.length === 0) {
            alert('History is already empty!');
            return;
        }

        const confirmClear = confirm('Are you sure you want to clear all history?');
        
        if (confirmClear) {
            const historyCount = this.history.length;
            this.history = [];
            this.saveToStorage('history', this.history);
            
            // Add a special history entry about clearing
            this.addHistory('CLEAR', 'History cleared', `${historyCount} entries`, 0, '');
            this.renderHistory();
        }
    }

    // Export history
    exportHistory() {
        if (this.history.length === 0) {
            alert('No history to export!');
            return;
        }

        let exportText = 'INVENTORY SYSTEM - HISTORY LOG\n';
        exportText += '================================\n';
        exportText += `Exported on: ${this.formatTimestamp(new Date())}\n\n`;

        this.history.forEach((entry, index) => {
            exportText += `${index + 1}. [${entry.action}] ${entry.itemName}\n`;
            exportText += `   Quantity: ${entry.quantity}\n`;
            if (entry.price !== undefined) {
                exportText += `   Price: $${entry.price.toFixed(2)}\n`;
            }
            if (entry.category) {
                exportText += `   Category: ${entry.category}\n`;
            }
            exportText += `   Time: ${this.formatTimestamp(entry.timestamp)}\n\n`;
        });

        // Create download
        const blob = new Blob([exportText], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `inventory-history-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        alert('History exported successfully!');
    }

    // Update category filters
    updateCategoryFilters() {
        const categories = [...new Set(this.inventory.map(item => item.category))];
        const filterSelect = document.getElementById('filterCategory');
        const viewFilterSelect = document.getElementById('viewFilterCategory');
        
        filterSelect.innerHTML = '<option value="">All Categories</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

        // Update view inventory category filter
        if (viewFilterSelect) {
            viewFilterSelect.innerHTML = '<option value="">All Categories</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        }

        // Update POS categories
        const posCategories = document.querySelector('.pos-categories');
        posCategories.innerHTML = '<button class="category-btn active" data-category="">All</button>' +
            categories.map(cat => `<button class="category-btn" data-category="${cat}">${cat}</button>`).join('');

        // Add click events to category buttons
        posCategories.querySelectorAll('.category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                posCategories.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.filterPOSProducts(document.getElementById('searchPOS').value, e.target.dataset.category);
            });
        });
    }

    // Filter inventory
    filterInventory() {
        const searchTerm = document.getElementById('searchInventory')?.value || '';
        const category = document.getElementById('filterCategory')?.value || '';
        const stockStatus = document.getElementById('filterStockStatus')?.value || '';

        let filtered = this.inventory.filter(item => {
            // Search filter
            const exactMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (item.barcode && item.barcode.includes(searchTerm));
            const fuzzyScore = this.fuzzySearch(searchTerm, item.name);
            const matchesSearch = !searchTerm || exactMatch || fuzzyScore > 0.6;
            
            // Category filter
            const matchesCategory = !category || item.category === category;
            
            // Stock status filter
            const qty = parseInt(item.quantity) || 0;
            let matchesStock = true;
            if (stockStatus === 'in-stock') matchesStock = qty > 5;
            else if (stockStatus === 'low-stock') matchesStock = qty > 0 && qty <= 5;
            else if (stockStatus === 'out-of-stock') matchesStock = qty === 0;
            
            return matchesSearch && matchesCategory && matchesStock;
        });

        // Sort by relevance if searching
        if (searchTerm) {
            filtered.sort((a, b) => {
                const scoreA = this.fuzzySearch(searchTerm, a.name);
                const scoreB = this.fuzzySearch(searchTerm, b.name);
                return scoreB - scoreA;
            });
        }

        // Pagination
        const totalPages = Math.ceil(filtered.length / this.itemsPerPage);
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedItems = filtered.slice(startIndex, endIndex);

        this.renderInventoryItems(paginatedItems, filtered.length, totalPages);
    }

    // Render inventory items
    renderInventoryItems(items, totalItems = 0, totalPages = 1) {
        const inventoryList = document.getElementById('inventoryList');
        const paginationControls = document.getElementById('paginationControls');
        const pageInfo = document.getElementById('pageInfo');
        const prevBtn = document.getElementById('prevPageBtn');
        const nextBtn = document.getElementById('nextPageBtn');

        if (items.length === 0) {
            inventoryList.innerHTML = '<p class="empty-message">No items found. Try different filters or add new items!</p>';
            if (paginationControls) paginationControls.style.display = 'none';
            return;
        }

        // Show pagination if more than one page
        if (totalPages > 1 && paginationControls) {
            paginationControls.style.display = 'flex';
            pageInfo.textContent = `Page ${this.currentPage} of ${totalPages} (${totalItems} items)`;
            prevBtn.disabled = this.currentPage === 1;
            nextBtn.disabled = this.currentPage === totalPages;
        } else if (paginationControls) {
            paginationControls.style.display = 'none';
        }

        inventoryList.innerHTML = items.map(item => {
            // Ensure prices are numbers
            const costPrice = parseFloat(item.price) || 0;
            const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
            const quantity = parseInt(item.quantity) || 0;
            const profit = (sellPrice - costPrice) * quantity;
            const profitClass = profit >= 0 ? '' : 'negative';
            
            let stockClass = '';
            let stockBadge = '';
            if (quantity === 0) {
                stockClass = 'out-of-stock';
                stockBadge = '<span class="stock-badge out">Out of Stock</span>';
            } else if (quantity <= 5) {
                stockClass = 'low-stock';
                stockBadge = '<span class="stock-badge low">Low Stock</span>';
            }
            
            const imageDisplay = item.image 
                ? `<img src="${item.image}" class="item-image" alt="${item.name}">` 
                : `<div class="item-image-placeholder">🚴</div>`;
            
            return `
                <div class="inventory-item ${stockClass}" data-item-id="${item.id}">
                    ${imageDisplay}
                    <div class="item-name">
                        ${item.name}
                        ${stockBadge}
                    </div>
                    <div class="item-quantity">Qty: ${quantity.toLocaleString()}</div>
                    <div class="item-price">Cost: ₱${this.formatNumber(costPrice)}</div>
                    <div class="item-price">Sell: ₱${this.formatNumber(sellPrice)}</div>
                    <div class="item-profit ${profitClass}">
                        ${profit >= 0 ? '+' : ''}₱${this.formatNumber(Math.abs(profit))}
                    </div>
                    <div class="item-actions">
                        <button class="btn btn-edit" onclick="inventorySystem.editItem('${item.id}')">
                            ✏️ Edit
                        </button>
                        <button class="btn btn-delete" onclick="inventorySystem.deleteItem('${item.id}')">
                            🗑️ Delete
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Render inventory list
    renderInventory() {
        console.log('Rendering inventory, total items:', this.inventory.length);
        this.filterInventory();
    }

    // Filter and render view inventory page
    filterViewInventory() {
        const searchTerm = document.getElementById('viewSearchInventory')?.value || '';
        const category = document.getElementById('viewFilterCategory')?.value || '';
        const stockStatus = document.getElementById('viewFilterStockStatus')?.value || '';
        const sortBy = document.getElementById('viewSortBy')?.value || 'name-asc';

        let filtered = this.inventory.filter(item => {
            // Search filter
            const exactMatch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              (item.barcode && item.barcode.includes(searchTerm));
            const fuzzyScore = this.fuzzySearch(searchTerm, item.name);
            const matchesSearch = !searchTerm || exactMatch || fuzzyScore > 0.6;
            
            // Category filter
            const matchesCategory = !category || item.category === category;
            
            // Stock status filter
            const qty = parseInt(item.quantity) || 0;
            let matchesStock = true;
            if (stockStatus === 'in-stock') matchesStock = qty > 5;
            else if (stockStatus === 'low-stock') matchesStock = qty > 0 && qty <= 5;
            else if (stockStatus === 'out-of-stock') matchesStock = qty === 0;
            
            return matchesSearch && matchesCategory && matchesStock;
        });

        // Sort
        filtered.sort((a, b) => {
            const qtyA = parseInt(a.quantity) || 0;
            const qtyB = parseInt(b.quantity) || 0;
            
            switch(sortBy) {
                case 'name-asc':
                    return a.name.localeCompare(b.name);
                case 'name-desc':
                    return b.name.localeCompare(a.name);
                case 'stock-high':
                    return qtyB - qtyA;
                case 'stock-low':
                    return qtyA - qtyB;
                default:
                    return a.name.localeCompare(b.name);
            }
        });

        // Pagination
        const totalPages = Math.ceil(filtered.length / this.viewItemsPerPage);
        const startIndex = (this.viewCurrentPage - 1) * this.viewItemsPerPage;
        const endIndex = startIndex + this.viewItemsPerPage;
        const paginatedItems = filtered.slice(startIndex, endIndex);

        this.renderViewInventory(paginatedItems, filtered.length, totalPages);
    }

    // Render view inventory page
    renderViewInventory(items = null, totalItems = 0, totalPages = 1) {
        // Update stats
        const totalItemsCount = this.inventory.length;
        const inStockCount = this.inventory.filter(item => parseInt(item.quantity) > 5).length;
        const lowStockCount = this.inventory.filter(item => {
            const qty = parseInt(item.quantity);
            return qty > 0 && qty <= 5;
        }).length;
        const outOfStockCount = this.inventory.filter(item => parseInt(item.quantity) === 0).length;

        document.getElementById('totalItemsCount').textContent = totalItemsCount;
        document.getElementById('inStockCount').textContent = inStockCount;
        document.getElementById('lowStockCount').textContent = lowStockCount;
        document.getElementById('outOfStockCount').textContent = outOfStockCount;

        // If items not provided, filter and get them
        if (items === null) {
            this.filterViewInventory();
            return;
        }

        const viewGrid = document.getElementById('viewInventoryGrid');
        const paginationControls = document.getElementById('viewPaginationControls');
        const pageInfo = document.getElementById('viewPageInfo');
        const prevBtn = document.getElementById('viewPrevPageBtn');
        const nextBtn = document.getElementById('viewNextPageBtn');

        if (items.length === 0) {
            viewGrid.innerHTML = '<p class="empty-message">No items found. Try different filters!</p>';
            if (paginationControls) paginationControls.style.display = 'none';
            return;
        }

        // Show pagination if more than one page
        if (totalPages > 1 && paginationControls) {
            paginationControls.style.display = 'flex';
            pageInfo.textContent = `Page ${this.viewCurrentPage} of ${totalPages} (${totalItems} items)`;
            prevBtn.disabled = this.viewCurrentPage === 1;
            nextBtn.disabled = this.viewCurrentPage === totalPages;
        } else if (paginationControls) {
            paginationControls.style.display = 'none';
        }

        viewGrid.innerHTML = items.map(item => {
            const quantity = parseInt(item.quantity) || 0;
            const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
            
            let stockClass = '';
            let stockBadge = '';
            if (quantity === 0) {
                stockClass = 'out-of-stock';
                stockBadge = '<span class="view-card-badge out">Out of Stock</span>';
            } else if (quantity <= 5) {
                stockClass = 'low-stock';
                stockBadge = '<span class="view-card-badge low">Low Stock</span>';
            } else {
                stockClass = 'in-stock';
                stockBadge = '<span class="view-card-badge in">In Stock</span>';
            }
            
            const imageDisplay = item.image 
                ? `<img src="${item.image}" alt="${item.name}" class="view-card-image">` 
                : `<div class="view-card-image-placeholder">🚴</div>`;
            
            return `
                <div class="view-inventory-card ${stockClass}" data-item-id="${item.id}">
                    ${imageDisplay}
                    <div class="view-card-info">
                        <h3 class="view-card-title">${item.name}</h3>
                        ${item.barcode ? `<p class="view-card-barcode">Barcode: ${item.barcode}</p>` : ''}
                        <p class="view-card-category">Category: ${item.category || 'Uncategorized'}</p>
                        <div class="view-card-stock">
                            <span class="view-card-quantity">${quantity.toLocaleString()} units</span>
                            ${stockBadge}
                        </div>
                        <p class="view-card-price">Price: ₱${this.formatNumber(sellPrice)}</p>
                        <button class="btn-add-stock" onclick="inventorySystem.quickAddStock('${item.id}')">
                            📦 Add Stock
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Format number with commas
    formatNumber(num) {
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    // Render home page stats
    renderHome() {
        const inventoryCount = this.inventory.length;
        const lowStockCount = this.inventory.filter(item => {
            const qty = parseInt(item.quantity) || 0;
            return qty >= 0 && qty <= 5;
        }).length;

        // Calculate today's sales
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todaySales = this.history.filter(entry => {
            return entry.action === 'SALE' && new Date(entry.timestamp) >= today;
        }).reduce((sum, sale) => {
            return sum + (parseFloat(sale.sellPrice || sale.price) * parseInt(sale.quantity));
        }, 0);

        document.getElementById('homeInventoryCount').textContent = inventoryCount;
        document.getElementById('homeTodaySales').textContent = `₱${this.formatNumber(todaySales)}`;
        document.getElementById('homeLowStockCount').textContent = lowStockCount;
    }

    // Render overview
    renderOverview() {
        const totalItems = this.inventory.length;
        const totalQuantity = this.inventory.reduce((sum, item) => sum + (parseInt(item.quantity) || 0), 0);
        
        // Calculate CURRENT INVENTORY VALUE (what we paid for items in stock)
        const totalCost = this.inventory.reduce((sum, item) => {
            const qty = parseInt(item.quantity) || 0;
            const price = parseFloat(item.price) || 0;
            return sum + (qty * price);
        }, 0);
        
        // Calculate CURRENT INVENTORY SELL VALUE (what we can get if we sell everything now)
        const totalRevenue = this.inventory.reduce((sum, item) => {
            const qty = parseInt(item.quantity) || 0;
            const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
            return sum + (qty * sellPrice);
        }, 0);
        
        // Calculate POTENTIAL PROFIT from current inventory
        const potentialProfit = totalRevenue - totalCost;
        
        // Calculate ACTUAL PROFIT from sales history
        const salesHistory = this.history.filter(h => h.action === 'SALE');
        const actualProfit = salesHistory.reduce((sum, sale) => {
            const qty = parseInt(sale.quantity) || 0;
            const costPrice = parseFloat(sale.price) || 0;
            const sellPrice = parseFloat(sale.sellPrice || sale.price) || 0;
            return sum + ((sellPrice - costPrice) * qty);
        }, 0);
        
        // Calculate loss from deleted items (avoid counting duplicates by tracking unique items)
        const deletedItems = this.history.filter(h => h.action === 'DELETE');
        const uniqueDeletes = new Map();
        deletedItems.forEach(item => {
            // Only count the most recent delete for each unique item
            if (!uniqueDeletes.has(item.itemName) || 
                new Date(item.timestamp) > new Date(uniqueDeletes.get(item.itemName).timestamp)) {
                uniqueDeletes.set(item.itemName, item);
            }
        });
        
        const totalLoss = Array.from(uniqueDeletes.values()).reduce((sum, item) => {
            const qty = parseInt(item.quantity) || 0;
            const price = parseFloat(item.price) || 0;
            return sum + (qty * price);
        }, 0);

        // Update stat cards - show CURRENT INVENTORY VALUE and ACTUAL PROFIT from sales
        document.getElementById('totalCost').textContent = `₱${this.formatNumber(totalCost)}`;
        document.getElementById('totalLoss').textContent = `₱${this.formatNumber(totalLoss)}`;
        document.getElementById('totalProfit').textContent = `${actualProfit >= 0 ? '+' : ''}₱${this.formatNumber(Math.abs(actualProfit))}`;
        document.getElementById('totalItems').textContent = totalItems.toLocaleString();
        document.getElementById('totalQuantity').textContent = `${totalQuantity.toLocaleString()} units`;

        // Render items summary - shows CURRENT INVENTORY with potential profit per item
        const overviewList = document.getElementById('overviewList');

        if (this.inventory.length === 0) {
            overviewList.innerHTML = '<p class="empty-message">No items to display.</p>';
        } else {
            overviewList.innerHTML = this.inventory.map(item => {
                const qty = parseInt(item.quantity) || 0;
                const costPrice = parseFloat(item.price) || 0;
                const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
                const itemCost = qty * costPrice;
                const itemRevenue = qty * sellPrice;
                const potentialProfit = itemRevenue - itemCost;
                
                return `
                    <div class="overview-item">
                        <div class="overview-item-name">${item.name}</div>
                        <div class="overview-item-qty">Qty: ${qty.toLocaleString()}</div>
                        <div class="overview-item-price">Cost: ₱${this.formatNumber(itemCost)}</div>
                        <div class="overview-item-total">Value: ₱${this.formatNumber(itemRevenue)}</div>
                    </div>
                `;
            }).join('');
        }

        // Render recent activity
        this.renderRecentActivity();
        
        // Render low stock alerts
        this.renderLowStockAlerts();
        
        // Render analytics
        this.renderAnalytics();
        
        // Render labor services
        this.renderLaborServices();
    }

    // Render analytics
    renderAnalytics() {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        
        // Calculate start of week (Monday as first day)
        const startOfWeek = new Date(now);
        const day = startOfWeek.getDay();
        const diff = day === 0 ? -6 : 1 - day; // If Sunday (0), go back 6 days, otherwise go to Monday
        startOfWeek.setDate(startOfWeek.getDate() + diff);
        startOfWeek.setHours(0, 0, 0, 0);
        
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

        let filterDate;
        switch(this.analyticsPeriod) {
            case 'today':
                filterDate = startOfToday;
                break;
            case 'week':
                filterDate = startOfWeek;
                break;
            case 'month':
                filterDate = startOfMonth;
                break;
            default:
                filterDate = new Date(0); // All time
        }

        // Filter sales history by period
        const salesHistory = this.history.filter(entry => {
            return entry.action === 'SALE' && new Date(entry.timestamp) >= filterDate;
        });

        // Calculate totals
        const totalSales = salesHistory.reduce((sum, sale) => {
            return sum + (parseFloat(sale.sellPrice || sale.price) * parseInt(sale.quantity));
        }, 0);

        const totalItemsSold = salesHistory.reduce((sum, sale) => {
            return sum + parseInt(sale.quantity);
        }, 0);

        // Count unique transactions (group by timestamp within 1 minute)
        const transactions = new Set();
        salesHistory.forEach(sale => {
            const timestamp = new Date(sale.timestamp);
            const roundedTime = Math.floor(timestamp.getTime() / 60000); // Round to nearest minute
            transactions.add(roundedTime);
        });
        const transactionCount = transactions.size;

        const avgSale = transactionCount > 0 ? totalSales / transactionCount : 0;

        // Update analytics display
        document.getElementById('analyticsSales').textContent = `₱${this.formatNumber(totalSales)}`;
        document.getElementById('analyticsItemsSold').textContent = totalItemsSold.toLocaleString();
        document.getElementById('analyticsTransactions').textContent = transactionCount.toLocaleString();
        document.getElementById('analyticsAvgSale').textContent = `₱${this.formatNumber(avgSale)}`;

        // Calculate best sellers
        const itemSales = {};
        salesHistory.forEach(sale => {
            if (!itemSales[sale.itemName]) {
                itemSales[sale.itemName] = {
                    name: sale.itemName,
                    quantity: 0,
                    revenue: 0
                };
            }
            itemSales[sale.itemName].quantity += parseInt(sale.quantity);
            itemSales[sale.itemName].revenue += parseFloat(sale.sellPrice || sale.price) * parseInt(sale.quantity);
        });

        const bestSellers = Object.values(itemSales)
            .sort((a, b) => b.revenue - a.revenue)
            .slice(0, 5);

        const bestSellersList = document.getElementById('bestSellersList');
        if (bestSellers.length === 0) {
            bestSellersList.innerHTML = '<p class="empty-message">No sales data available for this period</p>';
        } else {
            const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
            bestSellersList.innerHTML = bestSellers.map((item, index) => `
                <div class="best-seller-item">
                    <div class="best-seller-rank">${medals[index]}</div>
                    <div class="best-seller-name">${item.name}</div>
                    <div class="best-seller-qty">${item.quantity} sold</div>
                    <div class="best-seller-revenue">₱${this.formatNumber(item.revenue)}</div>
                </div>
            `).join('');
        }
    }

    // Render low stock alerts
    renderLowStockAlerts() {
        // This function is no longer needed as we use the global banner
        // Keep it for compatibility but do nothing
        this.updateGlobalLowStockBanner();
    }

    // Render labor services
    renderLaborServices() {
        // Get all labor services from history (category = 'Service')
        const laborServices = this.history.filter(entry => 
            entry.action === 'SALE' && entry.category === 'Service'
        );

        // Calculate totals
        const totalRevenue = laborServices.reduce((sum, service) => {
            return sum + (parseFloat(service.sellPrice || service.price) * parseInt(service.quantity));
        }, 0);

        const totalCount = laborServices.reduce((sum, service) => {
            return sum + parseInt(service.quantity);
        }, 0);

        // Update stats
        document.getElementById('totalLaborRevenue').textContent = `₱${this.formatNumber(totalRevenue)}`;
        document.getElementById('totalLaborCount').textContent = totalCount.toLocaleString();

        // Group services by name and calculate totals
        const serviceGroups = {};
        laborServices.forEach(service => {
            if (!serviceGroups[service.itemName]) {
                serviceGroups[service.itemName] = {
                    name: service.itemName,
                    count: 0,
                    revenue: 0
                };
            }
            serviceGroups[service.itemName].count += parseInt(service.quantity);
            serviceGroups[service.itemName].revenue += parseFloat(service.sellPrice || service.price) * parseInt(service.quantity);
        });

        const servicesList = document.getElementById('laborServicesList');
        const sortedServices = Object.values(serviceGroups).sort((a, b) => b.revenue - a.revenue);

        if (sortedServices.length === 0) {
            servicesList.innerHTML = '<p class="empty-message">No labor services recorded yet.</p>';
        } else {
            servicesList.innerHTML = sortedServices.map(service => `
                <div class="overview-item">
                    <div class="overview-item-name">🔧 ${service.name}</div>
                    <div class="overview-item-qty">Performed: ${service.count}x</div>
                    <div class="overview-item-total">Revenue: ₱${this.formatNumber(service.revenue)}</div>
                </div>
            `).join('');
        }
    }

    // Render recent activity
    renderRecentActivity() {
        const recentActivity = document.getElementById('recentActivity');
        const recentHistory = this.history.slice(0, 5);

        if (recentHistory.length === 0) {
            recentActivity.innerHTML = '<p class="empty-message">No recent activity.</p>';
            return;
        }

        recentActivity.innerHTML = recentHistory.map(entry => {
            const actionClass = entry.action.toLowerCase() + '-activity';
            const actionText = entry.action === 'ADD' ? 'Added' :
                              entry.action === 'DELETE' ? 'Deleted' :
                              entry.action === 'EDIT' ? 'Edited' :
                              entry.action === 'SALE' ? 'Sold' : 'Cleared';
            
            // Use sellPrice for SALE actions, otherwise use price
            const priceToUse = entry.action === 'SALE' ? (entry.sellPrice || entry.price || 0) : (entry.price || 0);
            const amount = entry.quantity * priceToUse;
            const timeAgo = this.getTimeAgo(entry.timestamp);
            
            return `
                <div class="activity-item ${actionClass}">
                    <div class="activity-info">
                        <div class="activity-action">${actionText}: ${entry.itemName}</div>
                        <div class="activity-time">${timeAgo}</div>
                    </div>
                    <div class="activity-amount">${entry.action === 'DELETE' ? '-' : '+'}₱${this.formatNumber(amount)}</div>
                </div>
            `;
        }).join('');
    }

    // Get time ago string
    getTimeAgo(timestamp) {
        const now = new Date();
        const past = new Date(timestamp);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    }

    // Render history list
    renderHistory() {
        const historyList = document.getElementById('historyList');

        if (this.history.length === 0) {
            historyList.innerHTML = '<p class="empty-message">No history yet.</p>';
            return;
        }

        historyList.innerHTML = this.history.map(entry => {
            const actionClass = entry.action.toLowerCase().replace(/ /g, '-') + '-action';
            const actionColor = entry.action === 'ADD' ? 'action-add' : 
                               entry.action === 'DELETE' ? 'action-delete' : 
                               entry.action === 'EDIT' ? 'action-edit' :
                               entry.action === 'SALE' ? 'action-sale' :
                               entry.action === 'ADD STOCK' ? 'action-add-stock' :
                               entry.action === 'ADD CATEGORY' ? 'action-add-category' :
                               entry.action === 'DELETE CATEGORY' ? 'action-delete-category' :
                               'action-clear';

            const actionIcon = entry.action === 'ADD' ? '➕ ADDED' : 
                              entry.action === 'DELETE' ? '🗑️ DELETED' : 
                              entry.action === 'EDIT' ? '✏️ EDITED' :
                              entry.action === 'SALE' ? '💰 SOLD' : 
                              entry.action === 'ADD STOCK' ? '📦 ADDED STOCK' :
                              entry.action === 'ADD CATEGORY' ? '📂 ADDED CATEGORY' :
                              entry.action === 'DELETE CATEGORY' ? '📂 DELETED CATEGORY' :
                              '🧹 CLEARED';

            const priceInfo = entry.price !== undefined ? 
                `Cost: $${entry.price.toFixed(2)}${entry.sellPrice ? ` | Sell: $${entry.sellPrice.toFixed(2)}` : ''}` : '';

            return `
                <div class="history-item ${actionClass}">
                    <div class="history-action ${actionColor}">
                        ${actionIcon}: ${entry.itemName}
                    </div>
                    <div>Quantity: ${entry.quantity}${priceInfo ? ` | ${priceInfo}` : ''}${entry.category ? ` | Category: ${entry.category}` : ''}</div>
                    <div class="history-timestamp">⏰ ${this.formatTimestamp(entry.timestamp)}</div>
                </div>
            `;
        }).join('');
    }

    // POS SYSTEM METHODS
    // Render POS products
    renderPOS() {
        this.renderPOSProducts(this.inventory);
        this.updateCategoryFilters();
    }

    // Filter POS products
    filterPOSProducts(searchTerm = '', category = '') {
        const filtered = this.inventory.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                 (item.barcode && item.barcode.includes(searchTerm));
            const matchesCategory = !category || item.category === category;
            return matchesSearch && matchesCategory;
        });

        this.renderPOSProducts(filtered);
    }

    // Render POS products
    renderPOSProducts(items) {
        const productList = document.getElementById('posProductList');

        if (items.length === 0) {
            productList.innerHTML = '<p class="empty-message">No products available. Add items from the Items page first.</p>';
            return;
        }

        productList.innerHTML = items.map(item => {
            const quantity = parseInt(item.quantity) || 0;
            const outOfStock = quantity === 0;
            const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
            
            const imageDisplay = item.image 
                ? `<img src="${item.image}" class="pos-product-image" alt="${item.name}">` 
                : `<div class="pos-product-image-placeholder">🚴</div>`;
            
            return `
                <div class="pos-product-card ${outOfStock ? 'out-of-stock' : ''}" 
                     onclick="${outOfStock ? '' : `inventorySystem.addToCart('${item.id}')`}">
                    ${imageDisplay}
                    <div class="pos-product-name">${item.name}</div>
                    <div class="pos-product-price">₱${this.formatNumber(sellPrice)}</div>
                    <div class="pos-product-stock">${outOfStock ? 'Out of Stock' : `Stock: ${quantity.toLocaleString()}`}</div>
                </div>
            `;
        }).join('');
    }

    // Add item to cart
    addToCart(itemId) {
        const item = this.inventory.find(i => i.id === itemId);
        if (!item || item.quantity === 0) return;

        const cartItem = this.cart.find(c => c.id === itemId);
        
        if (cartItem) {
            if (cartItem.quantity < item.quantity) {
                cartItem.quantity++;
            } else {
                alert(`Cannot add more. Only ${item.quantity} in stock.`);
                return;
            }
        } else {
            this.cart.push({
                id: item.id,
                name: item.name,
                price: item.sellPrice || item.price,
                costPrice: item.price,
                sellPrice: item.sellPrice || item.price,
                quantity: 1,
                maxQuantity: item.quantity
            });
        }

        this.renderCart();
    }

    // Remove from cart
    removeFromCart(itemId) {
        this.cart = this.cart.filter(item => item.id !== itemId);
        this.renderCart();
    }

    // Update cart quantity
    updateCartQuantity(itemId, change) {
        const cartItem = this.cart.find(c => c.id === itemId);
        if (!cartItem) return;

        const newQuantity = cartItem.quantity + change;
        
        if (newQuantity <= 0) {
            this.removeFromCart(itemId);
        } else if (newQuantity <= cartItem.maxQuantity) {
            cartItem.quantity = newQuantity;
            this.renderCart();
        } else {
            alert(`Cannot add more. Only ${cartItem.maxQuantity} in stock.`);
        }
    }

    // Render cart
    renderCart() {
        const cartItems = document.getElementById('cartItems');
        
        if (this.cart.length === 0) {
            cartItems.innerHTML = '<p class="empty-message">Cart is empty</p>';
            document.getElementById('cartSubtotal').textContent = '$0.00';
            document.getElementById('cartTax').textContent = '$0.00';
            document.getElementById('cartTotal').textContent = '$0.00';
            document.getElementById('checkoutBtn').disabled = true;
            return;
        }

        cartItems.innerHTML = this.cart.map(item => {
            const displayPrice = item.sellPrice || item.price;
            const itemTotal = displayPrice * item.quantity;
            const itemLabel = item.isLabor ? `🔧 ${item.name}` : item.name;
            return `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${itemLabel}</div>
                        <div class="cart-item-price">₱${displayPrice.toFixed(2)} each</div>
                    </div>
                    <div class="cart-item-controls">
                        <button class="qty-btn" onclick="inventorySystem.updateCartQuantity('${item.id}', -1)">-</button>
                        <span class="cart-item-qty">${item.quantity}</span>
                        <button class="qty-btn" onclick="inventorySystem.updateCartQuantity('${item.id}', 1)">+</button>
                        <span class="cart-item-total">₱${this.formatNumber(itemTotal)}</span>
                        <button class="remove-item-btn" onclick="inventorySystem.removeFromCart('${item.id}')">✖</button>
                    </div>
                </div>
            `;
        }).join('');

        // Calculate totals
        const subtotal = this.cart.reduce((sum, item) => {
            const displayPrice = item.sellPrice || item.price;
            return sum + (displayPrice * item.quantity);
        }, 0);
        const tax = 0; // You can add tax calculation here
        const total = subtotal + tax;

        document.getElementById('cartSubtotal').textContent = `₱${this.formatNumber(subtotal)}`;
        document.getElementById('cartTax').textContent = `₱${this.formatNumber(tax)}`;
        document.getElementById('cartTotal').textContent = `₱${this.formatNumber(total)}`;
        document.getElementById('checkoutBtn').disabled = false;
    }

    // Clear cart
    clearCart() {
        if (this.cart.length === 0) return;
        
        this.showModal('🗑️', 'Clear Cart?', 'Are you sure you want to clear all items from the cart?', [
            {
                text: 'Cancel',
                className: 'modal-btn-secondary',
                onClick: () => {}
            },
            {
                text: 'Clear Cart',
                className: 'modal-btn-danger',
                onClick: () => {
                    this.cart = [];
                    this.renderCart();
                    this.saveToStorage('cart', this.cart);
                }
            }
        ]);
    }

    // Checkout
    checkout() {
        if (this.cart.length === 0) return;

        const total = this.cart.reduce((sum, item) => {
            const sellPrice = item.sellPrice || item.price;
            return sum + (sellPrice * item.quantity);
        }, 0);
        const itemCount = this.cart.reduce((sum, item) => sum + item.quantity, 0);

        this.showModal('💳', 'Complete Sale?', `Total: ₱${total.toFixed(2)} (${itemCount} items)`, [
            {
                text: 'Cancel',
                className: 'modal-btn-secondary',
                onClick: () => {}
            },
            {
                text: 'Complete Sale',
                className: 'modal-btn-success',
                onClick: () => {
                    // Update inventory (skip labor items)
                    this.cart.forEach(cartItem => {
                        if (!cartItem.isLabor) {
                            const inventoryItem = this.inventory.find(i => i.id === cartItem.id);
                            if (inventoryItem) {
                                inventoryItem.quantity -= cartItem.quantity;
                            }
                        }
                    });

                    // Record sale
                    const sale = {
                        id: this.generateId(),
                        items: [...this.cart],
                        total: total,
                        timestamp: new Date().toISOString()
                    };
                    this.sales.push(sale);

                    // Add to history
                    this.cart.forEach(cartItem => {
                        if (cartItem.isLabor) {
                            // Labor: no cost price, all revenue is profit
                            const laborPrice = cartItem.sellPrice || cartItem.price;
                            this.addHistory('SALE', cartItem.name, cartItem.quantity, 0, laborPrice, 'Service');
                        } else {
                            // Regular item: record cost and sell price
                            const costPrice = cartItem.costPrice || cartItem.price;
                            const sellPrice = cartItem.sellPrice || cartItem.price;
                            this.addHistory('SALE', cartItem.name, cartItem.quantity, costPrice, sellPrice, 'Sale');
                        }
                    });

                    // Save and reset
                    this.saveToStorage('inventory', this.inventory);
                    this.saveToStorage('sales', this.sales);
                    this.cart = [];

                    this.renderCart();
                    this.renderPOS();
                    this.renderInventory();
                    this.renderViewInventory();
                    this.renderHome();
                    this.render();

                    setTimeout(() => {
                        this.showModal('✅', 'Sale Completed!', `Total: ₱${total.toFixed(2)}. Thank you for your purchase!`);
                        // Update low stock banner after sale
                        setTimeout(() => this.updateGlobalLowStockBanner(), 1500);
                    }, 300);
                }
            }
        ]);
    }

    // Global Search Functionality
    handleGlobalSearch(searchTerm) {
        const resultsContainer = document.getElementById('globalSearchResults');
        
        if (!searchTerm.trim()) {
            resultsContainer.style.display = 'none';
            return;
        }

        // Search through inventory
        const results = this.inventory.filter(item => {
            const term = searchTerm.toLowerCase();
            return item.name.toLowerCase().includes(term) ||
                   (item.barcode && item.barcode.toLowerCase().includes(term)) ||
                   (item.category && item.category.toLowerCase().includes(term));
        }).slice(0, 8); // Limit to 8 results

        if (results.length === 0) {
            resultsContainer.innerHTML = '<div class="global-search-empty">No items found matching your search.</div>';
            resultsContainer.style.display = 'block';
            return;
        }

        resultsContainer.innerHTML = results.map(item => {
            const quantity = parseInt(item.quantity) || 0;
            const sellPrice = parseFloat(item.sellPrice || item.price) || 0;
            
            let stockClass = 'in-stock';
            let stockText = `${quantity} in stock`;
            if (quantity === 0) {
                stockClass = 'out-of-stock';
                stockText = 'Out of stock';
            } else if (quantity <= 5) {
                stockClass = 'low-stock';
                stockText = `${quantity} in stock`;
            }
            
            const imageDisplay = item.image 
                ? `<img src="${item.image}" class="global-search-result-image" alt="${item.name}">` 
                : `<div class="global-search-result-image-placeholder">🚴</div>`;
            
            return `
                <div class="global-search-result-item" onclick="inventorySystem.viewItemDetails('${item.id}')">
                    ${imageDisplay}
                    <div class="global-search-result-info">
                        <div class="global-search-result-name">${item.name}</div>
                        <div class="global-search-result-details">
                            ${item.category || 'Uncategorized'} • ₱${this.formatNumber(sellPrice)}
                            ${item.barcode ? ` • ${item.barcode}` : ''}
                        </div>
                    </div>
                    <div class="global-search-result-stock ${stockClass}">${stockText}</div>
                </div>
            `;
        }).join('');
        
        resultsContainer.style.display = 'block';
    }

    // View item details from search
    viewItemDetails(itemId) {
        // Close search results
        document.getElementById('globalSearchResults').style.display = 'none';
        document.getElementById('globalSearch').value = '';
        document.getElementById('globalSearchClear').style.display = 'none';
        
        // Navigate to view inventory page and scroll to item
        this.navigateToPage('view-inventory');
        
        // Highlight the item
        setTimeout(() => {
            const itemCard = document.querySelector(`[data-item-id="${itemId}"]`);
            if (itemCard) {
                itemCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                itemCard.style.animation = 'pulse 1s ease 3';
            }
        }, 300);
    }

    // Custom Category Management
    openCustomCategoryModal() {
        document.getElementById('customCategoryModal').style.display = 'flex';
        document.getElementById('customCategoryName').value = '';
        document.getElementById('customCategoryName').focus();
        this.renderCustomCategories();
    }

    closeCustomCategoryModal() {
        document.getElementById('customCategoryModal').style.display = 'none';
    }

    renderCustomCategories() {
        const list = document.getElementById('customCategoriesList');
        
        if (this.customCategories.length === 0) {
            list.innerHTML = '<p style="color: #999; font-size: 0.85rem; font-style: italic;">No custom categories yet.</p>';
            return;
        }

        list.innerHTML = this.customCategories.map(cat => `
            <div class="custom-category-item">
                <span class="custom-category-name">${cat}</span>
                <button class="custom-category-delete" onclick="inventorySystem.deleteCustomCategory('${cat}')">🗑️ Delete</button>
            </div>
        `).join('');
    }

    addCustomCategory() {
        const input = document.getElementById('customCategoryName');
        const categoryName = input.value.trim();

        if (!categoryName) {
            alert('Please enter a category name!');
            input.focus();
            return;
        }

        // Check if category already exists (case insensitive)
        const existsInCustom = this.customCategories.some(cat => cat.toLowerCase() === categoryName.toLowerCase());
        
        // Check if it matches a default category
        const defaultCategories = [
            'Complete Bikes', 'Frames', 'Wheels', 'Brakes', 'Drivetrain', 'Handlebars', 
            'Pedals', 'Seats', 'Tires', 'Accessories', 'Sealed Bearing', 'Tube', 
            'Bottom Bracket', 'Headset', 'Shades', 'Socks', 'Cleats Attachment', 
            'Spacer', 'Freehub', 'Hub', 'Rotor', 'Air Fork', 'Rigid Fork', 'Rim', 
            'Spokes', 'Brake Pad', 'Sealant', 'Other'
        ];
        const existsInDefaults = defaultCategories.some(cat => cat.toLowerCase() === categoryName.toLowerCase());

        if (existsInCustom || existsInDefaults) {
            this.showModal('⚠️', 'Category Exists', `The category "${categoryName}" already exists!`);
            input.focus();
            return;
        }

        // Add category
        this.customCategories.push(categoryName);
        this.saveToStorage('customCategories', this.customCategories);
        
        // Add to history
        this.addHistory('ADD CATEGORY', categoryName, 0, 0, 0, 'Category');
        
        // Update dropdown
        this.loadCategoriesIntoDropdown();
        
        // Clear input and update display
        input.value = '';
        this.renderCustomCategories();
        
        // Close custom category modal first
        this.closeCustomCategoryModal();
        
        // Show success modal with delay
        setTimeout(() => {
            this.showModal('✅', 'Category Added', `"${categoryName}" has been added to your categories.`);
        }, 200);
    }

    deleteCustomCategory(categoryName) {
        const confirmDelete = confirm(`Are you sure you want to delete the category "${categoryName}"?\n\nNote: Items using this category will not be deleted, but the category will no longer appear in the dropdown.`);
        
        if (!confirmDelete) return;

        this.customCategories = this.customCategories.filter(cat => cat !== categoryName);
        this.saveToStorage('customCategories', this.customCategories);
        
        // Add to history
        this.addHistory('DELETE CATEGORY', categoryName, 0, 0, 0, 'Category');
        
        // Update dropdown
        this.loadCategoriesIntoDropdown();
        
        // Update display
        this.renderCustomCategories();
        
        setTimeout(() => {
            this.showModal('🗑️', 'Category Deleted', `"${categoryName}" has been removed from your categories.`);
        }, 300);
    }

    loadCategoriesIntoDropdown() {
        const categorySelect = document.getElementById('itemCategory');
        
        // Default categories
        const defaultCategories = [
            'Complete Bikes', 'Frames', 'Wheels', 'Brakes', 'Drivetrain', 'Handlebars', 
            'Pedals', 'Seats', 'Tires', 'Accessories', 'Sealed Bearing', 'Tube', 
            'Bottom Bracket', 'Headset', 'Shades', 'Socks', 'Cleats Attachment', 
            'Spacer', 'Freehub', 'Hub', 'Rotor', 'Air Fork', 'Rigid Fork', 'Rim', 
            'Spokes', 'Brake Pad', 'Sealant', 'Other'
        ];

        // Combine default and custom categories, then sort alphabetically
        const allCategories = [...defaultCategories, ...this.customCategories].sort();

        // Build options HTML
        let optionsHTML = '<option value="">Select Category</option>';
        
        allCategories.forEach(cat => {
            optionsHTML += `<option value="${cat}">${cat}</option>`;
        });

        categorySelect.innerHTML = optionsHTML;
    }

    // Render everything
    render() {
        console.log('Rendering all views...');
        this.renderInventory();
        this.renderHistory();
        this.renderOverview();
        this.renderPOS();
        this.updateCategoryFilters();
    }
}

// Initialize the system when page loads
let inventorySystem;
document.addEventListener('DOMContentLoaded', () => {
    inventorySystem = new InventorySystem();
    console.log('🚴 Bicycle Parts & Services System initialized!');
    console.log('📦 Total items in inventory:', inventorySystem.inventory.length);
    console.log('📜 Total history entries:', inventorySystem.history.length);

    // Keyboard help button
    const keyboardHelpBtn = document.getElementById('keyboardHelpBtn');
    const keyboardHelp = document.getElementById('keyboardHelp');
    
    keyboardHelpBtn.addEventListener('click', () => {
        keyboardHelp.style.display = 'flex';
    });

    keyboardHelp.addEventListener('click', (e) => {
        if (e.target === keyboardHelp) {
            keyboardHelp.style.display = 'none';
        }
    });

    // ? key to open keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === '?' && !e.target.matches('input, textarea')) {
            e.preventDefault();
            keyboardHelp.style.display = 'flex';
        }
        
        // Close modals with ESC
        if (e.key === 'Escape') {
            const laborModal = document.getElementById('laborModal');
            if (laborModal && laborModal.style.display === 'flex') {
                inventorySystem.closeLaborModal();
            }
            const categoryModal = document.getElementById('customCategoryModal');
            if (categoryModal && categoryModal.style.display === 'flex') {
                inventorySystem.closeCustomCategoryModal();
            }
        }
        
        // Enter to add category
        const activeCategoryModal = document.getElementById('customCategoryModal');
        if (activeCategoryModal && activeCategoryModal.style.display === 'flex' && e.key === 'Enter') {
            const categoryInput = document.getElementById('customCategoryName');
            if (document.activeElement === categoryInput) {
                e.preventDefault();
                inventorySystem.addCustomCategory();
            }
        }
    });
});
