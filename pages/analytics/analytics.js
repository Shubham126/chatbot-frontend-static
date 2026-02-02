// Debug: Check if script is loading
console.log('Analytics script loaded successfully');

const AnalyticsPage = {
    currentSite: null,
    isLoading: false,
    
    async init() {
        const container = document.getElementById('analytics-page');
        
        try {
            const response = await fetch('pages/analytics/analytics.html');
            const html = await response.text();
            container.innerHTML = html;
            
            // Initialize the dashboard
            await this.initializeDashboard();
        } catch (error) {
            console.error('Error loading analytics page:', error);
            this.showError('Failed to load analytics dashboard');
        }
    },

    async initializeDashboard() {
        // Load scraped sites
        await this.loadScrapedSites();
        
        // Set up event listeners
        this.setupEventListeners();
        
        // Check if we have sites
        const siteSelect = document.getElementById('siteSelect');
        if (siteSelect.options.length <= 1) {
            this.showNoData();
        }
    },

    setupEventListeners() {
        const siteSelect = document.getElementById('siteSelect');
        if (siteSelect) {
            siteSelect.addEventListener('change', (e) => {
                if (e.target.value) {
                    this.selectSite(e.target.value);
                } else {
                    this.clearDashboard();
                }
            });
        }
    },

    async loadScrapedSites() {
        try {
            const response = await fetch('/api/scraped-sites', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch scraped sites');
            }

            const data = await response.json();
            this.populateSiteDropdown(data.data || []);
        } catch (error) {
            console.error('Error loading scraped sites:', error);
            this.showError('Failed to load your websites');
        }
    },

    populateSiteDropdown(sites) {
        const siteSelect = document.getElementById('siteSelect');
        if (!siteSelect) return;

        // Clear existing options except the first one
        while (siteSelect.children.length > 1) {
            siteSelect.removeChild(siteSelect.lastChild);
        }

        sites.forEach(site => {
            const option = document.createElement('option');
            option.value = JSON.stringify({
                id: site.id,
                url: site.url,
                domain: site.domain,
                title: site.title
            });
            option.textContent = `${site.title} (${site.domain})`;
            siteSelect.appendChild(option);
        });
    },

    async selectSite(siteData) {
        try {
            this.currentSite = JSON.parse(siteData);
            this.showLoading();
            await this.loadAllAnalytics();
            this.showDashboard();
        } catch (error) {
            console.error('Error selecting site:', error);
            this.showError('Failed to load site analytics');
        }
    },

    async loadAllAnalytics() {
        if (!this.currentSite) return;

        const domain = this.currentSite.domain;
        
        // Load all data in parallel for better performance
        const promises = [
            this.checkSiteStatus(),
            this.loadDomainKeywords(domain),
            this.loadDomainAnalysis(domain),
            this.loadDomainBacklinks(domain),
            this.loadDomainPages(domain),
            this.loadKeywordSuggestions(domain)
        ];

        try {
            await Promise.allSettled(promises);
        } catch (error) {
            console.error('Error loading analytics:', error);
        }
    },

    async checkSiteStatus() {
        try {
            const response = await fetch(this.currentSite.url, { 
                method: 'HEAD',
                mode: 'no-cors'
            });
            
            this.updateSiteStatus('online', 'Just now');
        } catch (error) {
            this.updateSiteStatus('checking', 'Checking...');
        }
    },

    updateSiteStatus(status, lastChecked) {
        const statusElement = document.getElementById('siteStatus');
        const lastCheckedElement = document.getElementById('lastChecked');
        
        if (statusElement) {
            statusElement.className = `status-badge ${status}`;
            statusElement.textContent = status.charAt(0).toUpperCase() + status.slice(1);
        }
        
        if (lastCheckedElement) {
            lastCheckedElement.textContent = `Last checked: ${lastChecked}`;
        }
    },

    async loadDomainKeywords(domain) {
        try {
            const response = await fetch('/api/domain-keywords', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ domain })
            });

            if (!response.ok) throw new Error('Failed to fetch keywords');
            
            const data = await response.json();
            this.displayKeywords(data);
            this.updateStatCard('keywordCount', data.total_keywords_format || data.total_keywords || '--');
        } catch (error) {
            console.error('Error loading domain keywords:', error);
            this.showKeywordsError();
        }
    },

    async loadDomainAnalysis(domain) {
        try {
            const response = await fetch('/api/domain-analysis', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ domain })
            });

            if (!response.ok) throw new Error('Failed to fetch domain analysis');
            
            const data = await response.json();
            this.displayDomainMetrics(data);
        } catch (error) {
            console.error('Error loading domain analysis:', error);
            this.showDomainError();
        }
    },

    async loadDomainBacklinks(domain) {
        try {
            const response = await fetch('/api/domain-backlinks', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ domain })
            });

            if (!response.ok) throw new Error('Failed to fetch backlinks');
            
            const data = await response.json();
            this.displayBacklinks(data);
            this.updateStatCard('backlinkCount', data.backlinks?.length || '--');
        } catch (error) {
            console.error('Error loading domain backlinks:', error);
            this.showBacklinksError();
        }
    },

    async loadDomainPages(domain) {
        try {
            const response = await fetch('/api/domain-pages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ domain })
            });

            if (!response.ok) throw new Error('Failed to fetch pages');
            
            const data = await response.json();
            this.displayPages(data);
            
            // Count pages from the response
            const pageCount = Object.values(data)[0]?.length || '--';
            this.updateStatCard('pagesCount', pageCount);
        } catch (error) {
            console.error('Error loading domain pages:', error);
            this.showPagesError();
        }
    },

    async loadKeywordSuggestions(domain) {
        try {
            // Use the main domain as keyword for suggestions
            const response = await fetch('/api/keyword-data', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ keyword: domain })
            });

            if (!response.ok) throw new Error('Failed to fetch keyword suggestions');
            
            const data = await response.json();
            this.displaySuggestions(data);
            this.generateOpportunities(data);
        } catch (error) {
            console.error('Error loading keyword suggestions:', error);
            this.showSuggestionsError();
        }
    },

    displayKeywords(data) {
        const container = document.getElementById('keywordsList');
        if (!container) return;

        if (!data.data || data.data.length === 0) {
            container.innerHTML = `
                <div class="loading-placeholder">
                    No keywords data available
                </div>
            `;
            return;
        }

        const keywordsHtml = data.data.slice(0, 10).map(keyword => `
            <div class="keyword-item fade-in-up">
                <div class="keyword-info">
                    <h4>${keyword.keyword}</h4>
                    <p>Position: #${keyword.position}</p>
                </div>
                <div class="keyword-stats">
                    <span class="keyword-position">#${keyword.position}</span>
                    <span class="keyword-traffic">${keyword.etv_format} traffic</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = keywordsHtml;
    },

    displayDomainMetrics(data) {
        const container = document.getElementById('domainMetrics');
        if (!container) return;

        const metrics = [
            { label: 'Page Rank', value: data.mainData?.pageRank || '--' },
            { label: 'Domain Authority', value: data.mainData?.mozDomainAuthority || '--' },
            { label: 'Spam Score', value: data.mainData?.mozSpamScore || '--' },
            { label: 'SEO Rank', value: data.seoRank?.rank || '--' },
            { label: 'Total Links', value: data.seoRank?.totalLinks || '--' },
            { label: 'Unique Links', value: data.seoRank?.uniqueLinks || '--' }
        ];

        const metricsHtml = metrics.map(metric => `
            <div class="metric-item fade-in-up">
                <span class="metric-value">${metric.value}</span>
                <span class="metric-label">${metric.label}</span>
            </div>
        `).join('');

        container.innerHTML = metricsHtml;
    },

    displayBacklinks(data) {
        const container = document.getElementById('backlinksList');
        if (!container) return;

        if (!data.backlinks || data.backlinks.length === 0) {
            container.innerHTML = `
                <div class="loading-placeholder">
                    No backlinks data available
                </div>
            `;
            return;
        }

        const backlinksHtml = data.backlinks.slice(0, 8).map(backlink => `
            <div class="backlink-item fade-in-up">
                <div class="backlink-source">${backlink.domain_source}</div>
                <a href="${backlink.url_source}" target="_blank" class="backlink-url">
                    ${backlink.url_source}
                </a>
                <div class="backlink-stats">
                    <span>Anchor: "${backlink.anchor_text || 'No anchor'}"</span>
                    <span>Authority: ${this.formatNumber(backlink.harmonic_centrality)}</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = backlinksHtml;
    },

    displayPages(data) {
        const container = document.getElementById('pagesList');
        if (!container) return;

        // Get the first domain's pages (should be the requested domain)
        const pages = Object.values(data)[0];
        
        if (!pages || pages.length === 0) {
            container.innerHTML = `
                <div class="loading-placeholder">
                    No pages data available
                </div>
            `;
            return;
        }

        const pagesHtml = pages.slice(0, 8).map(page => `
            <div class="page-item fade-in-up">
                <div class="page-url">${page.url}</div>
                <div class="page-stats">
                    <span>Keywords: ${page.data.total_keywords_format}</span>
                    <span>Traffic: ${page.data.etv_format}</span>
                    </div>
            </div>
        `).join('');

        container.innerHTML = pagesHtml;
    },

    displaySuggestions(data) {
        const container = document.getElementById('suggestionsList');
        if (!container) return;

        if (!data.data_list || data.data_list.length === 0) {
            container.innerHTML = `
                <div class="loading-placeholder">
                    No keyword suggestions available
                </div>
            `;
            return;
        }

        // Flatten all suggestions and take the first few
        const allSuggestions = data.data_list.flat().filter(Boolean).slice(0, 10);
        
        const suggestionsHtml = allSuggestions.map(suggestion => `
            <div class="suggestion-item fade-in-up">
                <div class="suggestion-keyword">${suggestion}</div>
                <div class="suggestion-details">
                    <span>Potential keyword opportunity</span>
                </div>
            </div>
        `).join('');

        container.innerHTML = suggestionsHtml;
    },

    generateOpportunities(keywordData) {
        const container = document.getElementById('opportunitiesList');
        if (!container) return;

        const opportunities = [
            {
                title: "🎯 Target Long-tail Keywords",
                description: "Focus on specific, lower-competition keywords to improve ranking chances."
            },
            {
                title: "📝 Content Gap Analysis",
                description: "Create content around trending topics your competitors might be missing."
            },
            {
                title: "🔗 Internal Linking Strategy",
                description: "Improve internal linking to boost page authority and user navigation."
            },
            {
                title: "📱 Mobile Optimization",
                description: "Ensure your site is fully optimized for mobile devices and fast loading."
            },
            {
                title: "🏷️ Meta Description Updates",
                description: "Optimize meta descriptions to improve click-through rates from search results."
            }
        ];

        const opportunitiesHtml = opportunities.map(opp => `
            <div class="opportunity-item fade-in-up">
                <div class="opportunity-title">${opp.title}</div>
                <div class="opportunity-description">${opp.description}</div>
            </div>
        `).join('');

        container.innerHTML = opportunitiesHtml;
    },

    updateStatCard(id, value) {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = value;
        }
    },

    formatNumber(num) {
        if (!num) return '--';
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },

    showLoading() {
        document.getElementById('loadingState').style.display = 'flex';
        document.getElementById('noDataState').style.display = 'none';
        document.getElementById('dashboardContent').style.display = 'none';
        document.getElementById('errorState').style.display = 'none';
    },

    showDashboard() {
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('noDataState').style.display = 'none';
        document.getElementById('dashboardContent').style.display = 'block';
        document.getElementById('errorState').style.display = 'none';
    },

    showNoData() {
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('noDataState').style.display = 'flex';
        document.getElementById('dashboardContent').style.display = 'none';
        document.getElementById('errorState').style.display = 'none';
    },

    showError(message) {
        document.getElementById('loadingState').style.display = 'none';
        document.getElementById('noDataState').style.display = 'none';
        document.getElementById('dashboardContent').style.display = 'none';
        document.getElementById('errorState').style.display = 'flex';
        
        const errorMessage = document.getElementById('errorMessage');
        if (errorMessage) {
            errorMessage.textContent = message;
        }
    },

    clearDashboard() {
        this.currentSite = null;
        this.showNoData();
    },

    // Error handlers for individual sections
    showKeywordsError() {
        const container = document.getElementById('keywordsList');
        if (container) {
            container.innerHTML = '<div class="loading-placeholder">⚠️ Error loading keywords</div>';
        }
    },

    showDomainError() {
        const container = document.getElementById('domainMetrics');
        if (container) {
            container.innerHTML = '<div class="loading-placeholder">⚠️ Error loading domain metrics</div>';
        }
    },

    showBacklinksError() {
        const container = document.getElementById('backlinksList');
        if (container) {
            container.innerHTML = '<div class="loading-placeholder">⚠️ Error loading backlinks</div>';
        }
    },

    showPagesError() {
        const container = document.getElementById('pagesList');
        if (container) {
            container.innerHTML = '<div class="loading-placeholder">⚠️ Error loading pages</div>';
        }
    },

    showSuggestionsError() {
        const container = document.getElementById('suggestionsList');
        if (container) {
            container.innerHTML = '<div class="loading-placeholder">⚠️ Error loading suggestions</div>';
        }
    }
};

// Global functions for refresh buttons
function refreshKeywordData() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.loadDomainKeywords(AnalyticsPage.currentSite.domain);
    }
}

function refreshDomainData() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.loadDomainAnalysis(AnalyticsPage.currentSite.domain);
    }
}

function refreshBacklinkData() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.loadDomainBacklinks(AnalyticsPage.currentSite.domain);
    }
}

function refreshPagesData() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.loadDomainPages(AnalyticsPage.currentSite.domain);
    }
}

function refreshSuggestions() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.loadKeywordSuggestions(AnalyticsPage.currentSite.domain);
    }
}

function refreshOpportunities() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.generateOpportunities({});
    }
}

function retryLoad() {
    if (AnalyticsPage.currentSite) {
        AnalyticsPage.selectSite(JSON.stringify(AnalyticsPage.currentSite));
    } else {
        AnalyticsPage.initializeDashboard();
    }
}

// Debug: Verify AnalyticsPage is defined
console.log('AnalyticsPage object defined:', typeof AnalyticsPage);