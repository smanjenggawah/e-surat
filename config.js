/**
 * Konfigurasi Terpusat Frontend E-Surat SMAN Jenggawah
 * Mode: API JSON (Bebas Bug Chrome Multi-Akun & Tanpa Iframe)
 */
window.ESURAT_CONFIG = {
  // GANTI dengan URL Web App Google Apps Script Anda (wajib berakhiran /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycbzMQ1E5YpXkGO8M01er0v7LZGpNG-R7AZ9mwITAlyFD403R8C6g67z8MKnYhnsSplvCOg/exec',

  // Kosongkan agar otomatis mengarah ke permohonan.html di domain/folder yang sama
  PUBLIC_PERMOHONAN_URL: '',

  // Batas waktu tunggu respons server (ms)
  TIMEOUT_MS: 60000,
  UPLOAD_TIMEOUT_MS: 90000
};

/**
 * Helper pemanggil Backend API JSON Google Apps Script.
 * - Content-Type: text/plain;charset=utf-8 (CORS simple request, bebas preflight OPTIONS)
 * - credentials: 'omit' (tidak membawa cookie multi-akun Google browser)
 */
window.esuratCallApi = function (action, params, token, options) {
  const cfg = window.ESURAT_CONFIG || {};
  const apiUrl = String(cfg.API_URL || '').trim();

  if (!apiUrl || apiUrl.indexOf('GANTI_DENGAN_ID_DEPLOY_ANDA') !== -1) {
    return Promise.reject(
      new Error('API_URL di config.js belum diisi. Masukkan URL Web App Google Apps Script (/exec).')
    );
  }

  const timeoutMs = (options && options.timeoutMs)
    ? options.timeoutMs
    : (action === 'submitPermohonanPublik' ? (cfg.UPLOAD_TIMEOUT_MS || 90000) : (cfg.TIMEOUT_MS || 60000));

  const controller = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;

  const fetchOpts = {
    method: 'POST',
    mode: 'cors',
    credentials: 'omit',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: action,
      token: token || '',
      params: params || {}
    })
  };
  if (controller) fetchOpts.signal = controller.signal;

  return fetch(apiUrl, fetchOpts)
    .then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (rawText) {
        let parsed = null;
        try {
          parsed = JSON.parse(rawText);
        } catch (e) {
          throw new Error(
            'Respons server bukan JSON (HTTP ' + res.status + '). ' +
            'Pastikan Web App Apps Script di-deploy dengan "Execute as: Me" dan "Who has access: Anyone".'
          );
        }
        if (!parsed || parsed.ok !== true) {
          throw new Error((parsed && parsed.error) ? parsed.error : 'Terjadi kesalahan pada server.');
        }
        return parsed.data;
      });
    })
    .catch(function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === 'AbortError') {
        throw new Error('Koneksi ke server melebihi batas waktu. Periksa jaringan lalu coba lagi.');
      }
      throw err;
    });
};
