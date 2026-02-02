const IntegrationsPage = {
    currentApiKey: null,
    
    async init() {
        const container = document.getElementById('integrations-page');
        
        try {
            const response = await fetch('pages/integrations/integrations.html');
            const html = await response.text();
            container.innerHTML = html;
            
            // Initialize page functionality
            this.bindEvents();
            await this.loadApiKey();
            await this.loadAvailableWebsites();
            
        } catch (error) {
            console.error('Error loading integrations page:', error);
            container.innerHTML = `
                <div class="error-container">
                    <div class="error-content">
                        <i class="ri-error-warning-line"></i>
                        <h2>Error Loading Page</h2>
                        <p>Unable to load the integrations page. Please try again.</p>
                    </div>
                </div>
            `;
        }
    },
    
    bindEvents() {
        // API Key management buttons
        const generateBtn = document.getElementById('generate-api-key-btn');
        const regenerateBtn = document.getElementById('regenerate-api-key-btn');
        const revokeBtn = document.getElementById('revoke-api-key-btn');
        const copyBtn = document.getElementById('copy-api-key');
        const toggleVisibilityBtn = document.getElementById('toggle-api-key-visibility');
        
        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generateApiKey());
        }
        
        if (regenerateBtn) {
            regenerateBtn.addEventListener('click', () => this.regenerateApiKey());
        }
        
        if (revokeBtn) {
            revokeBtn.addEventListener('click', () => this.revokeApiKey());
        }
        
        if (copyBtn) {
            copyBtn.addEventListener('click', () => this.copyApiKey());
        }
        
        if (toggleVisibilityBtn) {
            toggleVisibilityBtn.addEventListener('click', () => this.toggleApiKeyVisibility());
        }
        
        // Website selector for integration
        const websiteSelector = document.getElementById('website-selector-integration');
        if (websiteSelector) {
            websiteSelector.addEventListener('change', () => {
                this.updateCodeExamples();
                this.saveWebsiteSelection(); // Save selection when changed
                // Automatically apply website configuration when selected
                if (websiteSelector.value) {
                    this.applyWebsiteConfiguration();
                }
            });
        }
        
        // Copy code buttons
        const copyCodeBtns = document.querySelectorAll('.copy-code');
        copyCodeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.target.closest('.copy-code').getAttribute('data-target');
                this.copyCode(target);
            });
        });
        
        // Troubleshooting accordion with smooth animations
        const troubleQuestions = document.querySelectorAll('.trouble-question');
        troubleQuestions.forEach(question => {
            const item = question.closest('.trouble-item');
            const answer = item.querySelector('.trouble-answer');
            const chevron = question.querySelector('.trouble-chevron');
            
            question.addEventListener('click', () => {
                const isOpen = item.classList.contains('open');
                
                // Close all other items
                document.querySelectorAll('.trouble-item').forEach(otherItem => {
                    if (otherItem !== item) {
                        otherItem.classList.remove('open');
                    }
                });
                
                // Toggle current item
                if (!isOpen) {
                    item.classList.add('open');
                    
                    // Add smooth scroll to bring the opened item into view
                    setTimeout(() => {
                        item.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest'
                        });
                    }, 100);
                } else {
                    item.classList.remove('open');
                }
            });
            
            // Add ripple effect on click
            question.addEventListener('click', function(e) {
                const ripple = document.createElement('div');
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;
                
                ripple.style.cssText = `
                    position: absolute;
                    width: ${size}px;
                    height: ${size}px;
                    left: ${x}px;
                    top: ${y}px;
                    background: rgba(59, 130, 246, 0.2);
                    border-radius: 50%;
                    transform: scale(0);
                    animation: troubleRipple 0.6s linear;
                    pointer-events: none;
                    z-index: 1;
                `;
                
                this.style.position = 'relative';
                this.style.overflow = 'hidden';
                this.appendChild(ripple);
                
                setTimeout(() => {
                    ripple.remove();
                }, 600);
            });
        });
        
        // Add CSS for trouble ripple animation
        if (!document.querySelector('#trouble-ripple-styles')) {
            const style = document.createElement('style');
            style.id = 'trouble-ripple-styles';
            style.textContent = `
                @keyframes troubleRipple {
                    to {
                        transform: scale(4);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add smooth scroll behavior and enhanced interactions
        this.initEnhancedInteractions();
    },
    
    async loadApiKey() {
        try {
            this.showLoading();
            
            const response = await fetch('/api/auth/api-key', {
                method: 'GET',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentApiKey = data.apiKey;
                if (data.apiKey) {
                    this.showApiKey(data.apiKey);
                } else {
                    this.showNoApiKey();
                }
            } else {
                this.showError('Failed to load API key');
            }
            
        } catch (error) {
            console.error('Error loading API key:', error);
            this.showError('Error loading API key');
        }
    },
    
    async generateApiKey() {
        try {
            this.setButtonLoading('generate-api-key-btn', true);
            
            const response = await fetch('/api/auth/api-key/generate', {
                method: 'POST',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentApiKey = data.apiKey;
                this.showApiKey(data.apiKey);
                this.showAlert('API key generated successfully!', 'success');
            } else {
                this.showAlert(data.message || 'Failed to generate API key', 'error');
            }
            
        } catch (error) {
            console.error('Error generating API key:', error);
            this.showAlert('Error generating API key', 'error');
        } finally {
            this.setButtonLoading('generate-api-key-btn', false);
        }
    },
    
    async regenerateApiKey() {
        if (!confirm('Are you sure you want to regenerate your API key? This will invalidate your current key and may break existing integrations.')) {
            return;
        }
        
        try {
            this.setButtonLoading('regenerate-api-key-btn', true);
            
            const response = await fetch('/api/auth/api-key/generate', {
                method: 'POST',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentApiKey = data.apiKey;
                this.showApiKey(data.apiKey);
                this.showAlert('API key regenerated successfully!', 'success');
            } else {
                this.showAlert(data.message || 'Failed to regenerate API key', 'error');
            }
            
        } catch (error) {
            console.error('Error regenerating API key:', error);
            this.showAlert('Error regenerating API key', 'error');
        } finally {
            this.setButtonLoading('regenerate-api-key-btn', false);
        }
    },
    
    async revokeApiKey() {
        if (!confirm('Are you sure you want to revoke your API key? This will disable all existing integrations using this key.')) {
            return;
        }
        
        try {
            this.setButtonLoading('revoke-api-key-btn', true);
            
            const response = await fetch('/api/auth/api-key', {
                method: 'DELETE',
                credentials: 'include'
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.currentApiKey = null;
                this.showNoApiKey();
                this.showAlert('API key revoked successfully', 'success');
            } else {
                this.showAlert(data.message || 'Failed to revoke API key', 'error');
            }
            
        } catch (error) {
            console.error('Error revoking API key:', error);
            this.showAlert('Error revoking API key', 'error');
        } finally {
            this.setButtonLoading('revoke-api-key-btn', false);
        }
    },
    
    copyApiKey() {
        if (!this.currentApiKey) return;
        
        const copyBtn = document.getElementById('copy-api-key');
        const icon = copyBtn.querySelector('i');
        const originalIcon = icon.className;
        
        // Use modern clipboard API if available
        if (navigator.clipboard) {
            navigator.clipboard.writeText(this.currentApiKey).then(() => {
                this.showCopySuccess(copyBtn, icon, originalIcon);
            }).catch(() => {
                this.fallbackCopy(copyBtn, icon, originalIcon);
            });
        } else {
            this.fallbackCopy(copyBtn, icon, originalIcon);
        }
    },
    
    fallbackCopy(copyBtn, icon, originalIcon) {
        const apiKeyInput = document.getElementById('api-key-value');
        apiKeyInput.select();
        document.execCommand('copy');
        this.showCopySuccess(copyBtn, icon, originalIcon);
    },
    
    showCopySuccess(copyBtn, icon, originalIcon) {
        this.showAlert('API key copied to clipboard!', 'success');
        
        // Animate button
        copyBtn.style.transform = 'scale(0.95)';
        setTimeout(() => {
            icon.className = 'ri-check-line';
            copyBtn.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            copyBtn.style.color = 'white';
            copyBtn.style.transform = 'scale(1)';
            copyBtn.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.4)';
        }, 100);
        
        setTimeout(() => {
            icon.className = originalIcon;
            copyBtn.style.background = '';
            copyBtn.style.color = '';
            copyBtn.style.boxShadow = '';
        }, 2000);
    },
    
    toggleApiKeyVisibility() {
        const input = document.getElementById('api-key-value');
        const icon = document.querySelector('#toggle-api-key-visibility i');
        
        if (input.type === 'password') {
            input.type = 'text';
            icon.className = 'ri-eye-off-line';
        } else {
            input.type = 'password';
            icon.className = 'ri-eye-line';
        }
    },
    
    copyCode(targetId) {
        const element = document.getElementById(targetId);
        if (!element) return;
        
        const text = element.textContent;
        const copyBtn = event.target.closest('.copy-code');
        
        // Use modern clipboard API if available
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).then(() => {
                this.showCodeCopySuccess(copyBtn);
            }).catch(() => {
                this.fallbackCodeCopy(text, copyBtn);
            });
        } else {
            this.fallbackCodeCopy(text, copyBtn);
        }
    },
    
    fallbackCodeCopy(text, btn) {
        // Create temporary textarea for fallback
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        this.showCodeCopySuccess(btn);
    },
    
    showCodeCopySuccess(btn) {
        const originalIcon = btn.innerHTML;
        
        // Animate button with ripple effect
        btn.style.transform = 'scale(0.95)';
        btn.style.transition = 'all 0.2s ease';
        
        setTimeout(() => {
            btn.innerHTML = '<i class="ri-check-line"></i>';
            btn.style.background = 'rgba(16, 185, 129, 0.3)';
            btn.style.color = '#10b981';
            btn.style.transform = 'scale(1.05)';
            btn.style.boxShadow = '0 0 20px rgba(16, 185, 129, 0.3)';
        }, 100);
        
        setTimeout(() => {
            btn.innerHTML = originalIcon;
            btn.style.background = '';
            btn.style.color = '';
            btn.style.transform = 'scale(1)';
            btn.style.boxShadow = '';
        }, 2000);
        
        this.showAlert('Code copied to clipboard!', 'success');
    },
    
    showLoading() {
        const loadingEl = document.getElementById('api-key-loading');
        const noKeyEl = document.getElementById('no-api-key');
        const hasKeyEl = document.getElementById('has-api-key');
        
        // Fade out existing content
        if (noKeyEl.style.display !== 'none') {
            noKeyEl.style.opacity = '0';
            setTimeout(() => {
                noKeyEl.style.display = 'none';
                loadingEl.style.display = 'flex';
                loadingEl.style.opacity = '0';
                setTimeout(() => loadingEl.style.opacity = '1', 50);
            }, 300);
        } else if (hasKeyEl.style.display !== 'none') {
            hasKeyEl.style.opacity = '0';
            setTimeout(() => {
                hasKeyEl.style.display = 'none';
                loadingEl.style.display = 'flex';
                loadingEl.style.opacity = '0';
                setTimeout(() => loadingEl.style.opacity = '1', 50);
            }, 300);
        } else {
            loadingEl.style.display = 'flex';
            loadingEl.style.opacity = '0';
            setTimeout(() => loadingEl.style.opacity = '1', 50);
        }
    },
    
    showNoApiKey() {
        const loadingEl = document.getElementById('api-key-loading');
        const noKeyEl = document.getElementById('no-api-key');
        const hasKeyEl = document.getElementById('has-api-key');
        
        // Fade out loading
        loadingEl.style.opacity = '0';
        hasKeyEl.style.display = 'none';
        
        setTimeout(() => {
            loadingEl.style.display = 'none';
            noKeyEl.style.display = 'block';
            noKeyEl.style.opacity = '0';
            noKeyEl.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                noKeyEl.style.opacity = '1';
                noKeyEl.style.transform = 'translateY(0)';
            }, 50);
        }, 300);
        
        // Update code examples with generic placeholder
        this.updateCodeExamples();
    },
    
    showApiKey(apiKey) {
        const loadingEl = document.getElementById('api-key-loading');
        const noKeyEl = document.getElementById('no-api-key');
        const hasKeyEl = document.getElementById('has-api-key');
        
        // Fade out current content
        loadingEl.style.opacity = '0';
        noKeyEl.style.display = 'none';
        
        setTimeout(() => {
            loadingEl.style.display = 'none';
            hasKeyEl.style.display = 'block';
            hasKeyEl.style.opacity = '0';
            hasKeyEl.style.transform = 'translateY(20px)';
            
            const input = document.getElementById('api-key-value');
            if (input) {
                input.value = apiKey;
            }
            
            // Update code examples with actual API key
            this.updateCodeExamples();
            
            setTimeout(() => {
                hasKeyEl.style.opacity = '1';
                hasKeyEl.style.transform = 'translateY(0)';
            }, 50);
        }, 300);
    },
    
    updateCodeExamples(apiKey) {
        const sdkScript = document.getElementById('sdk-script');
        if (sdkScript) {
            const currentDomain = window.location.origin;
            // Always show generic placeholder for better user experience
            sdkScript.innerHTML = `<code>&lt;script src="${currentDomain}/chatbot-sdk.js" data-api-key="YOUR_API_KEY_HERE"&gt;&lt;/script&gt;</code>`;
        }
    },
    
    showError(message) {
        document.getElementById('api-key-loading').style.display = 'none';
        document.getElementById('no-api-key').style.display = 'none';
        document.getElementById('has-api-key').style.display = 'none';
        
        // Show error state
        const statusDiv = document.getElementById('api-key-status');
        statusDiv.innerHTML = `
            <div class="error-state">
                <i class="ri-error-warning-line"></i>
                <h3>Error</h3>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="IntegrationsPage.loadApiKey()">
                    <i class="ri-refresh-line"></i>
                    Retry
                </button>
            </div>
        `;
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
                if (buttonId === 'generate-api-key-btn') {
                    icon.className = 'ri-add-line';
                } else if (buttonId === 'regenerate-api-key-btn') {
                    icon.className = 'ri-refresh-line';
                } else if (buttonId === 'revoke-api-key-btn') {
                    icon.className = 'ri-delete-bin-line';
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
    },
    
    initEnhancedInteractions() {
        // Add smooth scroll to anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });
        
        // Add intersection observer for fade-in animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.opacity = '1';
                    entry.target.style.transform = 'translateY(0)';
                }
            });
        }, observerOptions);
        
        // Observe sections for fade-in effect
        document.querySelectorAll('.section').forEach(section => {
            section.style.opacity = '0';
            section.style.transform = 'translateY(30px)';
            section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            observer.observe(section);
        });
        
        // Add ripple effect to buttons
        document.querySelectorAll('.btn, .icon-btn').forEach(button => {
            button.addEventListener('click', function(e) {
                const ripple = document.createElement('span');
                const rect = this.getBoundingClientRect();
                const size = Math.max(rect.width, rect.height);
                const x = e.clientX - rect.left - size / 2;
                const y = e.clientY - rect.top - size / 2;
                
                ripple.style.cssText = `
                    position: absolute;
                    width: ${size}px;
                    height: ${size}px;
                    left: ${x}px;
                    top: ${y}px;
                    background: rgba(255, 255, 255, 0.3);
                    border-radius: 50%;
                    transform: scale(0);
                    animation: ripple 0.6s linear;
                    pointer-events: none;
                `;
                
                this.style.position = 'relative';
                this.style.overflow = 'hidden';
                this.appendChild(ripple);
                
                setTimeout(() => {
                    ripple.remove();
                }, 600);
            });
        });
        
        // Add CSS for ripple animation
        if (!document.querySelector('#ripple-styles')) {
            const style = document.createElement('style');
            style.id = 'ripple-styles';
            style.textContent = `
                @keyframes ripple {
                    to {
                        transform: scale(4);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add loading animation to page
        document.body.style.opacity = '0';
        setTimeout(() => {
            document.body.style.transition = 'opacity 0.5s ease';
            document.body.style.opacity = '1';
        }, 100);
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
        const selector = document.getElementById('website-selector-integration');
        if (!selector) return;
        
        // Clear existing options
        selector.innerHTML = '<option value="">Select a website...</option>';
        
        // Store website data for theme extraction
        this.websiteData = {};
        
        // Add website options
        websites.forEach((site, index) => {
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
            
            // Auto-select the first website by default
            if (index === 0) {
                selector.value = site.url || site.id;
            }
        });
        
        // Update code examples after loading
        this.updateCodeExamples();
    },
    
    showNoWebsitesMessage() {
        const selector = document.getElementById('website-selector-integration');
        if (!selector) return;
        
        selector.innerHTML = '<option value="">No scraped websites available</option>';
        selector.disabled = true;
    },
    
    applyWebsiteConfiguration() {
        const websiteSelector = document.getElementById('website-selector-integration');
        
        if (!websiteSelector || !websiteSelector.value) {
            return; // No need to show error, just return silently
        }
        
        try {
            // Save the applied website configuration
            localStorage.setItem('chatflow-applied-website', websiteSelector.value);
            
            // Save applied theme to localStorage (default for integrations)
            localStorage.setItem('chatflow-applied-theme', 'default');
            
            // Save integration settings with default theme
            const selectedWebsiteOption = websiteSelector.options[websiteSelector.selectedIndex];
            this.saveIntegrationSettings({
                selectedWebsiteId: selectedWebsiteOption.getAttribute('data-site-id'),
                selectedWebsiteUrl: selectedWebsiteOption.value,
                themeChoice: 'default'
            });
            
            // Update code examples with selected website and default theme
            this.updateCodeExamples('default');
            
            // Show success message
            this.showAlert('Website selection applied! Visit the Configuration tab for theme options.', 'success');
            
        } catch (error) {
            console.error('Error applying website configuration:', error);
            this.showAlert('Error applying configuration', 'error');
        }
    },
    
    updateCodeExamples(selectedTheme = null) {
        const sdkScript = document.getElementById('sdk-script');
        const testHtml = document.getElementById('test-html');
        if (!sdkScript) return;
        
        const currentDomain = window.location.origin;
        
        // Use actual API key if available, otherwise show placeholder
        const apiKey = this.currentApiKey || 'YOUR_API_KEY_HERE';
        let scriptAttributes = `src="${currentDomain}/chatbot-sdk/dist/chatbot-sdk.js" data-api-key="${apiKey}"`;
        
        // Update the SDK script code block
        sdkScript.innerHTML = `<code>&lt;script ${scriptAttributes}&gt;&lt;/script&gt;</code>`;
        
        // Update the test HTML code block
        if (testHtml) {
            const testHtmlContent = `&lt;!DOCTYPE html&gt;
&lt;html lang="en"&gt;
&lt;head&gt;
    &lt;meta charset="UTF-8"&gt;
    &lt;meta name="viewport" content="width=device-width, initial-scale=1.0"&gt;
    &lt;title&gt;ChatFlow AI Test Page&lt;/title&gt;
&lt;/head&gt;
&lt;body&gt;
    &lt;h1&gt;Test ChatFlow AI Test SDK Integration:&lt;/h1&gt;
    &lt;!-- ChatFlow AI SDK --&gt;
    &lt;script ${scriptAttributes}&gt;
    &lt;/script&gt;
&lt;/body&gt;
&lt;/html&gt;`;
            
            testHtml.innerHTML = `<code>${testHtmlContent}</code>`;
        }
    },
    
    // Save selected website to localStorage
    saveWebsiteSelection() {
        const websiteSelector = document.getElementById('website-selector-integration');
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
        const websiteSelector = document.getElementById('website-selector-integration');
        
        if (savedWebsite && websiteSelector) {
            // Check if the saved website still exists in the options
            const option = Array.from(websiteSelector.options).find(opt => opt.value === savedWebsite);
            if (option) {
                websiteSelector.value = savedWebsite;
                this.updateCodeExamples();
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
        const websiteSelector = document.getElementById('website-selector-integration');
        if (websiteSelector) {
            websiteSelector.value = '';
        }
        
        // Update UI states
        this.updateCodeExamples();
        
        // Show notification about the reset
        this.showAlert('Selected website was deleted. Configuration reset to default.', 'info');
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
    }
};