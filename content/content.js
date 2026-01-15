// Smart AutoFill AI - Content Script with Sidebar UI
(function() {
  'use strict';

  // Prevent multiple injections
  if (window.smartAutofillInjected) return;
  window.smartAutofillInjected = true;

  // State
  let uploadedFiles = [];
  let extractedUserData = {};
  let scannedFields = [];
  let sidebarOpen = false;

  // Create and inject sidebar
  function createSidebar() {
    const sidebar = document.createElement('div');
    sidebar.id = 'smart-autofill-sidebar';
    sidebar.innerHTML = `
      <!-- Loading Overlay -->
      <div class="saf-loading" id="saf-loading">
        <div class="saf-spinner"></div>
        <p class="saf-loading-text" id="saf-loading-text">Processing...</p>
      </div>

      <!-- Header -->
      <div class="saf-header">
        <div class="saf-header-content">
          <div class="saf-logo">🎓</div>
          <div class="saf-title">
            <h1>UniApply AI</h1>
            <p>University Applications Made Easy</p>
          </div>
          <button class="saf-close-btn" id="saf-close-btn">✕</button>
        </div>
      </div>

      <!-- Content -->
      <div class="saf-content">
        <!-- Tabs -->
        <div class="saf-tabs">
          <button class="saf-tab active" data-tab="setup">⚙️ Setup</button>
          <button class="saf-tab" data-tab="data">📋 My Data</button>
          <button class="saf-tab" data-tab="fill">✨ AutoFill</button>
        </div>

        <!-- Setup Tab -->
        <div class="saf-tab-content active" id="tab-setup">
          <!-- API Key Section -->
          <div class="saf-section">
            <div class="saf-section-header">
              <div class="saf-section-icon">🔑</div>
              <span class="saf-section-title">API Configuration</span>
            </div>
            <div class="saf-card">
              <div class="saf-input-group">
                <input type="password" class="saf-input" id="saf-api-key" placeholder="Enter Gemini API Key">
                <button class="saf-btn saf-btn-primary" id="saf-save-api">Save</button>
              </div>
              <p class="saf-hint">Get your free key from <a href="https://makersuite.google.com/app/apikey" target="_blank">Google AI Studio</a></p>
              <div id="saf-api-status"></div>
            </div>
          </div>

          <!-- Upload Section -->
          <div class="saf-section">
            <div class="saf-section-header">
              <div class="saf-section-icon">📄</div>
              <span class="saf-section-title">Upload Documents</span>
            </div>
            <div class="saf-card">
              <div class="saf-upload-area" id="saf-upload-area">
                <input type="file" id="saf-file-input" multiple accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.txt">
                <span class="saf-upload-icon">📁</span>
                <p class="saf-upload-text">Drop files or click to upload</p>
                <p class="saf-upload-hint">Transcripts, GRE/TOEFL scores, Passport, Resume</p>
              </div>
              <div class="saf-file-list" id="saf-file-list"></div>
              <button class="saf-btn saf-btn-primary saf-btn-full" id="saf-process-docs" disabled>
                🔍 Process with AI
              </button>
            </div>
          </div>
        </div>

        <!-- Data Tab -->
        <div class="saf-tab-content" id="tab-data">
          <div class="saf-section">
            <div class="saf-section-header">
              <div class="saf-section-icon">👤</div>
              <span class="saf-section-title">Extracted Information</span>
              <span class="saf-badge success" id="saf-data-count">0 fields</span>
            </div>
            <div class="saf-card">
              <div class="saf-data-preview" id="saf-data-preview">
                <div class="saf-empty">
                  <div class="saf-empty-icon">📭</div>
                  <p class="saf-empty-text">No data yet. Upload documents to extract your info.</p>
                </div>
              </div>
              <div class="saf-btn-group">
                <button class="saf-btn saf-btn-secondary" id="saf-edit-data">✏️ Edit</button>
                <button class="saf-btn saf-btn-danger" id="saf-clear-data">🗑️ Clear</button>
              </div>
            </div>
          </div>
        </div>

        <!-- AutoFill Tab -->
        <div class="saf-tab-content" id="tab-fill">
          <div class="saf-section">
            <div class="saf-section-header">
              <div class="saf-section-icon">🔎</div>
              <span class="saf-section-title">Form Detection</span>
            </div>
            <div class="saf-card">
              <button class="saf-btn saf-btn-secondary saf-btn-full" id="saf-scan-page">
                🔎 Scan This Page
              </button>
              <div class="saf-scan-results" id="saf-scan-results"></div>
            </div>
          </div>

          <div class="saf-section">
            <div class="saf-section-header">
              <div class="saf-section-icon">✨</div>
              <span class="saf-section-title">Fill Form</span>
            </div>
            <div class="saf-card">
              <button class="saf-btn saf-btn-success saf-btn-full" id="saf-autofill" disabled>
                ✨ AutoFill Now
              </button>
              <p class="saf-hint" style="text-align: center; margin-top: 12px;">
                AI fills university application forms intelligently
              </p>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(sidebar);

    // Create toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'saf-toggle-btn';
    toggleBtn.innerHTML = `
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/>
      </svg>
      <span>UniApply</span>
    `;
    document.body.appendChild(toggleBtn);

    return { sidebar, toggleBtn };
  }

  // Initialize
  const { sidebar, toggleBtn } = createSidebar();
  
  // Load saved data
  loadSavedData();

  // Event Listeners
  toggleBtn.addEventListener('click', toggleSidebar);
  document.getElementById('saf-close-btn').addEventListener('click', closeSidebar);

  // Tab switching
  document.querySelectorAll('.saf-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // API Key
  document.getElementById('saf-save-api').addEventListener('click', saveApiKey);
  document.getElementById('saf-api-key').addEventListener('focus', function() {
    if (this.dataset.saved) {
      this.value = '';
      this.type = 'text';
    }
  });

  // File upload
  const uploadArea = document.getElementById('saf-upload-area');
  const fileInput = document.getElementById('saf-file-input');
  
  fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });
  uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    handleFiles(e.dataTransfer.files);
  });

  // Process documents
  document.getElementById('saf-process-docs').addEventListener('click', processDocuments);

  // Data management
  document.getElementById('saf-edit-data').addEventListener('click', editData);
  document.getElementById('saf-clear-data').addEventListener('click', clearData);

  // AutoFill
  document.getElementById('saf-scan-page').addEventListener('click', scanPage);
  document.getElementById('saf-autofill').addEventListener('click', performAutofill);

  // Listen for extension icon click
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggleSidebar') {
      toggleSidebar();
      sendResponse({ success: true });
    }
    return true;
  });

  // Functions
  function toggleSidebar() {
    sidebarOpen = !sidebarOpen;
    sidebar.classList.toggle('open', sidebarOpen);
    toggleBtn.classList.toggle('sidebar-open', sidebarOpen);
  }

  function closeSidebar() {
    sidebarOpen = false;
    sidebar.classList.remove('open');
    toggleBtn.classList.remove('sidebar-open');
  }

  function switchTab(tabId) {
    document.querySelectorAll('.saf-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.saf-tab-content').forEach(c => c.classList.remove('active'));
    document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
    document.getElementById(`tab-${tabId}`).classList.add('active');
  }

  async function loadSavedData() {
    try {
      const result = await chrome.storage.local.get(['apiKey', 'userData']);
      
      if (result.apiKey) {
        const apiInput = document.getElementById('saf-api-key');
        apiInput.value = '••••••••••••••••';
        apiInput.dataset.saved = 'true';
        showStatus('saf-api-status', '✓ API key configured', 'success');
      }
      
      if (result.userData && Object.keys(result.userData).length > 0) {
        extractedUserData = result.userData;
        displayExtractedData();
      }
    } catch (e) {
      console.error('Error loading saved data:', e);
    }
  }

  async function saveApiKey() {
    const apiInput = document.getElementById('saf-api-key');
    const saveBtn = document.getElementById('saf-save-api');
    const key = apiInput.value.trim();
    
    if (!key || key === '••••••••••••••••') {
      showStatus('saf-api-status', '✗ Please enter a valid API key', 'error');
      return;
    }

    // Disable button during save
    saveBtn.disabled = true;
    saveBtn.textContent = '...';
    showLoading('Validating API key...');

    try {
      // Test the API key with Gemini
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'Reply with: OK' }] }]
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Invalid API key');
      }

      // Save to Chrome storage
      await chrome.storage.local.set({ apiKey: key });
      
      // Update UI
      apiInput.value = '••••••••••••••••';
      apiInput.type = 'password';
      apiInput.dataset.saved = 'true';
      showStatus('saf-api-status', '✓ API key saved! You can now upload documents.', 'success');
      
    } catch (error) {
      console.error('API key error:', error);
      showStatus('saf-api-status', '✗ ' + (error.message || 'Invalid API key. Check and try again.'), 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Save';
      hideLoading();
    }
  }

  function handleFiles(files) {
    Array.from(files).forEach(file => {
      const validTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'];

      if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
        alert(`Unsupported file: ${file.name}`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        uploadedFiles.push({
          name: file.name,
          type: file.type,
          content: e.target.result.split(',')[1],
          size: file.size
        });
        updateFileList();
      };
      reader.readAsDataURL(file);
    });
  }

  function updateFileList() {
    const fileList = document.getElementById('saf-file-list');
    fileList.innerHTML = uploadedFiles.map((file, index) => `
      <div class="saf-file-item saf-animate-in">
        <span class="saf-file-icon">📄</span>
        <span class="saf-file-name">${file.name}</span>
        <button class="saf-file-remove" data-index="${index}">×</button>
      </div>
    `).join('');

    fileList.querySelectorAll('.saf-file-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        uploadedFiles.splice(parseInt(e.target.dataset.index), 1);
        updateFileList();
      });
    });

    document.getElementById('saf-process-docs').disabled = uploadedFiles.length === 0;
  }

  async function processDocuments() {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    if (!apiKey) {
      alert('Please save your Gemini API key first!');
      switchTab('setup');
      return;
    }

    showLoading('AI is extracting your data...');

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'processWithGemini',
        data: uploadedFiles,
        apiKey
      });

      if (response.success) {
        extractedUserData = { ...extractedUserData, ...response.data };
        await chrome.storage.local.set({ userData: extractedUserData });
        displayExtractedData();
        uploadedFiles = [];
        updateFileList();
        document.getElementById('saf-file-input').value = '';
        switchTab('data');
        showStatus('saf-api-status', '✓ Documents processed!', 'success');
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }

    hideLoading();
  }

  function displayExtractedData() {
    const preview = document.getElementById('saf-data-preview');
    const entries = Object.entries(extractedUserData);
    
    document.getElementById('saf-data-count').textContent = `${entries.length} fields`;

    if (entries.length === 0) {
      preview.innerHTML = `
        <div class="saf-empty">
          <div class="saf-empty-icon">📭</div>
          <p class="saf-empty-text">No data yet. Upload documents to extract your info.</p>
        </div>
      `;
      return;
    }

    preview.innerHTML = entries.map(([key, value]) => `
      <div class="saf-data-item">
        <span class="saf-data-label">${formatLabel(key)}</span>
        <span class="saf-data-value" title="${value}">${truncate(String(value), 25)}</span>
      </div>
    `).join('');
  }

  function formatLabel(key) {
    return key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase()).trim();
  }

  function truncate(str, len) {
    return str.length > len ? str.substring(0, len) + '...' : str;
  }

  async function editData() {
    const newData = prompt('Edit your data (JSON):', JSON.stringify(extractedUserData, null, 2));
    if (newData) {
      try {
        extractedUserData = JSON.parse(newData);
        await chrome.storage.local.set({ userData: extractedUserData });
        displayExtractedData();
      } catch (e) {
        alert('Invalid JSON format');
      }
    }
  }

  async function clearData() {
    if (confirm('Clear all saved data?')) {
      extractedUserData = {};
      await chrome.storage.local.remove('userData');
      displayExtractedData();
    }
  }

  function scanPage() {
    showLoading('Scanning form fields...');
    
    scannedFields = scanFormFields();
    highlightFields(scannedFields);

    const results = document.getElementById('saf-scan-results');
    
    if (scannedFields.length > 0) {
      results.innerHTML = `
        <div class="saf-field-count saf-animate-in">
          <span class="saf-field-count-number">${scannedFields.length}</span>
          <div>
            <div class="saf-field-count-text">fillable fields found</div>
            <div class="saf-hint">${scannedFields.slice(0, 3).map(f => f.label || f.name || f.type).join(', ')}${scannedFields.length > 3 ? '...' : ''}</div>
          </div>
        </div>
      `;
      document.getElementById('saf-autofill').disabled = Object.keys(extractedUserData).length === 0;
    } else {
      results.innerHTML = `<div class="saf-status info">No fillable fields found on this page</div>`;
    }

    hideLoading();
  }

  async function performAutofill() {
    const { apiKey } = await chrome.storage.local.get('apiKey');
    if (!apiKey) {
      alert('Please configure your API key first!');
      switchTab('setup');
      return;
    }

    if (scannedFields.length === 0) {
      alert('Please scan the page first!');
      return;
    }

    if (Object.keys(extractedUserData).length === 0) {
      alert('Please upload documents first!');
      switchTab('setup');
      return;
    }

    showLoading('AI is matching fields...');

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'matchFieldsWithGemini',
        fields: scannedFields,
        userData: extractedUserData,
        apiKey
      });

      if (response.success && response.data.length > 0) {
        fillFormFields(response.data);
        document.getElementById('saf-scan-results').innerHTML = `
          <div class="saf-status success saf-animate-in">
            ✨ Filled ${response.data.length} fields successfully!
          </div>
        `;
      } else {
        document.getElementById('saf-scan-results').innerHTML = `
          <div class="saf-status info">No matching fields found for your data</div>
        `;
      }
    } catch (error) {
      alert('Error: ' + error.message);
    }

    hideLoading();
  }

  // Form scanning functions
  function scanFormFields() {
    const fields = [];
    const selectors = [
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"])',
      'textarea',
      'select'
    ];

    document.querySelectorAll(selectors.join(', ')).forEach((el, index) => {
      if (!isVisible(el)) return;

      fields.push({
        index,
        tagName: el.tagName.toLowerCase(),
        type: el.type || 'text',
        id: el.id || '',
        name: el.name || '',
        placeholder: el.placeholder || '',
        label: findLabel(el),
        ariaLabel: el.getAttribute('aria-label') || '',
        autocomplete: el.getAttribute('autocomplete') || '',
        selector: generateSelector(el),
        options: el.tagName === 'SELECT' ? getSelectOptions(el) : null,
        context: getFieldContext(el)
      });
    });

    return fields;
  }

  function isVisible(el) {
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && 
           style.opacity !== '0' && el.offsetParent !== null;
  }

  function findLabel(el) {
    if (el.id) {
      const label = document.querySelector(`label[for="${el.id}"]`);
      if (label) return label.textContent.trim();
    }
    const parentLabel = el.closest('label');
    if (parentLabel) return parentLabel.textContent.replace(el.value, '').trim();
    const prev = el.previousElementSibling;
    if (prev && prev.tagName === 'LABEL') return prev.textContent.trim();
    return '';
  }

  function generateSelector(el) {
    if (el.id) return `#${CSS.escape(el.id)}`;
    if (el.name) {
      const selector = `${el.tagName.toLowerCase()}[name="${CSS.escape(el.name)}"]`;
      if (document.querySelectorAll(selector).length === 1) return selector;
    }
    const path = [];
    let current = el;
    while (current && current !== document.body) {
      let selector = current.tagName.toLowerCase();
      if (current.id) {
        path.unshift(`#${CSS.escape(current.id)}`);
        break;
      }
      const siblings = current.parentElement?.children || [];
      const sameTag = Array.from(siblings).filter(s => s.tagName === current.tagName);
      if (sameTag.length > 1) {
        selector += `:nth-of-type(${sameTag.indexOf(current) + 1})`;
      }
      path.unshift(selector);
      current = current.parentElement;
    }
    return path.join(' > ');
  }

  function getSelectOptions(select) {
    return Array.from(select.options).map(o => ({ value: o.value, text: o.textContent.trim() }));
  }

  function getFieldContext(el) {
    const context = [];
    const parent = el.closest('div, fieldset, section, form');
    if (parent) {
      const heading = parent.querySelector('h1, h2, h3, h4, h5, h6, legend');
      if (heading) context.push(heading.textContent.trim());
    }
    return context.join(' | ');
  }

  function highlightFields(fields) {
    fields.forEach(field => {
      try {
        const el = document.querySelector(field.selector);
        if (el) {
          el.style.outline = '2px dashed #6366f1';
          el.style.outlineOffset = '2px';
          setTimeout(() => {
            el.style.outline = '';
            el.style.outlineOffset = '';
          }, 3000);
        }
      } catch (e) {}
    });
  }

  function fillFormFields(matches) {
    matches.forEach(match => {
      try {
        const el = document.querySelector(match.fieldSelector);
        if (!el) return;

        el.focus();

        if (el.tagName === 'SELECT') {
          const options = Array.from(el.options);
          const option = options.find(o =>
            o.value.toLowerCase() === match.value.toLowerCase() ||
            o.textContent.trim().toLowerCase() === match.value.toLowerCase() ||
            o.value.toLowerCase().includes(match.value.toLowerCase()) ||
            match.value.toLowerCase().includes(o.value.toLowerCase())
          );
          if (option) {
            el.value = option.value;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } else if (el.type === 'checkbox' || el.type === 'radio') {
          const shouldCheck = ['true', 'yes', '1', 'on', el.value.toLowerCase()].includes(
            match.value.toString().toLowerCase()
          );
          if (el.checked !== shouldCheck) {
            el.checked = shouldCheck;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } else {
          el.value = match.value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }

        // Highlight filled
        el.style.boxShadow = '0 0 0 3px rgba(99, 102, 241, 0.5)';
        el.style.backgroundColor = 'rgba(99, 102, 241, 0.1)';
        setTimeout(() => {
          el.style.boxShadow = '';
          el.style.backgroundColor = '';
        }, 2000);
      } catch (e) {
        console.error('Error filling field:', e);
      }
    });
  }

  function showLoading(text) {
    document.getElementById('saf-loading-text').textContent = text;
    document.getElementById('saf-loading').classList.add('active');
  }

  function hideLoading() {
    document.getElementById('saf-loading').classList.remove('active');
  }

  function showStatus(elementId, message, type) {
    const el = document.getElementById(elementId);
    el.innerHTML = `<div class="saf-status ${type} saf-animate-in">${message}</div>`;
    setTimeout(() => el.innerHTML = '', 4000);
  }

})();
