
/**
 * Markdown to HTML Converter
 * Developed by: Trương Vũ Linh
 * Tech Stack: HTML, CSS, JavaScript
 * https://github.com/vulinhnopro2704
 */

const markdownInput = document.getElementById("markdown-input");
const rawHtmlOutput = document.getElementById("html-output");
const preview = document.getElementById("preview");

// Document metadata
const APP_NAME = "Markdown Converter";
const APP_AUTHOR = "Trương Vũ Linh";
const APP_VERSION = "1.0.0";

function convertMarkdown() {
  if (!markdownInput) return "";

  const markdownContent = markdownInput.value;

  // Emoji dictionary
  const emojiMap = {
    ':smile:': '😄', ':heart:': '❤️', ':rocket:': '🚀', ':star:': '⭐',
    ':fire:': '🔥', ':thumbsup:': '👍', ':eyes:': '👀', ':100:': '💯',
    ':tada:': '🎉', ':wave:': '👋', ':ok_hand:': '👌', ':clap:': '👏'
  };

  let footnotes = {};
  let footnoteCounter = 0;

  // Inline conversions with proper order
  function inlineConvert(line) {
    // Handle escape characters first
    line = line.replace(/\\([\\`*_{}[\]()#+\-.!|~])/g, '<!--ESC$1-->');

    // Code span (protect from other formatting)
    line = line.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Images (before links to avoid conflict)
    line = line.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">');

    // Links
    line = line.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

    // Autolinks
    line = line.replace(/(?<!["'])<(https?:\/\/[^>]+)>(?!["'])/g, '<a href="$1">$1</a>');

    // Bold and italic combinations (*** = bold italic)
    line = line.replace(/\*{3}([^*]+)\*{3}/g, '<strong><em>$1</em></strong>');
    line = line.replace(/_{3}([^_]+)_{3}/g, '<strong><em>$1</em></strong>');

    // Bold (**text** or __text__)
    line = line.replace(/\*{2}(.+?)\*{2}/g, '<strong>$1</strong>');
    line = line.replace(/_{2}(.+?)_{2}/g, '<strong>$1</strong>');

    // Italic (*text* or _text_) - avoid conflict with bold
    line = line.replace(/(?<!\*)\*([^*\s][^*]*[^*\s]|\S)\*(?!\*)/g, '<em>$1</em>');
    line = line.replace(/(?<!_)_([^_\s][^_]*[^_\s]|\S)_(?!_)/g, '<em>$1</em>');

    // Strikethrough
    line = line.replace(/~~([^~]+)~~/g, '<del>$1</del>');

    // Footnote references
    line = line.replace(/\[\^([^\]]+)\]/g, (match, id) => {
      footnoteCounter++;
      return `<sup id="fnref${footnoteCounter}"><a href="#fn${footnoteCounter}">${footnoteCounter}</a></sup>`;
    });

    // Emoji replacement
    for (const [emoji, unicode] of Object.entries(emojiMap)) {
      line = line.replace(new RegExp(emoji.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), unicode);
    }

    // Restore escaped characters
    line = line.replace(/<!--ESC([\\`*_{}[\]()#+\-.!|~])-->/g, '$1');

    return line;
  }

  // Process footnote definitions
  function processFootnotes(text) {
    return text.replace(/^\[\^([^\]]+)\]: (.+)$/gm, (match, id, content) => {
      footnotes[id] = content;
      return ''; // Remove from main content
    });
  }

  // Process tables
  function processTable(lines, startIndex) {
    const tableLines = [];
    let i = startIndex;

    // Collect all table rows
    while (i < lines.length && /^\|.*\|$/.test(lines[i])) {
      tableLines.push(lines[i]);
      i++;
    }

    if (tableLines.length < 2) return { html: '', nextIndex: startIndex + 1 };

    let html = '<table>';
    let isHeader = true;

    for (let j = 0; j < tableLines.length; j++) {
      const line = tableLines[j];

      // Skip separator line
      if (/^\|[\s\-\|:]+\|$/.test(line)) {
        if (isHeader) {
          html += '</thead><tbody>';
          isHeader = false;
        }
        continue;
      }

      const cells = line.split('|').slice(1, -1).map(cell => cell.trim());
      const tag = isHeader ? 'th' : 'td';

      if (isHeader && j === 0) {
        html += '<thead>';
      }

      html += '<tr>';
      cells.forEach(cell => {
        html += `<${tag}>${inlineConvert(cell)}</${tag}>`;
      });
      html += '</tr>';

      if (isHeader && j === 0 && tableLines[j + 1] && /^\|[\s\-\|:]+\|$/.test(tableLines[j + 1])) {
        // Next line is separator, keep as header
      } else if (isHeader) {
        html += '</thead><tbody>';
        isHeader = false;
      }
    }

    if (!html.includes('</thead>')) {
      html += '</tbody>';
    } else if (!html.includes('</tbody>')) {
      html += '</tbody>';
    }
    html += '</table>';

    return { html, nextIndex: i };
  }

  // Process lists with nesting support
  function processList(lines, startIndex) {
    const listItems = [];
    let i = startIndex;
    let listType = null;

    while (i < lines.length) {
      const line = lines[i];
      const unorderedMatch = line.match(/^(\s*)([-+*])\s+(.*)$/);
      const orderedMatch = line.match(/^(\s*)(\d+\.)\s+(.*)$/);
      const taskMatch = line.match(/^(\s*)([-+*])\s+\[([ x])\]\s+(.*)$/);

      if (taskMatch) {
        const [, indent, , check, content] = taskMatch;
        const checked = check === 'x' ? ' checked' : '';
        listItems.push({
          indent: indent.length,
          content: `<input type="checkbox"${checked} disabled> ${inlineConvert(content)}`,
          type: 'ul'
        });
        if (!listType) listType = 'ul';
      } else if (unorderedMatch) {
        const [, indent, , content] = unorderedMatch;
        listItems.push({
          indent: indent.length,
          content: inlineConvert(content),
          type: 'ul'
        });
        if (!listType) listType = 'ul';
      } else if (orderedMatch) {
        const [, indent, , content] = orderedMatch;
        listItems.push({
          indent: indent.length,
          content: inlineConvert(content),
          type: 'ol'
        });
        if (!listType) listType = 'ol';
      } else {
        break;
      }
      i++;
    }

    if (listItems.length === 0) return { html: '', nextIndex: startIndex + 1 };

    let html = `<${listType}>`;
    for (const item of listItems) {
      html += `<li>${item.content}</li>`;
    }
    html += `</${listType}>`;

    return { html, nextIndex: i };
  }

  // Main processing
  let processedContent = processFootnotes(markdownContent);
  const lines = processedContent.split('\n');
  let htmlOutput = '';
  let inCodeBlock = false;
  let codeBlockContent = '';
  let codeBlockLang = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle code blocks
    if (/^```/.test(line)) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBlockLang = line.replace(/^```(\w+)?/, '$1').trim();
        codeBlockContent = '';
        continue;
      } else {
        inCodeBlock = false;
        const langClass = codeBlockLang ? ` class="language-${codeBlockLang}"` : '';
        htmlOutput += `<pre><code${langClass}>${escapeHtml(codeBlockContent)}</code></pre>`;
        continue;
      }
    }

    if (inCodeBlock) {
      codeBlockContent += (codeBlockContent ? '\n' : '') + line;
      continue;
    }

    // Empty line
    if (line.trim() === '') {
      continue;
    }

    // Horizontal rules
    if (/^([-*_])\1{2,}$/.test(line.trim())) {
      htmlOutput += '<hr>';
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = inlineConvert(headingMatch[2]);
      htmlOutput += `<h${level}>${content}</h${level}>`;
      continue;
    }

    // Tables
    if (/^\|.*\|$/.test(line)) {
      const tableResult = processTable(lines, i);
      htmlOutput += tableResult.html;
      i = tableResult.nextIndex - 1; // -1 because for loop will increment
      continue;
    }

    // Blockquotes
    if (/^>\s*/.test(line)) {
      const content = line.replace(/^>\s*/, '');
      htmlOutput += `<blockquote>${inlineConvert(content)}</blockquote>`;
      continue;
    }

    // Lists
    if (/^(\s*)([-+*]|\d+\.)\s/.test(line)) {
      const listResult = processList(lines, i);
      htmlOutput += listResult.html;
      i = listResult.nextIndex - 1; // -1 because for loop will increment
      continue;
    }

    // Regular paragraphs
    if (line.trim()) {
      htmlOutput += `<p>${inlineConvert(line)}</p>`;
    }
  }

  // Add footnotes section if any exist
  if (Object.keys(footnotes).length > 0) {
    htmlOutput += '<div class="footnotes"><ol>';
    let counter = 1;
    for (const [id, content] of Object.entries(footnotes)) {
      htmlOutput += `<li id="fn${counter}">${inlineConvert(content)} <a href="#fnref${counter}">↩</a></li>`;
      counter++;
    }
    htmlOutput += '</ol></div>';
  }

  return htmlOutput;
}

// Helper function to escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Function to update stats
function updateStats(text) {
  const charCount = document.getElementById('char-count');
  const wordCount = document.getElementById('word-count');
  const lineCount = document.getElementById('line-count');

  if (!text.trim()) {
    charCount.textContent = '0';
    wordCount.textContent = '0';
    lineCount.textContent = '0';
    return;
  }

  charCount.textContent = text.length;

  // Count words by splitting on whitespace and filtering out empty strings
  const words = text.split(/\s+/).filter(word => word.length > 0);
  wordCount.textContent = words.length;

  // Count lines by splitting on newlines
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  lineCount.textContent = lines.length;
}

// Function to save content to local storage
function saveToLocalStorage(content) {
  localStorage.setItem('markdown-converter-content', content);
}

// Function to load content from local storage
function loadFromLocalStorage() {
  return localStorage.getItem('markdown-converter-content') || '';
}

// Initialize with saved content if available
document.addEventListener('DOMContentLoaded', () => {
  const savedContent = loadFromLocalStorage();
  if (savedContent && markdownInput) {
    markdownInput.value = savedContent;
    const html = convertMarkdown();
    rawHtmlOutput.innerText = html;
    preview.innerHTML = html;
    updateStats(savedContent);
  }

  // Add developer info to console
  console.log('%c Markdown Converter by Trương Vũ Linh | Frontend Developer ',
    'background: linear-gradient(45deg, #4ecdc4, #45b7d1); color: white; padding: 5px; border-radius: 4px;');
  console.log('%c Visit https://github.com/vulinhnopro2704 for more projects ',
    'background: #333; color: white; padding: 3px;');
});

markdownInput.addEventListener("input", (e) => {
  const markdownText = e.target.value;
  const html = convertMarkdown();
  rawHtmlOutput.innerText = html;
  preview.innerHTML = html;

  // Update statistics
  updateStats(markdownText);

  // Save to local storage (with debounce for performance)
  clearTimeout(window.saveTimeout);
  window.saveTimeout = setTimeout(() => {
    saveToLocalStorage(markdownText);
  }, 1000);
})