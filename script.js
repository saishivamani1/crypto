/**
 * CryptoViz — Main JavaScript
 * Handles SPA navigation, API calls, and DOM updates
 * Backend: http://127.0.0.1:5000
 */

/* =========================================================
   CONFIG
   ========================================================= */
const API = 'http://127.0.0.1:5000';

/* =========================================================
   UTILITY HELPERS
   ========================================================= */

/** Show/hide the global loading overlay */
function showLoading(visible) {
    const el = document.getElementById('loadingOverlay');
    el.classList.toggle('visible', visible);
}

/** Show a toast notification */
function showToast(msg, isError = false) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.style.background = isError
        ? 'rgba(239,68,68,0.15)'
        : 'rgba(16,185,129,0.15)';
    toast.style.borderColor = isError
        ? 'rgba(239,68,68,0.4)'
        : 'rgba(16,185,129,0.4)';
    toast.style.color = isError ? '#ef4444' : '#10b981';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}

/**
 * Generic fetch wrapper with loading + error handling
 * @param {string} url
 * @param {object} [options] - fetch options
 * @returns {Promise<any>} parsed JSON or null on error
 */
async function apiFetch(url, options = {}) {
    showLoading(true);
    try {
        const res = await fetch(url, {
            headers: { 'Content-Type': 'application/json' },
            ...options,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (err) {
        showToast(`API Error: ${err.message}`, true);
        return null;
    } finally {
        showLoading(false);
    }
}

/** Copy text to clipboard and flash the button */
function copyToClipboard(btn) {
    const targetId = btn.dataset.target;
    const el = document.getElementById(targetId);
    const text = el.textContent.trim();
    navigator.clipboard.writeText(text).then(() => {
        btn.textContent = '✓ Copied';
        btn.classList.add('copied');
        setTimeout(() => {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
        }, 2000);
    });
}

/* =========================================================
   SPA NAVIGATION
   ========================================================= */
function navigateTo(sectionId) {
    // Update sections
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(`section-${sectionId}`)?.classList.add('active');

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(n => {
        n.classList.toggle('active', n.dataset.section === sectionId);
    });

    // Close sidebar on mobile
    if (window.innerWidth <= 768) closeSidebar();
}

function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.querySelector('.sidebar-overlay')?.remove();
}

function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    // Overlay
    if (!document.querySelector('.sidebar-overlay')) {
        const overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay visible';
        overlay.addEventListener('click', closeSidebar);
        document.body.appendChild(overlay);
    }
}

/* =========================================================
   CAESAR CIPHER
   ========================================================= */

/** Build a character-by-character visual grid */
function buildCaesarCharGrid(original, encrypted) {
    const grid = document.getElementById('caesarCharGrid');
    grid.innerHTML = '';
    const origArr = original.split('');
    const encArr = encrypted.split('');

    origArr.forEach((ch, i) => {
        const pair = document.createElement('div');
        pair.className = 'char-pair';

        const orig = document.createElement('div');
        orig.className = 'char-orig';
        orig.textContent = ch;

        const arrow = document.createElement('div');
        arrow.className = 'char-arrow';
        arrow.textContent = '↓';

        const enc = document.createElement('div');
        enc.className = 'char-enc';
        enc.textContent = encArr[i] ?? ch;

        pair.append(orig, arrow, enc);
        grid.appendChild(pair);
    });
}

async function runCaesar() {
    const text = document.getElementById('caesarText').value.trim();
    const shift = parseInt(document.getElementById('caesarShift').value, 10);

    if (!text) return showToast('Please enter some text', true);

    // Encrypt
    const encData = await apiFetch(`${API}/caesar`, {
        method: 'POST',
        body: JSON.stringify({ text, shift }),
    });
    if (!encData) return;

    // Decrypt (reverse shift)
    const decData = await apiFetch(`${API}/caesar`, {
        method: 'POST',
        body: JSON.stringify({ text: encData.result, shift: 26 - shift }),
    });
    if (!decData) return;

    document.getElementById('caesarEncrypted').textContent = encData.result;
    document.getElementById('caesarDecrypted').textContent = decData.result;

    document.getElementById('caesarResults').style.display = 'grid';
    document.getElementById('caesarVisual').style.display = 'block';
    buildCaesarCharGrid(text.toUpperCase(), encData.result);
    showToast('Caesar cipher applied ✓');
}

/* =========================================================
   RSA
   ========================================================= */

// State
let rsaKeys = null; // { public_key, private_key }
let rsaCipherText = null;

async function generateRSAKeys() {
    const data = await apiFetch(`${API}/rsa/generate`);
    if (!data) return;

    rsaKeys = data;
    document.getElementById('rsaPublicKey').textContent = data.public_key;
    document.getElementById('rsaPrivateKey').textContent = data.private_key;

    document.getElementById('rsaKeysGrid').style.display = 'grid';
    document.getElementById('rsaEncryptCard').style.display = 'block';
    document.getElementById('rsaCipherCard').style.display = 'none';
    document.getElementById('rsaDecryptedCard').style.display = 'none';
    showToast('RSA key pair generated ✓');
}

async function encryptRSA() {
    if (!rsaKeys) return showToast('Please generate keys first', true);
    const message = document.getElementById('rsaMessage').value.trim();
    if (!message) return showToast('Enter a message', true);

    const data = await apiFetch(`${API}/rsa/encrypt`, {
        method: 'POST',
        body: JSON.stringify({ message, public_key: rsaKeys.public_key }),
    });
    if (!data) return;

    rsaCipherText = data.ciphertext;
    document.getElementById('rsaCiphertext').textContent = data.ciphertext;
    document.getElementById('rsaCipherCard').style.display = 'block';
    document.getElementById('rsaDecryptedCard').style.display = 'none';
    showToast('Message encrypted ✓');
}

async function decryptRSA() {
    if (!rsaKeys || !rsaCipherText) return showToast('Encrypt a message first', true);

    const data = await apiFetch(`${API}/rsa/decrypt`, {
        method: 'POST',
        body: JSON.stringify({ ciphertext: rsaCipherText, private_key: rsaKeys.private_key }),
    });
    if (!data) return;

    document.getElementById('rsaDecrypted').textContent = data.message;
    document.getElementById('rsaDecryptedCard').style.display = 'block';
    showToast('Message decrypted ✓');
}

/* =========================================================
   DIFFIE-HELLMAN
   ========================================================= */

async function runDiffieHellman() {
    const data = await apiFetch(`${API}/diffie`, { method: 'POST' });
    if (!data) return;

    // Populate values
    document.getElementById('dhP').textContent = data.p ?? data.prime ?? '—';
    document.getElementById('dhG').textContent = data.g ?? data.base ?? '—';
    document.getElementById('alicePriv').textContent = data.alice_private ?? data.A_private ?? '—';
    document.getElementById('alicePub').textContent = data.alice_public ?? data.A_public ?? '—';
    document.getElementById('bobPriv').textContent = data.bob_private ?? data.B_private ?? '—';
    document.getElementById('bobPub').textContent = data.bob_public ?? data.B_public ?? '—';
    document.getElementById('dhShared').textContent = data.shared_secret ?? data.shared_key ?? data.shared ?? '—';

    // Show and animate arrows
    document.getElementById('dhVisual').style.display = 'block';
    const arrowR = document.getElementById('arrowRight');
    const arrowL = document.getElementById('arrowLeft');
    arrowR.classList.remove('animated');
    arrowL.classList.remove('animated');
    // Trigger reflow to restart animation
    void arrowR.offsetWidth;
    void arrowL.offsetWidth;
    arrowR.classList.add('animated');
    arrowL.classList.add('animated');
    showToast('Shared key established ✓');
}

/* =========================================================
   AES
   ========================================================= */

async function runAES() {
    const message = document.getElementById('aesMessage').value.trim();
    if (!message) return showToast('Enter a message', true);

    const data = await apiFetch(`${API}/aes`, {
        method: 'POST',
        body: JSON.stringify({ message }),
    });
    if (!data) return;

    document.getElementById('aesKey').textContent = data.key ?? '—';
    document.getElementById('aesCipher').textContent = data.ciphertext ?? data.cipher ?? '—';
    document.getElementById('aesDecrypted').textContent = data.decrypted ?? data.plaintext ?? '—';

    document.getElementById('aesResults').style.display = 'block';
    showToast('AES encryption complete ✓');
}

/* =========================================================
   SHA-512
   ========================================================= */

let prevHash = null;

/** Render avalanche effect bars comparing two hex strings */
function renderAvalanche(hashA, hashB) {
    const card = document.getElementById('avalancheCard');
    const bars = document.getElementById('avalancheBars');
    if (!hashA || !hashB) { card.style.display = 'none'; return; }

    bars.innerHTML = '';
    const len = Math.min(hashA.length, hashB.length);
    let diffCount = 0;

    for (let i = 0; i < len; i++) {
        const a = parseInt(hashA[i], 16);
        const b = parseInt(hashB[i], 16);
        const diff = Math.abs(a - b);
        if (diff > 0) diffCount++;

        const bar = document.createElement('div');
        bar.className = 'avalanche-bar';
        const h = 8 + (diff / 15) * 40; // height 8–48px
        bar.style.height = `${h}px`;
        bar.style.background = diff > 7
            ? 'linear-gradient(180deg,#ef4444,#8b5cf6)'
            : 'linear-gradient(180deg,#6366f1,#06b6d4)';
        bars.appendChild(bar);
    }

    const pct = Math.round((diffCount / len) * 100);
    document.querySelector('.avalanche-title').textContent =
        `⚡ Avalanche Effect — ${diffCount}/${len} characters differ (${pct}% changed)`;
    card.style.display = 'block';
}

async function runSHA512() {
    const message = document.getElementById('shaMessage').value.trim();
    if (!message) return showToast('Enter a message', true);

    const data = await apiFetch(`${API}/sha512`, {
        method: 'POST',
        body: JSON.stringify({ message }),
    });
    if (!data) return;

    const hash = data.hash ?? data.sha512 ?? '';
    document.getElementById('shaHash').textContent = hash;
    document.getElementById('shaResult').style.display = 'block';

    if (prevHash) renderAvalanche(prevHash, hash);
    prevHash = hash;
    showToast('SHA-512 computed ✓');
}

/* =========================================================
   DIGITAL SIGNATURE
   ========================================================= */

async function runSignature() {
    const message = document.getElementById('sigMessage').value.trim();
    if (!message) return showToast('Enter a message', true);

    const data = await apiFetch(`${API}/signature`, {
        method: 'POST',
        body: JSON.stringify({ message }),
    });
    if (!data) return;

    document.getElementById('sigValue').textContent = data.signature ?? '—';

    // Verification badge
    const badge = document.getElementById('verifyStatus');
    const verified = data.verified ?? data.valid ?? data.verification ?? false;
    badge.className = 'verify-badge ' + (verified ? 'valid' : 'invalid');
    badge.textContent = verified
        ? '✅ Signature Valid — Message Authentic'
        : '❌ Signature Invalid — Message Tampered';

    document.getElementById('sigResults').style.display = 'block';
    showToast('Message signed ✓');
}

/* =========================================================
   SSL HANDSHAKE SIMULATION
   ========================================================= */

const SSL_STEPS = [
    { icon: '👋', label: 'Client Hello', dir: '→', delay: 400 },
    { icon: '🖥️', label: 'Server Hello', dir: '←', delay: 1000 },
    { icon: '📜', label: 'Certificate Exchange', dir: '←', delay: 1600 },
    { icon: '🔑', label: 'Key Exchange', dir: '→', delay: 2200 },
    { icon: '🔒', label: 'Secure Channel Active', dir: '⇄', delay: 2800 },
];

function buildSSLSteps() {
    const container = document.getElementById('sslSteps');
    container.innerHTML = '';

    SSL_STEPS.forEach((step) => {
        const el = document.createElement('div');
        el.className = 'ssl-step';
        el.innerHTML = `
      <span class="ssl-step-icon">${step.icon}</span>
      <span class="ssl-step-label">${step.label}</span>
      <span class="ssl-step-dir">${step.dir}</span>
    `;
        container.appendChild(el);

        // Animate in after delay
        setTimeout(() => el.classList.add('visible'), step.delay);
    });

    // Show secure badge after last step
    setTimeout(() => {
        document.getElementById('sslSecure').style.display = 'block';
    }, 3400);
}

/** Display extra SSL data from backend as cards */
function renderSSLData(data) {
    const grid = document.getElementById('sslDataGrid');
    grid.innerHTML = '';

    const fields = Object.entries(data);
    if (!fields.length) return;

    fields.forEach(([key, val]) => {
        const card = document.createElement('div');
        card.className = 'ssl-data-card';
        card.innerHTML = `
      <div class="ssl-data-label">${key.replace(/_/g, ' ')}</div>
      <div class="ssl-data-value">${String(val)}</div>
    `;
        grid.appendChild(card);
    });

    grid.style.display = 'grid';
}

async function runSSL() {
    // Reset
    document.getElementById('sslSecure').style.display = 'none';
    document.getElementById('sslDataGrid').style.display = 'none';
    document.getElementById('sslTimeline').style.display = 'block';

    // Animate steps locally (provides instant feedback)
    buildSSLSteps();

    // Fetch backend data concurrently
    const data = await apiFetch(`${API}/ssl`);
    if (data) renderSSLData(data);
}

/* =========================================================
   EVENT LISTENERS — COPY BUTTONS (delegated)
   ========================================================= */
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('copy-btn')) {
        copyToClipboard(e.target);
    }
});

/* =========================================================
   EVENT LISTENERS — NAV
   ========================================================= */
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.section));
});

document.getElementById('hamburgerBtn')?.addEventListener('click', openSidebar);

/* =========================================================
   EVENT LISTENERS — CAESAR
   ========================================================= */
document.getElementById('caesarShift').addEventListener('input', function () {
    document.getElementById('shiftValue').textContent = this.value;
});

document.getElementById('caesarBtn').addEventListener('click', runCaesar);

// Live re-run on text change
document.getElementById('caesarText').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') runCaesar();
});

/* =========================================================
   EVENT LISTENERS — RSA
   ========================================================= */
document.getElementById('rsaGenerateBtn').addEventListener('click', generateRSAKeys);
document.getElementById('rsaEncryptBtn').addEventListener('click', encryptRSA);
document.getElementById('rsaDecryptBtn').addEventListener('click', decryptRSA);

/* =========================================================
   EVENT LISTENERS — DH
   ========================================================= */
document.getElementById('dhBtn').addEventListener('click', runDiffieHellman);

/* =========================================================
   EVENT LISTENERS — AES
   ========================================================= */
document.getElementById('aesBtn').addEventListener('click', runAES);
document.getElementById('aesMessage').addEventListener('keypress', e => {
    if (e.key === 'Enter') runAES();
});

/* =========================================================
   EVENT LISTENERS — SHA
   ========================================================= */
document.getElementById('shaBtn').addEventListener('click', runSHA512);
document.getElementById('shaMessage').addEventListener('keypress', e => {
    if (e.key === 'Enter') runSHA512();
});

/* =========================================================
   EVENT LISTENERS — SIGNATURE
   ========================================================= */
document.getElementById('sigBtn').addEventListener('click', runSignature);
document.getElementById('sigMessage').addEventListener('keypress', e => {
    if (e.key === 'Enter') runSignature();
});

/* =========================================================
   EVENT LISTENERS — SSL
   ========================================================= */
document.getElementById('sslBtn').addEventListener('click', runSSL);

/* =========================================================
   INIT
   ========================================================= */
// Default section on load
navigateTo('caesar');
