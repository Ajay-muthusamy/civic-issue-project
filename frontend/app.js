// === Change this if your backend runs on another host/port ===
const API_BASE = 'http://localhost:3000';

const reportForm = document.getElementById('reportForm');
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const chooseBtn = document.getElementById('chooseBtn');
const statusEl = document.getElementById('status');
const submitBtn = document.getElementById('submitBtn');
const preview = document.getElementById('preview');
const fileNameEl = document.getElementById('fileName');
const resultBox = document.getElementById('result');
const classificationVal = document.getElementById('classificationVal');
const sentToVal = document.getElementById('sentToVal');

let currentFile = null;

function setStatus(msg, type = 'info') {
  statusEl.textContent = msg || '';
  statusEl.style.color = type === 'error' ? '#ef4444' : (type === 'ok' ? '#22c55e' : '#94a3b8');
}

function setPreview(file) {
  if (!file) {
    preview.style.backgroundImage = '';
    preview.setAttribute('aria-hidden', 'true');
    fileNameEl.textContent = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    preview.style.backgroundImage = `url('${reader.result}')`;
    preview.setAttribute('aria-hidden', 'false');
    fileNameEl.textContent = file.name;
  };
  reader.readAsDataURL(file);
}

// Clicking "Choose file" opens the hidden input
chooseBtn.addEventListener('click', () => fileInput.click());

// Standard file selection
fileInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // Simple guardrails
  const maxBytes = 10 * 1024 * 1024; // 10MB
  if (!file.type.startsWith('image/')) {
    setStatus('Please select an image file.', 'error');
    fileInput.value = '';
    return;
  }
  if (file.size > maxBytes) {
    setStatus('Image is too large (max 10MB).', 'error');
    fileInput.value = '';
    return;
  }
  currentFile = file;
  setPreview(file);
  setStatus('');
  resultBox.hidden = true;
});

// Drag & drop
['dragenter', 'dragover'].forEach(ev =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropzone.style.boxShadow = '0 0 0 4px rgba(34,211,238,0.35)';
  })
);
['dragleave', 'drop'].forEach(ev =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault(); e.stopPropagation();
    dropzone.style.boxShadow = 'none';
  })
);
dropzone.addEventListener('drop', (e) => {
  const file = e.dataTransfer.files?.[0];
  if (!file) return;
  fileInput.files = e.dataTransfer.files;
  const changeEvent = new Event('change');
  fileInput.dispatchEvent(changeEvent);
});

// Submit
reportForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  setStatus('');
  resultBox.hidden = true;

  if (!fileInput.files || fileInput.files.length === 0) {
    setStatus('Please choose an image first.', 'error');
    return;
  }

  submitBtn.disabled = true;
  setStatus('Uploading and sending email…', 'info');

  try {
    const formData = new FormData();
    formData.append('image', fileInput.files[0]);

    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data?.error || `Server error (${res.status})`);
    }

    classificationVal.textContent = (data.classification || '').toUpperCase();
    sentToVal.textContent = data.sentTo || '—';
    resultBox.hidden = false;

    setStatus('Email sent successfully.', 'ok');
    // Optional: reset the form
    // reportForm.reset(); setPreview(null); currentFile = null;

  } catch (err) {
    console.error(err);
    setStatus(err.message || 'Something went wrong.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});
