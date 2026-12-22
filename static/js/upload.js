// Upload page: file selection, validation, loading and error states.
// Without JavaScript the form still submits normally to POST /uimg.
(() => {
  const MAX_BYTES = 16 * 1024 * 1024; // matches MAX_CONTENT_LENGTH in app.py
  const ALLOWED = /\.(jpe?g|png|gif)$/i; // matches ALLOWED_EXTENSIONS in app.py

  const $ = (id) => document.getElementById(id);
  const form = $('upload-form');
  const input = $('file-input');
  const dropZone = $('drop-zone');
  const selected = $('selected');
  const preview = $('preview-img');
  const removeBtn = $('remove-btn');
  const submitBtn = $('submit-btn');
  const errorBox = $('upload-error');
  const status = $('upload-status');

  let previewUrl = null;
  let busy = false;

  submitBtn.disabled = true;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function formatSize(bytes) {
    return bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  function reset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    input.value = '';
    preview.removeAttribute('src');
    selected.hidden = true;
    dropZone.hidden = false;
    submitBtn.disabled = true;
    errorBox.hidden = true;
  }

  function reject(message) {
    reset();
    showError(message);
  }

  function selectFile(file) {
    if (!file) return reset();
    if (!ALLOWED.test(file.name)) {
      return reject('That file type is not supported. Choose a JPG, PNG or GIF image.');
    }
    if (file.size > MAX_BYTES) {
      return reject(`That file is ${formatSize(file.size)}. The limit is 16 MB.`);
    }

    errorBox.hidden = true;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    $('file-name').textContent = file.name;
    $('file-size').textContent = formatSize(file.size);
    dropZone.hidden = true;
    selected.hidden = false;
  }

  preview.addEventListener('load', () => { submitBtn.disabled = busy; });
  preview.addEventListener('error', () => {
    if (previewUrl) reject('That image could not be opened. It may be damaged. Choose another file.');
  });

  input.addEventListener('change', () => selectFile(input.files[0]));
  removeBtn.addEventListener('click', () => { reset(); input.focus(); });

  // Accept drops anywhere, so a near miss does not navigate away to the file.
  let dragDepth = 0;
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  const setDragging = (on) => dropZone.classList.toggle('is-dragging', on);

  window.addEventListener('dragenter', (e) => {
    if (hasFiles(e)) { dragDepth += 1; setDragging(true); }
  });
  window.addEventListener('dragleave', (e) => {
    if (hasFiles(e)) { dragDepth = Math.max(0, dragDepth - 1); setDragging(dragDepth > 0); }
  });
  window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    setDragging(false);
    if (busy || !document.contains(form)) return;
    if (e.dataTransfer.files.length > 1) return reject('Add one image at a time.');
    const transfer = new DataTransfer();
    transfer.items.add(e.dataTransfer.files[0]);
    input.files = transfer.files;
    selectFile(input.files[0]);
  });

  function setBusy(on) {
    busy = on;
    form.classList.toggle('is-busy', on);
    form.setAttribute('aria-busy', String(on));
    submitBtn.disabled = on;
    removeBtn.disabled = on;
    samples.forEach((button) => { button.disabled = on; });
    submitBtn.textContent = on ? 'Analyzing…' : 'Analyze scan';
    status.textContent = on ? 'Running the model. This usually takes a few seconds.' : '';
  }

  function errorFor(code) {
    if (code === 400) return 'The server did not accept that file. Choose a JPG, PNG or GIF image.';
    if (code === 413) return 'That file is too large. The limit is 16 MB.';
    if (code === 500) return 'The scan could not be analyzed. The image may be damaged. Try again or choose another file.';
    return `The server returned an unexpected error (${code}). Try again in a moment.`;
  }

  // Show the server-rendered result in place, next to the scan it describes.
  function showResult(html) {
    const page = new DOMParser().parseFromString(html, 'text/html');
    const main = page.querySelector('main');
    const figure = main.querySelector('#result-scan');
    const img = new Image();
    img.src = previewUrl;
    img.alt = 'Analyzed scan';
    figure.append(img);
    figure.hidden = false;
    document.querySelector('main').replaceWith(main);
    document.title = page.title;
    window.scrollTo(0, 0);
    main.querySelector('#result-heading').focus({ preventScroll: true });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !input.files[0]) return;
    const body = new FormData(form); // read before controls are disabled
    errorBox.hidden = true;
    setBusy(true);
    try {
      const response = await fetch(form.action, { method: 'POST', body });
      if (!response.ok) {
        setBusy(false);
        showError(errorFor(response.status));
        return;
      }
      showResult(await response.text());
    } catch {
      setBusy(false);
      showError('Could not reach the server. Check your connection and try again.');
    }
  });

  // Sample scans go through the same path as a chosen file.
  async function useSample(button) {
    if (busy) return;
    try {
      const response = await fetch(button.dataset.src);
      if (!response.ok) throw new Error(response.status);
      const file = new File([await response.blob()], `sample-scan-${button.dataset.sample}.jpg`, { type: 'image/jpeg' });
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
      selectFile(file);
    } catch {
      showError('That sample could not be loaded. Try again or choose a file.');
    }
  }

  document.querySelectorAll('[data-needs-js]').forEach((el) => { el.hidden = false; });
  const samples = [...document.querySelectorAll('.sample')];
  samples.forEach((button) => button.addEventListener('click', () => useSample(button)));

  // Browsers may restore a chosen file on reload; show it instead of an empty form.
  const requested = new URLSearchParams(location.search).get('sample');
  const requestedSample = samples.find((button) => button.dataset.sample === requested);
  if (input.files[0]) selectFile(input.files[0]);
  else if (requestedSample) useSample(requestedSample);
})();
