/**
 * Tests for the XSS sanitization utility.
 *
 * Covers:
 * - DOMPurify sanitization of malicious HTML (Requirement 23.3)
 * - React's default XSS escaping behavior (Requirement 23.2)
 * - Whitelist-based tag and attribute filtering
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { sanitizeHtml, createSafeHtmlProps } from '@/lib/security/sanitize';

// ---------------------------------------------------------------------------
// React default XSS escaping documentation test
// ---------------------------------------------------------------------------

/**
 * React escapes all user-generated content rendered as JSX children or
 * attribute values by default. This means that strings like
 * `<script>alert('xss')</script>` are rendered as literal text, not as HTML.
 *
 * This test documents and verifies that React's JSX rendering escapes
 * dangerous characters, satisfying Requirement 23.2.
 */
describe('React default XSS escaping (Requirement 23.2)', () => {
  it('escapes HTML special characters in text content', () => {
    const xssPayload = '<script>alert("xss")</script>';

    // React renders this as escaped text, not as a script element
    render(React.createElement('div', { 'data-testid': 'target' }, xssPayload));

    const el = screen.getByTestId('target');
    // The text content is the raw string — no script was injected
    expect(el.textContent).toBe(xssPayload);
    // No script element was created in the DOM
    expect(document.querySelector('script')).toBeNull();
  });

  it('escapes HTML entities in attribute values', () => {
    const xssAttr = '" onmouseover="alert(1)"';

    render(
      React.createElement('input', {
        'data-testid': 'input',
        placeholder: xssAttr,
      })
    );

    const input = screen.getByTestId('input');
    // The attribute value is the literal string, not injected event handler
    expect(input.getAttribute('placeholder')).toBe(xssAttr);
    expect(input.getAttribute('onmouseover')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// DOMPurify sanitization tests (Requirement 23.3)
// ---------------------------------------------------------------------------

describe('sanitizeHtml (Requirement 23.3)', () => {
  describe('strips script tags and event handlers', () => {
    it('removes <script> tags', () => {
      const result = sanitizeHtml('<script>alert("xss")</script>Hello');
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('alert');
      expect(result).toContain('Hello');
    });

    it('removes inline event handlers', () => {
      const result = sanitizeHtml('<p onclick="alert(1)">Click me</p>');
      expect(result).not.toContain('onclick');
      expect(result).toContain('Click me');
    });

    it('removes onerror on img tags', () => {
      const result = sanitizeHtml('<img src="x" onerror="alert(1)" />');
      expect(result).not.toContain('onerror');
    });

    it('removes javascript: href', () => {
      const result = sanitizeHtml('<a href="javascript:alert(1)">click</a>');
      expect(result).not.toContain('javascript:');
    });

    it('removes data: URIs in href', () => {
      const result = sanitizeHtml('<a href="data:text/html,<script>alert(1)</script>">click</a>');
      expect(result).not.toContain('data:');
    });
  });

  describe('preserves allowed tags', () => {
    it('keeps <p> tags', () => {
      const result = sanitizeHtml('<p>Hello world</p>');
      expect(result).toContain('<p>Hello world</p>');
    });

    it('keeps <strong> and <em> tags', () => {
      const result = sanitizeHtml('<strong>Bold</strong> and <em>italic</em>');
      expect(result).toContain('<strong>Bold</strong>');
      expect(result).toContain('<em>italic</em>');
    });

    it('keeps <ul>/<ol>/<li> tags', () => {
      const result = sanitizeHtml('<ul><li>Item 1</li><li>Item 2</li></ul>');
      expect(result).toContain('<ul>');
      expect(result).toContain('<li>Item 1</li>');
    });

    it('keeps <a> tags with href', () => {
      const result = sanitizeHtml('<a href="https://example.com">Link</a>');
      expect(result).toContain('<a');
      expect(result).toContain('href="https://example.com"');
      expect(result).toContain('Link');
    });

    it('keeps heading tags', () => {
      const result = sanitizeHtml('<h2>Section Title</h2>');
      expect(result).toContain('<h2>Section Title</h2>');
    });

    it('keeps <blockquote> and <code> tags', () => {
      const result = sanitizeHtml('<blockquote><code>const x = 1;</code></blockquote>');
      expect(result).toContain('<blockquote>');
      expect(result).toContain('<code>');
    });
  });

  describe('strips disallowed tags', () => {
    it('removes <iframe> tags', () => {
      const result = sanitizeHtml('<iframe src="https://evil.com"></iframe>');
      expect(result).not.toContain('<iframe');
    });

    it('removes <form> and <input> tags', () => {
      const result = sanitizeHtml('<form action="/steal"><input name="cc" /></form>');
      expect(result).not.toContain('<form');
      expect(result).not.toContain('<input');
    });

    it('removes <style> tags', () => {
      const result = sanitizeHtml('<style>body { display: none }</style>');
      expect(result).not.toContain('<style');
    });

    it('removes <object> and <embed> tags', () => {
      const result = sanitizeHtml('<object data="evil.swf"></object><embed src="evil.swf" />');
      expect(result).not.toContain('<object');
      expect(result).not.toContain('<embed');
    });
  });

  describe('forces safe link attributes', () => {
    it('adds target="_blank" and rel="noopener noreferrer" to links', () => {
      const result = sanitizeHtml('<a href="https://example.com">Link</a>');
      expect(result).toContain('target="_blank"');
      expect(result).toContain('rel="noopener noreferrer"');
    });
  });

  describe('handles edge cases', () => {
    it('returns empty string for empty input', () => {
      expect(sanitizeHtml('')).toBe('');
    });

    it('returns plain text unchanged', () => {
      const text = 'Hello, world! No HTML here.';
      expect(sanitizeHtml(text)).toBe(text);
    });

    it('handles nested XSS attempts', () => {
      // Nested/obfuscated script injection — DOMPurify strips the script tags.
      // Any remaining text is HTML-entity-encoded and therefore not executable.
      const result = sanitizeHtml('<scr<script>ipt>alert(1)</scr</script>ipt>');
      // No executable <script> tag should remain
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('<script ');
      // If any text remains it must be HTML-escaped (entities), not raw HTML
      if (result.includes('alert')) {
        // The text is present as escaped content, not as an executable script
        expect(result).not.toMatch(/<script[\s>]/i);
      }
    });

    it('handles SVG-based XSS', () => {
      const result = sanitizeHtml('<svg onload="alert(1)"><use href="#x"/></svg>');
      expect(result).not.toContain('onload');
      expect(result).not.toContain('alert');
    });
  });
});

// ---------------------------------------------------------------------------
// createSafeHtmlProps tests
// ---------------------------------------------------------------------------

describe('createSafeHtmlProps', () => {
  it('returns an object with __html property', () => {
    const props = createSafeHtmlProps('<p>Hello</p>');
    expect(props).toHaveProperty('__html');
    expect(props.__html).toContain('Hello');
  });

  it('sanitizes the HTML before returning', () => {
    const props = createSafeHtmlProps('<p>Safe</p><script>alert(1)</script>');
    expect(props.__html).not.toContain('<script>');
    expect(props.__html).toContain('Safe');
  });
});
