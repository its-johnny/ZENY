/**
 * XSS sanitization utilities for the ZENY web platform.
 *
 * React escapes all user-generated content by default when rendered as JSX
 * children or attribute values. This module provides additional protection
 * for the rare cases where HTML must be rendered via dangerouslySetInnerHTML.
 *
 * Requirements: 23.2, 23.3
 */

import DOMPurify, { type Config } from 'dompurify';

/**
 * Allowed HTML tags for rich-text event descriptions.
 * Intentionally restrictive: no script, style, iframe, form, or input tags.
 */
const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'em',
  'u',
  's',
  'ul',
  'ol',
  'li',
  'a',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'code',
  'pre',
  'hr',
  'span',
];

/**
 * Allowed HTML attributes per tag.
 * Only safe, non-executable attributes are permitted.
 */
const ALLOWED_ATTR = ['href', 'title', 'target', 'rel', 'class'];

/**
 * DOMPurify configuration for sanitizing rich HTML content.
 * Uses a whitelist-based approach as required by Requirement 23.3.
 */
const RICH_HTML_CONFIG: Config = {
  ALLOWED_TAGS,
  ALLOWED_ATTR,
  // Force all links to open in a new tab with safe rel attributes
  ADD_ATTR: ['target'],
  // Prevent DOM clobbering attacks
  SANITIZE_DOM: true,
  // Return a string, not a DOM node
  RETURN_DOM: false,
  RETURN_DOM_FRAGMENT: false,
};

/**
 * Sanitizes an HTML string using a whitelist-based approach.
 *
 * Use this function when you need to render user-provided HTML content
 * via `dangerouslySetInnerHTML`. It strips all disallowed tags and
 * attributes, preventing XSS attacks.
 *
 * @example
 * ```tsx
 * <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(userContent) }} />
 * ```
 *
 * @param dirty - The untrusted HTML string to sanitize
 * @returns A sanitized HTML string safe for use with dangerouslySetInnerHTML
 */
export function sanitizeHtml(dirty: string): string {
  if (globalThis.window === undefined) {
    // Server-side: DOMPurify requires a DOM environment.
    // Strip all HTML tags as a safe fallback.
    return dirty.replaceAll(/<[^>]*>/g, '');
  }

  // Force links to open in a new tab with noopener noreferrer for security
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });

  const clean = DOMPurify.sanitize(dirty, RICH_HTML_CONFIG);

  // Remove the hook after use to avoid side effects
  DOMPurify.removeHook('afterSanitizeAttributes');

  return clean as string;
}

/**
 * Returns a props object suitable for use with dangerouslySetInnerHTML.
 * Sanitizes the input HTML before returning.
 *
 * @example
 * ```tsx
 * <div {...createSafeHtmlProps(userContent)} />
 * ```
 *
 * @param dirty - The untrusted HTML string to sanitize
 * @returns An object with `__html` set to the sanitized string
 */
export function createSafeHtmlProps(dirty: string): { __html: string } {
  return { __html: sanitizeHtml(dirty) };
}
