/**
 * Valmo Courier Franchise - Admin Dashboard Engine
 */

document.addEventListener('DOMContentLoaded', async () => {
    
    // ==========================================
    // 1. SESSION ACCESS CONTROL & SECURITY
    // ==========================================
    // ==========================================
    // 1. SESSION ACCESS CONTROL & SECURITY
    // ==========================================
    let currentUserEmail = '';

    const checkAuthentication = async () => {
        if (supabaseClient) {
            try {
                const { data: { session }, error } = await supabaseClient.auth.getSession();
                if (error) throw error;

                if (session) {
                    currentUserEmail = session.user.email;
                    document.getElementById('adminUserEmail').textContent = currentUserEmail;
                    document.getElementById('settingsCurrentEmail').textContent = currentUserEmail;
                    document.getElementById('settingsAuthMethod').textContent = 'Supabase Authenticated';
                    document.body.style.display = 'block'; // Show panel
                } else {
                    // Unauthenticated: redirect to login
                    window.location.href = 'login.html';
                }
            } catch (err) {
                console.error("Auth session check failed:", err);
                window.location.href = 'login.html';
            }
        } else {
            console.error("Supabase client is not initialized.");
            window.location.href = 'login.html';
        }
    };

    await checkAuthentication();

    // ==========================================
    // 2. STATE VARIABLES
    // ==========================================
    let leadsData = [];          // Holds fetched leads
    let filteredLeads = [];      // Holds leads after client-side filtering
    let selectedLeadIds = [];    // Checked rows
    
    // Pagination & Sorting state
    let currentPage = 1;
    let rowsPerPage = 25;
    let totalLeadsCount = 0;
    let sortColumn = 'created_at';
    let sortAscending = false;

    // Filters state
    let searchVal = '';
    let filterStatus = 'All';
    let filterInvestment = 'All';
    let filterDateRange = 'All';
    let filterState = '';
    let filterCity = '';

    // Chart.js references
    let trendChart = null;
    let stateChart = null;
    let cityChart = null;
    let budgetChart = null;
    let statusChart = null;
    let miniDistributionChart = null;

    // ==========================================
    // 3. UI ELEMENT REFERENCES
    // ==========================================
    const sidebarItems = document.querySelectorAll('.menu-item');
    const panels = document.querySelectorAll('.dashboard-panel');
    const logoutBtn = document.getElementById('logoutBtn');
    const pageTitle = document.getElementById('page-title');
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const autoRefreshToggle = document.getElementById('autoRefreshToggle');
    const manualRefreshBtn = document.getElementById('manualRefreshBtn');
    const refreshIcon = document.querySelector('.refresh-icon');

    // Modals
    const viewLeadModal = document.getElementById('viewLeadModal');
    const editLeadModal = document.getElementById('editLeadModal');
    const deleteConfirmModal = document.getElementById('deleteConfirmModal');
    const closeViewModalBtn = document.getElementById('closeViewModalBtn');
    const viewModalCloseBtn = document.getElementById('viewModalCloseBtn');
    const closeEditModalBtn = document.getElementById('closeEditModalBtn');
    const editModalCancelBtn = document.getElementById('editModalCancelBtn');
    const deleteCancelBtn = document.getElementById('deleteCancelBtn');
    const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');
    
    // Form and input elements
    const editLeadForm = document.getElementById('editLeadForm');
    const changeEmailForm = document.getElementById('changeEmailForm');
    const changePasswordForm = document.getElementById('changePasswordForm');

    // Leads list UI elements
    const leadsTableBody = document.getElementById('leadsTableBody');
    const selectAllCheckbox = document.getElementById('selectAllCheckbox');
    const bulkActionsBar = document.getElementById('bulkActionsBar');
    const selectedLeadsCount = document.getElementById('selectedLeadsCount');
    const bulkStatusSelect = document.getElementById('bulkStatusSelect');
    const bulkExportBtn = document.getElementById('bulkExportBtn');
    const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
    
    // Filters UI elements
    const toggleFiltersBtn = document.getElementById('toggleFiltersBtn');
    const filtersDrawer = document.getElementById('filtersDrawer');
    const clearFiltersBtn = document.getElementById('clearFiltersBtn');
    const activeFilterCount = document.getElementById('activeFilterCount');
    
    const rowsLimitSelect = document.getElementById('rowsLimitSelect');
    const paginationBtnContainer = document.getElementById('paginationBtnContainer');
    const paginationTotals = document.getElementById('paginationTotals');

    // ==========================================
    // 4. NAVIGATION PANELS CONTROL
    // ==========================================
    sidebarItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active states
            sidebarItems.forEach(i => i.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            
            // Add active state to clicked
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            const targetPanel = document.getElementById(targetId);
            if (targetPanel) {
                targetPanel.classList.add('active');
                
                // Update title
                const titleText = item.textContent.trim();
                pageTitle.textContent = titleText;
            }

            // Close mobile sidebar menu if open
            const sidebarElement = document.getElementById('sidebar');
            if (sidebarElement && sidebarElement.classList.contains('open')) {
                sidebarElement.classList.remove('open');
            }
        });
    });

    // Mobile sidebar toggler
    const mobileSidebarToggle = document.getElementById('mobile-sidebar-toggle');
    if (mobileSidebarToggle) {
        mobileSidebarToggle.addEventListener('click', () => {
            const sidebarElement = document.getElementById('sidebar');
            sidebarElement.classList.toggle('open');
        });
    }

    // View all leads button from dashboard
    document.querySelectorAll('.view-all-leads-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const leadsMenuItem = document.querySelector('[data-target="panel-leads"]');
            if (leadsMenuItem) leadsMenuItem.click();
        });
    });

    // ==========================================
    // 5. TOAST NOTIFICATION UTILITY
    // ==========================================
    const showToast = (message, type = 'success') => {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = '✓';
        if (type === 'error') icon = '×';
        if (type === 'info') icon = 'i';

        toast.innerHTML = `
            <div class="modal-icon ${type === 'success' ? 'success-icon' : type === 'error' ? 'error-icon' : 'info-icon'}" style="width:24px; height:24px; font-size: 0.85rem; margin:0;">${icon}</div>
            <span class="toast-text">${message}</span>
        `;
        
        container.appendChild(toast);

        // Auto remove toast after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'toastSlideIn 0.3s ease-in reverse';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    };

    // ==========================================
    // 6. LEADS DATABASE OPERATIONS (FETCH/CRUD)
    // ==========================================
    const fetchLeads = async () => {
        // Show loading state in Table Skeletons
        leadsTableBody.innerHTML = `
            <tr class="skeleton-row"><td colspan="12"><div class="skeleton-line"></div></td></tr>
            <tr class="skeleton-row"><td colspan="12"><div class="skeleton-line"></div></td></tr>
            <tr class="skeleton-row"><td colspan="12"><div class="skeleton-line"></div></td></tr>
        `;

        // SUPABASE DATA FETCH
        if (supabaseClient) {
            try {
                // We fetch all records to calculate client-side stats/charts.
                const { data, error } = await supabaseClient
                    .from('franchise_leads')
                    .select('*')
                    .order(sortColumn, { ascending: sortAscending });

                if (error) throw error;
                leadsData = data || [];
                processLeadsData();
            } catch (err) {
                console.error("Database fetch error:", err);
                showToast("Failed to fetch leads from Supabase.", "error");
                leadsTableBody.innerHTML = `
                    <tr class="empty-state-row"><td colspan="12">
                        <div class="empty-state-wrapper">
                            <h5>Database Error</h5>
                            <p>${err.message || 'Check your console for details.'}</p>
                        </div>
                    </td></tr>
                `;
            }
        } else {
            leadsTableBody.innerHTML = `
                <tr class="empty-state-row"><td colspan="12">
                    <div class="empty-state-wrapper">
                        <h5>Configuration Error</h5>
                        <p>Supabase client not initialized. Please verify credentials in supabase.js.</p>
                    </div>
                </td></tr>
            `;
        }
    };

    const processLeadsData = () => {
        applyFilters();
        updateStats();
        updateCharts();
        renderTable();
        renderRecentLeads();
    };

    // ==========================================
    // 7. FILTERING & SEARCHING
    // ==========================================
    const applyFilters = () => {
        filteredLeads = leadsData.filter(lead => {
            // Search text
            const textMatch = !searchVal || 
                lead.full_name.toLowerCase().includes(searchVal) ||
                lead.phone.toLowerCase().includes(searchVal) ||
                lead.email.toLowerCase().includes(searchVal) ||
                lead.city.toLowerCase().includes(searchVal) ||
                lead.state.toLowerCase().includes(searchVal);

            // Status filter
            const statusMatch = filterStatus === 'All' || lead.status === filterStatus;

            // Budget filter
            const budgetMatch = filterInvestment === 'All' || lead.investment_budget === filterInvestment;

            // State filter
            const stateMatch = !filterState || lead.state.toLowerCase().includes(filterState.toLowerCase());

            // City filter
            const cityMatch = !filterCity || lead.city.toLowerCase().includes(filterCity.toLowerCase());

            // Date filter
            let dateMatch = true;
            if (filterDateRange !== 'All') {
                const leadDate = new Date(lead.created_at);
                const today = new Date();
                today.setHours(0,0,0,0);
                
                if (filterDateRange === 'Today') {
                    dateMatch = leadDate >= today;
                } else if (filterDateRange === 'Yesterday') {
                    const yesterday = new Date(today);
                    yesterday.setDate(yesterday.getDate() - 1);
                    dateMatch = leadDate >= yesterday && leadDate < today;
                } else if (filterDateRange === 'Last7Days') {
                    const sevenDaysAgo = new Date(today);
                    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
                    dateMatch = leadDate >= sevenDaysAgo;
                } else if (filterDateRange === 'Last30Days') {
                    const thirtyDaysAgo = new Date(today);
                    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                    dateMatch = leadDate >= thirtyDaysAgo;
                } else if (filterDateRange === 'Custom') {
                    const startVal = document.getElementById('filterDateStart').value;
                    const endVal = document.getElementById('filterDateEnd').value;
                    if (startVal) {
                        const startDate = new Date(startVal);
                        startDate.setHours(0,0,0,0);
                        dateMatch = dateMatch && leadDate >= startDate;
                    }
                    if (endVal) {
                        const endDate = new Date(endVal);
                        endDate.setHours(23,59,59,999);
                        dateMatch = dateMatch && leadDate <= endDate;
                    }
                }
            }

            return textMatch && statusMatch && budgetMatch && stateMatch && cityMatch && dateMatch;
        });

        // Reset check boxes
        selectedLeadIds = [];
        if (selectAllCheckbox) selectAllCheckbox.checked = false;
        if (bulkActionsBar) bulkActionsBar.style.display = 'none';

        // Calculate active filter badge counts
        let filterCount = 0;
        if (filterStatus !== 'All') filterCount++;
        if (filterInvestment !== 'All') filterCount++;
        if (filterDateRange !== 'All') filterCount++;
        if (filterState) filterCount++;
        if (filterCity) filterCount++;

        if (filterCount > 0) {
            activeFilterCount.textContent = filterCount;
            activeFilterCount.style.display = 'inline-block';
            clearFiltersBtn.style.display = 'inline-block';
        } else {
            activeFilterCount.style.display = 'none';
            clearFiltersBtn.style.display = 'none';
        }

        totalLeadsCount = filteredLeads.length;
        currentPage = 1; // reset page on filter change
    };

    // Clear filters button
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', () => {
            document.getElementById('filterStatus').value = 'All';
            document.getElementById('filterInvestment').value = 'All';
            document.getElementById('filterDateRange').value = 'All';
            document.getElementById('filterState').value = '';
            document.getElementById('filterCity').value = '';
            document.getElementById('leadsSearchInput').value = '';
            document.querySelectorAll('.custom-date-inputs').forEach(el => el.style.display = 'none');
            
            searchVal = '';
            filterStatus = 'All';
            filterInvestment = 'All';
            filterDateRange = 'All';
            filterState = '';
            filterCity = '';

            processLeadsData();
            showToast("Filters cleared.", "info");
        });
    }

    // Toggle filter drawer shelf
    if (toggleFiltersBtn) {
        toggleFiltersBtn.addEventListener('click', () => {
            filtersDrawer.classList.toggle('open');
        });
    }

    // Bind filters changes
    document.getElementById('leadsSearchInput').addEventListener('input', (e) => {
        searchVal = e.target.value.toLowerCase().trim();
        processLeadsData();
    });

    document.getElementById('filterStatus').addEventListener('change', (e) => {
        filterStatus = e.target.value;
        processLeadsData();
    });

    document.getElementById('filterInvestment').addEventListener('change', (e) => {
        filterInvestment = e.target.value;
        processLeadsData();
    });

    document.getElementById('filterState').addEventListener('input', (e) => {
        filterState = e.target.value;
        processLeadsData();
    });

    document.getElementById('filterCity').addEventListener('input', (e) => {
        filterCity = e.target.value;
        processLeadsData();
    });

    const dateRangeSelect = document.getElementById('filterDateRange');
    if (dateRangeSelect) {
        dateRangeSelect.addEventListener('change', (e) => {
            filterDateRange = e.target.value;
            const customDateInputs = document.querySelectorAll('.custom-date-inputs');
            if (filterDateRange === 'Custom') {
                customDateInputs.forEach(el => el.style.display = 'block');
            } else {
                customDateInputs.forEach(el => el.style.display = 'none');
            }
            processLeadsData();
        });
    }

    document.getElementById('filterDateStart').addEventListener('change', processLeadsData);
    document.getElementById('filterDateEnd').addEventListener('change', processLeadsData);

    // ==========================================
    // 8. RENDER LEADS TABLE DATA
    // ==========================================
    const renderTable = () => {
        // Pagination slicing
        const start = (currentPage - 1) * rowsPerPage;
        const end = Math.min(start + rowsPerPage, totalLeadsCount);
        const paginatedLeads = filteredLeads.slice(start, end);

        // Update totals text
        paginationTotals.textContent = totalLeadsCount > 0 
            ? `Showing ${start + 1}-${end} of ${totalLeadsCount} leads`
            : 'Showing 0-0 of 0 leads';

        if (paginatedLeads.length === 0) {
            leadsTableBody.innerHTML = `
                <tr class="empty-state-row"><td colspan="12">
                    <div class="empty-state-wrapper">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="40" height="40"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                        <h5>No Enquiries Found</h5>
                        <p>No results match your selected filter criteria.</p>
                    </div>
                </td></tr>
            `;
            paginationBtnContainer.innerHTML = '';
            return;
        }

        leadsTableBody.innerHTML = '';
        paginatedLeads.forEach(lead => {
            const tr = document.createElement('tr');
            
            const leadDate = new Date(lead.created_at).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short', year: 'numeric'
            });

            const isChecked = selectedLeadIds.includes(lead.id) ? 'checked' : '';

            tr.innerHTML = `
                <td><input type="checkbox" class="lead-checkbox" data-id="${lead.id}" ${isChecked} aria-label="Select lead row"></td>
                <td>${leadDate}</td>
                <td style="font-weight:600;">${escapeHtml(lead.full_name)}</td>
                <td>${escapeHtml(lead.phone)}</td>
                <td>${escapeHtml(lead.email)}</td>
                <td>${escapeHtml(lead.state)}</td>
                <td>${escapeHtml(lead.city)}</td>
                <td>${escapeHtml(lead.investment_budget)}</td>
                <td title="${escapeHtml(lead.commercial_space)}">${escapeHtml(lead.commercial_space)}</td>
                <td title="${escapeHtml(lead.business_experience)}">${escapeHtml(lead.business_experience)}</td>
                <td>
                    <select class="status-pill-select status-pill ${lead.status.toLowerCase()}" data-id="${lead.id}">
                        <option value="Pending" ${lead.status === 'Pending' ? 'selected' : ''}>Pending</option>
                        <option value="Contacted" ${lead.status === 'Contacted' ? 'selected' : ''}>Contacted</option>
                        <option value="Approved" ${lead.status === 'Approved' ? 'selected' : ''}>Approved</option>
                        <option value="Rejected" ${lead.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                        <option value="Spam" ${lead.status === 'Spam' ? 'selected' : ''}>Spam</option>
                    </select>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="view-lead-btn" data-id="${lead.id}" title="View Details">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                        </button>
                        <button class="edit-lead-btn" data-id="${lead.id}" title="Edit Information">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                        </button>
                        <button class="delete-btn" data-id="${lead.id}" title="Remove Lead">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    </div>
                </td>
            `;

            leadsTableBody.appendChild(tr);
        });

        // Re-bind inline status change action
        document.querySelectorAll('.status-pill-select').forEach(select => {
            select.addEventListener('change', (e) => {
                const leadId = e.target.getAttribute('data-id');
                const newStatus = e.target.value;
                updateLeadStatus(leadId, newStatus);
            });
        });

        // Re-bind row check action
        document.querySelectorAll('.lead-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const leadId = e.target.getAttribute('data-id');
                if (e.target.checked) {
                    selectedLeadIds.push(leadId);
                } else {
                    selectedLeadIds = selectedLeadIds.filter(id => id !== leadId);
                }
                updateBulkActionsDisplay();
            });
        });

        // Re-bind item buttons
        document.querySelectorAll('.view-lead-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const leadId = btn.getAttribute('data-id');
                showViewModal(leadId);
            });
        });

        document.querySelectorAll('.edit-lead-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const leadId = btn.getAttribute('data-id');
                showEditModal(leadId);
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const leadId = btn.getAttribute('data-id');
                showDeleteModal(leadId);
            });
        });

        renderPaginationControls();
    };

    // Render Mini Recent Leads table on Overview
    const renderRecentLeads = () => {
        const list = document.getElementById('recentLeadsList');
        if (!list) return;

        list.innerHTML = '';
        const recentLeads = [...leadsData]
            .sort((a,b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 5);

        if (recentLeads.length === 0) {
            list.innerHTML = `<tr><td colspan="4" class="text-center">No leads available</td></tr>`;
            return;
        }

        recentLeads.forEach(lead => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="font-weight:500;">${escapeHtml(lead.full_name)}</td>
                <td>${escapeHtml(lead.city)}</td>
                <td>${escapeHtml(lead.investment_budget)}</td>
                <td><span class="status-pill ${lead.status.toLowerCase()}">${lead.status}</span></td>
            `;
            list.appendChild(tr);
        });
    };

    // Escape HTML helper
    const escapeHtml = (text) => {
        if (!text) return '';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    // Sort Click triggers
    document.querySelectorAll('th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const colName = th.getAttribute('data-column');
            if (sortColumn === colName) {
                sortAscending = !sortAscending;
            } else {
                sortColumn = colName;
                sortAscending = true;
            }
            
            // Re-order locally for client rendering
            leadsData.sort((a, b) => {
                let valA = a[sortColumn];
                let valB = b[sortColumn];
                
                if (sortColumn === 'created_at') {
                    return sortAscending 
                        ? new Date(valA) - new Date(valB)
                        : new Date(valB) - new Date(valA);
                }
                
                valA = String(valA).toLowerCase();
                valB = String(valB).toLowerCase();
                
                if (valA < valB) return sortAscending ? -1 : 1;
                if (valA > valB) return sortAscending ? 1 : -1;
                return 0;
            });

            processLeadsData();
        });
    });

    // Bulk actions display controller
    const updateBulkActionsDisplay = () => {
        if (selectedLeadIds.length > 0) {
            selectedLeadsCount.textContent = selectedLeadIds.length;
            bulkActionsBar.style.display = 'flex';
        } else {
            bulkActionsBar.style.display = 'none';
        }
    };

    // Row limits controller
    if (rowsLimitSelect) {
        rowsLimitSelect.addEventListener('change', (e) => {
            rowsPerPage = parseInt(e.target.value, 10);
            currentPage = 1;
            renderTable();
        });
    }

    // Select all checkbox trigger
    if (selectAllCheckbox) {
        selectAllCheckbox.addEventListener('change', (e) => {
            const paginatedChecks = leadsTableBody.querySelectorAll('.lead-checkbox');
            selectedLeadIds = [];
            
            paginatedChecks.forEach(check => {
                check.checked = e.target.checked;
                if (e.target.checked) {
                    selectedLeadIds.push(check.getAttribute('data-id'));
                }
            });
            updateBulkActionsDisplay();
        });
    }

    // ==========================================
    // 9. PAGINATION BUTTON CONTROLLER
    // ==========================================
    const renderPaginationControls = () => {
        const totalPages = Math.ceil(totalLeadsCount / rowsPerPage);
        paginationBtnContainer.innerHTML = '';

        if (totalPages <= 1) return;

        // Prev page button
        const prevBtn = document.createElement('button');
        prevBtn.className = 'page-btn';
        prevBtn.innerHTML = '&laquo;';
        prevBtn.disabled = currentPage === 1;
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                renderTable();
            }
        });
        paginationBtnContainer.appendChild(prevBtn);

        // Page numbering
        for (let i = 1; i <= totalPages; i++) {
            // Display only a small range of page numbers to prevent clutter
            if (totalPages > 6 && Math.abs(currentPage - i) > 2 && i !== 1 && i !== totalPages) {
                if (i === 2 || i === totalPages - 1) {
                    const dot = document.createElement('span');
                    dot.textContent = '...';
                    dot.style.padding = '0 6px';
                    paginationBtnContainer.appendChild(dot);
                }
                continue;
            }

            const pageBtn = document.createElement('button');
            pageBtn.className = `page-btn ${currentPage === i ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => {
                currentPage = i;
                renderTable();
            });
            paginationBtnContainer.appendChild(pageBtn);
        }

        // Next page button
        const nextBtn = document.createElement('button');
        nextBtn.className = 'page-btn';
        nextBtn.innerHTML = '&raquo;';
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.addEventListener('click', () => {
            if (currentPage < totalPages) {
                currentPage++;
                renderTable();
            }
        });
        paginationBtnContainer.appendChild(nextBtn);
    };

    // ==========================================
    // 10. STATISTICS CARD BUILDER
    // ==========================================
    const updateStats = () => {
        const totalLeads = leadsData.length;
        
        const today = new Date();
        today.setHours(0,0,0,0);
        
        const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

        const todayLeadsCount = leadsData.filter(lead => new Date(lead.created_at) >= today).length;
        const monthLeadsCount = leadsData.filter(lead => new Date(lead.created_at) >= thisMonth).length;
        const pendingLeads = leadsData.filter(lead => lead.status === 'Pending').length;
        const approvedLeads = leadsData.filter(lead => lead.status === 'Approved').length;
        const rejectedLeads = leadsData.filter(lead => lead.status === 'Rejected').length;

        const statsDeck = document.getElementById('statsDeck');
        if (!statsDeck) return;

        statsDeck.innerHTML = `
            <div class="card stat-card">
                <h4>Total Leads</h4>
                <div class="stat-value">${totalLeads}</div>
            </div>
            <div class="card stat-card" style="border-top: 4px solid var(--secondary);">
                <h4>Today's Leads</h4>
                <div class="stat-value">${todayLeadsCount}</div>
            </div>
            <div class="card stat-card">
                <h4>This Month</h4>
                <div class="stat-value">${monthLeadsCount}</div>
            </div>
            <div class="card stat-card" style="border-top: 4px solid var(--status-pending-text);">
                <h4>Pending</h4>
                <div class="stat-value">${pendingLeads}</div>
            </div>
            <div class="card stat-card" style="border-top: 4px solid var(--status-approved-text);">
                <h4>Approved</h4>
                <div class="stat-value">${approvedLeads}</div>
            </div>
            <div class="card stat-card" style="border-top: 4px solid var(--status-rejected-text);">
                <h4>Rejected</h4>
                <div class="stat-value">${rejectedLeads}</div>
            </div>
        `;
    };

    // ==========================================
    // 11. ANALYTICS CHARTS GENERATOR (CHART.JS)
    // ==========================================
    const updateCharts = () => {
        if (window.Chart === undefined) return;
        
        // Destruct old charts
        if (trendChart) trendChart.destroy();
        if (stateChart) stateChart.destroy();
        if (cityChart) cityChart.destroy();
        if (budgetChart) budgetChart.destroy();
        if (statusChart) statusChart.destroy();
        if (miniDistributionChart) miniDistributionChart.destroy();

        // 1. Data Prep for Trend (Daily)
        const dateCounts = {};
        leadsData.forEach(lead => {
            const dateStr = new Date(lead.created_at).toLocaleDateString('en-IN', {
                day: '2-digit', month: 'short'
            });
            dateCounts[dateStr] = (dateCounts[dateStr] || 0) + 1;
        });
        const dateLabels = Object.keys(dateCounts).reverse().slice(0, 10); // last 10 days
        const dateData = dateLabels.map(label => dateCounts[label] || 0);

        // Trend Chart
        const trendCtx = document.getElementById('trendChart');
        if (trendCtx) {
            trendChart = new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: dateLabels,
                    datasets: [{
                        label: 'Inquiries Received',
                        data: dateData,
                        borderColor: '#2563EB',
                        backgroundColor: 'rgba(37, 99, 235, 0.1)',
                        fill: true,
                        tension: 0.3,
                        borderWidth: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }

        // 2. State Distribution
        const stateCounts = {};
        leadsData.forEach(lead => {
            stateCounts[lead.state] = (stateCounts[lead.state] || 0) + 1;
        });
        const stateLabels = Object.keys(stateCounts);
        const stateData = Object.values(stateCounts);

        const stateCtx = document.getElementById('stateChart');
        if (stateCtx) {
            stateChart = new Chart(stateCtx, {
                type: 'doughnut',
                data: {
                    labels: stateLabels,
                    datasets: [{
                        data: stateData,
                        backgroundColor: ['#0B3D91', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        }

        // 3. City Distribution (Bar)
        const cityCounts = {};
        leadsData.forEach(lead => {
            cityCounts[lead.city] = (cityCounts[lead.city] || 0) + 1;
        });
        const cityLabels = Object.keys(cityCounts).slice(0, 5); // top 5 cities
        const cityData = cityLabels.map(label => cityCounts[label]);

        const cityCtx = document.getElementById('cityChart');
        if (cityCtx) {
            cityChart = new Chart(cityCtx, {
                type: 'bar',
                data: {
                    labels: cityLabels,
                    datasets: [{
                        label: 'Leads per City',
                        data: cityData,
                        backgroundColor: '#FFC107'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }

        // 4. Budget Distribution
        const budgetCounts = {
            '₹1 Lakh - ₹2 Lakhs': 0, '₹2 Lakhs - ₹3 Lakhs': 0,
            '₹3 Lakhs - ₹5 Lakhs': 0, '₹5 Lakhs+': 0
        };
        leadsData.forEach(lead => {
            if (budgetCounts[lead.investment_budget] !== undefined) {
                budgetCounts[lead.investment_budget]++;
            }
        });

        const budgetCtx = document.getElementById('budgetChart');
        if (budgetCtx) {
            budgetChart = new Chart(budgetCtx, {
                type: 'pie',
                data: {
                    labels: Object.keys(budgetCounts),
                    datasets: [{
                        data: Object.values(budgetCounts),
                        backgroundColor: ['#081A38', '#0B3D91', '#2563EB', '#FFC107']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        }

        // 5. Status Distribution (Radar / PolarArea)
        const statusCounts = { Pending: 0, Contacted: 0, Approved: 0, Rejected: 0, Spam: 0 };
        leadsData.forEach(lead => {
            if (statusCounts[lead.status] !== undefined) {
                statusCounts[lead.status]++;
            }
        });

        const statusCtx = document.getElementById('statusChart');
        if (statusCtx) {
            statusChart = new Chart(statusCtx, {
                type: 'polarArea',
                data: {
                    labels: Object.keys(statusCounts),
                    datasets: [{
                        data: Object.values(statusCounts),
                        backgroundColor: ['#D97706', '#2563EB', '#059669', '#DC2626', '#4B5563']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        }

        // 6. Mini Conversion Chart Overview
        const miniCtx = document.getElementById('miniDistributionChart');
        if (miniCtx) {
            miniDistributionChart = new Chart(miniCtx, {
                type: 'bar',
                data: {
                    labels: ['Pending', 'Approved', 'Rejected'],
                    datasets: [{
                        data: [statusCounts.Pending, statusCounts.Approved, statusCounts.Rejected],
                        backgroundColor: ['#D97706', '#059669', '#DC2626']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } }
                }
            });
        }
    };

    // ==========================================
    // 12. CRUD LOGIC (UPDATE STATUS / EDIT / DELETE)
    // ==========================================
    const updateLeadStatus = async (leadId, newStatus) => {
        try {
            const { error } = await supabaseClient
                .from('franchise_leads')
                .update({ status: newStatus })
                .eq('id', leadId);

            if (error) throw error;
            showToast(`Status updated to ${newStatus}`, 'success');
            // Refresh local model
            leadsData = leadsData.map(l => l.id === leadId ? { ...l, status: newStatus } : l);
            processLeadsData();
        } catch (err) {
            console.error("Error updating status:", err);
            showToast("Failed to update status on Supabase.", "error");
        }
    };

    // VIEW MODAL DISPLAY
    const showViewModal = (leadId) => {
        const lead = leadsData.find(l => l.id === leadId);
        if (!lead) return;

        const leadDate = new Date(lead.created_at).toLocaleString('en-IN');
        
        const detailsContainer = document.getElementById('leadDetailsContent');
        detailsContainer.innerHTML = `
            <div class="lead-detail-box"><h6>Full Name</h6><p>${escapeHtml(lead.full_name)}</p></div>
            <div class="lead-detail-box"><h6>Phone Number</h6><p>${escapeHtml(lead.phone)}</p></div>
            <div class="lead-detail-box"><h6>Email Address</h6><p>${escapeHtml(lead.email)}</p></div>
            <div class="lead-detail-box"><h6>Preferred State</h6><p>${escapeHtml(lead.state)}</p></div>
            <div class="lead-detail-box"><h6>Preferred City</h6><p>${escapeHtml(lead.city)}</p></div>
            <div class="lead-detail-box"><h6>Investment Budget</h6><p>${escapeHtml(lead.investment_budget)}</p></div>
            <div class="lead-detail-box"><h6>Commercial Space</h6><p>${escapeHtml(lead.commercial_space)}</p></div>
            <div class="lead-detail-box"><h6>Business Experience</h6><p>${escapeHtml(lead.business_experience)}</p></div>
            <div class="lead-detail-box"><h6>Submission Date</h6><p>${leadDate}</p></div>
            <div class="lead-detail-box"><h6>IP Address</h6><p>${escapeHtml(lead.ip_address || 'N/A')}</p></div>
            <div class="lead-detail-box span-2"><h6>User Agent</h6><p style="word-break:break-word; font-size:0.8rem;">${escapeHtml(lead.user_agent || 'N/A')}</p></div>
            <div class="lead-detail-box span-2"><h6>Administrative Notes</h6><p>${escapeHtml(lead.notes || 'No notes added.')}</p></div>
        `;

        document.getElementById('viewModalEditBtn').setAttribute('data-id', leadId);
        viewLeadModal.classList.add('active');
    };

    // EDIT MODAL DISPLAY
    const showEditModal = (leadId) => {
        const lead = leadsData.find(l => l.id === leadId);
        if (!lead) return;

        document.getElementById('editLeadId').value = lead.id;
        document.getElementById('editName').value = lead.full_name;
        document.getElementById('editPhone').value = lead.phone;
        document.getElementById('editEmail').value = lead.email;
        document.getElementById('editState').value = lead.state;
        document.getElementById('editCity').value = lead.city;
        document.getElementById('editBudget').value = lead.investment_budget;
        document.getElementById('editStatus').value = lead.status;
        document.getElementById('editNotes').value = lead.notes || '';

        // Close View Modal if open
        viewLeadModal.classList.remove('active');
        editLeadModal.classList.add('active');
    };

    // Save edited values
    if (editLeadForm) {
        editLeadForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const leadId = document.getElementById('editLeadId').value;
            const updatedLead = {
                full_name: document.getElementById('editName').value.trim(),
                phone: document.getElementById('editPhone').value.trim(),
                email: document.getElementById('editEmail').value.trim(),
                state: document.getElementById('editState').value.trim(),
                city: document.getElementById('editCity').value.trim(),
                investment_budget: document.getElementById('editBudget').value,
                status: document.getElementById('editStatus').value,
                notes: document.getElementById('editNotes').value.trim()
            };

            try {
                const { error } = await supabaseClient
                    .from('franchise_leads')
                    .update(updatedLead)
                    .eq('id', leadId);

                if (error) throw error;
                showToast("Lead updated successfully", "success");
                editLeadModal.classList.remove('active');
                fetchLeads();
            } catch (err) {
                console.error("Error saving lead details:", err);
                showToast("Failed to update lead details.", "error");
            }
        });
    }

    // DELETE CONFIRMATION MODAL DISPLAY
    const showDeleteModal = (leadId) => {
        document.getElementById('deleteTargetId').value = leadId;
        deleteConfirmModal.classList.add('active');
    };

    if (deleteConfirmBtn) {
        deleteConfirmBtn.addEventListener('click', async () => {
            const leadId = document.getElementById('deleteTargetId').value;

            try {
                const { error } = await supabaseClient
                    .from('franchise_leads')
                    .delete()
                    .eq('id', leadId);

                if (error) throw error;
                showToast("Lead permanently deleted", "success");
                deleteConfirmModal.classList.remove('active');
                fetchLeads();
            } catch (err) {
                console.error("Error deleting lead:", err);
                showToast("Failed to delete lead from database.", "error");
            }
        });
    }

    // Modal view edit transition
    document.getElementById('viewModalEditBtn').addEventListener('click', (e) => {
        const leadId = e.target.getAttribute('data-id');
        showEditModal(leadId);
    });

    // Close buttons configurations
    [closeViewModalBtn, viewModalCloseBtn].forEach(b => {
        if (b) b.addEventListener('click', () => viewLeadModal.classList.remove('active'));
    });

    [closeEditModalBtn, editModalCancelBtn].forEach(b => {
        if (b) b.addEventListener('click', () => editLeadModal.classList.remove('active'));
    });

    if (deleteCancelBtn) {
        deleteCancelBtn.addEventListener('click', () => deleteConfirmModal.classList.remove('active'));
    }

    // Modals backdrop clicks
    [viewLeadModal, editLeadModal, deleteConfirmModal].forEach(modal => {
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        }
    });

    // ==========================================
    // 13. BULK ACTIONS (STATUS / DELETE / EXPORT)
    // ==========================================
    if (bulkStatusSelect) {
        bulkStatusSelect.addEventListener('change', async (e) => {
            const newStatus = e.target.value;
            if (!newStatus || selectedLeadIds.length === 0) return;

            try {
                const { error } = await supabaseClient
                    .from('franchise_leads')
                    .update({ status: newStatus })
                    .in('id', selectedLeadIds);

                if (error) throw error;
                showToast(`Updated status of ${selectedLeadIds.length} leads`, "success");
                bulkStatusSelect.value = '';
                fetchLeads();
            } catch (err) {
                console.error("Bulk update failed:", err);
                showToast("Failed to perform bulk update.", "error");
            }
        });
    }

    if (bulkDeleteBtn) {
        bulkDeleteBtn.addEventListener('click', async () => {
            if (selectedLeadIds.length === 0) return;
            if (!confirm(`Are you absolutely sure you want to delete ${selectedLeadIds.length} enquiries?`)) return;

            try {
                const { error } = await supabaseClient
                    .from('franchise_leads')
                    .delete()
                    .in('id', selectedLeadIds);

                if (error) throw error;
                showToast(`Deleted ${selectedLeadIds.length} leads`, "success");
                fetchLeads();
            } catch (err) {
                console.error("Bulk delete failed:", err);
                showToast("Failed to perform bulk delete.", "error");
            }
        });
    }

    if (bulkExportBtn) {
        bulkExportBtn.addEventListener('click', () => {
            if (selectedLeadIds.length === 0) return;
            const selectList = leadsData.filter(l => selectedLeadIds.includes(l.id));
            downloadCsv(selectList, "valmo_leads_selected.csv");
            showToast(`Exported ${selectedLeadIds.length} leads.`, "success");
        });
    }

    // ==========================================
    // 14. EXPORT & DOWNLOAD DATA CENTER
    // ==========================================
    const downloadCsv = (dataList, filename = 'valmo_franchise_leads.csv') => {
        const headers = ["ID", "Created At", "Name", "Phone", "Email", "State", "City", "Budget", "Space", "Experience", "Status", "IP", "User Agent", "Notes"];
        const csvRows = [headers.join(",")];

        dataList.forEach(lead => {
            const row = [
                `"${lead.id}"`,
                `"${new Date(lead.created_at).toISOString()}"`,
                `"${lead.full_name.replace(/"/g, '""')}"`,
                `"${lead.phone}"`,
                `"${lead.email.replace(/"/g, '""')}"`,
                `"${lead.state.replace(/"/g, '""')}"`,
                `"${lead.city.replace(/"/g, '""')}"`,
                `"${lead.investment_budget}"`,
                `"${lead.commercial_space}"`,
                `"${lead.business_experience}"`,
                `"${lead.status}"`,
                `"${lead.ip_address || 'N/A'}"`,
                `"${(lead.user_agent || 'N/A').replace(/"/g, '""')}"`,
                `"${(lead.notes || '').replace(/"/g, '""')}"`
            ];
            csvRows.push(row.join(","));
        });

        const csvBlob = new Blob([csvRows.join("\n")], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(csvBlob);
        
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // Download CSV
    document.getElementById('downloadCsvBtn').addEventListener('click', () => {
        downloadCsv(leadsData, "valmo_all_leads.csv");
        showToast("CSV file download started.", "success");
    });

    // Excel Export (Generate XLS formatted XML table)
    document.getElementById('downloadExcelBtn').addEventListener('click', () => {
        let excelXml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">`;
        excelXml += `<head><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Valmo Leads</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--></head>`;
        excelXml += `<body><table><tr>`;
        
        // Headers
        const headers = ["ID", "Created At", "Name", "Phone", "Email", "State", "City", "Budget", "Space", "Experience", "Status", "Notes"];
        headers.forEach(h => { excelXml += `<th>${h}</th>`; });
        excelXml += `</tr>`;

        // Rows
        leadsData.forEach(lead => {
            excelXml += `<tr>`;
            excelXml += `<td>${lead.id}</td>`;
            excelXml += `<td>${new Date(lead.created_at).toLocaleString()}</td>`;
            excelXml += `<td>${escapeHtml(lead.full_name)}</td>`;
            excelXml += `<td>${escapeHtml(lead.phone)}</td>`;
            excelXml += `<td>${escapeHtml(lead.email)}</td>`;
            excelXml += `<td>${escapeHtml(lead.state)}</td>`;
            excelXml += `<td>${escapeHtml(lead.city)}</td>`;
            excelXml += `<td>${escapeHtml(lead.investment_budget)}</td>`;
            excelXml += `<td>${escapeHtml(lead.commercial_space)}</td>`;
            excelXml += `<td>${escapeHtml(lead.business_experience)}</td>`;
            excelXml += `<td>${escapeHtml(lead.status)}</td>`;
            excelXml += `<td>${escapeHtml(lead.notes || '')}</td>`;
            excelXml += `</tr>`;
        });

        excelXml += `</table></body></html>`;

        const excelBlob = new Blob([excelXml], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(excelBlob);
        
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "valmo_leads.xls");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Excel sheet generated.", "success");
    });

    // PDF / Print Export styling
    const triggerPrint = (dataList) => {
        const printWindow = window.open('', '_blank');
        
        let html = `
            <html>
            <head>
                <title>Valmo Franchise Leads Report</title>
                <style>
                    body { font-family: sans-serif; color: #333; padding: 20px; }
                    h1 { font-size: 1.5rem; text-align: center; margin-bottom: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th, td { border: 1px solid #ddd; padding: 8px 12px; font-size: 0.8rem; text-align: left; }
                    th { background-color: #f5f5f5; }
                </style>
            </head>
            <body>
                <h1>Valmo Courier Franchise - Lead Inquiries Report</h1>
                <p>Generated on: ${new Date().toLocaleString()}</p>
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Name</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>State</th>
                            <th>City</th>
                            <th>Budget</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        dataList.forEach(lead => {
            html += `
                <tr>
                    <td>${new Date(lead.created_at).toLocaleDateString()}</td>
                    <td>${escapeHtml(lead.full_name)}</td>
                    <td>${escapeHtml(lead.phone)}</td>
                    <td>${escapeHtml(lead.email)}</td>
                    <td>${escapeHtml(lead.state)}</td>
                    <td>${escapeHtml(lead.city)}</td>
                    <td>${escapeHtml(lead.investment_budget)}</td>
                    <td>${escapeHtml(lead.status)}</td>
                </tr>
            `;
        });

        html += `
                    </tbody>
                </table>
            </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    document.getElementById('downloadPdfBtn').addEventListener('click', () => {
        triggerPrint(leadsData);
        showToast("PDF report loaded in print viewport.", "success");
    });

    document.getElementById('printLeadsBtn').addEventListener('click', () => {
        triggerPrint(filteredLeads);
    });

    // ==========================================
    // 15. CSV IMPORT CENTER
    // ==========================================
    const csvImportArea = document.getElementById('csvImportArea');
    const csvFileInput = document.getElementById('csvFileInput');
    const importedFileName = document.getElementById('importedFileName');
    const processImportBtn = document.getElementById('processImportBtn');
    let csvDataToImport = [];

    if (csvImportArea && csvFileInput) {
        csvImportArea.addEventListener('click', () => csvFileInput.click());

        csvFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;

            importedFileName.textContent = file.name;
            processImportBtn.disabled = false;

            const reader = new FileReader();
            reader.onload = (event) => {
                const text = event.target.result;
                parseCsvText(text);
            };
            reader.readAsText(file);
        });

        // Drag and Drop
        csvImportArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            csvImportArea.style.borderColor = 'var(--secondary)';
        });

        csvImportArea.addEventListener('dragleave', () => {
            csvImportArea.style.borderColor = 'var(--admin-border)';
        });

        csvImportArea.addEventListener('drop', (e) => {
            e.preventDefault();
            csvImportArea.style.borderColor = 'var(--admin-border)';
            const file = e.dataTransfer.files[0];
            if (file && file.name.endsWith('.csv')) {
                csvFileInput.files = e.dataTransfer.files;
                importedFileName.textContent = file.name;
                processImportBtn.disabled = false;

                const reader = new FileReader();
                reader.onload = (event) => {
                    const text = event.target.result;
                    parseCsvText(text);
                };
                reader.readAsText(file);
            } else {
                showToast("Please upload a valid CSV file.", "error");
            }
        });
    }

    const parseCsvText = (text) => {
        const lines = text.split("\n");
        const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ''));
        
        csvDataToImport = [];
        
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            
            const cols = lines[i].split(",").map(c => c.trim().replace(/^"|"$/g, ''));
            
            // Map header indexes
            const getVal = (headerName, fallback = '') => {
                const idx = headers.indexOf(headerName);
                return idx > -1 ? cols[idx] : fallback;
            };

            const leadObj = {
                full_name: getVal("Name"),
                phone: getVal("Phone"),
                email: getVal("Email"),
                state: getVal("State"),
                city: getVal("City"),
                investment_budget: getVal("Budget", "₹1 Lakh - ₹2 Lakhs"),
                commercial_space: getVal("Space", "No"),
                business_experience: getVal("Experience", "Fresh Entrepreneur"),
                status: getVal("Status", "Pending"),
                notes: getVal("Notes", ""),
                created_at: new Date().toISOString()
            };

            if (leadObj.full_name && leadObj.phone) {
                csvDataToImport.push(leadObj);
            }
        }
    };

    if (processImportBtn) {
        processImportBtn.addEventListener('click', async () => {
            if (csvDataToImport.length === 0) return;

            processImportBtn.disabled = true;
            processImportBtn.textContent = 'Uploading...';

            try {
                const { error } = await supabaseClient
                    .from('franchise_leads')
                    .insert(csvDataToImport);

                if (error) throw error;
                showToast(`Imported ${csvDataToImport.length} leads successfully.`, 'success');
                resetImportPanel();
                fetchLeads();
            } catch (err) {
                console.error("Import processing error:", err);
                showToast(`Import failed: ${err.message || 'Check CSV headers.'}`, 'error');
                processImportBtn.disabled = false;
                processImportBtn.textContent = 'Process CSV Upload';
            }
        });
    }

    const resetImportPanel = () => {
        csvFileInput.value = '';
        importedFileName.textContent = 'No file selected';
        processImportBtn.disabled = true;
        processImportBtn.textContent = 'Process CSV Upload';
        csvDataToImport = [];
    };

    // ==========================================
    // 16. SETTINGS PROFILE & SECURITY MANAGEMENT
    // ==========================================
    if (changeEmailForm) {
        changeEmailForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newEmail = document.getElementById('newEmail').value.trim();
            if (!newEmail) return;

            try {
                const { error } = await supabaseClient.auth.updateUser({ email: newEmail });
                if (error) throw error;
                showToast("Verification link sent to new email.", "success");
                document.getElementById('newEmail').value = '';
            } catch (err) {
                showToast(err.message || "Failed to update email.", "error");
            }
        });
    }

    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newPassword = document.getElementById('newPassword').value;
            if (!newPassword || newPassword.length < 6) {
                showToast("Password must be at least 6 characters.", "error");
                return;
            }

            try {
                const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
                if (error) throw error;
                showToast("Password updated successfully.", "success");
                document.getElementById('newPassword').value = '';
            } catch (err) {
                showToast(err.message || "Failed to update password.", "error");
            }
        });
    }

    // ==========================================
    // 17. REFRESH & AUTO-REFRESH POLICIES
    // ==========================================
    const triggerManualRefresh = () => {
        if (refreshIcon) refreshIcon.classList.add('animating');
        fetchLeads().then(() => {
            setTimeout(() => {
                if (refreshIcon) refreshIcon.classList.remove('animating');
            }, 1000);
        });
    };

    if (manualRefreshBtn) {
        manualRefreshBtn.addEventListener('click', triggerManualRefresh);
    }

    // ==========================================
    // 17. REALTIME DATABASE SUBSCRIPTION
    // ==========================================
    const subscribeRealtime = () => {
        if (supabaseClient) {
            try {
                supabaseClient
                    .channel('schema-db-changes')
                    .on(
                        'postgres_changes',
                        { event: '*', schema: 'public', table: 'franchise_leads' },
                        (payload) => {
                            console.log('Realtime database change received:', payload);
                            // Refresh leads data from database
                            fetchLeads();
                            showToast("Realtime database update received.", "info");
                        }
                    )
                    .subscribe();
            } catch (err) {
                console.warn("Could not subscribe to realtime changes:", err);
            }
        }
    };

    // Initialize fetching on startup
    fetchLeads();
    subscribeRealtime();

    // Auto-refresh interval (every 30 seconds)
    setInterval(() => {
        if (autoRefreshToggle && autoRefreshToggle.checked) {
            fetchLeads();
        }
    }, 30000);

    // ==========================================
    // 18. THEME TOGGLER (LIGHT/DARK MODE)
    // ==========================================
    const savedTheme = localStorage.getItem('valmo_admin_theme');
    if (savedTheme === 'dark') {
        document.body.classList.remove('light-mode');
        document.body.classList.add('dark-mode');
    }

    if (themeToggleBtn) {
        themeToggleBtn.addEventListener('click', () => {
            const isDark = document.body.classList.contains('dark-mode');
            if (isDark) {
                document.body.classList.remove('dark-mode');
                document.body.classList.add('light-mode');
                localStorage.setItem('valmo_admin_theme', 'light');
            } else {
                document.body.classList.remove('light-mode');
                document.body.classList.add('dark-mode');
                localStorage.setItem('valmo_admin_theme', 'dark');
            }
            
            // Re-render charts to match color scheme if necessary
            updateCharts();
        });
    }

    // ==========================================
    // 19. LOGOUT ACTION
    // ==========================================
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                if (supabaseClient) {
                    await supabaseClient.auth.signOut();
                }
            } catch (err) {
                console.error("Sign out failed:", err);
            }
            window.location.href = 'login.html';
        });
    }
});
