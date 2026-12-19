// AI-Powered Email Agent - Frontend Logic

const state = {
    activeTab: 'dashboard',
    drafts: [],
    sentEmails: [],
    recentActivity: [],
    activeDraft: null,
    selectedTone: 'professional',
    previewMeta: null,
    activeInspectorThread: null
};

const DOM = {
    // Sidebar & Mobile
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    btnOpenSidebar: document.getElementById('btn-open-sidebar'),
    btnCloseSidebar: document.getElementById('btn-close-sidebar'),
    btnSidebarCompose: document.getElementById('btn-sidebar-compose'),

    // Navigation & Header
    menuItems: document.querySelectorAll('.menu-item'),
    panels: document.querySelectorAll('.tab-panel'),
    pageTitle: document.getElementById('page-title'),
    pageSubtitle: document.getElementById('page-subtitle'),
    btnRefreshData: document.getElementById('btn-refresh-data'),
    syncIcon: document.getElementById('sync-icon'),
    btnHeaderCompose: document.getElementById('btn-header-compose'),

    // Loader & Toasts
    globalLoader: document.getElementById('global-loader'),
    loaderText: document.getElementById('loader-text'),
    toastBox: document.getElementById('toast-box'),

    // Dashboard
    metricSentCount: document.getElementById('metric-sent-count'),
    metricDraftsCount: document.getElementById('metric-drafts-count'),
    metricThreadsHint: document.getElementById('metric-threads-hint'),
    cardMetricSent: document.getElementById('card-metric-sent'),
    cardMetricDrafts: document.getElementById('card-metric-drafts'),
    recentActivityTbody: document.getElementById('recent-activity-tbody'),
    qaWriteEmail: document.getElementById('qa-write-email'),
    qaCheckDrafts: document.getElementById('qa-check-drafts'),
    qaQuickCompose: document.getElementById('qa-quick-compose'),
    btnViewAllActivity: document.getElementById('btn-view-all-activity'),

    // AI Generator
    genPrompt: document.getElementById('gen-prompt'),
    genEmail: document.getElementById('gen-email'),
    genThreadId: document.getElementById('gen-thread-id'),
    tonePills: document.querySelectorAll('#tone-pills .tone-pill'),
    btnGeneratePreviewOnly: document.getElementById('btn-generate-preview-only'),
    btnGenerateSave: document.getElementById('btn-generate-save'),
    previewBadge: document.getElementById('preview-badge'),
    previewPlaceholder: document.getElementById('preview-placeholder'),
    previewActual: document.getElementById('preview-actual'),
    previewSubject: document.getElementById('preview-subject'),
    previewBody: document.getElementById('preview-body'),
    btnCopyPreviewSubject: document.getElementById('btn-copy-preview-subject'),
    btnCopyPreviewBody: document.getElementById('btn-copy-preview-body'),
    btnPreviewOpenDrafts: document.getElementById('btn-preview-open-drafts'),
    btnPreviewSendNow: document.getElementById('btn-preview-send-now'),
    suggestionChips: document.querySelectorAll('.chip-btn'),

    // Drafts Manager
    draftsSplitContainer: document.getElementById('drafts-split-container'),
    draftsCountLabel: document.getElementById('drafts-count-label'),
    draftsSearchInput: document.getElementById('drafts-search-input'),
    draftsListContainer: document.getElementById('drafts-list-container'),
    draftEditorPlaceholder: document.getElementById('draft-editor-placeholder'),
    draftEditorWorkspace: document.getElementById('draft-editor-workspace'),
    btnBackToDrafts: document.getElementById('btn-back-to-drafts'),
    editorRecipient: document.getElementById('editor-recipient'),
    editorThreadId: document.getElementById('editor-thread-id'),
    editorUnsavedBadge: document.getElementById('editor-unsaved-badge'),
    btnViewDraftThread: document.getElementById('btn-view-draft-thread'),
    editorSubject: document.getElementById('editor-subject'),
    editorBody: document.getElementById('editor-body'),
    editorCharCounter: document.getElementById('editor-char-counter'),
    refineInstructions: document.getElementById('refine-instructions'),
    refineQuickChips: document.querySelectorAll('.mini-chip'),
    btnRefineDraft: document.getElementById('btn-refine-draft'),
    btnDeleteDraft: document.getElementById('btn-delete-draft'),
    btnSaveDraftChanges: document.getElementById('btn-save-draft-changes'),
    btnSendDraft: document.getElementById('btn-send-draft'),
    draftsCountBadge: document.getElementById('drafts-count-badge'),

    // Sent History
    sentCountLabel: document.getElementById('sent-count-label'),
    sentSearchInput: document.getElementById('sent-search-input'),
    sentEmailsTbody: document.getElementById('sent-emails-tbody'),

    // Modals
    composeModal: document.getElementById('compose-modal'),
    composeTo: document.getElementById('compose-to'),
    composeThreadId: document.getElementById('compose-thread-id'),
    composeSubject: document.getElementById('compose-subject'),
    composeBody: document.getElementById('compose-body'),
    btnComposeSaveDraft: document.getElementById('btn-compose-save-draft'),
    btnComposeSend: document.getElementById('btn-compose-send'),

    threadModal: document.getElementById('thread-modal'),
    threadMetaBanner: document.getElementById('thread-meta-banner'),
    threadMessagesContainer: document.getElementById('thread-messages-container'),
    btnThreadFollowUp: document.getElementById('btn-thread-follow-up'),

    confirmModal: document.getElementById('confirm-modal'),
    confirmModalTitle: document.getElementById('confirm-modal-title'),
    confirmModalMessage: document.getElementById('confirm-modal-message'),
    btnConfirmOk: document.getElementById('btn-confirm-ok'),
    btnConfirmCancel: document.getElementById('btn-confirm-cancel'),
    btnConfirmClose: document.getElementById('btn-confirm-close')
};

// ==========================================
// UI Helpers
// ==========================================

function showLoader(show, text = 'AI Agent is thinking...') {
    if (DOM.globalLoader) {
        DOM.loaderText.textContent = text;
        DOM.globalLoader.style.display = show ? 'flex' : 'none';
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const iconMap = {
        success: 'fa-circle-check',
        error: 'fa-circle-exclamation',
        warning: 'fa-triangle-exclamation',
        info: 'fa-circle-info'
    };
    const iconClass = iconMap[type] || 'fa-circle-info';

    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <span class="toast-message">${escapeHTML(message)}</span>
    `;

    DOM.toastBox.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('leaving');
        toast.addEventListener('animationend', () => toast.remove());
    }, 3800);
}

function confirmAction({ title = 'Confirm Action', message = 'Are you sure?', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise((resolve) => {
        DOM.confirmModalTitle.innerHTML = `<i class="fa-solid ${danger ? 'fa-triangle-exclamation' : 'fa-circle-question'}"></i> ${escapeHTML(title)}`;
        DOM.confirmModalMessage.textContent = message;
        DOM.btnConfirmOk.textContent = confirmText;
        DOM.btnConfirmOk.className = danger ? 'btn btn-danger' : 'btn btn-primary';

        DOM.confirmModal.style.display = 'flex';

        const cleanup = (result) => {
            DOM.confirmModal.style.display = 'none';
            DOM.btnConfirmOk.removeEventListener('click', onOk);
            DOM.btnConfirmCancel.removeEventListener('click', onCancel);
            DOM.btnConfirmClose.removeEventListener('click', onCancel);
            resolve(result);
        };

        const onOk = () => cleanup(true);
        const onCancel = () => cleanup(false);

        DOM.btnConfirmOk.addEventListener('click', onOk);
        DOM.btnConfirmCancel.addEventListener('click', onCancel);
        DOM.btnConfirmClose.addEventListener('click', onCancel);
    });
}

async function copyText(text, buttonEl) {
    if (!text) return;
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard', 'info');
        if (buttonEl) {
            const orig = buttonEl.innerHTML;
            buttonEl.innerHTML = '<i class="fa-solid fa-check"></i> Copied';
            setTimeout(() => { buttonEl.innerHTML = orig; }, 1600);
        }
    } catch {
        showToast('Could not copy text', 'error');
    }
}

function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>'"]/g, (tag) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[tag] || tag));
}

function formatDateTime(isoString) {
    if (!isoString) return 'N/A';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'N/A';
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// ==========================================
// API Request Wrapper
// ==========================================

async function apiRequest(url, options = {}) {
    const headers = {
        'Accept': 'application/json, text/plain, */*',
        ...(options.headers || {})
    };

    if (options.body && typeof options.body === 'string' && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, { ...options, headers });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `API error ${response.status}`);
    }

    if (response.status === 204) return null;

    const rawText = await response.text();
    if (!rawText) return null;

    try {
        return JSON.parse(rawText);
    } catch {
        return rawText;
    }
}

// ==========================================
// Data Synchronization
// ==========================================

async function syncDrafts() {
    try {
        state.drafts = await apiRequest('/api/email/drafts');
        const count = state.drafts.length;

        if (count > 0) {
            DOM.draftsCountBadge.textContent = count;
            DOM.draftsCountBadge.style.display = 'inline-flex';
        } else {
            DOM.draftsCountBadge.style.display = 'none';
        }

        DOM.metricDraftsCount.textContent = count;
        DOM.draftsCountLabel.textContent = `${count} Draft${count !== 1 ? 's' : ''}`;
    } catch (e) {
        console.error(e);
        showToast('Failed to load drafts', 'error');
    }
}

async function syncSentEmails() {
    try {
        state.sentEmails = await apiRequest('/api/email/sent');
        const count = state.sentEmails.length;
        DOM.metricSentCount.textContent = count;
        DOM.sentCountLabel.textContent = `${count} Email${count !== 1 ? 's' : ''}`;
    } catch (e) {
        console.error(e);
        showToast('Failed to load sent history', 'error');
    }
}

async function refreshAllData(silent = false) {
    if (!silent) {
        DOM.syncIcon.classList.add('spinning');
        showLoader(true, 'Syncing workspace...');
    }
    try {
        await Promise.all([syncDrafts(), syncSentEmails()]);

        const combined = [
            ...state.drafts.map((d) => ({ ...d, type: 'Draft' })),
            ...state.sentEmails.map((s) => ({ ...s, type: 'Sent' }))
        ];
        combined.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
        state.recentActivity = combined.slice(0, 6);

        const uniqueThreads = new Set(combined.map((c) => c.threadId).filter(Boolean));
        if (DOM.metricThreadsHint) {
            const tc = uniqueThreads.size;
            DOM.metricThreadsHint.textContent = `${tc} active thread${tc !== 1 ? 's' : ''} tracked`;
        }

        renderRecentActivityTable();
        renderDraftsList(DOM.draftsSearchInput.value);
        renderSentEmailsTable(DOM.sentSearchInput.value);

        if (!silent) showToast('Data synchronized', 'success');
    } catch (e) {
        console.error(e);
        if (!silent) showToast('Sync failed', 'error');
    } finally {
        if (!silent) {
            DOM.syncIcon.classList.remove('spinning');
            showLoader(false);
        }
    }
}

// ==========================================
// Rendering Modules
// ==========================================

function renderRecentActivityTable() {
    const tbody = DOM.recentActivityTbody;
    tbody.innerHTML = '';

    if (state.recentActivity.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-row">
                <td colspan="5">No recent email activity recorded yet.</td>
            </tr>
        `;
        return;
    }

    state.recentActivity.forEach((activity) => {
        const row = document.createElement('tr');
        row.className = 'clickable-row';
        row.title = activity.status === 'draft' ? 'Open in Drafts Manager' : 'Inspect email & thread';

        let statusClass = 'draft';
        if (activity.status === 'sent') statusClass = 'sent';
        else if (activity.status === 'received') statusClass = 'received';
        else if (activity.status === 'failed') statusClass = 'failed';

        const roleClass = activity.role === 'agent' ? 'agent' : 'user';

        row.innerHTML = `
            <td class="cell-recipient">${escapeHTML(activity.email || 'Unknown')}</td>
            <td class="cell-subject">${escapeHTML(activity.subject || '(No Subject)')}</td>
            <td><span class="role-pill ${roleClass}">${escapeHTML(activity.role || 'agent')}</span></td>
            <td><span class="status-pill ${statusClass}">${escapeHTML(activity.status || 'draft')}</span></td>
            <td class="cell-date">${formatDateTime(activity.timestamp)}</td>
        `;

        row.addEventListener('click', () => {
            if (activity.status === 'draft') {
                switchTab('drafts');
                selectDraft(activity);
            } else {
                openEmailOrThreadInspector(activity);
            }
        });

        tbody.appendChild(row);
    });
}

function renderDraftsList(filterText = '') {
    const container = DOM.draftsListContainer;
    container.innerHTML = '';

    const text = (filterText || '').toLowerCase();
    const filtered = state.drafts.filter((draft) =>
        (draft.email && draft.email.toLowerCase().includes(text)) ||
        (draft.subject && draft.subject.toLowerCase().includes(text)) ||
        (draft.message && draft.message.toLowerCase().includes(text))
    );

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-list-state">
                <i class="fa-solid fa-box-open"></i>
                <p>${filterText ? 'No matching drafts found.' : 'No drafts available. Use AI Generator or Quick Compose to create one!'}</p>
            </div>
        `;
        return;
    }

    filtered.forEach((draft) => {
        const isActive = state.activeDraft && state.activeDraft.id === draft.id;
        const isReply = draft.subject && draft.subject.toLowerCase().startsWith('re:');
        const card = document.createElement('div');
        card.className = `list-item-card ${isActive ? 'active' : ''}`;

        card.innerHTML = `
            <div class="item-card-header">
                <span class="item-card-title">${escapeHTML(draft.email || 'No Recipient')}</span>
                <span class="item-card-date">${formatDateTime(draft.timestamp)}</span>
            </div>
            <div class="item-card-subject-row">
                ${isReply ? '<span class="reply-tag">Reply</span>' : ''}
                <div class="item-card-subject">${escapeHTML(draft.subject || '(No Subject)')}</div>
            </div>
            <div class="item-card-snippet">${escapeHTML(draft.message || '(Empty message)')}</div>
        `;

        card.addEventListener('click', () => selectDraft(draft));
        container.appendChild(card);
    });
}

function updateDraftStatsAndDirtyState() {
    const body = DOM.editorBody.value || '';
    const trimmed = body.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    DOM.editorCharCounter.textContent = `${words} word${words !== 1 ? 's' : ''} · ${body.length} chars`;

    if (state.activeDraft) {
        const dirty =
            DOM.editorSubject.value !== (state.activeDraft.subject || '') ||
            DOM.editorBody.value !== (state.activeDraft.message || '');
        DOM.editorUnsavedBadge.style.display = dirty ? 'inline-flex' : 'none';
    }
}

function selectDraft(draft) {
    state.activeDraft = { ...draft };

    DOM.draftEditorPlaceholder.style.display = 'none';
    DOM.draftEditorWorkspace.style.display = 'flex';
    DOM.draftsSplitContainer.classList.add('mobile-editing');

    DOM.editorRecipient.textContent = draft.email || 'Not specified';
    DOM.editorThreadId.textContent = draft.threadId || 'None';
    DOM.editorSubject.value = draft.subject || '';
    DOM.editorBody.value = draft.message || '';
    DOM.refineInstructions.value = '';
    DOM.btnViewDraftThread.style.display = draft.threadId ? 'inline-flex' : 'none';

    updateDraftStatsAndDirtyState();
    renderDraftsList(DOM.draftsSearchInput.value);
}

function clearDraftEditor() {
    state.activeDraft = null;
    DOM.draftEditorWorkspace.style.display = 'none';
    DOM.draftEditorPlaceholder.style.display = 'flex';
    DOM.draftsSplitContainer.classList.remove('mobile-editing');
}

function renderSentEmailsTable(filterText = '') {
    const tbody = DOM.sentEmailsTbody;
    tbody.innerHTML = '';

    const text = (filterText || '').toLowerCase();
    const filtered = state.sentEmails.filter((email) =>
        (email.email && email.email.toLowerCase().includes(text)) ||
        (email.subject && email.subject.toLowerCase().includes(text)) ||
        (email.message && email.message.toLowerCase().includes(text))
    );

    if (filtered.length === 0) {
        tbody.innerHTML = `
            <tr class="empty-row">
                <td colspan="5">${filterText ? 'No matching sent emails found.' : 'No emails sent yet.'}</td>
            </tr>
        `;
        return;
    }

    filtered.forEach((email) => {
        const row = document.createElement('tr');
        row.className = 'clickable-row';
        row.title = 'Click to view full email & thread';

        row.innerHTML = `
            <td class="cell-recipient">${escapeHTML(email.email || 'N/A')}</td>
            <td class="cell-subject text-bold">${escapeHTML(email.subject || '(No Subject)')}</td>
            <td><span class="item-card-snippet">${escapeHTML(email.message || '')}</span></td>
            <td><span class="status-pill sent">sent</span></td>
            <td class="cell-date">${formatDateTime(email.timestamp)}</td>
        `;

        row.addEventListener('click', () => openEmailOrThreadInspector(email));
        tbody.appendChild(row);
    });
}

// ==========================================
// Navigation & Drawer
// ==========================================

function openMobileSidebar(open) {
    DOM.sidebar.classList.toggle('open', open);
    DOM.sidebarBackdrop.classList.toggle('open', open);
}

function switchTab(tabId) {
    state.activeTab = tabId;
    openMobileSidebar(false);

    DOM.menuItems.forEach((item) => {
        item.classList.toggle('active', item.getAttribute('data-tab') === tabId);
    });

    DOM.panels.forEach((panel) => {
        panel.classList.toggle('active', panel.id === `panel-${tabId}`);
    });

    const titles = {
        dashboard: ['Dashboard', 'Overview of your automated email tasks'],
        generator: ['AI Email Writer', 'Generate professional emails in seconds'],
        drafts: ['Drafts Manager', 'Review, inspect threads, refine with AI, and dispatch'],
        sent: ['Sent Mail History', 'Audit log of all dispatched emails']
    };

    const [titleText, subtitleText] = titles[tabId] || titles.dashboard;
    DOM.pageTitle.textContent = titleText;
    DOM.pageSubtitle.textContent = subtitleText;

    if (tabId === 'drafts') renderDraftsList(DOM.draftsSearchInput.value);
    if (tabId === 'sent') renderSentEmailsTable(DOM.sentSearchInput.value);
}

// ==========================================
// AI Generator Handlers
// ==========================================

function showGeneratedPreview({ subject, body, email, threadId, savedToDrafts }) {
    state.previewMeta = { email, threadId, subject, body, savedToDrafts };

    DOM.previewSubject.textContent = subject || '(No Subject)';
    DOM.previewBody.textContent = body || '';

    DOM.previewPlaceholder.style.display = 'none';
    DOM.previewActual.style.display = 'none';
    void DOM.previewActual.offsetHeight;
    DOM.previewActual.style.display = 'flex';

    DOM.previewBadge.className = 'preview-status';
    void DOM.previewBadge.offsetHeight;
    if (savedToDrafts) {
        DOM.previewBadge.textContent = 'Draft Saved';
        DOM.previewBadge.className = 'preview-status ready';
    } else {
        DOM.previewBadge.textContent = 'Preview Only';
        DOM.previewBadge.className = 'preview-status has-content';
    }

    DOM.previewActual.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function buildEffectivePrompt(rawPrompt) {
    return `${rawPrompt}\n\nTone: ${state.selectedTone}.`;
}

async function handleGeneratePreviewOnly() {
    const rawPrompt = DOM.genPrompt.value.trim();
    const email = DOM.genEmail.value.trim();
    const threadId = DOM.genThreadId.value.trim() || null;

    if (!rawPrompt) {
        showToast('Please enter instructions or a prompt', 'warning');
        return;
    }

    showLoader(true, 'AI is generating email preview...');
    try {
        const result = await apiRequest('/api/email/generate', {
            method: 'POST',
            body: JSON.stringify({ prompt: buildEffectivePrompt(rawPrompt) })
        });

        showGeneratedPreview({
            subject: result.subject,
            body: result.body,
            email,
            threadId,
            savedToDrafts: false
        });
        showToast('Preview generated (not yet saved as draft)', 'info');
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to generate preview', 'error');
    } finally {
        showLoader(false);
    }
}

async function handleGenerateAndSave() {
    const rawPrompt = DOM.genPrompt.value.trim();
    const email = DOM.genEmail.value.trim();
    const threadId = DOM.genThreadId.value.trim() || null;

    if (!rawPrompt) {
        showToast('Please enter a prompt or instruction', 'warning');
        return;
    }
    if (!email) {
        showToast('Recipient email is required to save a draft', 'warning');
        DOM.genEmail.focus();
        return;
    }

    showLoader(true, 'AI is generating and saving draft...');
    try {
        const draft = await apiRequest('/api/email/generate-save', {
            method: 'POST',
            body: JSON.stringify({
                prompt: buildEffectivePrompt(rawPrompt),
                email,
                threadId
            })
        });

        DOM.genPrompt.value = '';
        showGeneratedPreview({
            subject: draft.subject,
            body: draft.body,
            email,
            threadId,
            savedToDrafts: true
        });
        showToast('Draft generated and saved!', 'success');
        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to generate and save draft', 'error');
    } finally {
        showLoader(false);
    }
}

async function handleSendFromPreview() {
    if (!state.previewMeta) return;
    const { email, subject, body, threadId, savedToDrafts } = state.previewMeta;
    const recipient = email || DOM.genEmail.value.trim();

    if (!recipient) {
        showToast('Please enter a recipient email first', 'warning');
        DOM.genEmail.focus();
        return;
    }

    const ok = await confirmAction({
        title: 'Send Email Now',
        message: `Dispatch "${subject || '(No Subject)'}" to ${recipient}?`,
        confirmText: 'Send Email'
    });
    if (!ok) return;

    showLoader(true, 'Sending email...');
    try {
        if (savedToDrafts) {
            const matchingDraft = state.drafts.find(
                (d) => d.email === recipient && d.subject === subject && d.message === body
            );
            if (matchingDraft) {
                await apiRequest('/api/email/draft/send', {
                    method: 'POST',
                    body: JSON.stringify({ conversationId: matchingDraft.id })
                });
            } else {
                await apiRequest('/api/email/send', {
                    method: 'POST',
                    body: JSON.stringify({ to: recipient, subject, body, threadId })
                });
            }
        } else {
            await apiRequest('/api/email/send', {
                method: 'POST',
                body: JSON.stringify({ to: recipient, subject, body, threadId })
            });
        }

        showToast(`Email sent to ${recipient}!`, 'success');
        DOM.previewPlaceholder.style.display = 'flex';
        DOM.previewActual.style.display = 'none';
        DOM.previewBadge.textContent = 'Empty';
        DOM.previewBadge.className = 'preview-status';
        state.previewMeta = null;

        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to send email', 'error');
    } finally {
        showLoader(false);
    }
}

// ==========================================
// Drafts Manager Handlers
// ==========================================

async function handleRefineDraft() {
    if (!state.activeDraft) return;
    const instructions = DOM.refineInstructions.value.trim();

    if (!instructions) {
        showToast('Please enter refinement instructions', 'warning');
        DOM.refineInstructions.focus();
        return;
    }

    showLoader(true, 'AI is refining your draft...');
    try {
        const updated = await apiRequest('/api/email/draft/refine', {
            method: 'POST',
            body: JSON.stringify({
                draftId: state.activeDraft.id,
                instructions
            })
        });

        state.activeDraft = updated;
        DOM.editorSubject.value = updated.subject || '';
        DOM.editorBody.value = updated.message || '';
        DOM.refineInstructions.value = '';

        updateDraftStatsAndDirtyState();
        showToast('Draft refined by AI!', 'success');
        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Refinement failed', 'error');
    } finally {
        showLoader(false);
    }
}

async function handleDeleteDraft() {
    if (!state.activeDraft) return;
    if (state.activeDraft.id === null || state.activeDraft.id === undefined) {
        showToast('Cannot delete: draft has no valid ID', 'error');
        return;
    }

    const ok = await confirmAction({
        title: 'Delete Draft',
        message: `Are you sure you want to permanently delete the draft for ${state.activeDraft.email || 'this recipient'}?`,
        confirmText: 'Delete Draft',
        danger: true
    });
    if (!ok) return;

    showLoader(true, 'Deleting draft...');
    try {
        await apiRequest(`/api/email/draft/${state.activeDraft.id}`, { method: 'DELETE' });
        showToast('Draft deleted', 'success');
        clearDraftEditor();
        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to delete draft', 'error');
    } finally {
        showLoader(false);
    }
}

async function handleSaveDraftChanges() {
    if (!state.activeDraft) return;

    const subject = DOM.editorSubject.value.trim();
    const body = DOM.editorBody.value.trim();
    const recipient = state.activeDraft.email;
    const threadId = state.activeDraft.threadId;
    const oldId = state.activeDraft.id;

    showLoader(true, 'Saving draft changes...');
    try {
        await apiRequest('/api/email/draft/save-custom', {
            method: 'POST',
            body: JSON.stringify({ to: recipient, subject, body, threadId })
        });

        await apiRequest(`/api/email/draft/${oldId}`, { method: 'DELETE' });
        await refreshAllData(true);

        const refreshedDraft = state.drafts.find(
            (d) => d.email === recipient && d.subject === subject && d.message === body
        );
        if (refreshedDraft) {
            selectDraft(refreshedDraft);
        } else {
            clearDraftEditor();
        }

        showToast('Draft changes saved!', 'success');
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to save draft changes', 'error');
    } finally {
        showLoader(false);
    }
}

async function handleSendDraft() {
    if (!state.activeDraft) return;

    const editedSubject = DOM.editorSubject.value.trim();
    const editedBody = DOM.editorBody.value.trim();
    const ok = await confirmAction({
        title: 'Send Draft Email',
        message: `Send "${editedSubject || '(No Subject)'}" to ${state.activeDraft.email}?`,
        confirmText: 'Send Email'
    });
    if (!ok) return;

    const isSubjectEdited = editedSubject !== (state.activeDraft.subject || '');
    const isBodyEdited = editedBody !== (state.activeDraft.message || '');

    showLoader(true, 'Sending email...');
    try {
        if (isSubjectEdited || isBodyEdited) {
            await apiRequest('/api/email/send', {
                method: 'POST',
                body: JSON.stringify({
                    to: state.activeDraft.email,
                    subject: editedSubject,
                    body: editedBody,
                    threadId: state.activeDraft.threadId
                })
            });

            await apiRequest(`/api/email/draft/${state.activeDraft.id}`, { method: 'DELETE' });
            showToast('Edited draft sent successfully!', 'success');
        } else {
            await apiRequest('/api/email/draft/send', {
                method: 'POST',
                body: JSON.stringify({ conversationId: state.activeDraft.id })
            });
            showToast('Draft sent successfully!', 'success');
        }

        clearDraftEditor();
        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Failed to send email', 'error');
    } finally {
        showLoader(false);
    }
}

// ==========================================
// Quick Compose & Thread Inspector Modals
// ==========================================

function openComposeModal({ to = '', threadId = '', subject = '', body = '' } = {}) {
    DOM.composeTo.value = to;
    DOM.composeThreadId.value = threadId;
    DOM.composeSubject.value = subject;
    DOM.composeBody.value = body;
    DOM.composeModal.style.display = 'flex';
    DOM.composeTo.focus();
}

async function handleComposeAction(sendImmediately) {
    const to = DOM.composeTo.value.trim();
    const threadId = DOM.composeThreadId.value.trim() || null;
    const subject = DOM.composeSubject.value.trim();
    const body = DOM.composeBody.value.trim();

    if (!to) {
        showToast('Recipient email is required', 'warning');
        DOM.composeTo.focus();
        return;
    }
    if (!subject || !body) {
        showToast('Please enter both subject and message body', 'warning');
        return;
    }

    showLoader(true, sendImmediately ? 'Sending email...' : 'Saving draft...');
    try {
        const endpoint = sendImmediately ? '/api/email/send' : '/api/email/draft/save-custom';
        await apiRequest(endpoint, {
            method: 'POST',
            body: JSON.stringify({ to, subject, body, threadId })
        });

        DOM.composeModal.style.display = 'none';
        showToast(sendImmediately ? `Email sent to ${to}!` : 'Custom draft saved!', 'success');
        await refreshAllData(true);
    } catch (e) {
        console.error(e);
        showToast(e.message || (sendImmediately ? 'Failed to send email' : 'Failed to save draft'), 'error');
    } finally {
        showLoader(false);
    }
}

async function openEmailOrThreadInspector(record) {
    state.activeInspectorThread = {
        threadId: record.threadId || null,
        email: record.email || '',
        subject: record.subject || ''
    };

    DOM.threadMetaBanner.innerHTML = `
        <div><strong>Participant:</strong> ${escapeHTML(record.email || 'Unknown')}</div>
        <div><strong>Thread ID:</strong> <code class="meta-code">${escapeHTML(record.threadId || 'Single Message')}</code></div>
    `;
    DOM.threadMessagesContainer.innerHTML = '<div class="empty-list-state"><p>Loading conversation...</p></div>';
    DOM.threadModal.style.display = 'flex';

    let messages = [record];
    if (record.threadId) {
        try {
            const fetched = await apiRequest(`/api/email/thread/${encodeURIComponent(record.threadId)}`);
            if (Array.isArray(fetched) && fetched.length > 0) {
                messages = fetched;
            }
        } catch (e) {
            console.warn('Could not fetch thread, showing single message:', e);
        }
    }

    DOM.threadMessagesContainer.innerHTML = '';
    messages.forEach((msg) => {
        const isIncoming = msg.role === 'user' || msg.status === 'received';
        const isDraft = msg.status === 'draft';
        const bubbleClass = isIncoming
            ? 'incoming'
            : (isDraft ? 'outgoing draft-bubble' : 'outgoing');

        const bubble = document.createElement('div');
        bubble.className = `chat-message-bubble ${bubbleClass}`;
        bubble.innerHTML = `
            <div class="message-meta">
                <span>${isIncoming ? 'Customer' : 'AI Agent'}</span>
                <span>·</span>
                <span class="status-pill ${escapeHTML(msg.status || 'sent')}">${escapeHTML(msg.status || 'sent')}</span>
                <span>·</span>
                <span>${formatDateTime(msg.timestamp)}</span>
            </div>
            <div class="message-bubble-content">
                <div class="message-bubble-subject">${escapeHTML(msg.subject || '(No Subject)')}</div>
                <div class="message-bubble-text">${escapeHTML(msg.message || '')}</div>
            </div>
        `;
        DOM.threadMessagesContainer.appendChild(bubble);
    });
}

// ==========================================
// Event Bindings & Init
// ==========================================

function bindEvents() {
    DOM.menuItems.forEach((item) => {
        item.addEventListener('click', () => switchTab(item.getAttribute('data-tab')));
    });
    DOM.btnOpenSidebar.addEventListener('click', () => openMobileSidebar(true));
    DOM.btnCloseSidebar.addEventListener('click', () => openMobileSidebar(false));
    DOM.sidebarBackdrop.addEventListener('click', () => openMobileSidebar(false));

    DOM.btnRefreshData.addEventListener('click', () => refreshAllData(false));
    DOM.btnHeaderCompose.addEventListener('click', () => openComposeModal());
    DOM.btnSidebarCompose.addEventListener('click', () => {
        openMobileSidebar(false);
        openComposeModal();
    });

    DOM.qaWriteEmail.addEventListener('click', () => switchTab('generator'));
    DOM.qaCheckDrafts.addEventListener('click', () => switchTab('drafts'));
    DOM.qaQuickCompose.addEventListener('click', () => openComposeModal());
    DOM.btnViewAllActivity.addEventListener('click', () => switchTab('sent'));
    DOM.cardMetricSent.addEventListener('click', () => switchTab('sent'));
    DOM.cardMetricDrafts.addEventListener('click', () => switchTab('drafts'));

    DOM.tonePills.forEach((pill) => {
        pill.addEventListener('click', () => {
            DOM.tonePills.forEach((p) => p.classList.remove('active'));
            pill.classList.add('active');
            state.selectedTone = pill.getAttribute('data-tone');
        });
    });

    DOM.btnGeneratePreviewOnly.addEventListener('click', handleGeneratePreviewOnly);
    DOM.btnGenerateSave.addEventListener('click', handleGenerateAndSave);
    DOM.genPrompt.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            handleGenerateAndSave();
        }
    });

    DOM.suggestionChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            DOM.genPrompt.value = chip.textContent;
            DOM.genPrompt.focus();
            showToast('Template loaded into prompt', 'info');
        });
    });

    DOM.btnCopyPreviewSubject.addEventListener('click', () =>
        copyText(DOM.previewSubject.textContent, DOM.btnCopyPreviewSubject)
    );
    DOM.btnCopyPreviewBody.addEventListener('click', () =>
        copyText(DOM.previewBody.textContent, DOM.btnCopyPreviewBody)
    );
    DOM.btnPreviewOpenDrafts.addEventListener('click', () => {
        switchTab('drafts');
        if (state.previewMeta?.savedToDrafts) {
            const match = state.drafts.find(
                (d) => d.email === state.previewMeta.email && d.subject === state.previewMeta.subject
            );
            if (match) selectDraft(match);
        }
    });
    DOM.btnPreviewSendNow.addEventListener('click', handleSendFromPreview);

    DOM.btnBackToDrafts.addEventListener('click', () => {
        DOM.draftsSplitContainer.classList.remove('mobile-editing');
    });
    DOM.btnViewDraftThread.addEventListener('click', () => {
        if (state.activeDraft) openEmailOrThreadInspector(state.activeDraft);
    });
    DOM.editorSubject.addEventListener('input', updateDraftStatsAndDirtyState);
    DOM.editorBody.addEventListener('input', updateDraftStatsAndDirtyState);

    DOM.refineQuickChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            DOM.refineInstructions.value = chip.getAttribute('data-refine');
            DOM.refineInstructions.focus();
        });
    });
    DOM.refineInstructions.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleRefineDraft();
        }
    });
    DOM.btnRefineDraft.addEventListener('click', handleRefineDraft);
    DOM.btnDeleteDraft.addEventListener('click', handleDeleteDraft);
    DOM.btnSaveDraftChanges.addEventListener('click', handleSaveDraftChanges);
    DOM.btnSendDraft.addEventListener('click', handleSendDraft);

    DOM.draftsSearchInput.addEventListener('input', (e) => renderDraftsList(e.target.value));
    DOM.sentSearchInput.addEventListener('input', (e) => renderSentEmailsTable(e.target.value));

    DOM.btnComposeSaveDraft.addEventListener('click', () => handleComposeAction(false));
    DOM.btnComposeSend.addEventListener('click', () => handleComposeAction(true));

    DOM.btnThreadFollowUp.addEventListener('click', () => {
        DOM.threadModal.style.display = 'none';
        if (state.activeInspectorThread) {
            DOM.genEmail.value = state.activeInspectorThread.email || '';
            DOM.genThreadId.value = state.activeInspectorThread.threadId || '';
            DOM.genPrompt.value = `Write a follow-up email regarding "${state.activeInspectorThread.subject || 'our previous conversation'}".`;
            switchTab('generator');
            DOM.genPrompt.focus();
        }
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-close-modal');
            const modal = document.getElementById(id);
            if (modal) modal.style.display = 'none';
        });
    });

    [DOM.composeModal, DOM.threadModal].forEach((modal) => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            openMobileSidebar(false);
            DOM.composeModal.style.display = 'none';
            DOM.threadModal.style.display = 'none';
        }
    });
}

async function init() {
    bindEvents();
    await refreshAllData(false);
    switchTab('dashboard');
}

window.addEventListener('DOMContentLoaded', init);
