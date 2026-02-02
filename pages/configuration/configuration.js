const ConfigurationPage = {
    currentApiKey: null,
    
    async init() {
        const container = document.getElementById('configuration-page');
        
        try {
            const response = await fetch('pages/configuration/configuration.html');
            const html = await response.text();
            container.innerHTML = html;
            
            // Initialize page functionality
            this.bindEvents();
            await this.loadApiKey();
            await this.loadAvailableWebsites();
            this.loadSavedThemeSelection();
            
        } catch (error) {
            console.error('Error loading configuration page:', error);
            container.innerHTML = `
                <div class="error-container">
                    <div class="error-content">
                        <i class="ri-error-warning-line"></i>
                        <h2>Error Loading Page</h2>
                        <p>Unable to load the configuration page. Please try again.</p>
                    </div>
                </div>
            `;
        }
    },
    
    bindEvents() {
        // Website selector for configuration
        const websiteSelector = document.getElementById('website-selector-configuration');
        if (websiteSelector) {
            websiteSelector.addEventListener('change', () => {
                this.updateApplyButtonState();
                this.saveWebsiteSelection(); // Save selection when changed
                this.handleWebsiteSelection(); // Handle theme-related changes
            });
        }

        // Theme card selection
        const themeCards = document.querySelectorAll('.theme-card');
        themeCards.forEach(card => {
            card.addEventListener('click', () => {
                // Remove selected class from all cards
                themeCards.forEach(c => c.classList.remove('selected'));
                // Add selected class to clicked card
                card.classList.add('selected');
                
                // Update apply button state
                this.updateThemeApplyButtonState();
                
                this.saveThemeSelection(card.dataset.theme);
            });
        });

        // Apply theme button
        const applyThemeBtn = document.getElementById('apply-theme-btn');
        if (applyThemeBtn) {
            applyThemeBtn.addEventListener('click', () => {
                this.applySelectedTheme();
            });
        }
        
        // Apply website configuration button
        const applyConfigBtn = document.getElementById('apply-website-config');
        if (applyConfigBtn) {
            applyConfigBtn.addEventListener('click', () => {
                this.applyWebsiteConfiguration();
            });
        }
        
    },
    
    async loadApiKey() {
        try {
            const response = await fetch('/api/auth/api-key', {
                method: 'GET',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentApiKey = data.apiKey;
            }
            
        } catch (error) {
            console.error('Error loading API key:', error);
        }
    },
    
    async loadAvailableWebsites() {
        try {
            const response = await fetch('/api/scrape/dashboard/files', {
                method: 'GET',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success && data.data.length > 0) {
                this.populateWebsiteSelector(data.data);
                this.loadSavedWebsiteSelection(); // Load saved selection after populating
            } else {
                this.showNoWebsitesMessage();
            }
            
        } catch (error) {
            console.error('Error loading websites:', error);
            this.showNoWebsitesMessage();
        }
    },
    
    populateWebsiteSelector(websites) {
        const selector = document.getElementById('website-selector-configuration');
        if (!selector) return;
        
        // Clear existing options
        selector.innerHTML = '<option value="">Select a website...</option>';
        
        // Store website data for theme extraction
        this.websiteData = {};
        
        // Add website options
        websites.forEach(site => {
            const option = document.createElement('option');
            option.value = site.url || site.id;
            option.setAttribute('data-site-id', site.id);
            
            // Store full site data for theme access
            this.websiteData[site.id] = site;
            
            // Create a meaningful display name
            let displayName = site.displayName || site.fileName;
            if (site.scrapedData && site.scrapedData.title) {
                displayName = site.scrapedData.title;
                if (displayName.length > 50) {
                    displayName = displayName.substring(0, 50) + '...';
                }
            }
            
            option.textContent = displayName;
            selector.appendChild(option);
        });
        
        // Update apply button state
        this.updateApplyButtonState(); // Initialize button state
    },
    
    showNoWebsitesMessage() {
        const selector = document.getElementById('website-selector-configuration');
        if (!selector) return;
        
        selector.innerHTML = '<option value="">No scraped websites available</option>';
        selector.disabled = true;
    },
    
    applyWebsiteConfiguration() {
        const websiteSelector = document.getElementById('website-selector-configuration');
        const applyBtn = document.getElementById('apply-website-config');
        
        if (!websiteSelector || !websiteSelector.value) {
            this.showAlert('Please select a website first', 'error');
            return;
        }
        
        try {
            // Set button loading state
            this.setButtonLoading('apply-website-config', true);
            
            // Save the applied website configuration
            localStorage.setItem('chatflow-applied-website', websiteSelector.value);
            
            // Reset to default theme and apply it
            this.resetThemeToDefault();
            
            // Save applied theme to localStorage
            localStorage.setItem('chatflow-applied-theme', 'default');
            
            // Save integration settings with default theme
            const selectedWebsiteOption = websiteSelector.options[websiteSelector.selectedIndex];
            this.saveIntegrationSettings({
                selectedWebsiteId: selectedWebsiteOption.getAttribute('data-site-id'),
                selectedWebsiteUrl: selectedWebsiteOption.value,
                themeChoice: 'default'
            });
            
            
            // Show success message
            setTimeout(() => {
                this.showAlert('Website configuration applied with default theme!', 'success');
                this.setButtonLoading('apply-website-config', false);
                // Keep the website selected and mark as applied
                this.setApplyButtonApplied();
                // Update theme button state to show applied
                this.updateThemeApplyButtonState();
            }, 500);
            
        } catch (error) {
            console.error('Error applying website configuration:', error);
            this.showAlert('Error applying configuration', 'error');
            this.setButtonLoading('apply-website-config', false);
        }
    },
    
    
    // Save selected website to localStorage
    saveWebsiteSelection() {
        const websiteSelector = document.getElementById('website-selector-configuration');
        if (websiteSelector && websiteSelector.value) {
            localStorage.setItem('chatflow-selected-website', websiteSelector.value);
        } else {
            localStorage.removeItem('chatflow-selected-website');
        }
    },
    
    // Load saved website selection from localStorage
    loadSavedWebsiteSelection() {
        const savedWebsite = localStorage.getItem('chatflow-selected-website');
        const appliedWebsite = localStorage.getItem('chatflow-applied-website');
        const websiteSelector = document.getElementById('website-selector-configuration');
        
        if (savedWebsite && websiteSelector) {
            // Check if the saved website still exists in the options
            const option = Array.from(websiteSelector.options).find(opt => opt.value === savedWebsite);
            if (option) {
                websiteSelector.value = savedWebsite;
                this.updateApplyButtonState();
                this.handleWebsiteSelection(); // Handle theme updates
            } else {
                // Website no longer exists - reset everything
                this.handleDeletedWebsite(savedWebsite);
            }
        }
        
        // Also check if applied website still exists
        if (appliedWebsite && websiteSelector) {
            const appliedOption = Array.from(websiteSelector.options).find(opt => opt.value === appliedWebsite);
            if (!appliedOption) {
                // Applied website was deleted - reset to default
                this.handleDeletedWebsite(appliedWebsite);
            }
        }
    },
    
    // Handle when a selected/applied website gets deleted
    handleDeletedWebsite(deletedWebsiteUrl) {
        console.log('Handling deleted website:', deletedWebsiteUrl);
        
        // Clear all website-related localStorage
        localStorage.removeItem('chatflow-selected-website');
        localStorage.removeItem('chatflow-applied-website');
        localStorage.removeItem('chatflow-applied-theme');
        localStorage.removeItem('chatflow-selected-theme');
        
        // Reset website selector to default
        const websiteSelector = document.getElementById('website-selector-configuration');
        if (websiteSelector) {
            websiteSelector.value = '';
        }
        
        // Reset theme to default
        this.resetThemeToDefault();
        
        // Hide theme selection area
        const themeSelectionArea = document.getElementById('theme-selection-area');
        if (themeSelectionArea) {
            themeSelectionArea.style.display = 'none';
        }
        
        // Update UI states
        this.updateApplyButtonState();
        this.updateThemeApplyButtonState();
        
        // Show notification about the reset
        this.showAlert('Selected website was deleted. Configuration reset to default.', 'info');
    },
    
    // Update apply button color based on selection state
    updateApplyButtonState() {
        const websiteSelector = document.getElementById('website-selector-configuration');
        const applyBtn = document.getElementById('apply-website-config');
        
        if (!applyBtn) return;
        
        const selectedWebsite = websiteSelector && websiteSelector.value ? websiteSelector.value : '';
        const appliedWebsite = localStorage.getItem('chatflow-applied-website');
        
        // Remove existing color classes and applied state
        applyBtn.classList.remove('btn-success', 'btn-primary', 'applied');
        
        if (selectedWebsite) {
            if (selectedWebsite === appliedWebsite) {
                // Same website is already applied - keep green
                applyBtn.classList.add('btn-success', 'applied');
                applyBtn.innerHTML = '<i class="ri-check-line"></i> Applied';
                applyBtn.title = 'Configuration applied successfully';
            } else {
                // Different website selected - make button blue
                applyBtn.classList.add('btn-primary');
                applyBtn.innerHTML = '<i class="ri-check-line"></i> Apply Configuration';
                applyBtn.title = 'Apply website configuration';
            }
            applyBtn.disabled = false;
        } else {
            // Disabled state when no selection
            applyBtn.classList.add('btn-primary');
            applyBtn.title = 'Please select a website first';
            applyBtn.innerHTML = '<i class="ri-check-line"></i> Apply Configuration';
        }
    },

    updateThemeApplyButtonState() {
        const selectedCard = document.querySelector('.theme-card.selected');
        const applyBtn = document.getElementById('apply-theme-btn');
        
        if (!applyBtn) return;
        
        if (!selectedCard) {
            // No theme selected - disable button
            applyBtn.innerHTML = '<i class="ri-palette-line"></i> Apply Theme';
            applyBtn.style.background = '#6b7280';
            applyBtn.disabled = true;
            return;
        }
        
        const selectedTheme = selectedCard.dataset.theme;
        const appliedTheme = localStorage.getItem('chatflow-applied-theme');
        
        if (selectedTheme === appliedTheme) {
            // Theme is already applied - show green "Applied" state
            applyBtn.innerHTML = '<i class="ri-check-line"></i> Applied';
            applyBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
            applyBtn.disabled = false;
        } else {
            // Theme selected but not applied - show blue "Apply" state
            applyBtn.innerHTML = '<i class="ri-palette-line"></i> Apply Theme';
            applyBtn.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
            applyBtn.disabled = false;
        }
    },

    // Set apply button to applied state (green)
    setApplyButtonApplied() {
        const applyBtn = document.getElementById('apply-website-config');
        if (!applyBtn) return;
        
        // Remove primary class and add success class
        applyBtn.classList.remove('btn-primary');
        applyBtn.classList.add('btn-success', 'applied');
        applyBtn.innerHTML = '<i class="ri-check-line"></i> Applied';
        applyBtn.title = 'Configuration applied successfully';
    },

    // Reset theme selection to default
    resetThemeToDefault() {
        // Remove selected class from all theme cards
        const themeCards = document.querySelectorAll('.theme-card');
        themeCards.forEach(card => card.classList.remove('selected'));
        
        // Select the default theme card
        const defaultThemeCard = document.querySelector('.theme-card[data-theme="default"]');
        if (defaultThemeCard) {
            defaultThemeCard.classList.add('selected');
        }
        
        // Save default theme selection
        this.saveThemeSelection('default');
    },

    // Handle website selection - show/hide theme options and update theme preview
    handleWebsiteSelection() {
        const websiteSelector = document.getElementById('website-selector-configuration');
        const themeSelectionArea = document.getElementById('theme-selection-area');
        
        if (!websiteSelector || !themeSelectionArea) return;
        
        const selectedValue = websiteSelector.value;
        
        if (selectedValue) {
            // Show theme selection area
            themeSelectionArea.style.display = 'block';
            
            // Get selected website data
            const selectedOption = websiteSelector.options[websiteSelector.selectedIndex];
            const siteId = selectedOption.getAttribute('data-site-id');
            const siteData = this.websiteData[siteId];
            
            console.log('Selected website data:', siteData);
            console.log('Theme data:', siteData?.theme);
            
            if (siteData && siteData.theme && siteData.theme.colors && Object.keys(siteData.theme.colors).length > 0) {
                console.log('Updating theme preview with colors:', siteData.theme.colors);
                this.updateThemePreview(siteData.theme);
                this.showThemeExtractionInfo(siteData.displayName || siteData.fileName);
            } else {
                console.log('No theme data available - showing default info');
                this.showNoThemeInfo();
            }
        } else {
            // Hide theme selection area
            themeSelectionArea.style.display = 'none';
        }
    },

    // Update the website theme preview with actual colors
    updateThemePreview(theme) {
        const websiteThemePreview = document.getElementById('website-theme-preview');
        const themeColorsPreview = document.getElementById('theme-colors-preview');
        const themeStatusBadge = document.getElementById('theme-status-badge');
        const themeExtractionStatus = document.getElementById('theme-extraction-status');
        
        if (!websiteThemePreview || !theme || !theme.colors) return;
        
        const colors = theme.colors;
        
        // Update theme preview colors
        const style = document.createElement('style');
        style.textContent = `
            #website-theme-preview .theme-preview-header {
                background: linear-gradient(135deg, ${colors.primary || '#007bff'} 0%, ${this.darkenColor(colors.primary || '#007bff', 20)} 100%) !important;
            }
            #website-theme-preview .theme-preview-content {
                background: ${colors.background || '#ffffff'} !important;
            }
            #website-theme-preview .theme-preview-bubble.user {
                background: ${colors.primary || '#007bff'} !important;
            }
            #website-theme-preview .theme-preview-bubble.bot {
                background: ${colors.secondary || '#f8f9fa'} !important;
                color: ${colors.text || '#333333'} !important;
            }
            #website-theme-preview .send-button {
                background: ${colors.primary || '#007bff'} !important;
            }
        `;
        
        // Remove existing style and add new one
        const existingStyle = document.getElementById('dynamic-theme-preview-style');
        if (existingStyle) {
            existingStyle.remove();
        }
        style.id = 'dynamic-theme-preview-style';
        document.head.appendChild(style);
        
        // Update status badge
        if (themeStatusBadge) {
            themeStatusBadge.textContent = 'Extracted';
            themeStatusBadge.style.background = 'linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%)';
            themeStatusBadge.style.color = '#166534';
        }
        
        // Update extraction status
        if (themeExtractionStatus) {
            themeExtractionStatus.innerHTML = '<span class="status-text">✓ Theme colors extracted and ready to use</span>';
        }
        
        // Update color swatches with extracted theme data and text display
        if (themeColorsPreview) {
            themeColorsPreview.innerHTML = '';
            const colorKeys = ['primary', 'secondary', 'background', 'text', 'border'];
            
            let hasColors = false;
            
            // First, process main color keys
            colorKeys.forEach(key => {
                if (colors[key]) {
                    hasColors = true;
                    
                    // Create a container for this color item (dot + text)
                    const colorItem = document.createElement('div');
                    colorItem.style.display = 'flex';
                    colorItem.style.alignItems = 'center';
                    colorItem.style.marginBottom = '4px';
                    colorItem.style.fontSize = '0.85rem';
                    colorItem.style.width = '100%';
                    colorItem.style.clear = 'both';
                    
                    // Create color dot
                    const colorDiv = document.createElement('div');
                    colorDiv.className = 'color-dot';
                    colorDiv.style.backgroundColor = colors[key];
                    colorDiv.style.marginRight = '8px';
                    colorDiv.style.flexShrink = '0';
                    colorDiv.title = `${key.charAt(0).toUpperCase() + key.slice(1)}: ${colors[key]}`;
                    
                    // Create text description
                    const colorText = document.createElement('span');
                    colorText.style.color = '#64748b';
                    colorText.innerHTML = `<strong>${key.charAt(0).toUpperCase() + key.slice(1)}:</strong> ${colors[key]}`;
                    
                    // Add dot and text to the item container
                    colorItem.appendChild(colorDiv);
                    colorItem.appendChild(colorText);
                    
                    // Add the complete item to the preview
                    themeColorsPreview.appendChild(colorItem);
                }
            });
        }
    },

    // Save theme selection to localStorage
    saveThemeSelection(theme) {
        if (theme) {
            localStorage.setItem('chatflow-selected-theme', theme);
        }
    },

    // Load saved theme selection
    loadSavedThemeSelection() {
        const savedTheme = localStorage.getItem('chatflow-selected-theme') || 'default';
        const themeCard = document.querySelector(`.theme-card[data-theme="${savedTheme}"]`);
        if (themeCard) {
            // Remove selected class from all cards
            document.querySelectorAll('.theme-card').forEach(c => c.classList.remove('selected'));
            // Select the saved theme card
            themeCard.classList.add('selected');
            
            // Update apply button state
            this.updateThemeApplyButtonState();
        }
    },

    // Apply selected theme and update code examples
    async applySelectedTheme() {
        const selectedCard = document.querySelector('.theme-card.selected');
        if (!selectedCard) return;

        const selectedTheme = selectedCard.dataset.theme;
        const websiteSelector = document.getElementById('website-selector-configuration');
        const selectedWebsiteOption = websiteSelector.options[websiteSelector.selectedIndex];
        
        if (!selectedWebsiteOption || !selectedWebsiteOption.value) {
            this.showAlert('Please select a website first', 'error');
            return;
        }

        try {
            // Save integration settings to database
            await this.saveIntegrationSettings({
                selectedWebsiteId: selectedWebsiteOption.getAttribute('data-site-id'),
                selectedWebsiteUrl: selectedWebsiteOption.value,
                themeChoice: selectedTheme
            });

            // Save applied theme to localStorage
            localStorage.setItem('chatflow-applied-theme', selectedTheme);
            
            // Show success message and update button state
            this.showThemeAppliedMessage(selectedTheme);
            
        } catch (error) {
            console.error('Failed to save integration settings:', error);
            this.showAlert('Failed to save settings. Please try again.', 'error');
        }
    },

    // Save integration settings to database
    async saveIntegrationSettings(settings) {
        const response = await fetch('/api/scrape/dashboard/integration-settings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify(settings)
        });

        const data = await response.json();
        
        if (!data.success) {
            throw new Error(data.message || 'Failed to save settings');
        }

        console.log('✅ Integration settings saved:', data.data);
        return data.data;
    },

    // Show theme applied success message
    showThemeAppliedMessage(theme) {
        const applyBtn = document.getElementById('apply-theme-btn');
        if (!applyBtn) return;

        // Show temporary success message
        const originalText = applyBtn.innerHTML;
        applyBtn.innerHTML = '<i class="ri-check-line"></i> Theme Applied!';
        applyBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
        
        setTimeout(() => {
            // Update to permanent applied state instead of reverting
            this.updateThemeApplyButtonState();
        }, 2000);
    },

    // Show no theme info when no theme data is available
    showNoThemeInfo() {
        const themeStatusBadge = document.getElementById('theme-status-badge');
        const themeExtractionStatus = document.getElementById('theme-extraction-status');
        
        // Update status badge
        if (themeStatusBadge) {
            themeStatusBadge.textContent = 'No Theme Data';
            themeStatusBadge.style.background = 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)';
            themeStatusBadge.style.color = '#92400e';
        }
        
        // Update extraction status
        if (themeExtractionStatus) {
            themeExtractionStatus.innerHTML = '<span class="status-text">No theme colors available for this website</span>';
        }
    },

    // Show theme extraction success info
    showThemeExtractionInfo(siteName) {
        const themeExtractionInfo = document.getElementById('theme-extraction-info');
        const extractedWebsiteName = document.getElementById('extracted-website-name');
        
        if (themeExtractionInfo) {
            themeExtractionInfo.style.display = 'block';
            if (extractedWebsiteName) {
                extractedWebsiteName.textContent = siteName;
            }
        }
    },

    // Helper function to darken a color
    darkenColor(color, percent) {
        if (!color || !color.startsWith('#')) return color;
        
        const hex = color.slice(1);
        const r = parseInt(hex.substr(0, 2), 16);
        const g = parseInt(hex.substr(2, 2), 16);
        const b = parseInt(hex.substr(4, 2), 16);
        
        const factor = (100 - percent) / 100;
        const newR = Math.round(r * factor);
        const newG = Math.round(g * factor);
        const newB = Math.round(b * factor);
        
        return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
    },


    setButtonLoading(buttonId, loading) {
        const button = document.getElementById(buttonId);
        if (!button) return;
        
        if (loading) {
            button.disabled = true;
            const icon = button.querySelector('i');
            if (icon) {
                icon.className = 'ri-loader-4-line';
                icon.style.animation = 'spin 1s linear infinite';
            }
        } else {
            button.disabled = false;
            const icon = button.querySelector('i');
            if (icon) {
                icon.style.animation = '';
                // Restore original icon based on button
                if (buttonId === 'apply-website-config') {
                    icon.className = 'ri-check-line';
                } else if (buttonId === 'apply-theme-btn') {
                    icon.className = 'ri-palette-line';
                }
            }
        }
    },
    
    showAlert(message, type = 'info') {
        // Remove existing alerts with fade out
        const existingAlerts = document.querySelectorAll('.alert');
        existingAlerts.forEach(alert => {
            alert.style.opacity = '0';
            alert.style.transform = 'translateY(-20px)';
            setTimeout(() => alert.remove(), 300);
        });
        
        const alert = document.createElement('div');
        alert.className = `alert alert-${type}`;
        
        const icon = type === 'success' ? 'ri-check-circle-line' : 
                    type === 'error' ? 'ri-error-warning-line' : 'ri-information-line';
        
        alert.innerHTML = `
            <i class="${icon}"></i>
            <span>${message}</span>
            <button class="alert-close" onclick="this.parentElement.remove()" style="
                background: none;
                border: none;
                color: inherit;
                cursor: pointer;
                padding: 0;
                margin-left: auto;
                font-size: 1.2rem;
                opacity: 0.7;
                transition: opacity 0.2s;
            ">
                <i class="ri-close-line"></i>
            </button>
        `;
        
        // Add hover effect to close button
        const closeBtn = alert.querySelector('.alert-close');
        closeBtn.addEventListener('mouseenter', () => closeBtn.style.opacity = '1');
        closeBtn.addEventListener('mouseleave', () => closeBtn.style.opacity = '0.7');
        
        const container = document.querySelector('.integrations-container');
        container.insertBefore(alert, container.firstChild);
        
        // Initial animation
        alert.style.opacity = '0';
        alert.style.transform = 'translateY(-30px) scale(0.95)';
        
        setTimeout(() => {
            alert.style.opacity = '1';
            alert.style.transform = 'translateY(0) scale(1)';
        }, 50);
        
        // Auto remove after 6 seconds with enhanced animation
        setTimeout(() => {
            if (alert.parentNode) {
                alert.style.opacity = '0';
                alert.style.transform = 'translateY(-20px) scale(0.95)';
                setTimeout(() => alert.remove(), 400);
            }
        }, 6000);
    }
}; 