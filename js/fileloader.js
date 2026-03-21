/**
 * FileLoader — handles TXT, PDF, DOCX file parsing and URL text extraction.
 */
const FileLoader = (() => {

  /**
   * Read a File object and return its text content.
   */
  async function loadFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();

    switch (ext) {
      case 'txt':
        return loadTxt(file);
      case 'pdf':
        return loadPdf(file);
      case 'docx':
        return loadDocx(file);
      default:
        throw new Error(`Formato non supportato: .${ext}. Usa TXT, PDF o DOCX.`);
    }
  }

  function loadTxt(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Errore nella lettura del file TXT'));
      reader.readAsText(file);
    });
  }

  async function loadPdf(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const text = content.items.map(item => item.str).join(' ');
      pages.push(text);
    }
    return pages.join('\n');
  }

  async function loadDocx(file) {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }

  /**
   * Extract text from a URL using a CORS proxy approach.
   * Falls back to asking the user to paste if CORS blocks the request.
   */
  async function loadUrl(url) {
    // Try fetching directly first (works for same-origin or CORS-enabled sites)
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Fetch failed');
      const html = await response.text();
      return extractTextFromHtml(html);
    } catch (_e) {
      // Try with allorigins proxy
      try {
        const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error('Proxy fetch failed');
        const html = await response.text();
        return extractTextFromHtml(html);
      } catch (_e2) {
        throw new Error(
          'Impossibile accedere al sito. Prova a copiare il testo e incollarlo nella tab "Incolla".'
        );
      }
    }
  }

  /**
   * Extract readable text from raw HTML.
   */
  function extractTextFromHtml(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove scripts, styles, nav, footer, etc.
    const removeSelectors = 'script,style,nav,footer,header,aside,iframe,noscript,svg,form';
    doc.querySelectorAll(removeSelectors).forEach(el => el.remove());

    // Try to find the main content
    const article = doc.querySelector('article, [role="main"], main, .post-content, .article-body, .entry-content');
    const source = article || doc.body;

    if (!source) throw new Error('Nessun testo trovato nella pagina.');

    const text = source.textContent
      .replace(/\s+/g, ' ')
      .trim();

    if (text.length < 20) {
      throw new Error('Testo troppo corto trovato nella pagina.');
    }

    return text;
  }

  return { loadFile, loadUrl };
})();
