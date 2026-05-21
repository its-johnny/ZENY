/** @type {import('md-to-pdf').MdToPdfOptions} */
module.exports = {
  // Page layout
  pdf_options: {
    format: 'A4',
    margin: {
      top: '2.5cm',
      right: '2.5cm',
      bottom: '2.5cm',
      left: '3cm',
    },
    displayHeaderFooter: true,
    headerTemplate: `
      <style>
        .header { font-size: 8pt; color: #666; width: 100%; padding: 0 2.5cm 0 3cm; font-family: Arial, Helvetica, sans-serif; }
        .title { text-align: center; }
      </style>
      <div class="header">
        <div class="title">ZENY - Trabajo de Fin de Grado</div>
      </div>
    `,
    footerTemplate: `
      <style>
        .footer { font-size: 8pt; color: #666; width: 100%; padding: 0 2.5cm 0 3cm; font-family: Arial, Helvetica, sans-serif; display: flex; justify-content: space-between; }
      </style>
      <div class="footer">
        <span>CES Lope de Vega - DAM</span>
        <span><span class="pageNumber"></span></span>
      </div>
    `,
    printBackground: true,
  },

  // Stylesheet for document body
  stylesheet: [],
  body_class: [],
  css: `
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11pt;
      line-height: 1.5;
      color: #1a1a1a;
      text-align: justify;
    }

    .page-break {
      page-break-after: always;
      break-after: page;
    }

    h1 {
      font-size: 18pt;
      margin-top: 2em;
      padding-bottom: 0.3em;
      border-bottom: 2px solid #333;
      text-align: left;
    }

    h2 {
      font-size: 15pt;
      margin-top: 1.5em;
      padding-bottom: 0.2em;
      border-bottom: 1px solid #ccc;
      text-align: left;
    }

    h3 {
      font-size: 12.5pt;
      margin-top: 1.2em;
      text-align: left;
    }

    h4 {
      font-size: 12pt;
      margin-top: 1em;
      text-align: left;
    }

    code {
      font-family: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;
      font-size: 9pt;
      background-color: #f5f5f5;
      padding: 0.15em 0.4em;
      border-radius: 3px;
    }

    pre {
      background-color: #f5f5f5;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      padding: 1em;
      overflow-x: auto;
      font-size: 9pt;
      line-height: 1.4;
    }

    pre code {
      background: none;
      padding: 0;
      border-radius: 0;
    }

    table {
      border-collapse: collapse;
      width: 100%;
      margin: 1em 0;
      font-size: 9.5pt;
      text-align: left;
      page-break-inside: avoid;
    }

    th, td {
      border: 1px solid #ddd;
      padding: 0.5em 0.75em;
      text-align: left;
    }

    th {
      background-color: #f0f0f0;
      font-weight: 600;
    }

    blockquote {
      border-left: 4px solid #ccc;
      margin: 1em 0;
      padding: 0.5em 1em;
      color: #555;
      background-color: #fafafa;
    }

    img {
      max-width: 100%;
      height: auto;
    }

    a {
      color: #0066cc;
      text-decoration: none;
    }

    #12-referencias + ul {
      list-style: none;
      padding-left: 0;
    }

    #12-referencias + ul li {
      padding-left: 1.25cm;
      text-indent: -1.25cm;
      margin-bottom: 0.55rem;
    }
  `,

  // Markdown rendering options
  marked_options: {
    gfm: true,
    breaks: false,
  },

  // Launch options for Puppeteer
  launch_options: {
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
};
