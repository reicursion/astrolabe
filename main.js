/* Astrolabe — Native Interactive Case & Table Widgets + Floating Toolbar */
'use strict';

const { Plugin, PluginSettingTab, Setting, MarkdownView, MarkdownRenderChild, MarkdownRenderer, Component, Menu, Notice, setIcon, requestUrl } = require('obsidian');

const CALLOUT_TYPES = [
  { id: 'note',      label: 'Note',      color: '#6d83b0' },
  { id: 'info',      label: 'Info',      color: '#6d83b0' },
  { id: 'abstract',  label: 'Abstract',  color: '#5f7488' },
  { id: 'summary',   label: 'Summary',   color: '#5f7488' },
  { id: 'tldr',      label: 'TL;DR',     color: '#85837d' },
  { id: 'todo',      label: 'Todo',      color: '#cc7b91' },
  { id: 'important', label: 'Important', color: '#e5a812' },
  { id: 'tip',       label: 'Tip',       color: '#c79244' },
  { id: 'hint',      label: 'Hint',      color: '#cf7020' },
  { id: 'success',   label: 'Success',   color: '#448361' },
  { id: 'check',     label: 'Check',     color: '#448361' },
  { id: 'done',      label: 'Done',      color: '#448361' },
  { id: 'question',  label: 'Question',  color: '#8a74b8' },
  { id: 'help',      label: 'Help',      color: '#8a74b8' },
  { id: 'faq',       label: 'FAQ',       color: '#8a74b8' },
  { id: 'warning',   label: 'Warning',   color: '#c79244' },
  { id: 'caution',   label: 'Caution',   color: '#c79244' },
  { id: 'attention', label: 'Attention', color: '#c79244' },
  { id: 'failure',   label: 'Failure',   color: '#cf7020' },
  { id: 'fail',      label: 'Fail',      color: '#cf7020' },
  { id: 'missing',   label: 'Missing',   color: '#cf7020' },
  { id: 'danger',    label: 'Danger',    color: '#d44c47' },
  { id: 'error',     label: 'Error',     color: '#d44c47' },
  { id: 'bug',       label: 'Bug',       color: '#c0567f' },
  { id: 'example',   label: 'Example',   color: '#5f7488' },
  { id: 'quote',     label: 'Quote',     color: '#94694f' },
  { id: 'cite',      label: 'Cite',      color: '#94694f' },
  { id: 'aster',     label: 'Aster',     color: '#b56178' },
  { id: 'orbit',     label: 'Orbit',     color: '#8a74b8' },
  { id: 'comet',     label: 'Comet',     color: '#5d87a4' },
  { id: 'study',     label: 'Study',     color: '#458a85' },
  { id: 'exam',      label: 'Exam',      color: '#cf7020' }
];

const HEADER_MODES = [
  { id: 'top',       label: 'Top row' },
  { id: 'both',      label: 'Top + Left' },
  { id: 'left-col',  label: 'Left only (keep top)' },
  { id: 'left-only', label: 'Left only (hide top)' },
  { id: 'plain',     label: 'None' }
];

const STRIPE_MODES = [
  { id: 'striped',   label: 'Alternating rows' },
  { id: 'no-stripe', label: 'Solid' }
];

const TABLE_RATIOS = ['auto', '20-80', '25-75', '30-70', '35-65', '40-60', '50-50', '60-40', '65-35', '70-30', '75-25', '80-20'];
const COL_RATIOS   = ['equal', '25-75', '30-70', '35-65', '40-60', '60-40', '65-35', '70-30', '75-25'];

const HEADER_TOKEN_SET = new Set(['top', 'both', 'left', 'left-col', 'left-only', 'plain']);
const STRIPE_TOKEN_SET = new Set(['striped', 'no-stripe']);
const RATIO_TOKEN_SET  = new Set(['auto', 'equal', '20-80', '25-75', '30-70', '35-65', '40-60', '50-50', '60-40', '65-35', '70-30', '75-25', '80-20']);

const CALLOUT_RE = /^(\s*>\s*)\[!([a-zA-Z0-9_-]+)(?:\|([^\]]*))?\]([+-])?(.*)$/;

const CASE_SVG  = '<svg viewBox="0 0 24 24"><path d="M3 8h18v12H3zM9 8V5h6v3M3 13h18M12 12v2"/></svg>';
const TABLE_SVG = '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 10h16M10 10v9"/></svg>';
const DSM_SVG   = '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM8 9h8M8 13h5M8 17h6"/></svg>';

// ===========================================================================
// Customizable Editing Toolbar Catalog, Presets & Palettes
// ===========================================================================

const TOOLBAR_GROUPS = [
  { id: 'blocks',    label: 'Astrolabe Blocks' },
  { id: 'format',    label: 'Text Formatting' },
  { id: 'color',     label: 'Colors & Highlights' },
  { id: 'structure', label: 'Lists, Math & Structure' }
];

const TOOLBAR_TOOLS = [
  // Astrolabe Blocks
  { id: 'callout',       group: 'blocks',    label: 'Callout',          pillText: '✦ Callout', icon: 'sparkles',       desc: 'Insert any of 32 styled callouts' },
  { id: 'case',          group: 'blocks',    label: 'Case',             pillText: 'Case',      icon: 'briefcase',      desc: 'Insert interactive Case study card' },
  { id: 'table',         group: 'blocks',    label: 'Table',            pillText: 'Table',     icon: 'table',          desc: 'Insert interactive resizable Table' },
  { id: 'dsm',           group: 'blocks',    label: 'DSM-5',            pillText: 'DSM',       icon: 'clipboard-list', desc: 'Insert interactive DSM-5-TR criteria card (Paste, Vault, ICD-10)' },
  { id: 'columns',       group: 'blocks',    label: 'Columns',          pillText: 'Columns',   icon: 'columns-2',      desc: 'Insert side-by-side [!multi-column] cards' },

  // Text Formatting
  { id: 'bold',          group: 'format',    label: 'Bold',             icon: 'bold',          desc: 'Bold (**text**)' },
  { id: 'italic',        group: 'format',    label: 'Italic',           icon: 'italic',        desc: 'Italic (*text*)' },
  { id: 'underline',     group: 'format',    label: 'Underline',        icon: 'underline',     desc: 'Underline (<u>text</u>)' },
  { id: 'strikethrough', group: 'format',    label: 'Strikethrough',    icon: 'strikethrough', desc: 'Strikethrough (~~text~~)' },
  { id: 'highlight',     group: 'format',    label: 'Highlight',        icon: 'highlighter',   desc: 'Markdown highlight (==text==)' },
  { id: 'superscript',   group: 'format',    label: 'Superscript',      icon: 'superscript',   desc: 'Superscript (<sup>text</sup>)' },
  { id: 'subscript',     group: 'format',    label: 'Subscript',        icon: 'subscript',     desc: 'Subscript (<sub>text</sub>)' },
  { id: 'inline-code',   group: 'format',    label: 'Inline Code',      icon: 'code',          desc: 'Inline code (`text`)' },
  { id: 'clear-format',  group: 'format',    label: 'Clear Formatting', icon: 'eraser',        desc: 'Strip bold, highlight, underline & color tags' },

  // Colors & Highlights
  { id: 'text-color',    group: 'color',     label: 'Text Color',       icon: 'baseline',      desc: 'Apply or clear text color' },
  { id: 'bg-color',      group: 'color',     label: 'Highlight Color',  icon: 'paint-bucket',  desc: 'Apply soft pastel highlight color' },

  // Lists, Math & Structure
  { id: 'headings',      group: 'structure', label: 'Headings',         icon: 'heading',       desc: 'Switch between H1–H4 and Paragraph' },
  { id: 'bullet-list',   group: 'structure', label: 'Bullet List',      icon: 'list',          desc: 'Toggle bullet list (- )' },
  { id: 'numbered-list', group: 'structure', label: 'Numbered List',    icon: 'list-ordered',  desc: 'Toggle numbered list (1. )' },
  { id: 'checklist',     group: 'structure', label: 'Checklist',        icon: 'list-checks',   desc: 'Toggle task checklist (- [ ] )' },
  { id: 'blockquote',    group: 'structure', label: 'Blockquote',       icon: 'text-quote',    desc: 'Toggle blockquote (> )' },
  { id: 'inline-math',   group: 'structure', label: 'Inline Math',      icon: 'sigma',         desc: 'Wrap inline LaTeX ($...$)' },
  { id: 'math-block',    group: 'structure', label: 'Math Block',       icon: 'square-sigma',  desc: 'Insert display LaTeX block ($$...$$)' },
  { id: 'align',         group: 'structure', label: 'Text Alignment',   icon: 'align-left',    desc: 'Left, Center, Right, or Justify text' },
  { id: 'wikilink',      group: 'structure', label: 'Wikilink',         icon: 'link-2',        desc: 'Wrap as internal [[Wikilink]]' },
  { id: 'link',          group: 'structure', label: 'Link',             icon: 'link',          desc: 'Insert Markdown [link](url)' },
  { id: 'divider',       group: 'structure', label: 'Divider',          icon: 'minus',         desc: 'Insert horizontal rule (---)' },
  { id: 'code-block',    group: 'structure', label: 'Code Block',       icon: 'file-code',     desc: 'Insert fenced code block' }
];

const TOOLBAR_TOOL_MAP = new Map(TOOLBAR_TOOLS.map(t => [t.id, t]));

const DEFAULT_TOOLBAR_ITEMS = [
  'callout', 'case', 'table', 'dsm', 'columns',
  'bold', 'italic', 'underline', 'highlight',
  'text-color', 'bg-color',
  'checklist', 'inline-math'
];

const TOOLBAR_PRESETS = [
  {
    id: 'academic',
    label: 'Academic Minimal',
    items: DEFAULT_TOOLBAR_ITEMS.slice()
  },
  {
    id: 'blocks',
    label: 'Astrolabe Only',
    items: ['callout', 'case', 'table', 'dsm', 'columns']
  },
  {
    id: 'study-full',
    label: 'Full Study Kit',
    items: [
      'callout', 'case', 'table', 'dsm', 'columns',
      'bold', 'italic', 'underline', 'strikethrough', 'highlight', 'superscript', 'subscript', 'inline-code',
      'text-color', 'bg-color',
      'headings', 'bullet-list', 'numbered-list', 'checklist', 'blockquote',
      'inline-math', 'math-block', 'align', 'wikilink', 'divider', 'clear-format'
    ]
  }
];

const TEXT_COLOR_SWATCHES = [
  { label: 'Rose',   value: '#b56178' },
  { label: 'Red',    value: '#d44c47' },
  { label: 'Coral',  value: '#cf7020' },
  { label: 'Amber',  value: '#c79244' },
  { label: 'Sage',   value: '#448361' },
  { label: 'Teal',   value: '#458a85' },
  { label: 'Cobalt', value: '#5d87a4' },
  { label: 'Plum',   value: '#8a74b8' },
  { label: 'Muted',  value: '#85837d' }
];

const BG_COLOR_SWATCHES = [
  { label: 'Rose',     value: 'rgba(214, 134, 158, 0.34)' },
  { label: 'Peach',    value: 'rgba(235, 165, 118, 0.34)' },
  { label: 'Butter',   value: 'rgba(240, 210, 115, 0.36)' },
  { label: 'Mint',     value: 'rgba(122, 194, 154, 0.32)' },
  { label: 'Sky',      value: 'rgba(130, 178, 218, 0.34)' },
  { label: 'Lavender', value: 'rgba(170, 148, 214, 0.34)' }
];

const DEFAULT_SHORTHANDS = [
  { trigger: '!!',    type: 'important', title: 'Important' },
  { trigger: '??',    type: 'question',  title: 'Question' },
  { trigger: 'ex:',   type: 'example',   title: 'Example' },
  { trigger: 'tip:',  type: 'tip',       title: 'Tip' },
  { trigger: 'warn:', type: 'warning',   title: 'Warning' },
  { trigger: 'note:', type: 'note',      title: 'Note' },
  { trigger: 'def:',  type: 'abstract',  title: 'Definition' },
  { trigger: 'exam:', type: 'exam',      title: 'Exam' },
  { trigger: 'case:', type: 'case',      title: 'Clinical Case' },
  { trigger: 'tbl:',  type: 'table',     title: 'Comparison Table' },
  { trigger: 'dsm:',  type: 'dsm',       title: 'Disorder Name' }
];

const DEFAULT_SETTINGS = {
  showBar: true,
  toolbarStyle: 'glass',
  toolbarPosition: 'top',
  toolbarItems: DEFAULT_TOOLBAR_ITEMS.slice(),
  enableShorthands: true,
  shorthands: DEFAULT_SHORTHANDS.map(s => Object.assign({}, s)),
  dsmFolder: '',
  lastTextColor: '#b56178',
  lastBgColor: 'rgba(214, 134, 158, 0.34)'
};

function parseCalloutLine(line) {
  const m = CALLOUT_RE.exec(line);
  if (!m) return null;
  const rawMeta = (m[3] || '').trim();
  const tokens = rawMeta ? rawMeta.split(/\s+/).filter(Boolean) : [];
  return { prefix: m[1], type: m[2].toLowerCase(), tokens, fold: m[4] || '', rest: m[5] || '' };
}

function buildCalloutLine(parsed) {
  const meta = parsed.tokens.length ? '|' + parsed.tokens.join(' ') : '';
  return `${parsed.prefix}[!${parsed.type}${meta}]${parsed.fold}${parsed.rest}`;
}

function getActiveToken(tokens, set, fallback) {
  for (const t of tokens) if (set.has(t)) return t;
  return fallback;
}

function replaceTokenInCategory(tokens, set, newToken) {
  const filtered = tokens.filter(t => !set.has(t));
  if (newToken && newToken !== '50-50' && newToken !== 'equal') filtered.push(newToken);
  return filtered;
}

function splitMdRow(line) {
  let inner = line.replace(/^\s*>\s*/, '').trim();
  if (inner.startsWith('|')) inner = inner.slice(1);
  if (inner.endsWith('|')) inner = inner.slice(0, -1);
  const cells = [];
  let cur = '';
  let inCode = false;
  let mathFence = null;
  let wikiDepth = 0;
  let bracketDepth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    const prev = inner[i - 1];
    const next = inner[i + 1];

    if (ch === '`' && prev !== '\\' && !mathFence) inCode = !inCode;
    if (!inCode) {
      if (ch === '$' && prev !== '\\') {
        const fence = next === '$' ? '$$' : '$';
        if (!mathFence) {
          mathFence = fence;
          cur += fence;
          if (fence === '$$') i++;
          continue;
        }
        if (mathFence === fence) {
          mathFence = null;
          cur += fence;
          if (fence === '$$') i++;
          continue;
        }
      }
      if (mathFence) {
        cur += ch;
        continue;
      }
      if (ch === '[' && next === '[') {
        wikiDepth++;
        cur += ch + next;
        i++;
        continue;
      }
      if (ch === ']' && next === ']' && wikiDepth > 0) {
        wikiDepth--;
        cur += ch + next;
        i++;
        continue;
      }
      if (ch === '[' && prev !== '\\' && wikiDepth === 0) bracketDepth++;
      else if (ch === ']' && prev !== '\\' && bracketDepth > 0) bracketDepth--;
    }

    if (ch === '\\' && next === '|') {
      cur += '|';
      i++;
      continue;
    }
    if (ch === '|' && !inCode && !mathFence && wikiDepth === 0 && bracketDepth === 0) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseSepAligns(sepLine, colCount) {
  const parts = splitMdRow(sepLine);
  const aligns = [];
  for (let i = 0; i < colCount; i++) {
    const s = (parts[i] || '').trim();
    const l = s.startsWith(':');
    const r = s.endsWith(':');
    if (l && r) aligns.push('center');
    else if (r) aligns.push('right');
    else if (l) aligns.push('left');
    else aligns.push(null);
  }
  return aligns;
}

function formatSepToken(align) {
  if (align === 'center') return ':---:';
  if (align === 'right') return '---:';
  if (align === 'left') return ':---';
  return '---';
}

function escapeCell(str) {
  const s = String(str == null ? '' : str)
    .replace(/\r?\n/g, '<br>')
    .replace(/\|/g, '\\|')
    .trim();
  return s;
}

function unescapeCell(str) {
  return String(str == null ? '' : str)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\\\|/g, '|');
}

function normalizeWidths(widths, colCount) {
  if (!Array.isArray(widths) || widths.length !== colCount) {
    const eq = Math.floor(100 / colCount);
    const arr = Array.from({ length: colCount }, () => eq);
    arr[colCount - 1] += 100 - arr.reduce((a, b) => a + b, 0);
    return arr;
  }
  const sum = widths.reduce((a, b) => a + b, 0) || 100;
  return widths.map(w => Math.max(10, Math.round((w / sum) * 100)));
}

// ===========================================================================
// Parser / Serializer for astrolabe-case / astrolabe-table (and aster-* aliases)
// ===========================================================================

function parseAstrolabeBlock(source, kind) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const meta = {
    title: kind === 'case' ? 'Case Study' : 'Comparison Table',
    header: 'top',
    stripe: true,
    widths: null
  };

  let idx = 0;
  // Parse key: value header lines until --- or | or blank
  while (idx < lines.length) {
    const ln = lines[idx].trim();
    if (ln === '---') { idx++; break; }
    if (ln.startsWith('|')) break;
    const kv = /^([a-zA-Z_-]+)\s*:\s*(.*)$/.exec(ln);
    if (kv) {
      const k = kv[1].toLowerCase();
      const v = kv[2].trim();
      if (k === 'title') meta.title = v;
      else if (k === 'header') meta.header = v || 'top';
      else if (k === 'stripe') meta.stripe = (v !== 'false' && v !== 'no' && v !== 'off');
      else if (k === 'widths') {
        const nums = v.split(/[,\s/]+/).map(Number).filter(n => !Number.isNaN(n) && n > 0);
        if (nums.length >= 2) meta.widths = nums;
      }
      idx++;
    } else {
      break;
    }
  }

  let bodyLines = [];
  let tableRawLines = [];

  if (kind === 'case') {
    // Everything up to the next --- or first | table line is the case summary
    while (idx < lines.length) {
      const ln = lines[idx];
      if (ln.trim() === '---') { idx++; break; }
      if (ln.trim().startsWith('|')) break;
      bodyLines.push(ln);
      idx++;
    }
  }

  while (idx < lines.length) {
    const ln = lines[idx].trim();
    if (ln.startsWith('|')) tableRawLines.push(ln);
    idx++;
  }

  let headers = kind === 'case' ? ['Key Points', 'Analysis / Notes'] : ['Column 1', 'Column 2'];
  let rows = [['', '']];
  let aligns = null;

  if (tableRawLines.length >= 1) {
    headers = splitMdRow(tableRawLines[0]).map(unescapeCell);
    const colCount = Math.max(1, headers.length);
    const hasSep = tableRawLines.length >= 2 && /^\|?[\s:|-]+\|?$/.test(tableRawLines[1]) && tableRawLines[1].includes('-');
    if (hasSep) aligns = parseSepAligns(tableRawLines[1], colCount);
    const bodyStart = hasSep ? 2 : 1;
    rows = [];
    for (let i = bodyStart; i < tableRawLines.length; i++) {
      const r = splitMdRow(tableRawLines[i]).map(unescapeCell);
      while (r.length < colCount) r.push('');
      rows.push(r.slice(0, colCount));
    }
    if (rows.length === 0) rows.push(Array.from({ length: colCount }, () => ''));
  }

  const colCount = headers.length;
  meta.widths = normalizeWidths(meta.widths, colCount);
  if (!Array.isArray(aligns) || aligns.length !== colCount) {
    aligns = Array.from({ length: colCount }, () => null);
  }

  return {
    kind,
    title: meta.title,
    header: meta.header,
    stripe: meta.stripe,
    widths: meta.widths,
    aligns,
    body: bodyLines.join('\n').trim(),
    headers,
    rows
  };
}

function serializeAstrolabeBlock(data) {
  const lines = [];
  lines.push(`title: ${data.title || ''}`);
  if (data.kind === 'table') {
    lines.push(`header: ${data.header || 'top'}`);
    lines.push(`stripe: ${data.stripe ? 'true' : 'false'}`);
  }
  lines.push(`widths: ${normalizeWidths(data.widths, data.headers.length).join(', ')}`);
  lines.push('---');
  if (data.kind === 'case') {
    lines.push(data.body || '');
    lines.push('---');
  }
  const aligns = Array.isArray(data.aligns) ? data.aligns : [];
  lines.push('| ' + data.headers.map(c => escapeCell(c) || ' ').join(' | ') + ' |');
  lines.push('| ' + data.headers.map((_, i) => formatSepToken(aligns[i])).join(' | ') + ' |');
  for (const r of data.rows) {
    lines.push('| ' + r.map(c => escapeCell(c) || ' ').join(' | ') + ' |');
  }
  return lines.join('\n');
}

// ===========================================================================
// Native Interactive Widget Class (Live Preview + Reading View)
// ===========================================================================

const FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(?:astrolabe|aster)-(?:case|table)\b/i;
const FENCE_CLOSE_RE = /^\s*(`{3,}|~{3,})\s*$/;

class AstrolabeWidget {
  constructor(plugin, kind, source, el, ctx) {
    this.plugin = plugin;
    this.kind = kind;
    this.source = source.replace(/\r\n/g, '\n');
    this.el = el;
    this.ctx = ctx;
    this.data = parseAstrolabeBlock(this.source, kind);
    this.mdComponent = null;
    this.activeCommit = null;
    this.dirty = false;
    this.pendingFocusCell = null;
    const key = this.getAdjustKey();
    this.adjustOpen = key ? this.plugin.openAdjustKeys.has(key) : false;
  }

  isReadingView() {
    const editRoot = this.el.closest(
      '.markdown-source-view, .cm-editor, .cm-content, .cm-contentContainer, .cm-scroller, .cm-preview-code-block, .cm-embed-block'
    );
    if (editRoot) return false;
    const previewRoot = this.el.closest('.markdown-reading-view, .markdown-preview-view');
    return !!previewRoot;
  }

  getAdjustKey() {
    const sec = this.ctx.getSectionInfo(this.el);
    return sec ? `${this.ctx.sourcePath}:${sec.lineStart}` : null;
  }

  flushActiveEdit(deferSave) {
    if (typeof this.activeCommit === 'function') {
      const fn = this.activeCommit;
      this.activeCommit = null;
      fn(false, !!deferSave);
    }
  }

  stopBlockCollapse(el, preventDefaultOnPointer) {
    const handler = (e) => {
      e.stopPropagation();
      if (preventDefaultOnPointer) e.preventDefault();
    };
    el.addEventListener('pointerdown', handler);
    el.addEventListener('mousedown', handler);
  }

  save(rerender) {
    this.dirty = false;
    const oldBody = this.source;
    const newSource = serializeAstrolabeBlock(this.data);
    this.source = newSource;

    const el = this.el;
    const ctx = this.ctx;
    const plugin = this.plugin;
    const info = ctx.getSectionInfo(el);

    plugin.queueWrite(async () => {
      const file = plugin.app.vault.getAbstractFileByPath(ctx.sourcePath);
      if (!file) return;
      const sec = info || ctx.getSectionInfo(el);
      try {
        await plugin.app.vault.process(file, (content) => {
          const eol = content.includes('\r\n') ? '\r\n' : '\n';
          const normalized = content.replace(/\r\n/g, '\n');

          // 1) Precise line-range replacement (keeps original astrolabe-* or aster-* fence)
          if (sec) {
            const lines = normalized.split('\n');
            const open = lines[sec.lineStart];
            const close = lines[sec.lineEnd];
            if (FENCE_OPEN_RE.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
              const replacement = [open, ...newSource.split('\n'), close];
              lines.splice(sec.lineStart, sec.lineEnd - sec.lineStart + 1, ...replacement);
              return lines.join(eol);
            }
          }

          // 2) Fallback for freshly inserted blocks before Obsidian indexes section info
          if (oldBody && oldBody.trim()) {
            const idx = normalized.indexOf(oldBody);
            if (idx !== -1 && normalized.indexOf(oldBody, idx + 1) === -1) {
              const updated = normalized.slice(0, idx) + newSource + normalized.slice(idx + oldBody.length);
              return updated.split('\n').join(eol);
            }
          }
          return content;
        });
      } catch (err) {
        console.error('Astrolabe: save failed', err);
        new Notice('Astrolabe: failed to save changes.');
      }
    });

    if (rerender) this.render();
  }

  deleteBlock() {
    this.flushActiveEdit();
    const oldBody = this.source;
    const el = this.el;
    const ctx = this.ctx;
    const plugin = this.plugin;
    const info = ctx.getSectionInfo(el);
    const label = this.kind === 'case' ? 'Case card' : 'Table';

    plugin.queueWrite(async () => {
      const file = plugin.app.vault.getAbstractFileByPath(ctx.sourcePath);
      if (!file) return;
      const sec = info || ctx.getSectionInfo(el);
      try {
        await plugin.app.vault.process(file, (content) => {
          const eol = content.includes('\r\n') ? '\r\n' : '\n';
          const normalized = content.replace(/\r\n/g, '\n');

          if (sec) {
            const lines = normalized.split('\n');
            const open = lines[sec.lineStart];
            const close = lines[sec.lineEnd];
            if (FENCE_OPEN_RE.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
              let end = sec.lineEnd;
              if ((lines[end + 1] || '').trim() === '') end++;
              lines.splice(sec.lineStart, end - sec.lineStart + 1);
              return lines.join(eol);
            }
          }

          if (oldBody && oldBody.trim()) {
            const idx = normalized.indexOf(oldBody);
            if (idx !== -1 && normalized.indexOf(oldBody, idx + 1) === -1) {
              const before = normalized.slice(0, idx);
              const after = normalized.slice(idx + oldBody.length);
              const openMatch = before.match(/(?:^|\n)([ \t]*(?:`{3,}|~{3,})[ \t]*(?:astrolabe|aster)-(?:case|table)\b[^\n]*\n)$/i);
              const closeMatch = after.match(/^(\s*\n?[ \t]*(?:`{3,}|~{3,})[ \t]*)/);
              if (openMatch && closeMatch) {
                const start = idx - openMatch[1].length;
                let stop = idx + oldBody.length + closeMatch[1].length;
                if (normalized[stop] === '\n') stop++;
                return (normalized.slice(0, start) + normalized.slice(stop)).split('\n').join(eol);
              }
            }
          }
          return content;
        });
        new Notice(`Astrolabe: ${label} deleted.`);
      } catch (err) {
        console.error('Astrolabe: delete failed', err);
        new Notice(`Astrolabe: failed to delete ${label.toLowerCase()}.`);
      }
    });
  }

  async renderMarkdownInto(container, rawText) {
    container._astrolabeVer = (container._astrolabeVer || 0) + 1;
    const ver = container._astrolabeVer;
    container.empty();
    if (!rawText || !rawText.trim()) return;
    const mdWrap = container.createDiv({ cls: 'aster-md-render' });
    try {
      const owner = this.mdComponent || this.plugin;
      if (MarkdownRenderer.render) {
        await MarkdownRenderer.render(this.plugin.app, rawText, mdWrap, this.ctx.sourcePath || '', owner);
      } else {
        await MarkdownRenderer.renderMarkdown(rawText, mdWrap, this.ctx.sourcePath || '', owner);
      }
      if (container._astrolabeVer !== ver || container.classList.contains('is-editing')) return;
    } catch (err) {
      console.error('Astrolabe: markdown render failed', err);
      if (container._astrolabeVer === ver && !container.classList.contains('is-editing')) {
        container.setText(rawText);
      }
    }
  }

  render() {
    this.activeCommit = null;
    if (this.mdComponent) this.mdComponent.unload();
    this.mdComponent = new Component();
    this.mdComponent.load();

    this.readOnly = this.isReadingView();
    this.el.empty();
    const wrap = this.el.createDiv({
      cls: 'aster-widget' + (this.adjustOpen ? ' is-adjust-open' : '') + (this.readOnly ? ' is-readonly' : '')
    });

    // Prevent clicks/pointerdowns inside our interactive widget from collapsing the code block in Live Preview
    if (!this.readOnly) {
      wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
      wrap.addEventListener('mousedown', (e) => e.stopPropagation());
      wrap.addEventListener('click', (e) => e.stopPropagation());
    }

    // 1. Pink Uppercase Header (editable inline in Live Preview!)
    const head = wrap.createDiv({ cls: 'aster-widget-head' });
    const titleWrap = head.createDiv({ cls: 'aster-widget-title-wrap' });
    const iconSpan = titleWrap.createSpan({ cls: 'aster-widget-icon' });
    iconSpan.innerHTML = this.kind === 'case' ? CASE_SVG : TABLE_SVG;

    const titleEl = titleWrap.createSpan({
      cls: 'aster-widget-title',
      text: this.data.title || (this.kind === 'case' ? 'Case Study' : 'Table')
    });
    if (!this.readOnly) {
      titleEl.setAttribute('contenteditable', 'true');
      titleEl.setAttribute('spellcheck', 'false');
      titleEl.title = 'Click to edit title';
      titleEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          titleEl.blur();
        }
      });
      titleEl.addEventListener('blur', () => {
        const next = titleEl.innerText.replace(/\r?\n/g, ' ').trim();
        if (next !== this.data.title) {
          this.data.title = next;
          this.save(false);
        }
      });
    }

    // 2. Main Card (Case card or Rounded Table Shell)
    const colCount = this.data.headers.length;
    this.data.widths = normalizeWidths(this.data.widths, colCount);
    if (!Array.isArray(this.data.aligns) || this.data.aligns.length !== colCount) {
      this.data.aligns = Array.from({ length: colCount }, () => null);
    }

    let tableParent;
    if (this.kind === 'case') {
      const card = wrap.createDiv({ cls: 'aster-case-card' });
      const bodyEl = card.createDiv({ cls: 'aster-case-body' });
      this.bindRichCaseBody(bodyEl);
      tableParent = card;
    } else {
      const shellCls = [
        'aster-table-shell',
        `hdr-${this.data.header || 'top'}`,
        this.data.stripe ? 'is-striped' : ''
      ].filter(Boolean).join(' ');
      tableParent = wrap.createDiv({ cls: shellCls });
    }

    // 3. Interactive Table
    const gridWrap = tableParent.createDiv({ cls: 'aster-grid-wrap' });
    const table = gridWrap.createEl('table', { cls: 'aster-grid' });

    const colgroup = table.createEl('colgroup');
    const colEls = this.data.widths.map(w => {
      const col = colgroup.createEl('col');
      col.style.width = `${w}%`;
      return col;
    });

    const cellEntries = [];
    const colAlignAt = (colIdx) => this.data.aligns[colIdx] || '';

    // Header Row
    const thead = table.createEl('thead');
    const hTr = thead.createEl('tr');
    this.data.headers.forEach((hText, colIdx) => {
      const th = hTr.createEl('th');
      if (colAlignAt(colIdx)) th.style.textAlign = colAlignAt(colIdx);
      const entry = this.makeEditableCell(
        th,
        -1,
        colIdx,
        () => this.data.headers[colIdx],
        (val, persist) => {
          if (val !== this.data.headers[colIdx]) {
            this.data.headers[colIdx] = val;
            this.dirty = true;
          }
          if (persist && this.dirty) this.save(false);
        },
        () => cellEntries
      );
      cellEntries.push(entry);

      if (!this.readOnly) {
        if (colIdx < colCount - 1) {
          this.attachResizer(th, colIdx, table, colEls);
        }
        if (colCount > 1) {
          const del = th.createEl('button', { cls: 'aster-del-btn', text: '×' });
          del.type = 'button';
          del.title = 'Delete column';
          this.stopBlockCollapse(del, true);
          del.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.deleteCol(colIdx);
          });
        }
      }
    });

    // Body Rows
    const tbody = table.createEl('tbody');
    this.data.rows.forEach((rowCells, rowIdx) => {
      const tr = tbody.createEl('tr');
      rowCells.forEach((cText, colIdx) => {
        const td = tr.createEl('td');
        if (colAlignAt(colIdx)) td.style.textAlign = colAlignAt(colIdx);
        const entry = this.makeEditableCell(
          td,
          rowIdx,
          colIdx,
          () => this.data.rows[rowIdx][colIdx],
          (val, persist) => {
            if (val !== this.data.rows[rowIdx][colIdx]) {
              this.data.rows[rowIdx][colIdx] = val;
              this.dirty = true;
            }
            if (persist && this.dirty) this.save(false);
          },
          () => cellEntries
        );
        cellEntries.push(entry);

        if (!this.readOnly) {
          if (colIdx < colCount - 1) {
            this.attachResizer(td, colIdx, table, colEls);
          }
          if (colIdx === colCount - 1 && this.data.rows.length > 1) {
            const del = td.createEl('button', { cls: 'aster-del-btn', text: '×' });
            del.type = 'button';
            del.title = 'Delete row';
            this.stopBlockCollapse(del, true);
            del.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              this.deleteRow(rowIdx);
            });
          }
        }
      });
    });

    if (this.readOnly) return;

    // 4. Hover "+ Add row" strip (bottom) & "+" Add column strip (right)
    const addRowBtn = wrap.createEl('button', { cls: 'aster-edge-add-row', text: '+ Add row' });
    addRowBtn.type = 'button';
    this.stopBlockCollapse(addRowBtn, true);
    addRowBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.addRow(false);
    });

    const addColBtn = wrap.createEl('button', { cls: 'aster-edge-add-col', text: '+' });
    addColBtn.type = 'button';
    addColBtn.title = 'Add column';
    this.stopBlockCollapse(addColBtn, true);
    addColBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.addCol();
    });

    // 5. Under-Card Adjust Trigger & Inline Panel RIGHT UNDERNEATH the Card!
    const underBar = wrap.createDiv({ cls: 'aster-under-bar' });
    const adjBtn = underBar.createEl('button', {
      cls: 'aster-under-btn is-toggle',
      text: this.adjustOpen ? '✦ Hide Adjust' : (this.kind === 'case' ? '✦ Adjust Case' : '✦ Adjust Table')
    });
    adjBtn.type = 'button';
    this.stopBlockCollapse(adjBtn, true);
    adjBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.flushActiveEdit();
      this.adjustOpen = !this.adjustOpen;
      const key = this.getAdjustKey();
      if (key) {
        if (this.adjustOpen) this.plugin.openAdjustKeys.add(key);
        else this.plugin.openAdjustKeys.delete(key);
      }
      this.render();
    });

    if (this.adjustOpen) {
      this.renderUnderPanel(wrap);
    }

    // If Tab on the last cell appended a new row, focus its first cell immediately
    if (this.pendingFocusCell) {
      const target = this.pendingFocusCell;
      this.pendingFocusCell = null;
      const match = cellEntries.find(c => c.rowIdx === target.rowIdx && c.colIdx === target.colIdx);
      if (match) window.requestAnimationFrame(() => match.startEdit(true));
    }
  }

  bindRichCaseBody(bodyEl) {
    this.renderMarkdownInto(bodyEl, this.data.body);
    if (this.readOnly) return;
    bodyEl.title = 'Click to edit case summary (supports Markdown & LaTeX)';

    const startEdit = () => {
      if (bodyEl.classList.contains('is-editing')) return;
      this.flushActiveEdit(true);
      bodyEl.classList.add('is-editing');
      bodyEl.setAttribute('contenteditable', 'true');
      bodyEl.textContent = this.data.body || '';
      bodyEl.focus();
      this.placeCaretAtEnd(bodyEl);

      let committed = false;
      const commit = (cancel, deferSave) => {
        if (committed) return;
        committed = true;
        if (this.activeCommit === commit) this.activeCommit = null;
        const next = cancel ? this.data.body : bodyEl.innerText.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').trim();
        bodyEl.removeAttribute('contenteditable');
        bodyEl.classList.remove('is-editing');
        bodyEl.removeEventListener('keydown', onKey);
        bodyEl.removeEventListener('blur', onBlur);
        if (!cancel && next !== this.data.body) {
          this.data.body = next;
          this.dirty = true;
        }
        if (!deferSave && this.dirty) this.save(false);
        this.renderMarkdownInto(bodyEl, this.data.body);
      };

      const onBlur = () => commit(false, false);

      const onKey = (e) => {
        e.stopPropagation();
        const mod = e.metaKey || e.ctrlKey;
        if (mod && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          const range = document.createRange();
          range.selectNodeContents(bodyEl);
          const sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(range); }
          return;
        }
        if (e.key === 'Escape' || (mod && e.key === 'Enter')) {
          e.preventDefault();
          commit(false, false);
        }
      };

      this.activeCommit = commit;
      bodyEl.addEventListener('keydown', onKey);
      bodyEl.addEventListener('blur', onBlur);
    };

    bodyEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if ((e.metaKey || e.ctrlKey) && e.target && e.target.closest && e.target.closest('a')) return;
      if (bodyEl.classList.contains('is-editing')) return;
      e.preventDefault();
      e.stopPropagation();
      startEdit();
    });
  }

  placeCaretAtEnd(el) {
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } catch (_) {}
  }

  makeEditableCell(cellEl, rowIdx, colIdx, getVal, onSave, getEntries) {
    const inner = cellEl.createDiv({ cls: 'aster-cell-inner' });
    this.renderMarkdownInto(inner, getVal());

    const startEdit = (selectAll) => {
      if (this.readOnly || inner.classList.contains('is-editing')) return;
      // Switching to another cell inside this same widget: defer file save so no mid-edit DOM tear-down occurs
      this.flushActiveEdit(true);
      const initialVal = getVal();
      inner.classList.add('is-editing');
      inner.setAttribute('contenteditable', 'true');
      inner.textContent = initialVal;
      inner.focus();
      if (selectAll) {
        try {
          const range = document.createRange();
          range.selectNodeContents(inner);
          const sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(range); }
        } catch (_) {}
      } else {
        this.placeCaretAtEnd(inner);
      }

      let committed = false;
      const commit = (cancel, deferSave) => {
        if (committed) return;
        committed = true;
        if (this.activeCommit === commit) this.activeCommit = null;
        const raw = cancel ? initialVal : inner.innerText.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').replace(/\n$/, '');
        inner.removeAttribute('contenteditable');
        inner.classList.remove('is-editing');
        inner.removeEventListener('keydown', onKey);
        inner.removeEventListener('blur', onBlur);
        if (!cancel) {
          onSave(raw, !deferSave);
        } else if (!deferSave && this.dirty) {
          this.save(false);
        }
        this.renderMarkdownInto(inner, getVal());
      };

      const onBlur = () => commit(false, false);

      const onKey = (e) => {
        e.stopPropagation();
        const mod = e.metaKey || e.ctrlKey;
        if (mod && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault();
          const range = document.createRange();
          range.selectNodeContents(inner);
          const sel = window.getSelection();
          if (sel) { sel.removeAllRanges(); sel.addRange(range); }
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          const entries = getEntries();
          const curIdx = entries.findIndex(x => x.inner === inner);
          const nextIdx = curIdx + (e.shiftKey ? -1 : 1);
          if (nextIdx >= 0 && nextIdx < entries.length) {
            commit(false, true);
            entries[nextIdx].startEdit(true);
          } else if (!e.shiftKey && nextIdx >= entries.length) {
            // Spreadsheet flow: Tab at last cell adds a new row (deferred save until editing leaves)
            commit(false, true);
            this.addRow(true);
          } else {
            commit(false, false);
          }
        } else if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          commit(false, false);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          commit(true, false);
        }
      };

      this.activeCommit = commit;
      inner.addEventListener('keydown', onKey);
      inner.addEventListener('blur', onBlur);
    };

    if (!this.readOnly) {
      cellEl.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('.aster-col-resizer, .aster-del-btn')) return;
        if ((e.metaKey || e.ctrlKey) && e.target && e.target.closest && e.target.closest('a')) return;
        if (inner.classList.contains('is-editing')) return;
        e.preventDefault();
        e.stopPropagation();
        startEdit(false);
      });

      cellEl.addEventListener('contextmenu', (e) => {
        if (inner.classList.contains('is-editing')) return;
        e.preventDefault();
        e.stopPropagation();
        this.openCellContextMenu(e, rowIdx, colIdx);
      });
    }

    return { inner, rowIdx, colIdx, startEdit };
  }

  openCellContextMenu(e, rowIdx, colIdx) {
    const menu = new Menu();
    const colCount = this.data.headers.length;
    const rowCount = this.data.rows.length;
    const curAlign = this.data.aligns[colIdx] || 'left';

    if (rowIdx >= 0) {
      menu.addItem(i => i.setTitle('Insert row above').setIcon('arrow-up').onClick(() => this.insertRowAt(rowIdx)));
      menu.addItem(i => i.setTitle('Insert row below').setIcon('arrow-down').onClick(() => this.insertRowAt(rowIdx + 1)));
      if (rowIdx > 0) {
        menu.addItem(i => i.setTitle('Move row up').setIcon('move-up').onClick(() => this.moveRow(rowIdx, rowIdx - 1)));
      }
      if (rowIdx < rowCount - 1) {
        menu.addItem(i => i.setTitle('Move row down').setIcon('move-down').onClick(() => this.moveRow(rowIdx, rowIdx + 1)));
      }
      menu.addSeparator();
    }

    menu.addItem(i => i.setTitle('Insert column left').setIcon('arrow-left').onClick(() => this.insertColAt(colIdx)));
    menu.addItem(i => i.setTitle('Insert column right').setIcon('arrow-right').onClick(() => this.insertColAt(colIdx + 1)));
    if (colIdx > 0) {
      menu.addItem(i => i.setTitle('Move column left').setIcon('move-left').onClick(() => this.moveCol(colIdx, colIdx - 1)));
    }
    if (colIdx < colCount - 1) {
      menu.addItem(i => i.setTitle('Move column right').setIcon('move-right').onClick(() => this.moveCol(colIdx, colIdx + 1)));
    }

    menu.addSeparator();
    for (const [title, icon, val] of [
      ['Align left', 'align-left', 'left'],
      ['Align center', 'align-center', 'center'],
      ['Align right', 'align-right', 'right']
    ]) {
      menu.addItem(i => i.setTitle(title).setIcon(icon).setChecked(curAlign === val).onClick(() => this.setColAlign(colIdx, val)));
    }

    menu.addSeparator();
    if (rowIdx >= 0 && rowCount > 1) {
      menu.addItem(i => i.setTitle('Delete row').setIcon('trash-2').onClick(() => this.deleteRow(rowIdx)));
    }
    if (colCount > 1) {
      menu.addItem(i => i.setTitle('Delete column').setIcon('trash-2').onClick(() => this.deleteCol(colIdx)));
    }
    menu.addItem(i => i.setTitle(this.kind === 'case' ? 'Delete Case card' : 'Delete Table').setIcon('trash').onClick(() => this.deleteBlock()));

    menu.showAtMouseEvent(e);
  }

  attachResizer(cellEl, colIdx, tableEl, colEls) {
    const handle = cellEl.createDiv({ cls: 'aster-col-resizer' });
    handle.title = 'Drag to resize column';
    handle.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
    handle.addEventListener('pointerdown', (startEv) => {
      if (startEv.button !== 0) return;
      startEv.preventDefault();
      startEv.stopPropagation();
      this.flushActiveEdit();
      const totalWidth = tableEl.getBoundingClientRect().width;
      if (!totalWidth) return;

      try { handle.setPointerCapture(startEv.pointerId); } catch (_) {}
      handle.classList.add('is-dragging');
      const badge = document.createElement('div');
      badge.className = 'aster-resize-badge';
      document.body.appendChild(badge);

      const startX = startEv.clientX;
      const startLeft = this.data.widths[colIdx];
      const startRight = this.data.widths[colIdx + 1];
      const pairSum = startLeft + startRight;

      const onMove = (ev) => {
        const deltaPct = Math.round(((ev.clientX - startX) / totalWidth) * 100);
        const nextLeft = Math.max(12, Math.min(pairSum - 12, startLeft + deltaPct));
        const nextRight = pairSum - nextLeft;
        this.data.widths[colIdx] = nextLeft;
        this.data.widths[colIdx + 1] = nextRight;
        colEls[colIdx].style.width = `${nextLeft}%`;
        colEls[colIdx + 1].style.width = `${nextRight}%`;
        badge.textContent = `${nextLeft}% / ${nextRight}%`;
        badge.style.left = `${Math.round(ev.clientX + 12)}px`;
        badge.style.top = `${Math.round(ev.clientY - 28)}px`;
      };

      const onUp = () => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onUp);
        handle.removeEventListener('pointercancel', onUp);
        handle.classList.remove('is-dragging');
        badge.remove();
        this.save(false);
      };

      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onUp);
      handle.addEventListener('pointercancel', onUp);
    });
  }

  renderUnderPanel(parent) {
    const panel = parent.createDiv({ cls: 'aster-under-panel' });

    if (this.kind === 'table') {
      const hSec = this.plugin.makeSection(panel, 'Header Highlight');
      this.plugin.makePillRow(hSec, HEADER_MODES, this.data.header || 'top', (v) => {
        this.data.header = v;
        this.save(true);
      });

      const sSec = this.plugin.makeSection(panel, 'Row Shading');
      this.plugin.makePillRow(sSec, STRIPE_MODES, this.data.stripe ? 'striped' : 'no-stripe', (v) => {
        this.data.stripe = (v === 'striped');
        this.save(true);
      });
    }

    const colCount = this.data.headers.length;
    if (colCount === 2) {
      const rSec = this.plugin.makeSection(panel, 'Column Width Split (or drag the border between columns)');
      const curKey = `${this.data.widths[0]}-${this.data.widths[1]}`;
      const presets = ['25-75', '30-70', '40-60', '50-50', '60-40', '70-30', '75-25'];
      this.plugin.makePillRow(rSec, presets.map(p => ({ id: p, label: p.replace('-', '/') })), curKey, (v) => {
        const [a, b] = v.split('-').map(Number);
        this.data.widths = [a, b];
        this.save(true);
      });
    } else {
      const rSec = this.plugin.makeSection(panel, 'Column Widths (drag borders freely or reset)');
      const row = rSec.createDiv({ cls: 'aster-pills' });
      row.appendChild(this.plugin.makeSimplePill('Equal widths', () => {
        this.data.widths = normalizeWidths(null, colCount);
        this.save(true);
      }));
    }

    const actSec = this.plugin.makeSection(panel, 'Rows, Columns & Actions (right-click any cell for more)');
    const actRow = actSec.createDiv({ cls: 'aster-pills' });
    actRow.appendChild(this.plugin.makeSimplePill('+ Add Row', () => this.addRow(false)));
    actRow.appendChild(this.plugin.makeSimplePill('+ Add Column', () => this.addCol()));
    const delPill = this.plugin.makeSimplePill(this.kind === 'case' ? 'Delete Case' : 'Delete Table', () => this.deleteBlock());
    delPill.classList.add('is-danger');
    actRow.appendChild(delPill);
  }

  addRow(focusFirstCell) {
    this.flushActiveEdit(!!focusFirstCell);
    const newRowIdx = this.data.rows.length;
    this.data.rows.push(Array.from({ length: this.data.headers.length }, () => ''));
    if (focusFirstCell) {
      this.dirty = true;
      this.pendingFocusCell = { rowIdx: newRowIdx, colIdx: 0 };
      this.render();
      return;
    }
    this.save(true);
  }

  insertRowAt(idx) {
    this.flushActiveEdit();
    this.data.rows.splice(idx, 0, Array.from({ length: this.data.headers.length }, () => ''));
    this.save(true);
  }

  moveRow(fromIdx, toIdx) {
    this.flushActiveEdit();
    const [row] = this.data.rows.splice(fromIdx, 1);
    this.data.rows.splice(toIdx, 0, row);
    this.save(true);
  }

  addCol() {
    this.insertColAt(this.data.headers.length);
  }

  insertColAt(idx) {
    this.flushActiveEdit();
    const nextNum = this.data.headers.length + 1;
    this.data.headers.splice(idx, 0, `Column ${nextNum}`);
    this.data.rows.forEach(r => r.splice(idx, 0, ''));
    this.data.aligns.splice(idx, 0, null);
    this.data.widths = normalizeWidths(null, this.data.headers.length);
    this.save(true);
  }

  moveCol(fromIdx, toIdx) {
    this.flushActiveEdit();
    const [h] = this.data.headers.splice(fromIdx, 1);
    this.data.headers.splice(toIdx, 0, h);
    this.data.rows.forEach(r => {
      const [c] = r.splice(fromIdx, 1);
      r.splice(toIdx, 0, c);
    });
    const [w] = this.data.widths.splice(fromIdx, 1);
    this.data.widths.splice(toIdx, 0, w);
    const [a] = this.data.aligns.splice(fromIdx, 1);
    this.data.aligns.splice(toIdx, 0, a);
    this.save(true);
  }

  setColAlign(colIdx, val) {
    this.flushActiveEdit();
    this.data.aligns[colIdx] = val === 'left' ? null : val;
    this.save(true);
  }

  deleteRow(idx) {
    this.flushActiveEdit();
    if (this.data.rows.length <= 1) return;
    this.data.rows.splice(idx, 1);
    this.save(true);
  }

  deleteCol(idx) {
    this.flushActiveEdit();
    if (this.data.headers.length <= 1) return;
    this.data.headers.splice(idx, 1);
    this.data.rows.forEach(r => r.splice(idx, 1));
    this.data.widths.splice(idx, 1);
    this.data.aligns.splice(idx, 1);
    this.data.widths = normalizeWidths(this.data.widths, this.data.headers.length);
    this.save(true);
  }

  destroy() {
    this.flushActiveEdit(false);
    if (this.dirty) this.save(false);
    if (this.mdComponent) {
      this.mdComponent.unload();
      this.mdComponent = null;
    }
  }
}

// ===========================================================================
// DSM-5-TR Diagnostic Criteria Parser, Serializer & Smart Auto-Parser
// ===========================================================================

const DSM_FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(?:astrolabe-dsm|aster-dsm|dsm)\b/i;

const WORD_TO_NUM = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10
};

function isRuleOutCriterion(label, text) {
  const hay = `${label || ''} ${text || ''}`.toLowerCase();
  return /rule[\s-]?out|not attributable|not better explained|never been a manic|exclude|physiological effects/.test(hay);
}

function parseDsmBlock(source) {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const data = {
    title: 'Disorder Name',
    code: '',
    duration: '',
    threshold: 0,
    specifiers: [],
    criteria: []
  };

  let idx = 0;
  while (idx < lines.length) {
    const ln = lines[idx].trim();
    if (ln === '---') { idx++; break; }
    if (/^[A-Za-z0-9–-]{1,6}\s*\|/.test(ln)) break;
    const kv = /^([a-zA-Z_-]+)\s*:\s*(.*)$/.exec(ln);
    if (kv) {
      const k = kv[1].toLowerCase();
      const v = kv[2].trim();
      if (k === 'title') data.title = v;
      else if (k === 'code') data.code = v;
      else if (k === 'duration') data.duration = v;
      else if (k === 'threshold') {
        const n = parseInt(v, 10);
        if (!Number.isNaN(n) && n >= 0) data.threshold = n;
      } else if (k === 'specifiers') {
        data.specifiers = v ? v.split(',').map(s => s.trim()).filter(Boolean) : [];
      }
      idx++;
    } else {
      break;
    }
  }

  let cur = null;
  for (; idx < lines.length; idx++) {
    const raw = lines[idx];
    const trimmed = raw.trim();
    if (!trimmed || trimmed === '---') continue;

    // Specifiers footer line if placed at bottom
    const specMatch = /^specifiers\s*:\s*(.*)$/i.exec(trimmed);
    if (specMatch) {
      data.specifiers = specMatch[1].split(',').map(s => s.trim()).filter(Boolean);
      continue;
    }

    // Checkable symptom line: - [ ] text or - [x] text
    const cbMatch = /^[-*]\s+\[([ xX])\]\s*(.*)$/.exec(trimmed);
    if (cbMatch) {
      if (!cur) {
        cur = { label: 'A', text: '', symptoms: [] };
        data.criteria.push(cur);
      }
      let sText = cbMatch[2].trim();
      let core = false;
      if (/[★*]$/.test(sText) && !/\*\*$/.test(sText)) {
        core = true;
        sText = sText.replace(/\s*[★*]$/, '').trim();
      }
      cur.symptoms.push({ checked: cbMatch[1].toLowerCase() === 'x', text: sText, core });
      continue;
    }

    // Criterion header line: A | Description
    const critMatch = /^([^|]{1,12}?)\s*\|\s*(.*)$/.exec(trimmed);
    if (critMatch) {
      cur = { label: critMatch[1].trim(), text: critMatch[2].trim(), symptoms: [] };
      data.criteria.push(cur);
      continue;
    }

    // Continuation text
    if (cur) {
      cur.text = cur.text ? `${cur.text}\n${trimmed}` : trimmed;
    } else {
      cur = { label: 'A', text: trimmed, symptoms: [] };
      data.criteria.push(cur);
    }
  }

  if (data.criteria.length === 0) {
    data.criteria.push(
      { label: 'A', text: 'Core symptoms and threshold.', symptoms: [{ checked: false, text: 'Primary symptom', core: true }, { checked: false, text: 'Additional symptom', core: false }] },
      { label: 'B', text: 'Clinically significant distress or impairment in social, occupational, or other functioning.', symptoms: [] },
      { label: 'C', text: 'Rule-out: Not attributable to physiological effects of a substance or another medical condition.', symptoms: [] }
    );
  }

  return data;
}

function serializeDsmBlock(data) {
  const lines = [];
  lines.push(`title: ${data.title || 'Disorder Name'}`);
  if (data.code) lines.push(`code: ${data.code}`);
  if (data.duration) lines.push(`duration: ${data.duration}`);
  if (data.threshold > 0) lines.push(`threshold: ${data.threshold}`);
  if (Array.isArray(data.specifiers) && data.specifiers.length) {
    lines.push(`specifiers: ${data.specifiers.join(', ')}`);
  }
  lines.push('---');
  for (const c of data.criteria) {
    const cleanText = String(c.text || '').replace(/\r?\n/g, ' ').trim();
    lines.push(`${(c.label || 'A').trim()} | ${cleanText}`);
    for (const s of (c.symptoms || [])) {
      const box = s.checked ? 'x' : ' ';
      const star = s.core ? ' ★' : '';
      lines.push(`- [${box}] ${String(s.text || '').replace(/\r?\n/g, ' ').trim()}${star}`);
    }
  }
  return lines.join('\n');
}

function parseRawDsmText(rawText) {
  // 1. Normalize line breaks, PDF soft hyphens, tabs, non-breaking spaces, smart dashes
  let text = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/\t+/g, ' ')
    .replace(/([a-zA-Z])-\n([a-z])/g, '$1$2')
    .replace(/\u2013|\u2014/g, '-')
    .trim();

  const data = {
    title: 'Disorder Name',
    code: '',
    duration: '',
    threshold: 0,
    specifiers: [],
    criteria: []
  };

  if (!text) return data;

  // Strip Markdown heading/bold markers around criterion/symptom labels (e.g. "**A.**", "### Title")
  text = text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*\s*((?:Criterion\s+)?[A-I][.:)]?)\s*\*\*/g, '$1')
    .replace(/\*\*\s*(\d{1,2}[.)])\s*\*\*/g, '$1')
    .replace(/__\s*((?:Criterion\s+)?[A-I][.:)]?)\s*__/g, '$1');

  // 2. Join standalone label lines ("A.\nFive..." or "1.\nDepressed..." or "a.\nItem...")
  text = text
    .replace(/^((?:Criterion\s+)?[A-I][.:]?)\s*\n+/gm, '$1 ')
    .replace(/^(\(?\d{1,2}[.)]|[a-h][.)]|[-•▪◦*])\s*\n+/gm, '$1 ');

  // 3. Split inline flattened Criteria ("...F41.1) A. Excessive..." or "...functioning. B. The...")
  text = text
    .replace(/([.!?;:\)\]])\s+(Criterion\s+[A-I]\b[.:]?)/gi, '$1\n$2')
    .replace(/([.!?;:\)\]])\s+([A-I]\.\s+(?=[A-Z]))/g, '$1\n$2');

  // 4. Split inline numbered symptoms ("...condition. 1. Depressed..." or "...symptoms: 1. Restlessness...")
  text = text.replace(/([.!?;:\)])\s+(\d{1,2}\.\s+(?=[A-Z(]))/g, '$1\n$2');

  // 5. Split inline "Specify whether/if/current severity:" onto its own line
  text = text.replace(/([.!?;])\s+(Specify\s+(?:whether|if|current\s+severity)\s*:?)/gi, '$1\n$2');

  // Detect ICD-10-CM code (e.g. F32.9, F41.1, F43.10, F32.x, G47.00)
  const codeMatch = /\b([FG]\d{2}(?:\.[0-9xX]{1,2}[A-Z]?)?)\b/.exec(text);
  if (codeMatch) data.code = codeMatch[1];

  // Detect Duration (supports digits AND number words, e.g. "2-week", "at least 6 months", "two weeks", "more than 1 month")
  const numWordPat = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten)';
  const durRe = new RegExp(
    `(?:at least|more than|for|during the same|over|period of)\\s+(?:a\\s+)?(${numWordPat})(?:\\s+consecutive)?(?:\\s*-\\s*|\\s+)(day|week|month|year)s?`,
    'i'
  );
  const durFallbackRe = new RegExp(`\\b(${numWordPat})\\s*-\\s*(day|week|month|year)\\s+period\\b`, 'i');
  const dm = durRe.exec(text) || durFallbackRe.exec(text);
  if (dm) {
    const rawN = dm[1].toLowerCase();
    const num = WORD_TO_NUM[rawN] || parseInt(rawN, 10);
    const unit = dm[2].toLowerCase() + (num === 1 ? '' : 's');
    data.duration = `≥ ${num} ${unit}`;
  }

  // Detect Symptom Threshold (rejects time units like "6 months or more"!)
  const threshRe = new RegExp(
    `(?:at least\\s+|≥\\s*|>=?\\s*)?\\b(${numWordPat})\\b\\s*(?:\\(\\s*or more\\s*\\)|or more|\\+)(?!\\s*(?:consecutive\\s+)?(?:day|week|month|year|hour|minute|second|episode|time|occasion)s?\\b)`,
    'ig'
  );
  let tm;
  while ((tm = threshRe.exec(text)) !== null) {
    const tok = tm[1].toLowerCase();
    const num = WORD_TO_NUM[tok] || parseInt(tok, 10);
    // Check surrounding window isn't talking about age ("6 years or older")
    const after = text.slice(tm.index, tm.index + 60).toLowerCase();
    if (/\b(?:years?\s+old|age|older|younger)\b/.test(after)) continue;
    if (num >= 2 && num <= 15) {
      data.threshold = num;
      break;
    }
  }

  // Detect required core symptom numbers like "either (1) depressed mood or (2) loss of interest"
  const coreIndices = new Set();
  const coreMention = /(?:at least one[^.\n]*?(?:either\s+)?|must include[^.\n]*?)\(?(\d)\)?[^.\n]{0,60}?(?:or\s+\(?(\d)\)?)?/i.exec(text);
  if (coreMention) {
    if (coreMention[1]) coreIndices.add(parseInt(coreMention[1], 10));
    if (coreMention[2]) coreIndices.add(parseInt(coreMention[2], 10));
  }

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  let startIdx = 0;

  // Match UPPERCASE top-level Criterion ("A. ...", "A: ...", "Criterion A: ...") — NEVER lowercase "a."!
  const isTopCriterion = (ln) => /^(?:Criterion\s+([A-I])(?:\s*[.:)-]|\s+)|([A-I])[.:]\s+)(.*)$/.exec(ln);

  // Extract disorder title from lines before "Diagnostic Criteria" or first Criterion A
  const titleLines = [];
  while (startIdx < lines.length) {
    const ln = lines[startIdx];
    if (/^(?:diagnostic\s+criteria|criteria)\b/i.test(ln)) { startIdx++; break; }
    if (isTopCriterion(ln)) break;
    titleLines.push(ln);
    startIdx++;
  }
  if (titleLines.length > 0) {
    const rawTitle = titleLines[0]
      .replace(/\b\d{3}(?:\.\d+)?\b/g, '')
      .replace(/\(\s*[FG]\d{2}(?:\.[0-9xX]+)?\s*\)/g, '')
      .replace(/\b[FG]\d{2}(?:\.[0-9xX]+)?\b/g, '')
      .replace(/[-–—:]\s*$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (rawTitle.length >= 2 && rawTitle.length <= 100) data.title = rawTitle;
  }

  let cur = null;
  let inSpecifiers = false;
  let symCounter = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const ln = lines[i];

    // Stop collecting specifiers if a coding/recording note section starts
    if (/^(?:coding\s+note|recording\s+procedures|diagnostic\s+features)\b/i.test(ln)) {
      inSpecifiers = false;
      break;
    }

    // Specifiers heading
    const specHead = /^(?:specify\s+(?:whether|if|current\s+severity)|specifiers?)\s*:?\s*(.*)$/i.exec(ln);
    if (specHead) {
      inSpecifiers = true;
      const tail = specHead[1].trim();
      if (tail) {
        tail.split(/[;,]/).map(s => s.replace(/^with\s+/i, '').replace(/[:.].*$/, '').trim()).filter(Boolean).forEach(s => {
          if (s.length >= 3 && s.length <= 48 && !data.specifiers.includes(s)) data.specifiers.push(s);
        });
      }
      continue;
    }

    // Top-level Criterion: strictly uppercase A–I (or explicit "Criterion A")
    const critRe = isTopCriterion(ln);
    if (critRe) {
      inSpecifiers = false;
      const letter = (critRe[1] || critRe[2]).toUpperCase();
      const desc = (critRe[3] || '').trim();
      cur = { label: letter, text: desc, symptoms: [] };
      data.criteria.push(cur);
      symCounter = 0;
      continue;
    }

    if (inSpecifiers) {
      if (/^note\s*:/i.test(ln)) continue;
      // Extract specifier label before colon or period (e.g. "With anxious distress: ..." -> "Anxious distress")
      const spItem = ln
        .replace(/^[-•▪◦*]\s+/, '')
        .replace(/^(?:with\s+)/i, '')
        .replace(/\s*\([^)]*\)/g, '')
        .replace(/[:.].*$/, '')
        .trim();
      if (spItem && spItem.length >= 3 && spItem.length <= 48 && !/^(?:specify|for\s+example|the\s+)/i.test(spItem)) {
        if (!data.specifiers.includes(spItem)) data.specifiers.push(spItem);
      }
      continue;
    }

    // Numbered, lowercase-lettered, or bulleted sub-symptom: "1. ...", "(1) ...", "a. ...", "• ...", "- ..."
    const numSym = /^(?:\(?(\d{1,2})[.)]|[a-h][.)]|[-•▪◦*])\s+(.*)$/.exec(ln);
    if (numSym) {
      if (!cur) {
        cur = { label: 'A', text: 'Diagnostic symptoms', symptoms: [] };
        data.criteria.push(cur);
      }
      symCounter++;
      const idxNum = numSym[1] ? parseInt(numSym[1], 10) : symCounter;
      const sText = numSym[2].trim();
      cur.symptoms.push({
        checked: false,
        text: sText,
        core: cur.label === 'A' && coreIndices.has(idxNum)
      });
      continue;
    }

    // Wrapped continuation line
    if (cur) {
      if (/^note\s*:/i.test(ln)) {
        cur.text = cur.text ? `${cur.text} (${ln})` : ln;
      } else if (cur.symptoms.length > 0) {
        const last = cur.symptoms[cur.symptoms.length - 1];
        last.text = `${last.text} ${ln}`;
      } else {
        cur.text = cur.text ? `${cur.text} ${ln}` : ln;
      }
    }
  }

  if (data.criteria.length === 0) {
    data.criteria.push({ label: 'A', text: text.slice(0, 500), symptoms: [] });
  }

  return data;
}

// ===========================================================================
// Native Interactive DSM-5-TR Criteria Widget (Live Counter + Study Mode)
// ===========================================================================

class AstrolabeDsmWidget {
  constructor(plugin, source, el, ctx) {
    this.plugin = plugin;
    this.source = source.replace(/\r\n/g, '\n');
    this.el = el;
    this.ctx = ctx;
    this.data = parseDsmBlock(this.source);
    this.mdComponent = null;
    this.activeCommit = null;
    this.dirty = false;
    this.pasteOpen = false;
    const key = this.getBlockKey();
    this.adjustOpen = key ? this.plugin.openAdjustKeys.has(key) : false;
    this.studyMode = key ? this.plugin.studyDsmKeys.has(key) : false;
    this.revealedAll = false;
  }

  isReadingView() {
    const editRoot = this.el.closest(
      '.markdown-source-view, .cm-editor, .cm-content, .cm-contentContainer, .cm-scroller, .cm-preview-code-block, .cm-embed-block'
    );
    if (editRoot) return false;
    return !!this.el.closest('.markdown-reading-view, .markdown-preview-view');
  }

  getBlockKey() {
    const sec = this.ctx.getSectionInfo(this.el);
    return sec ? `dsm:${this.ctx.sourcePath}:${sec.lineStart}` : null;
  }

  stopBlockCollapse(el, preventDefault) {
    const h = (e) => {
      e.stopPropagation();
      if (preventDefault) e.preventDefault();
    };
    el.addEventListener('pointerdown', h);
    el.addEventListener('mousedown', h);
  }

  flushActiveEdit(deferSave) {
    if (typeof this.activeCommit === 'function') {
      const fn = this.activeCommit;
      this.activeCommit = null;
      fn(false, !!deferSave);
    }
  }

  save(rerender) {
    this.dirty = false;
    const oldBody = this.source;
    const newSource = serializeDsmBlock(this.data);
    this.source = newSource;

    const el = this.el;
    const ctx = this.ctx;
    const plugin = this.plugin;
    const info = ctx.getSectionInfo(el);

    plugin.queueWrite(async () => {
      const file = plugin.app.vault.getAbstractFileByPath(ctx.sourcePath);
      if (!file) return;
      const sec = info || ctx.getSectionInfo(el);
      try {
        await plugin.app.vault.process(file, (content) => {
          const eol = content.includes('\r\n') ? '\r\n' : '\n';
          const normalized = content.replace(/\r\n/g, '\n');

          if (sec) {
            const lines = normalized.split('\n');
            const open = lines[sec.lineStart];
            const close = lines[sec.lineEnd];
            if (DSM_FENCE_OPEN_RE.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
              const replacement = [open, ...newSource.split('\n'), close];
              lines.splice(sec.lineStart, sec.lineEnd - sec.lineStart + 1, ...replacement);
              return lines.join(eol);
            }
          }

          if (oldBody && oldBody.trim()) {
            const idx = normalized.indexOf(oldBody);
            if (idx !== -1 && normalized.indexOf(oldBody, idx + 1) === -1) {
              const updated = normalized.slice(0, idx) + newSource + normalized.slice(idx + oldBody.length);
              return updated.split('\n').join(eol);
            }
          }
          return content;
        });
      } catch (err) {
        console.error('Astrolabe DSM: save failed', err);
        new Notice('Astrolabe: failed to save DSM card.');
      }
    });

    if (rerender) this.render();
  }

  deleteBlock() {
    this.flushActiveEdit(true);
    const oldBody = this.source;
    const el = this.el;
    const ctx = this.ctx;
    const plugin = this.plugin;
    const info = ctx.getSectionInfo(el);

    plugin.queueWrite(async () => {
      const file = plugin.app.vault.getAbstractFileByPath(ctx.sourcePath);
      if (!file) return;
      const sec = info || ctx.getSectionInfo(el);
      try {
        await plugin.app.vault.process(file, (content) => {
          const eol = content.includes('\r\n') ? '\r\n' : '\n';
          const normalized = content.replace(/\r\n/g, '\n');
          if (sec) {
            const lines = normalized.split('\n');
            const open = lines[sec.lineStart];
            const close = lines[sec.lineEnd];
            if (DSM_FENCE_OPEN_RE.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
              let end = sec.lineEnd;
              if ((lines[end + 1] || '').trim() === '') end++;
              lines.splice(sec.lineStart, end - sec.lineStart + 1);
              return lines.join(eol);
            }
          }
          if (oldBody && oldBody.trim()) {
            const idx = normalized.indexOf(oldBody);
            if (idx !== -1 && normalized.indexOf(oldBody, idx + 1) === -1) {
              const before = normalized.slice(0, idx);
              const after = normalized.slice(idx + oldBody.length);
              const openMatch = before.match(/(?:^|\n)([ \t]*(?:`{3,}|~{3,})[ \t]*(?:astrolabe-dsm|aster-dsm|dsm)\b[^\n]*\n)$/i);
              const closeMatch = after.match(/^(\s*\n?[ \t]*(?:`{3,}|~{3,})[ \t]*)/);
              if (openMatch && closeMatch) {
                const start = idx - openMatch[1].length;
                let stop = idx + oldBody.length + closeMatch[1].length;
                if (normalized[stop] === '\n') stop++;
                return (normalized.slice(0, start) + normalized.slice(stop)).split('\n').join(eol);
              }
            }
          }
          return content;
        });
        new Notice('Astrolabe: DSM card deleted.');
      } catch (err) {
        console.error('Astrolabe DSM: delete failed', err);
      }
    });
  }

  async renderMarkdownInto(container, rawText) {
    container._dsmVer = (container._dsmVer || 0) + 1;
    const ver = container._dsmVer;
    container.empty();
    if (!rawText || !rawText.trim()) return;
    const mdWrap = container.createDiv({ cls: 'aster-md-render' });
    try {
      const owner = this.mdComponent || this.plugin;
      if (MarkdownRenderer.render) {
        await MarkdownRenderer.render(this.plugin.app, rawText, mdWrap, this.ctx.sourcePath || '', owner);
      } else {
        await MarkdownRenderer.renderMarkdown(rawText, mdWrap, this.ctx.sourcePath || '', owner);
      }
      if (container._dsmVer !== ver || container.classList.contains('is-editing')) return;
    } catch (_) {
      if (container._dsmVer === ver && !container.classList.contains('is-editing')) container.setText(rawText);
    }
  }

  computeSymptomStats() {
    let total = 0, checked = 0, coreTotal = 0, coreChecked = 0;
    for (const c of this.data.criteria) {
      for (const s of (c.symptoms || [])) {
        total++;
        if (s.checked) checked++;
        if (s.core) {
          coreTotal++;
          if (s.checked) coreChecked++;
        }
      }
    }
    const target = this.data.threshold > 0 ? this.data.threshold : total;
    const meetsCount = target > 0 && checked >= target;
    const meetsCore = coreTotal === 0 || coreChecked >= 1;
    return { total, checked, target, coreTotal, coreChecked, met: meetsCount && meetsCore, missingCore: meetsCount && !meetsCore };
  }

  updateCounterPill() {
    if (!this.counterPillEl) return;
    const st = this.computeSymptomStats();
    if (st.total === 0) {
      this.counterPillEl.style.display = 'none';
      return;
    }
    this.counterPillEl.style.display = 'inline-flex';
    this.counterPillEl.classList.remove('is-met', 'is-warn');
    if (st.met) {
      this.counterPillEl.textContent = `${st.checked} / ${st.target} met ✓`;
      this.counterPillEl.classList.add('is-met');
    } else if (st.missingCore) {
      this.counterPillEl.textContent = `${st.checked} / ${st.target} (need ★)`;
      this.counterPillEl.classList.add('is-warn');
    } else {
      this.counterPillEl.textContent = `${st.checked} / ${st.target} met`;
    }
  }

  bindInlinePlainEdit(el, getVal, setVal, placeholder) {
    if (this.readOnly) return;
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('spellcheck', 'false');
    el.dataset.placeholder = placeholder || '';
    el.addEventListener('focus', () => this.flushActiveEdit(true));
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        el.blur();
      }
    });
    el.addEventListener('blur', () => {
      const next = el.innerText.replace(/\r?\n/g, ' ').trim();
      if (next !== getVal()) {
        setVal(next);
        this.save(false);
      }
    });
  }

  bindRichText(el, getVal, setVal, placeholder) {
    this.renderMarkdownInto(el, getVal());
    if (this.readOnly) return;
    el.dataset.placeholder = placeholder || 'Click to edit…';

    const startEdit = () => {
      if (this.studyMode || el.classList.contains('is-editing')) return;
      this.flushActiveEdit(true);
      const initial = getVal();
      el.classList.add('is-editing');
      el.setAttribute('contenteditable', 'true');
      el.textContent = initial;
      el.focus();
      try {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
      } catch (_) {}

      let committed = false;
      const commit = (cancel, deferSave) => {
        if (committed) return;
        committed = true;
        if (this.activeCommit === commit) this.activeCommit = null;
        const next = cancel ? initial : el.innerText.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').trim();
        el.removeAttribute('contenteditable');
        el.classList.remove('is-editing');
        el.removeEventListener('keydown', onKey);
        el.removeEventListener('blur', onBlur);
        if (!cancel && next !== initial) {
          setVal(next);
          this.dirty = true;
        }
        if (!deferSave && this.dirty) this.save(false);
        this.renderMarkdownInto(el, getVal());
      };

      const onBlur = () => commit(false, false);
      const onKey = (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          commit(false, false);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          commit(true, false);
        }
      };

      this.activeCommit = commit;
      el.addEventListener('keydown', onKey);
      el.addEventListener('blur', onBlur);
    };

    el.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || this.studyMode) return;
      if ((e.metaKey || e.ctrlKey) && e.target && e.target.closest && e.target.closest('a')) return;
      if (el.classList.contains('is-editing')) return;
      e.preventDefault();
      e.stopPropagation();
      startEdit();
    });
  }

  render() {
    this.activeCommit = null;
    if (this.mdComponent) this.mdComponent.unload();
    this.mdComponent = new Component();
    this.mdComponent.load();

    this.readOnly = this.isReadingView();
    this.el.empty();

    const wrap = this.el.createDiv({
      cls: 'aster-widget aster-dsm-widget' +
        (this.adjustOpen ? ' is-adjust-open' : '') +
        (this.studyMode ? ' is-study-mode' : '') +
        (this.readOnly ? ' is-readonly' : '')
    });

    if (!this.readOnly) {
      wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
      wrap.addEventListener('mousedown', (e) => e.stopPropagation());
      wrap.addEventListener('click', (e) => e.stopPropagation());
    }

    const card = wrap.createDiv({ cls: 'aster-dsm-card' });

    // 1. Header Strip (Title, Code, Duration, Live Counter, Study Mode toggle)
    const header = card.createDiv({ cls: 'aster-dsm-header' });
    const leftGroup = header.createDiv({ cls: 'aster-dsm-header-left' });

    const iconSpan = leftGroup.createSpan({ cls: 'aster-widget-icon' });
    iconSpan.innerHTML = DSM_SVG;

    const titleEl = leftGroup.createSpan({ cls: 'aster-widget-title', text: this.data.title || 'Disorder Name' });
    this.bindInlinePlainEdit(titleEl, () => this.data.title, (v) => { this.data.title = v; }, 'Disorder Name');

    const codeEl = leftGroup.createSpan({ cls: 'aster-dsm-code', text: this.data.code });
    codeEl.title = 'ICD-10-CM / DSM-5-TR code (click to edit)';
    this.bindInlinePlainEdit(codeEl, () => this.data.code, (v) => { this.data.code = v; }, '+ code');

    const rightGroup = header.createDiv({ cls: 'aster-dsm-header-right' });

    const durEl = rightGroup.createSpan({ cls: 'aster-dsm-pill is-duration', text: this.data.duration });
    durEl.title = 'Duration requirement (click to edit)';
    this.bindInlinePlainEdit(durEl, () => this.data.duration, (v) => { this.data.duration = v; }, '+ duration');

    this.counterPillEl = rightGroup.createSpan({ cls: 'aster-dsm-pill is-counter' });
    this.updateCounterPill();

    // Study / Recall Mode Button (works even in Reading View for studying!)
    const studyBtn = rightGroup.createEl('button', {
      cls: 'aster-dsm-study-btn' + (this.studyMode ? ' is-active' : ''),
      text: this.studyMode ? 'Exit Study' : 'Study Mode'
    });
    studyBtn.type = 'button';
    this.stopBlockCollapse(studyBtn, true);
    studyBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.flushActiveEdit(false);
      this.studyMode = !this.studyMode;
      this.revealedAll = false;
      const key = this.getBlockKey();
      if (key) {
        if (this.studyMode) this.plugin.studyDsmKeys.add(key);
        else this.plugin.studyDsmKeys.delete(key);
      }
      this.render();
    });

    if (this.studyMode) {
      const revBtn = rightGroup.createEl('button', {
        cls: 'aster-dsm-study-btn',
        text: this.revealedAll ? 'Hide All' : 'Reveal All'
      });
      revBtn.type = 'button';
      this.stopBlockCollapse(revBtn, true);
      revBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.revealedAll = !this.revealedAll;
        card.querySelectorAll('.aster-dsm-cloak').forEach(el => {
          el.classList.toggle('is-revealed', this.revealedAll);
        });
        revBtn.textContent = this.revealedAll ? 'Hide All' : 'Reveal All';
      });
    }

    // 2. Criteria Rows
    const listWrap = card.createDiv({ cls: 'aster-dsm-criteria' });
    this.data.criteria.forEach((crit, cIdx) => {
      const row = listWrap.createDiv({ cls: 'aster-dsm-row' });
      const ruleOut = isRuleOutCriterion(crit.label, crit.text);

      const badge = row.createSpan({
        cls: 'aster-dsm-badge' + (ruleOut ? ' is-ruleout' : ''),
        text: crit.label || String.fromCharCode(65 + cIdx)
      });
      this.bindInlinePlainEdit(badge, () => crit.label, (v) => { crit.label = v || 'A'; }, 'A');

      const body = row.createDiv({ cls: 'aster-dsm-row-body' });
      const cloakTarget = body.createDiv({ cls: this.studyMode ? 'aster-dsm-cloak' + (this.revealedAll ? ' is-revealed' : '') : '' });
      if (this.studyMode) {
        cloakTarget.title = 'Click to reveal / hide';
        this.stopBlockCollapse(cloakTarget, false);
        cloakTarget.addEventListener('click', (e) => {
          e.stopPropagation();
          cloakTarget.classList.toggle('is-revealed');
        });
      }

      const descEl = cloakTarget.createDiv({ cls: 'aster-dsm-desc' });
      this.bindRichText(descEl, () => crit.text, (v) => { crit.text = v; }, 'Click to write criterion description…');

      // Sub-symptoms list
      if (Array.isArray(crit.symptoms) && crit.symptoms.length > 0) {
        const symGrid = cloakTarget.createDiv({
          cls: 'aster-dsm-symptoms' + (crit.symptoms.length >= 4 ? ' is-two-col' : '')
        });
        crit.symptoms.forEach((sym, sIdx) => {
          const item = symGrid.createDiv({ cls: 'aster-dsm-sym' + (sym.checked ? ' is-checked' : '') });
          const cb = item.createEl('input', { type: 'checkbox', cls: 'aster-dsm-cb' });
          cb.checked = !!sym.checked;
          if (!this.readOnly) {
            cb.addEventListener('pointerdown', (e) => e.stopPropagation());
            cb.addEventListener('mousedown', (e) => e.stopPropagation());
            cb.addEventListener('change', (e) => {
              e.stopPropagation();
              sym.checked = cb.checked;
              item.classList.toggle('is-checked', sym.checked);
              this.updateCounterPill();
              this.save(false);
            });
          } else {
            cb.addEventListener('change', () => {
              sym.checked = cb.checked;
              item.classList.toggle('is-checked', sym.checked);
              this.updateCounterPill();
            });
          }

          const symTextEl = item.createDiv({ cls: 'aster-dsm-sym-text' });
          this.bindRichText(symTextEl, () => sym.text, (v) => { sym.text = v; }, 'Symptom…');

          if (sym.core) {
            const star = item.createSpan({ cls: 'aster-dsm-star is-on', text: '★' });
            star.title = 'Required core symptom (click to toggle)';
            if (!this.readOnly) {
              this.stopBlockCollapse(star, true);
              star.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                sym.core = false;
                this.save(true);
              });
            }
          } else if (!this.readOnly) {
            const starBtn = item.createEl('button', { cls: 'aster-dsm-mini-btn', text: '☆' });
            starBtn.type = 'button';
            starBtn.title = 'Mark as required core symptom (★)';
            this.stopBlockCollapse(starBtn, true);
            starBtn.addEventListener('click', (e) => {
              e.preventDefault(); e.stopPropagation();
              sym.core = true;
              this.save(true);
            });
          }

          if (!this.readOnly) {
            const rmSym = item.createEl('button', { cls: 'aster-dsm-mini-btn is-rm', text: '×' });
            rmSym.type = 'button';
            rmSym.title = 'Delete symptom';
            this.stopBlockCollapse(rmSym, true);
            rmSym.addEventListener('click', (e) => {
              e.preventDefault(); e.stopPropagation();
              crit.symptoms.splice(sIdx, 1);
              this.save(true);
            });
          }
        });
      }

      if (!this.readOnly && !this.studyMode) {
        const rowTools = row.createDiv({ cls: 'aster-dsm-row-tools' });
        const addSymBtn = rowTools.createEl('button', { cls: 'aster-dsm-mini-btn', text: '+ sym' });
        addSymBtn.type = 'button';
        addSymBtn.title = 'Add checkable symptom under this criterion';
        this.stopBlockCollapse(addSymBtn, true);
        addSymBtn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          if (!Array.isArray(crit.symptoms)) crit.symptoms = [];
          crit.symptoms.push({ checked: false, text: 'New symptom', core: false });
          this.save(true);
        });

        if (this.data.criteria.length > 1) {
          const delRowBtn = rowTools.createEl('button', { cls: 'aster-dsm-mini-btn is-rm', text: '×' });
          delRowBtn.type = 'button';
          delRowBtn.title = 'Delete criterion';
          this.stopBlockCollapse(delRowBtn, true);
          delRowBtn.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            this.data.criteria.splice(cIdx, 1);
            this.save(true);
          });
        }
      }
    });

    // 3. Specifiers Strip
    if (Array.isArray(this.data.specifiers) && this.data.specifiers.length > 0) {
      const foot = card.createDiv({ cls: 'aster-dsm-footer' });
      foot.createSpan({ cls: 'aster-dsm-footer-lbl', text: 'Specifiers' });
      for (const sp of this.data.specifiers) {
        foot.createSpan({ cls: 'aster-dsm-spec-chip', text: sp });
      }
    }

    if (this.readOnly) return;

    // 4. Under-Card Adjust Bar & Panel
    const underBar = wrap.createDiv({ cls: 'aster-under-bar' });
    const stats = this.computeSymptomStats();
    if (stats.checked > 0) {
      const resetBtn = underBar.createEl('button', { cls: 'aster-under-btn', text: '↺ Reset checks' });
      resetBtn.type = 'button';
      this.stopBlockCollapse(resetBtn, true);
      resetBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        this.data.criteria.forEach(c => (c.symptoms || []).forEach(s => { s.checked = false; }));
        this.save(true);
      });
    }

    const adjBtn = underBar.createEl('button', {
      cls: 'aster-under-btn is-toggle',
      text: this.adjustOpen ? '✦ Hide Adjust' : '✦ Adjust DSM'
    });
    adjBtn.type = 'button';
    this.stopBlockCollapse(adjBtn, true);
    adjBtn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.flushActiveEdit(false);
      this.adjustOpen = !this.adjustOpen;
      const key = this.getBlockKey();
      if (key) {
        if (this.adjustOpen) this.plugin.openAdjustKeys.add(key);
        else this.plugin.openAdjustKeys.delete(key);
      }
      this.render();
    });

    if (this.adjustOpen) {
      this.renderUnderPanel(wrap);
    }
  }

  renderUnderPanel(parent) {
    const panel = parent.createDiv({ cls: 'aster-under-panel' });

    const thSec = this.plugin.makeSection(panel, 'Symptom Threshold (for live "met ✓" counter)');
    this.plugin.makePillRow(
      thSec,
      [
        { id: '0', label: 'Auto (all)' },
        { id: '2', label: '≥ 2' },
        { id: '3', label: '≥ 3' },
        { id: '4', label: '≥ 4' },
        { id: '5', label: '≥ 5' },
        { id: '6', label: '≥ 6' }
      ],
      String(this.data.threshold || 0),
      (v) => {
        this.data.threshold = parseInt(v, 10) || 0;
        this.save(true);
      }
    );

    const spSec = this.plugin.makeSection(panel, 'Specifiers (comma-separated)');
    const spInp = document.createElement('input');
    spInp.className = 'aster-input';
    spInp.placeholder = 'e.g. Anxious distress, Melancholic, Seasonal';
    spInp.value = (this.data.specifiers || []).join(', ');
    spInp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); spInp.blur(); }
    });
    spInp.addEventListener('blur', () => {
      this.data.specifiers = spInp.value.split(',').map(s => s.trim()).filter(Boolean);
      this.save(true);
    });
    spSec.appendChild(spInp);

    const actSec = this.plugin.makeSection(panel, 'Criteria & Actions');
    const actRow = actSec.createDiv({ cls: 'aster-pills' });
    actRow.appendChild(this.plugin.makeSimplePill('+ Add Criterion', () => {
      const nextChar = String.fromCharCode(65 + this.data.criteria.length);
      this.data.criteria.push({ label: nextChar, text: 'Describe criterion…', symptoms: [] });
      this.save(true);
    }));
    actRow.appendChild(this.plugin.makeSimplePill('📋 Paste & Auto-Parse', () => {
      this.pasteOpen = !this.pasteOpen;
      this.render();
    }));
    const delPill = this.plugin.makeSimplePill('Delete DSM Card', () => this.deleteBlock());
    delPill.classList.add('is-danger');
    actRow.appendChild(delPill);

    if (this.pasteOpen) {
      const pSec = this.plugin.makeSection(panel, 'Paste raw DSM-5-TR criteria from your PDF / textbook');
      const ta = document.createElement('textarea');
      ta.className = 'aster-textarea';
      ta.rows = 5;
      ta.placeholder = 'Paste disorder name, F-code, Criteria A–E, numbered symptoms, and Specify if...';
      ta.addEventListener('keydown', (e) => e.stopPropagation());
      pSec.appendChild(ta);

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'aster-action-btn';
      applyBtn.style.width = '100%';
      applyBtn.style.marginTop = '6px';
      applyBtn.textContent = '✦ Auto-Parse & Fill This Card';
      this.stopBlockCollapse(applyBtn, true);
      applyBtn.addEventListener('click', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!ta.value.trim()) return;
        this.data = parseRawDsmText(ta.value);
        this.pasteOpen = false;
        this.save(true);
        new Notice(`Parsed "${this.data.title}" (${this.data.criteria.length} criteria)!`);
      });
      pSec.appendChild(applyBtn);
    }
  }

  destroy() {
    this.flushActiveEdit(false);
    if (this.dirty) this.save(false);
    if (this.mdComponent) {
      this.mdComponent.unload();
      this.mdComponent = null;
    }
  }
}

// ===========================================================================
// Main Astrolabe Plugin
// ===========================================================================

class AstrolabePlugin extends Plugin {
  async onload() {
    this._writeChain = Promise.resolve();
    this.lastMarkdownView = null;
    const saved = await this.loadData();
    this.data = Object.assign({}, DEFAULT_SETTINGS, saved || {});
    if (!Array.isArray(this.data.toolbarItems)) {
      this.data.toolbarItems = DEFAULT_TOOLBAR_ITEMS.slice();
    } else {
      this.data.toolbarItems = this.data.toolbarItems.filter(id => TOOLBAR_TOOL_MAP.has(id));
    }
    if (!Array.isArray(this.data.shorthands)) {
      this.data.shorthands = DEFAULT_SHORTHANDS.map(s => Object.assign({}, s));
    }
    // One-time upgrade for existing saved data so DSM button & dsm: shorthand appear automatically
    if (!this.data._dsmInitialized) {
      if (!this.data.toolbarItems.includes('dsm')) {
        const tblIdx = this.data.toolbarItems.indexOf('table');
        if (tblIdx >= 0) this.data.toolbarItems.splice(tblIdx + 1, 0, 'dsm');
        else this.data.toolbarItems.unshift('dsm');
      }
      if (!this.data.shorthands.some(s => s && s.type === 'dsm')) {
        this.data.shorthands.push({ trigger: 'dsm:', type: 'dsm', title: 'Disorder Name' });
      }
      this.data._dsmInitialized = true;
      this.saveData(this.data);
    }
    this._lastSpaceAt = 0;
    this._expandingShorthand = false;
    this.popoverEl = null;
    this.barEl = null;
    this.contextBtnEl = null;
    this.observer = null;
    this.openAdjustKeys = new Set();
    this.studyDsmKeys = new Set();

    this.addSettingTab(new AstrolabeSettingTab(this.app, this));

    // Register Native Interactive Code Block Processors (supports both astrolabe-* and aster-* fences)
    for (const lang of ['astrolabe-case', 'aster-case']) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const widget = new AstrolabeWidget(this, 'case', source, el, ctx);
        const child = new MarkdownRenderChild(el);
        child.register(() => widget.destroy());
        ctx.addChild(child);
        widget.render();
      });
    }

    for (const lang of ['astrolabe-table', 'aster-table']) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const widget = new AstrolabeWidget(this, 'table', source, el, ctx);
        const child = new MarkdownRenderChild(el);
        child.register(() => widget.destroy());
        ctx.addChild(child);
        widget.render();
      });
    }

    for (const lang of ['astrolabe-dsm', 'aster-dsm', 'dsm']) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const widget = new AstrolabeDsmWidget(this, source, el, ctx);
        const child = new MarkdownRenderChild(el);
        child.register(() => widget.destroy());
        ctx.addChild(child);
        widget.render();
      });
    }

    // Ribbon button toggles Astrolabe bar
    this.addRibbonIcon('sparkles', 'Toggle Astrolabe Toolbar', () => {
      this.data.showBar = !this.data.showBar;
      this.saveData(this.data);
      this.updateBarVisibility();
      this.positionStudioBar();
      new Notice(this.data.showBar ? 'Astrolabe toolbar shown' : 'Astrolabe toolbar hidden');
    });

    this.addCommand({
      id: 'toggle-toolbar',
      name: 'Toggle Astrolabe floating toolbar',
      callback: () => {
        this.data.showBar = !this.data.showBar;
        this.saveData(this.data);
        this.updateBarVisibility();
        this.positionStudioBar();
      }
    });

    this.addCommand({
      id: 'customize-toolbar',
      name: 'Customize Astrolabe toolbar buttons',
      callback: () => {
        if (!this.data.showBar) {
          this.data.showBar = true;
          this.saveData(this.data);
          this.updateBarVisibility();
          this.positionStudioBar();
        }
        this.openCustomizeToolbarPopover(this.customizeBtnEl || this.barEl);
      }
    });

    this.addCommand({
      id: 'adjust-current',
      name: 'Adjust callout or table at cursor',
      callback: () => this.openContextInspector()
    });

    this.addCommand({
      id: 'insert-callout',
      name: 'Insert callout (picker)',
      callback: () => this.openInsertCalloutPopover()
    });

    this.addCommand({
      id: 'insert-case',
      name: 'Insert interactive Case card (builder)',
      callback: () => this.openInsertCasePopover()
    });

    this.addCommand({
      id: 'insert-table',
      name: 'Insert interactive Table (builder)',
      callback: () => this.openInsertTablePopover()
    });

    this.addCommand({
      id: 'insert-dsm',
      name: 'Insert interactive DSM-5 Criteria card (builder)',
      callback: () => this.openInsertDsmPopover()
    });

    this.addCommand({
      id: 'insert-multi-column',
      name: 'Insert [!multi-column] side-by-side cards (builder)',
      callback: () => this.openInsertColumnsPopover()
    });

    // Direct Slash Commands (/) — type /important, /example, /tip, /case, /table, /dsm, /columns + Enter!
    for (const c of CALLOUT_TYPES) {
      this.addCommand({
        id: `callout-${c.id}`,
        name: `Callout: ${c.label}`,
        editorCallback: (editor) => this.insertQuickCallout(editor, c.id, c.label)
      });
    }

    this.addCommand({
      id: 'quick-case',
      name: 'Callout: Case (interactive study card)',
      editorCallback: (editor) => this.insertQuickCase(editor)
    });

    this.addCommand({
      id: 'quick-table',
      name: 'Callout: Table (interactive table)',
      editorCallback: (editor) => this.insertQuickTable(editor)
    });

    this.addCommand({
      id: 'quick-dsm',
      name: 'Callout: DSM-5 Criteria (interactive card)',
      editorCallback: (editor) => this.insertQuickDsm(editor)
    });

    this.addCommand({
      id: 'quick-multi-column',
      name: 'Callout: Multi-column (side-by-side cards)',
      editorCallback: (editor) => this.insertQuickColumns(editor)
    });

    this.buildFloatingBar();

    this.registerEvent(this.app.workspace.on('active-leaf-change', () => {
      const mv = this.app.workspace.getActiveViewOfType(MarkdownView);
      if (mv) this.lastMarkdownView = mv;
      this.refreshContextChip();
      this.positionStudioBar();
      this.scheduleScan();
    }));
    this.registerEvent(this.app.workspace.on('layout-change', () => {
      this.positionStudioBar();
      this.scheduleScan();
    }));
    this.registerEvent(this.app.workspace.on('editor-change', (editor) => {
      this.tryExpandShorthand(editor);
      this.refreshContextChip();
      this.scheduleScan();
    }));

    this.registerDomEvent(window, 'resize', () => this.positionStudioBar());
    this.registerDomEvent(document, 'selectionchange', () => this.refreshContextChip());
    this.registerDomEvent(document, 'mouseup', () => {
      this.refreshContextChip();
      this.scheduleScan();
    });
    this.registerDomEvent(document, 'keydown', (e) => {
      if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        this._lastSpaceAt = Date.now();
      }
      if (e.key === 'Escape' && this.popoverEl) this.closePopover();
    }, true);

    this.registerDomEvent(document, 'mousedown', (e) => {
      if (!this.popoverEl) return;
      if (this.popoverEl.contains(e.target)) return;
      if (this.barEl && this.barEl.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.aster-inline-trigger')) return;
      this.closePopover();
    });

    this.app.workspace.onLayoutReady(() => {
      this.positionStudioBar();
      this.scanAndDecorateBlocks();
      this.refreshContextChip();
      this.observer = new MutationObserver(() => this.scheduleScan());
      this.observer.observe(document.body, { childList: true, subtree: true });
      window.setTimeout(() => this.positionStudioBar(), 500);
      window.setTimeout(() => this.positionStudioBar(), 1500);
    });
  }

  onunload() {
    this.closePopover();
    if (this.barEl) this.barEl.remove();
    if (this.observer) this.observer.disconnect();
    document.querySelectorAll('.aster-inline-trigger, .aster-resize-badge').forEach(el => el.remove());
  }

  scheduleScan() {
    if (this._scanTimer) return;
    this._scanTimer = window.setTimeout(() => {
      this._scanTimer = null;
      this.positionStudioBar();
      this.scanAndDecorateBlocks();
    }, 180);
  }

  queueWrite(task) {
    this._writeChain = this._writeChain.then(task, task);
    return this._writeChain;
  }

  getActiveMarkdownView() {
    const active = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (active) {
      this.lastMarkdownView = active;
      return active;
    }
    if (this.lastMarkdownView && this.lastMarkdownView.leaf && this.lastMarkdownView.containerEl && this.lastMarkdownView.containerEl.isConnected) {
      return this.lastMarkdownView;
    }
    return null;
  }

  // =========================================================================
  // Callout Shorthands (e.g. type "!! " -> > [!important] Important)
  // =========================================================================

  isInsideCodeOrFrontmatter(editor, targetLine) {
    let inFence = false;
    let fenceChar = '';
    let inFrontmatter = false;
    for (let i = 0; i < targetLine; i++) {
      const trimmed = editor.getLine(i).trim();
      if (i === 0 && trimmed === '---') {
        inFrontmatter = true;
        continue;
      }
      if (inFrontmatter) {
        if (trimmed === '---' || trimmed === '...') inFrontmatter = false;
        continue;
      }
      const m = /^(`{3,}|~{3,})/.exec(trimmed);
      if (m) {
        if (!inFence) {
          inFence = true;
          fenceChar = m[1][0];
        } else if (m[1][0] === fenceChar && trimmed === m[1]) {
          inFence = false;
          fenceChar = '';
        }
      }
    }
    return inFence || inFrontmatter;
  }

  tryExpandShorthand(editor) {
    if (!editor || !this.data.enableShorthands || this._expandingShorthand) return;
    // Only expand right after a genuine Space keystroke so Ctrl+Z undo never re-triggers
    if (Date.now() - this._lastSpaceAt > 140) return;

    const from = editor.getCursor('from');
    const to = editor.getCursor('to');
    if (from.line !== to.line || from.ch !== to.ch) return;

    const line = editor.getLine(from.line);
    if (from.ch !== line.length || !line.endsWith(' ')) return;

    const candidate = line.slice(0, -1);
    if (!candidate) return;

    const list = Array.isArray(this.data.shorthands) ? this.data.shorthands : [];
    const needle = candidate.toLowerCase();
    const match = list.find(s => s && typeof s.trigger === 'string' && s.trigger.toLowerCase() === needle);
    if (!match) return;

    if (this.isInsideCodeOrFrontmatter(editor, from.line)) return;

    this._expandingShorthand = true;
    this._lastSpaceAt = 0;
    try {
      const rangeFrom = { line: from.line, ch: 0 };
      const rangeTo = { line: from.line, ch: line.length };

      if (match.type === 'case') {
        const block = [
          '```astrolabe-case',
          `title: ${match.title || 'Clinical Case'}`,
          'widths: 50, 50',
          '---',
          'Click here to write the case scenario or summary.',
          '---',
          '| Key Points | Analysis / Notes |',
          '| --- | --- |',
          '|   |   |',
          '```',
          ''
        ].join('\n');
        editor.replaceRange(block, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + 10, ch: 0 });
      } else if (match.type === 'table') {
        const block = [
          '```astrolabe-table',
          `title: ${match.title || 'Comparison Table'}`,
          'header: top',
          'stripe: true',
          'widths: 50, 50',
          '---',
          '| Column 1 | Column 2 |',
          '| --- | --- |',
          '|   |   |',
          '|   |   |',
          '```',
          ''
        ].join('\n');
        editor.replaceRange(block, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + 11, ch: 0 });
      } else if (match.type === 'dsm') {
        const block = [
          '```astrolabe-dsm',
          `title: ${match.title || 'Disorder Name'}`,
          'code: F00.0',
          'duration: ≥ 2 weeks',
          'threshold: 5',
          'specifiers: Mild, Moderate, Severe',
          '---',
          'A | Core symptoms and threshold',
          '- [ ] Primary symptom ★',
          '- [ ] Additional symptom',
          'B | Clinically significant distress or functional impairment.',
          'C | Rule-out: Not attributable to a substance or another medical condition.',
          '```',
          ''
        ].join('\n');
        editor.replaceRange(block, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + 13, ch: 0 });
      } else {
        const calloutMeta = CALLOUT_TYPES.find(c => c.id === match.type);
        const title = match.title || (calloutMeta ? calloutMeta.label : match.type);
        editor.replaceRange(`> [!${match.type}] ${title}\n> `, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + 1, ch: 2 });
      }
    } finally {
      window.setTimeout(() => { this._expandingShorthand = false; }, 25);
    }
  }

  // =========================================================================
  // Floating Toolbar — Customizable Editing + Astrolabe Block Pill Bar
  // =========================================================================

  buildFloatingBar() {
    const bar = document.createElement('div');
    bar.className = 'aster-studio-bar';
    document.body.appendChild(bar);
    this.barEl = bar;
    this.rebuildToolbarItems();
  }

  rebuildToolbarItems() {
    if (!this.barEl) return;
    const bar = this.barEl;
    bar.empty ? bar.empty() : (bar.innerHTML = '');
    bar.classList.toggle('is-hidden', !this.data.showBar);
    bar.classList.toggle('is-glass', this.data.toolbarStyle === 'glass');
    bar.classList.toggle('is-bottom', this.data.toolbarPosition === 'bottom');

    const guardButton = (b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      b.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    };

    const mkBtn = (label, cls, onClick, title) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-studio-btn' + (cls ? ' ' + cls : '');
      b.textContent = label;
      if (title) b.setAttribute('aria-label', title);
      guardButton(b);
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick(b, e);
      });
      return b;
    };

    const mkIconBtn = (tool, onClick, onRightClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-studio-btn is-tool-icon';
      b.setAttribute('aria-label', tool.desc || tool.label);
      b.title = tool.desc || tool.label;
      guardButton(b);

      if (tool.id === 'text-color') {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'aster-color-glyph';
        iconSpan.textContent = 'A';
        const swatchBar = document.createElement('span');
        swatchBar.className = 'aster-color-bar';
        swatchBar.style.backgroundColor = this.data.lastTextColor || '#b56178';
        b.appendChild(iconSpan);
        b.appendChild(swatchBar);
      } else if (tool.id === 'bg-color') {
        const iconWrap = document.createElement('span');
        iconWrap.className = 'aster-icon-slot';
        setIcon(iconWrap, 'highlighter');
        const swatchBar = document.createElement('span');
        swatchBar.className = 'aster-color-bar';
        swatchBar.style.backgroundColor = this.data.lastBgColor || 'rgba(214, 134, 158, 0.45)';
        b.appendChild(iconWrap);
        b.appendChild(swatchBar);
      } else {
        const iconWrap = document.createElement('span');
        iconWrap.className = 'aster-icon-slot';
        setIcon(iconWrap, tool.icon);
        if (!iconWrap.querySelector('svg')) {
          const fallbacks = {
            'superscript': 'x²',
            'subscript': 'x₂',
            'math-block': '∑',
            'inline-math': 'fx',
            'clear-format': 'Tx'
          };
          iconWrap.textContent = fallbacks[tool.id] || tool.label.slice(0, 2);
          iconWrap.classList.add('is-text-glyph');
        }
        b.appendChild(iconWrap);
      }

      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick(b, e);
      });
      if (onRightClick) {
        b.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          onRightClick(b, e);
        });
      }
      return b;
    };

    const mkSep = () => {
      const s = document.createElement('span');
      s.className = 'aster-studio-sep';
      return s;
    };

    this.contextBtnEl = mkBtn('✦ Adjust', 'is-primary', () => this.openContextInspector(), 'Adjust block at cursor');
    this.contextBtnEl.style.display = 'none';
    this.contextSepEl = mkSep();
    this.contextSepEl.style.display = 'none';
    bar.appendChild(this.contextBtnEl);
    bar.appendChild(this.contextSepEl);

    const enabledIds = Array.isArray(this.data.toolbarItems) ? this.data.toolbarItems : DEFAULT_TOOLBAR_ITEMS;
    let prevGroup = null;
    for (const id of enabledIds) {
      const tool = TOOLBAR_TOOL_MAP.get(id);
      if (!tool) continue;
      if (prevGroup && prevGroup !== tool.group) {
        bar.appendChild(mkSep());
      }
      prevGroup = tool.group;

      if (tool.pillText) {
        bar.appendChild(mkBtn(tool.pillText, '', (b) => this.runToolbarTool(tool.id, b), tool.desc));
      } else {
        const rightClick =
          tool.id === 'text-color' ? () => this.applyTextColor(this.data.lastTextColor) :
          tool.id === 'bg-color'   ? () => this.applyBgColor(this.data.lastBgColor) :
          null;
        bar.appendChild(mkIconBtn(tool, (b) => this.runToolbarTool(tool.id, b), rightClick));
      }
    }

    if (enabledIds.length > 0) bar.appendChild(mkSep());

    // Quick-Customize button (pick & toggle toolbar buttons without clutter!)
    const custBtn = document.createElement('button');
    custBtn.type = 'button';
    custBtn.className = 'aster-studio-btn is-icon-only';
    custBtn.title = 'Customize Astrolabe toolbar';
    custBtn.setAttribute('aria-label', 'Customize Astrolabe toolbar');
    guardButton(custBtn);
    const custIcon = document.createElement('span');
    custIcon.className = 'aster-icon-slot';
    setIcon(custIcon, 'sliders-horizontal');
    custBtn.appendChild(custIcon);
    custBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.openCustomizeToolbarPopover(custBtn);
    });
    this.customizeBtnEl = custBtn;
    bar.appendChild(custBtn);

    bar.appendChild(mkBtn('×', 'is-icon-only', () => {
      this.data.showBar = false;
      this.saveData(this.data);
      this.updateBarVisibility();
      new Notice('Astrolabe bar hidden — click ✦ in the left ribbon to show again.');
    }, 'Hide toolbar'));

    this.refreshContextChip();
    this.positionStudioBar();
  }

  positionStudioBar() {
    if (!this.barEl || this.barEl.classList.contains('is-hidden')) return;
    const leaf = document.querySelector('.workspace-leaf.mod-active .view-content');
    const lr = leaf ? leaf.getBoundingClientRect() : null;
    const centerFallback = lr && lr.width > 120 ? `${Math.round(lr.left + lr.width / 2)}px` : '50%';

    if (this.data.toolbarPosition === 'bottom') {
      this.barEl.style.top = 'auto';
      this.barEl.style.bottom = '36px';
      this.barEl.style.left = centerFallback;
      return;
    }

    this.barEl.style.bottom = 'auto';
    // If Editing Toolbar is also enabled at top, dock snugly below it; otherwise top-center of active note!
    const bars = Array.from(document.querySelectorAll('#editingToolbarModalBar, #editingToolbarSecond'));
    let maxBottom = 0;
    let centerX = null;
    for (const el of bars) {
      const r = el.getBoundingClientRect();
      if (r.height > 4 && r.width > 40 && r.bottom > 0 && r.bottom < window.innerHeight * 0.45) {
        if (r.bottom > maxBottom) {
          maxBottom = r.bottom;
          centerX = r.left + r.width / 2;
        }
      }
    }
    if (maxBottom > 0) {
      this.barEl.style.top = `${Math.round(maxBottom + 6)}px`;
      this.barEl.style.left = `${Math.round(centerX)}px`;
      return;
    }
    if (lr && lr.width > 120) {
      this.barEl.style.top = `${Math.round(lr.top + 8)}px`;
      this.barEl.style.left = `${Math.round(lr.left + lr.width / 2)}px`;
    } else {
      this.barEl.style.top = '88px';
      this.barEl.style.left = '50%';
    }
  }

  updateBarVisibility() {
    if (!this.barEl) return;
    this.barEl.classList.toggle('is-hidden', !this.data.showBar);
  }

  // =========================================================================
  // Smart Formatting Engine (Works in Editor AND Inside Interactive Widgets!)
  // =========================================================================

  runToolbarTool(id, anchorEl) {
    switch (id) {
      case 'callout':       return this.openInsertCalloutPopover(anchorEl);
      case 'case':          return this.openInsertCasePopover(anchorEl);
      case 'table':         return this.openInsertTablePopover(anchorEl);
      case 'dsm':           return this.openInsertDsmPopover(anchorEl);
      case 'columns':       return this.openInsertColumnsPopover(anchorEl);
      case 'bold':          return this.toggleWrap('**', '**');
      case 'italic':        return this.toggleWrap('*', '*');
      case 'underline':     return this.toggleWrap('<u>', '</u>');
      case 'strikethrough': return this.toggleWrap('~~', '~~');
      case 'highlight':     return this.toggleWrap('==', '==');
      case 'superscript':   return this.toggleWrap('<sup>', '</sup>');
      case 'subscript':     return this.toggleWrap('<sub>', '</sub>');
      case 'inline-code':   return this.toggleWrap('`', '`');
      case 'inline-math':   return this.toggleWrap('$', '$');
      case 'wikilink':      return this.toggleWrap('[[', ']]');
      case 'link':          return this.insertMarkdownLink();
      case 'clear-format':  return this.clearFormatting();
      case 'text-color':    return this.openTextColorPopover(anchorEl);
      case 'bg-color':      return this.openBgColorPopover(anchorEl);
      case 'headings':      return this.openHeadingsPopover(anchorEl);
      case 'align':         return this.openAlignPopover(anchorEl);
      case 'bullet-list':   return this.toggleLinePrefix('bullet');
      case 'numbered-list': return this.toggleLinePrefix('numbered');
      case 'checklist':     return this.toggleLinePrefix('checklist');
      case 'blockquote':    return this.toggleLinePrefix('quote');
      case 'math-block':    return this.insertFencedBlock('$$', '$$');
      case 'code-block':    return this.insertFencedBlock('```', '```');
      case 'divider':       return this.insertHorizontalDivider();
    }
  }

  getActiveWidgetEditable() {
    const el = document.activeElement;
    if (el && el.isContentEditable && el.closest && el.closest('.aster-widget')) {
      return el;
    }
    return null;
  }

  wrapEditableElementSelection(el, before, after) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return false;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return false;

    const selected = range.toString();
    let replacement;
    let caretOffset;
    if (selected && selected.startsWith(before) && selected.endsWith(after) && selected.length >= before.length + after.length) {
      replacement = selected.slice(before.length, selected.length - after.length);
      caretOffset = replacement.length;
    } else {
      replacement = before + selected + after;
      caretOffset = selected ? replacement.length : before.length;
    }

    range.deleteContents();
    const node = document.createTextNode(replacement);
    range.insertNode(node);
    const nextRange = document.createRange();
    nextRange.setStart(node, caretOffset);
    nextRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(nextRange);
    return true;
  }

  toggleWrap(before, after) {
    const cellEl = this.getActiveWidgetEditable();
    if (cellEl) {
      this.wrapEditableElementSelection(cellEl, before, after);
      return;
    }
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const from = editor.getCursor('from');
    const to = editor.getCursor('to');
    const sel = editor.getSelection();

    // Case 1: Selected text itself is wrapped -> unwrap
    if (sel && sel.startsWith(before) && sel.endsWith(after) && sel.length >= before.length + after.length) {
      const inner = sel.slice(before.length, sel.length - after.length);
      editor.replaceSelection(inner);
      editor.focus();
      return;
    }

    // Case 2: Immediately surrounding text wraps selection -> unwrap
    const fromLine = editor.getLine(from.line);
    const toLine = editor.getLine(to.line);
    const hasBefore = from.ch >= before.length && fromLine.slice(from.ch - before.length, from.ch) === before;
    const hasAfter = toLine.slice(to.ch, to.ch + after.length) === after;
    if (hasBefore && hasAfter) {
      editor.replaceRange(
        sel,
        { line: from.line, ch: from.ch - before.length },
        { line: to.line, ch: to.ch + after.length }
      );
      if (from.line === to.line) {
        editor.setSelection(
          { line: from.line, ch: from.ch - before.length },
          { line: to.line, ch: to.ch - before.length }
        );
      }
      editor.focus();
      return;
    }

    // Case 3: Wrap selection (or insert delimiters and center cursor)
    if (sel) {
      editor.replaceSelection(before + sel + after);
      if (from.line === to.line) {
        editor.setSelection(
          { line: from.line, ch: from.ch + before.length },
          { line: to.line, ch: to.ch + before.length }
        );
      }
    } else {
      editor.replaceRange(before + after, from);
      editor.setCursor({ line: from.line, ch: from.ch + before.length });
    }
    editor.focus();
  }

  toggleLinePrefix(kind) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const from = editor.getCursor('from');
    const to = editor.getCursor('to');

    const patterns = {
      bullet:    /^(\s*)-\s+(?!\[[ xX]\])/,
      numbered:  /^(\s*)\d+\.\s+/,
      checklist: /^(\s*)-\s+\[[ xX]\]\s+/,
      quote:     /^(\s*)>\s?/
    };

    const lines = [];
    for (let i = from.line; i <= to.line; i++) lines.push(editor.getLine(i));
    const nonEmpty = lines.filter(l => l.trim().length > 0);
    const targetRe = patterns[kind];
    const allMatch = nonEmpty.length > 0 && nonEmpty.every(l => targetRe.test(l));

    let counter = 1;
    for (let i = from.line; i <= to.line; i++) {
      const orig = editor.getLine(i);
      if (allMatch) {
        editor.setLine(i, orig.replace(targetRe, '$1'));
      } else {
        const m = /^(\s*)(.*)$/.exec(orig);
        const indent = m ? m[1] : '';
        let rest = m ? m[2] : orig;
        if (kind !== 'quote') {
          rest = rest.replace(/^(?:-\s+\[[ xX]\]\s+|-\s+|\d+\.\s+)/, '');
        }
        const prefix =
          kind === 'bullet'    ? '- ' :
          kind === 'numbered'  ? `${counter++}. ` :
          kind === 'checklist' ? '- [ ] ' :
          '> ';
        editor.setLine(i, indent + prefix + rest);
      }
    }
    editor.focus();
  }

  setHeadingLevel(level) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const from = editor.getCursor('from');
    const to = editor.getCursor('to');
    const prefix = level > 0 ? '#'.repeat(level) + ' ' : '';
    for (let i = from.line; i <= to.line; i++) {
      const cleaned = editor.getLine(i).replace(/^\s*#{1,6}\s+/, '');
      editor.setLine(i, prefix + cleaned);
    }
    this.closePopover();
    editor.focus();
  }

  applyTextColor(color) {
    const cellEl = this.getActiveWidgetEditable();
    if (color) {
      this.data.lastTextColor = color;
      this.saveData(this.data);
      this.refreshColorIndicators();
      const before = `<span style="color:${color}">`;
      const after = '</span>';
      if (cellEl) {
        this.wrapEditableElementSelection(cellEl, before, after);
      } else {
        this.toggleWrap(before, after);
      }
    } else {
      const strip = (s) => s.replace(/<span\s+style="[^"]*color:[^"]*"[^>]*>([\s\S]*?)<\/span>/gi, '$1');
      if (cellEl) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount) {
          const r = sel.getRangeAt(0);
          if (cellEl.contains(r.commonAncestorContainer) && r.toString()) {
            const cleaned = strip(r.toString());
            r.deleteContents();
            r.insertNode(document.createTextNode(cleaned));
          }
        }
      } else {
        const view = this.getActiveMarkdownView();
        if (view && view.editor) {
          const sel = view.editor.getSelection();
          if (sel) view.editor.replaceSelection(strip(sel));
          view.editor.focus();
        }
      }
    }
    this.closePopover();
  }

  applyBgColor(color) {
    const cellEl = this.getActiveWidgetEditable();
    if (color) {
      this.data.lastBgColor = color;
      this.saveData(this.data);
      this.refreshColorIndicators();
      const before = `<mark style="background:${color}; padding:0 3px; border-radius:4px;">`;
      const after = '</mark>';
      if (cellEl) {
        this.wrapEditableElementSelection(cellEl, before, after);
      } else {
        this.toggleWrap(before, after);
      }
    } else {
      const strip = (s) => s.replace(/<mark[^>]*>([\s\S]*?)<\/mark>/gi, '$1').replace(/==([\s\S]*?)==/g, '$1');
      if (cellEl) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount) {
          const r = sel.getRangeAt(0);
          if (cellEl.contains(r.commonAncestorContainer) && r.toString()) {
            const cleaned = strip(r.toString());
            r.deleteContents();
            r.insertNode(document.createTextNode(cleaned));
          }
        }
      } else {
        const view = this.getActiveMarkdownView();
        if (view && view.editor) {
          const sel = view.editor.getSelection();
          if (sel) view.editor.replaceSelection(strip(sel));
          view.editor.focus();
        }
      }
    }
    this.closePopover();
  }

  refreshColorIndicators() {
    if (!this.barEl) return;
    const bars = this.barEl.querySelectorAll('.aster-color-bar');
    if (bars.length >= 1) {
      this.rebuildToolbarItems();
    }
  }

  applyAlignment(align) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const sel = editor.getSelection();
    const stripAlign = (s) => s.replace(/^<div\s+style="text-align:[^"]*">([\s\S]*?)<\/div>$/i, '$1');

    if (sel) {
      const clean = stripAlign(sel.trim());
      editor.replaceSelection(align === 'left' ? clean : `<div style="text-align:${align}">${clean}</div>`);
    } else {
      const lineIdx = editor.getCursor().line;
      const lineText = editor.getLine(lineIdx);
      const clean = stripAlign(lineText.trim());
      editor.setLine(lineIdx, align === 'left' ? clean : `<div style="text-align:${align}">${clean}</div>`);
    }
    this.closePopover();
    editor.focus();
  }

  insertMarkdownLink() {
    const cellEl = this.getActiveWidgetEditable();
    if (cellEl) {
      this.wrapEditableElementSelection(cellEl, '[', '](https://)');
      return;
    }
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return;
    const editor = view.editor;
    const sel = editor.getSelection();
    const from = editor.getCursor('from');
    if (sel) {
      editor.replaceSelection(`[${sel}](https://)`);
    } else {
      editor.replaceRange('[](https://)', from);
      editor.setCursor({ line: from.line, ch: from.ch + 1 });
    }
    editor.focus();
  }

  insertFencedBlock(openFence, closeFence) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const sel = editor.getSelection();
    const from = editor.getCursor('from');
    const needLead = !sel && editor.getLine(from.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    const startLine = from.line + (needLead ? 2 : 0);
    editor.replaceSelection(`${lead}${openFence}\n${sel || ''}\n${closeFence}\n`);
    if (!sel) editor.setCursor({ line: startLine + 1, ch: 0 });
    editor.focus();
  }

  insertHorizontalDivider() {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return;
    const editor = view.editor;
    const cursor = editor.getCursor();
    const prefix = editor.getLine(cursor.line).trim().length ? '\n\n' : '';
    editor.replaceSelection(`${prefix}---\n\n`);
    editor.focus();
  }

  clearFormatting() {
    const cleanText = (s) => s
      .replace(/<(?:span|mark|div)\b[^>]*>([\s\S]*?)<\/(?:span|mark|div)>/gi, '$1')
      .replace(/<(?:u|sup|sub|strong|em|b|i|s|del)>([\s\S]*?)<\/(?:u|sup|sub|strong|em|b|i|s|del)>/gi, '$1')
      .replace(/\*\*([\s\S]*?)\*\*/g, '$1')
      .replace(/__([\s\S]*?)__/g, '$1')
      .replace(/~~([\s\S]*?)~~/g, '$1')
      .replace(/==([\s\S]*?)==/g, '$1')
      .replace(/\*([^*\n]+)\*/g, '$1')
      .replace(/`([^`\n]+)`/g, '$1');

    const cellEl = this.getActiveWidgetEditable();
    if (cellEl) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        const r = sel.getRangeAt(0);
        if (cellEl.contains(r.commonAncestorContainer) && r.toString()) {
          const out = cleanText(r.toString());
          r.deleteContents();
          r.insertNode(document.createTextNode(out));
        }
      }
      return;
    }

    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return;
    const editor = view.editor;
    const sel = editor.getSelection();
    if (sel) {
      editor.replaceSelection(cleanText(sel));
    } else {
      const lineIdx = editor.getCursor().line;
      editor.setLine(lineIdx, cleanText(editor.getLine(lineIdx)));
    }
    editor.focus();
  }

  // =========================================================================
  // Toolbar Popovers: Colors, Headings, Alignment, and Quick-Customize Picker
  // =========================================================================

  openTextColorPopover(anchorEl) {
    const pop = this.createPopover('✦ Text Color', anchorEl);
    const sec = this.makeSection(pop, 'Click a color (right-click bar icon to reuse last)');
    const row = document.createElement('div');
    row.className = 'aster-swatch-row';
    for (const sw of TEXT_COLOR_SWATCHES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-swatch-btn' + (this.data.lastTextColor === sw.value ? ' is-active' : '');
      b.title = sw.label;
      b.style.backgroundColor = sw.value;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', () => this.applyTextColor(sw.value));
      row.appendChild(b);
    }
    sec.appendChild(row);

    const act = document.createElement('div');
    act.className = 'aster-pills';
    act.style.marginTop = '8px';
    act.appendChild(this.makeSimplePill('Clear text color', () => this.applyTextColor(null)));
    pop.appendChild(act);
    this.positionPopover(pop, anchorEl);
  }

  openBgColorPopover(anchorEl) {
    const pop = this.createPopover('✦ Highlight Color', anchorEl);
    const sec = this.makeSection(pop, 'Soft highlight palette (right-click icon to reuse last)');
    const row = document.createElement('div');
    row.className = 'aster-swatch-row';
    for (const sw of BG_COLOR_SWATCHES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-swatch-btn is-bg' + (this.data.lastBgColor === sw.value ? ' is-active' : '');
      b.title = sw.label;
      b.style.backgroundColor = sw.value;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', () => this.applyBgColor(sw.value));
      row.appendChild(b);
    }
    sec.appendChild(row);

    const act = document.createElement('div');
    act.className = 'aster-pills';
    act.style.marginTop = '8px';
    act.appendChild(this.makeSimplePill('Clear highlight', () => this.applyBgColor(null)));
    pop.appendChild(act);
    this.positionPopover(pop, anchorEl);
  }

  openHeadingsPopover(anchorEl) {
    const pop = this.createPopover('✦ Heading Level', anchorEl);
    const sec = this.makeSection(pop, 'Apply to current line or selection');
    const row = document.createElement('div');
    row.className = 'aster-pills';
    for (const [lvl, lbl] of [[0, 'Normal'], [1, 'H1'], [2, 'H2'], [3, 'H3'], [4, 'H4']]) {
      row.appendChild(this.makeSimplePill(lbl, () => this.setHeadingLevel(lvl)));
    }
    sec.appendChild(row);
    this.positionPopover(pop, anchorEl);
  }

  openAlignPopover(anchorEl) {
    const pop = this.createPopover('✦ Text Alignment', anchorEl);
    const sec = this.makeSection(pop, 'Align current line or selection');
    const row = document.createElement('div');
    row.className = 'aster-pills';
    for (const [val, lbl] of [['left', 'Left'], ['center', 'Center'], ['right', 'Right'], ['justify', 'Justify']]) {
      row.appendChild(this.makeSimplePill(lbl, () => this.applyAlignment(val)));
    }
    sec.appendChild(row);
    this.positionPopover(pop, anchorEl);
  }

  toggleToolbarItem(toolId) {
    const set = new Set(this.data.toolbarItems);
    if (set.has(toolId)) {
      this.data.toolbarItems = this.data.toolbarItems.filter(id => id !== toolId);
    } else {
      // Insert cleanly alongside tools of the same group in catalog order
      const nextSet = new Set(this.data.toolbarItems);
      nextSet.add(toolId);
      const ordered = [];
      for (const existing of this.data.toolbarItems) {
        ordered.push(existing);
      }
      // Find last index of same group to keep toolbar tidy
      const targetGroup = TOOLBAR_TOOL_MAP.get(toolId)?.group;
      let insertAt = ordered.length;
      for (let i = ordered.length - 1; i >= 0; i--) {
        if (TOOLBAR_TOOL_MAP.get(ordered[i])?.group === targetGroup) {
          insertAt = i + 1;
          break;
        }
      }
      ordered.splice(insertAt, 0, toolId);
      this.data.toolbarItems = ordered;
    }
    this.saveData(this.data);
    this.rebuildToolbarItems();
  }

  openCustomizeToolbarPopover(anchorEl) {
    const pop = this.createPopover('✦ Customize Toolbar', anchorEl);
    pop.classList.add('is-wide');

    const presetSec = this.makeSection(pop, 'Quick Presets');
    const presetRow = document.createElement('div');
    presetRow.className = 'aster-pills';
    for (const pr of TOOLBAR_PRESETS) {
      presetRow.appendChild(this.makeSimplePill(pr.label, () => {
        this.data.toolbarItems = pr.items.slice();
        this.saveData(this.data);
        this.rebuildToolbarItems();
        this.openCustomizeToolbarPopover(this.customizeBtnEl || this.barEl);
      }));
    }
    presetSec.appendChild(presetRow);

    const styleSec = this.makeSection(pop, 'Appearance & Position');
    const styleRow = document.createElement('div');
    styleRow.className = 'aster-pills';
    for (const [val, lbl] of [['glass', 'Glass'], ['solid', 'Solid']]) {
      const b = this.makeSimplePill(lbl, () => {
        this.data.toolbarStyle = val;
        this.saveData(this.data);
        this.rebuildToolbarItems();
        this.openCustomizeToolbarPopover(this.customizeBtnEl || this.barEl);
      });
      if (this.data.toolbarStyle === val) b.classList.add('is-active');
      styleRow.appendChild(b);
    }
    for (const [val, lbl] of [['top', 'Top'], ['bottom', 'Bottom']]) {
      const b = this.makeSimplePill(lbl, () => {
        this.data.toolbarPosition = val;
        this.saveData(this.data);
        this.rebuildToolbarItems();
        this.openCustomizeToolbarPopover(this.customizeBtnEl || this.barEl);
      });
      if (this.data.toolbarPosition === val) b.classList.add('is-active');
      styleRow.appendChild(b);
    }
    styleSec.appendChild(styleRow);

    const enabledSet = new Set(this.data.toolbarItems);
    for (const grp of TOOLBAR_GROUPS) {
      const gSec = this.makeSection(pop, grp.label);
      const grid = document.createElement('div');
      grid.className = 'aster-pills';
      for (const tool of TOOLBAR_TOOLS.filter(t => t.group === grp.id)) {
        const b = this.makeSimplePill(tool.label, () => {
          this.toggleToolbarItem(tool.id);
          b.classList.toggle('is-active', this.data.toolbarItems.includes(tool.id));
        });
        if (enabledSet.has(tool.id)) b.classList.add('is-active');
        grid.appendChild(b);
      }
      gSec.appendChild(grid);
    }

    const foot = document.createElement('div');
    foot.className = 'aster-empty-hint';
    foot.style.marginTop = '8px';
    foot.textContent = 'Tip: Open Settings → Astrolabe to reorder buttons or manage everything in one place.';
    pop.appendChild(foot);

    this.positionPopover(pop, anchorEl);
  }

  refreshContextChip() {
    if (!this.contextBtnEl || !this.contextSepEl) return;
    const ctx = this.detectBlockAtCursor();
    if (!ctx) {
      this.contextBtnEl.style.display = 'none';
      this.contextSepEl.style.display = 'none';
      return;
    }
    const labels = {
      case: '✦ Adjust Case',
      table: '✦ Adjust Table',
      'multi-column': '✦ Adjust Columns',
      cols: '✦ Adjust Columns',
      'plain-table': '✦ Make Interactive Table'
    };
    this.contextBtnEl.textContent = labels[ctx.kind] || `✦ Adjust [!${ctx.parsed?.type || 'callout'}]`;
    this.contextBtnEl.style.display = 'inline-flex';
    this.contextSepEl.style.display = 'inline-block';
  }

  // =========================================================================
  // Hover "✦" Pills on Standard Callouts, Legacy [!case]/[!table], & Plain Tables
  // =========================================================================

  scanAndDecorateBlocks() {
    document.querySelectorAll('.markdown-source-view.mod-cm6 .cm-embed-block.cm-callout').forEach(wrap => {
      if (wrap.querySelector(':scope > .aster-inline-trigger')) return;
      const callout = wrap.querySelector(':scope > .callout');
      if (!callout) return;
      const type = (callout.getAttribute('data-callout') || 'note').toLowerCase();
      const lbl = type === 'case' ? '✦ Case' : type === 'table' ? '✦ Table' : (type === 'multi-column' || type === 'cols') ? '✦ Cols' : '✦ Style';
      wrap.appendChild(this.createInlineTrigger(lbl, wrap, 'callout'));
    });

    document.querySelectorAll('.markdown-source-view.mod-cm6 .cm-embed-block.cm-table-widget').forEach(wrap => {
      if (wrap.querySelector(':scope > .aster-inline-trigger')) return;
      wrap.appendChild(this.createInlineTrigger('✦ Table', wrap, 'table'));
    });
  }

  createInlineTrigger(label, hostEl, domKind) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-inline-trigger';
    btn.textContent = label;
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
    btn.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); }, true);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ctx = this.detectBlockFromDOM(hostEl, domKind);
      if (!ctx) {
        new Notice('Place your cursor inside this block to adjust it.');
        return;
      }
      // Anchor popover directly UNDERNEATH the block!
      this.openBlockInspector(ctx, hostEl);
    });
    return btn;
  }

  // =========================================================================
  // Block Detection & Popover Placement (Anchored Directly UNDER the Block!)
  // =========================================================================

  findBlockDOMForLine(targetLine) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor || !view.editor.cm) return null;
    const editor = view.editor;
    const cm = editor.cm;
    const candidates = document.querySelectorAll('.markdown-source-view.mod-cm6 .cm-embed-block.cm-callout, .markdown-source-view.mod-cm6 .cm-embed-block.cm-table-widget');
    let bestEl = null;
    let bestDist = Infinity;
    for (const el of candidates) {
      try {
        const pos = cm.posAtDOM(el);
        if (typeof pos === 'number' && pos >= 0) {
          const ln = editor.offsetToPos(pos).line;
          const dist = Math.abs(ln - targetLine);
          if (dist < bestDist && dist <= 3) {
            bestDist = dist;
            bestEl = el;
          }
        }
      } catch (_) {}
    }
    return bestEl;
  }

  detectBlockFromDOM(hostEl, domKind) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return null;
    const editor = view.editor;
    let lineNum = null;
    try {
      const cm = editor.cm;
      if (cm && typeof cm.posAtDOM === 'function') {
        const pos = cm.posAtDOM(hostEl);
        if (typeof pos === 'number' && pos >= 0) lineNum = editor.offsetToPos(pos).line;
      }
    } catch (_) {}
    if (lineNum !== null) {
      for (const delta of [0, -1, 1, -2, 2]) {
        const probe = lineNum + delta;
        if (probe < 0 || probe >= editor.lineCount()) continue;
        const ctx = this.detectBlockAtLine(editor, probe, domKind);
        if (ctx) return ctx;
      }
    }
    return this.detectBlockAtCursor();
  }

  detectBlockAtCursor() {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return null;
    return this.detectBlockAtLine(view.editor, view.editor.getCursor().line, null);
  }

  detectBlockAtLine(editor, line, preferredKind) {
    const lineCount = editor.lineCount();
    if (line < 0 || line >= lineCount) return null;
    const curText = editor.getLine(line);

    if (/^\s*>/.test(curText) && preferredKind !== 'table') {
      let start = line;
      while (start > 0 && /^\s*>/.test(editor.getLine(start - 1))) start--;
      let end = line;
      while (end + 1 < lineCount && /^\s*>/.test(editor.getLine(end + 1))) end++;

      const outerParsed = parseCalloutLine(editor.getLine(start));
      if (outerParsed) {
        const kind = (outerParsed.type === 'case' || outerParsed.type === 'table' || outerParsed.type === 'multi-column' || outerParsed.type === 'cols')
          ? outerParsed.type : 'callout';
        return { kind, startLine: start, endLine: end, parsed: outerParsed };
      }
      for (let i = line; i >= start; i--) {
        const p = parseCalloutLine(editor.getLine(i));
        if (p) {
          const kind = (p.type === 'case' || p.type === 'table' || p.type === 'multi-column' || p.type === 'cols')
            ? p.type : 'callout';
          return { kind, startLine: i, endLine: end, parsed: p };
        }
      }
    }

    if (/^\s*\|/.test(curText)) {
      let start = line;
      while (start > 0 && /^\s*\|/.test(editor.getLine(start - 1))) start--;
      let end = line;
      while (end + 1 < lineCount && /^\s*\|/.test(editor.getLine(end + 1))) end++;
      if (end - start >= 1) return { kind: 'plain-table', startLine: start, endLine: end, parsed: null };
    }

    return null;
  }

  closePopover() {
    if (this.popoverEl) {
      this.popoverEl.remove();
      this.popoverEl = null;
    }
  }

  createPopover(titleText, anchorEl, endLineForRawFallback) {
    this.closePopover();
    const pop = document.createElement('div');
    pop.className = 'aster-popover';

    const head = document.createElement('div');
    head.className = 'aster-popover-head';
    const title = document.createElement('div');
    title.className = 'aster-popover-title';
    title.textContent = titleText;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'aster-popover-close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', () => this.closePopover());
    head.appendChild(title);
    head.appendChild(closeBtn);
    pop.appendChild(head);

    document.body.appendChild(pop);
    this.popoverEl = pop;
    this.positionPopover(pop, anchorEl, endLineForRawFallback);
    return pop;
  }

  positionPopover(pop, anchorEl, endLineForRawFallback) {
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pw = pop.offsetWidth || 350;
    const ph = pop.offsetHeight || 260;

    if (anchorEl && anchorEl.getBoundingClientRect) {
      const r = anchorEl.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        let left = r.left + r.width / 2 - pw / 2;
        let top = r.bottom + 8;
        if (top + ph > vh - margin) {
          const above = r.top - ph - 10;
          top = above >= margin ? above : Math.max(margin, vh - ph - margin);
        }
        if (left < margin) left = margin;
        if (left + pw > vw - margin) left = vw - pw - margin;
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
        return;
      }
    }

    // Raw-markdown mode fallback: position directly UNDER the last line of the selected block!
    if (typeof endLineForRawFallback === 'number') {
      try {
        const view = this.getActiveMarkdownView();
        const editor = view?.editor;
        const cm = editor?.cm;
        if (cm && editor) {
          const lineLen = editor.getLine(Math.min(endLineForRawFallback, editor.lineCount() - 1)).length;
          const endOffset = editor.posToOffset({ line: Math.min(endLineForRawFallback, editor.lineCount() - 1), ch: lineLen });
          const coords = cm.coordsAtPos(endOffset);
          if (coords) {
            const leafRect = view.contentEl.getBoundingClientRect();
            let left = leafRect.left + leafRect.width / 2 - pw / 2;
            let top = coords.bottom + 10;
            if (top + ph > vh - margin) top = Math.max(margin, coords.top - ph - 10);
            if (left < margin) left = margin;
            if (left + pw > vw - margin) left = vw - pw - margin;
            pop.style.left = `${Math.round(left)}px`;
            pop.style.top = `${Math.round(top)}px`;
            return;
          }
        }
      } catch (_) {}
    }

    const barTop = this.barEl ? this.barEl.getBoundingClientRect().bottom + 8 : 126;
    pop.style.left = `${Math.round((vw - pw) / 2)}px`;
    pop.style.top = `${Math.round(barTop)}px`;
  }

  // =========================================================================
  // Block Inspectors (for standard callouts, legacy [!case]/[!table], plain tables)
  // =========================================================================

  openContextInspector(fallbackAnchor) {
    const ctx = this.detectBlockAtCursor();
    if (!ctx) {
      const pop = this.createPopover('✦ Astrolabe Inspector', fallbackAnchor || this.barEl);
      const hint = document.createElement('div');
      hint.className = 'aster-empty-hint';
      hint.textContent = 'Interactive Case & Table cards have their own ✦ Adjust button right underneath them. For standard callouts or plain Markdown tables, place your cursor inside them or click their hover ✦ pill.';
      pop.appendChild(hint);
      this.positionPopover(pop, fallbackAnchor || this.barEl);
      return;
    }
    const blockDom = this.findBlockDOMForLine(ctx.startLine);
    this.openBlockInspector(ctx, blockDom);
  }

  openBlockInspector(ctx, blockDom) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) return;
    const editor = view.editor;
    const anchorEl = (blockDom && document.body.contains(blockDom)) ? blockDom : this.findBlockDOMForLine(ctx.startLine);

    const refresh = () => {
      window.setTimeout(() => {
        const fresh = this.detectBlockAtLine(editor, ctx.startLine, ctx.kind === 'plain-table' ? 'table' : 'callout');
        if (fresh) this.openBlockInspector(fresh, this.findBlockDOMForLine(fresh.startLine));
        else this.closePopover();
      }, 30);
    };

    if (ctx.kind === 'plain-table') {
      this.renderPlainTableInspector(ctx, editor, anchorEl);
    } else if (ctx.kind === 'table') {
      this.renderLegacyTableInspector(ctx, editor, anchorEl, refresh);
    } else if (ctx.kind === 'case') {
      this.renderLegacyCaseInspector(ctx, editor, anchorEl, refresh);
    } else if (ctx.kind === 'multi-column' || ctx.kind === 'cols') {
      this.renderMultiColumnInspector(ctx, editor, anchorEl, refresh);
    } else {
      this.renderStandardCalloutInspector(ctx, editor, anchorEl, refresh);
    }
  }

  // Convert plain Markdown table -> native interactive ```astrolabe-table!
  renderPlainTableInspector(ctx, editor, anchorEl) {
    const pop = this.createPopover('✦ Upgrade to Interactive Table', anchorEl, ctx.endLine);
    const state = { title: 'Table Title', header: 'top', stripe: true };

    const titleSec = this.makeSection(pop, 'Table Title');
    const input = document.createElement('input');
    input.className = 'aster-input';
    input.value = state.title;
    input.addEventListener('input', () => { state.title = input.value; });
    titleSec.appendChild(input);

    const hdrSec = this.makeSection(pop, 'Header Highlight');
    this.makePillRow(hdrSec, HEADER_MODES, state.header, (v) => { state.header = v; });

    const strSec = this.makeSection(pop, 'Row Shading');
    this.makePillRow(strSec, STRIPE_MODES, 'striped', (v) => { state.stripe = (v === 'striped'); });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.textContent = 'Convert to Interactive Table';
    btn.addEventListener('click', () => {
      const rawLines = [];
      for (let i = ctx.startLine; i <= ctx.endLine; i++) rawLines.push(editor.getLine(i));
      const colCount = splitMdRow(rawLines[0]).length || 2;
      const widths = normalizeWidths(null, colCount);
      const block = [
        '```astrolabe-table',
        `title: ${state.title.trim() || 'Table'}`,
        `header: ${state.header}`,
        `stripe: ${state.stripe ? 'true' : 'false'}`,
        `widths: ${widths.join(', ')}`,
        '---',
        ...rawLines,
        '```'
      ].join('\n');
      editor.replaceRange(block, { line: ctx.startLine, ch: 0 }, { line: ctx.endLine, ch: editor.getLine(ctx.endLine).length });
      this.closePopover();
      new Notice('Converted to interactive Table!');
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl, ctx.endLine);
  }

  // Upgrade legacy > [!case] to interactive ```aster-case OR adjust ratios right below it!
  renderLegacyCaseInspector(ctx, editor, anchorEl, refresh) {
    const pop = this.createPopover('✦ Adjust [!case]', anchorEl, ctx.endLine);
    const parsed = ctx.parsed;
    const activeRatio = getActiveToken(parsed.tokens, RATIO_TOKEN_SET, '50-50');

    // One-click upgrade to fully interactive Better-Tables-style aster-case!
    const upgSec = this.makeSection(pop, 'Interactive Mode (click cells, drag columns, + rows)');
    const upgBtn = document.createElement('button');
    upgBtn.type = 'button';
    upgBtn.className = 'aster-action-btn';
    upgBtn.style.width = '100%';
    upgBtn.textContent = '✦ Make this Case Interactive';
    upgBtn.addEventListener('click', () => {
      const bodyLines = [];
      const tableLines = [];
      for (let i = ctx.startLine + 1; i <= ctx.endLine; i++) {
        const clean = editor.getLine(i).replace(/^\s*>\s?/, '');
        if (clean.trim().startsWith('|')) tableLines.push(clean.trim());
        else if (tableLines.length === 0) bodyLines.push(clean);
      }
      const colCount = tableLines.length ? splitMdRow(tableLines[0]).length : 2;
      let widths = normalizeWidths(null, colCount);
      if (colCount === 2 && /^\d+-\d+$/.test(activeRatio)) {
        widths = activeRatio.split('-').map(Number);
      }
      const tOut = tableLines.length >= 2 ? tableLines : ['| Key Points | Analysis / Notes |', '| --- | --- |', '|   |   |'];
      const block = [
        '```astrolabe-case',
        `title: ${parsed.rest.trim() || 'Case Study'}`,
        `widths: ${widths.join(', ')}`,
        '---',
        bodyLines.join('\n').trim(),
        '---',
        ...tOut,
        '```'
      ].join('\n');
      editor.replaceRange(block, { line: ctx.startLine, ch: 0 }, { line: ctx.endLine, ch: editor.getLine(ctx.endLine).length });
      this.closePopover();
      new Notice('Upgraded to interactive Case card!');
    });
    upgSec.appendChild(upgBtn);

    const ratSec = this.makeSection(pop, 'Or adjust [!case] split directly');
    this.makePillRow(ratSec, TABLE_RATIOS.map(r => ({ id: r, label: r === '50-50' ? '50/50' : r.replace('-', '/') })), activeRatio, (v) => {
      const next = Object.assign({}, parsed, { tokens: replaceTokenInCategory(parsed.tokens, RATIO_TOKEN_SET, v) });
      editor.setLine(ctx.startLine, buildCalloutLine(next));
      refresh();
    });

    this.positionPopover(pop, anchorEl, ctx.endLine);
  }

  renderLegacyTableInspector(ctx, editor, anchorEl, refresh) {
    const pop = this.createPopover('✦ Adjust [!table]', anchorEl, ctx.endLine);
    const parsed = ctx.parsed;
    const activeHeader = getActiveToken(parsed.tokens, HEADER_TOKEN_SET, 'top');
    const normHdr = activeHeader === 'left' ? 'both' : activeHeader;
    const activeStripe = getActiveToken(parsed.tokens, STRIPE_TOKEN_SET, 'striped');
    const activeRatio = getActiveToken(parsed.tokens, RATIO_TOKEN_SET, '50-50');

    const upgSec = this.makeSection(pop, 'Interactive Mode (click cells, drag columns, + rows)');
    const upgBtn = document.createElement('button');
    upgBtn.type = 'button';
    upgBtn.className = 'aster-action-btn';
    upgBtn.style.width = '100%';
    upgBtn.textContent = '✦ Make this Table Interactive';
    upgBtn.addEventListener('click', () => {
      const tableLines = [];
      for (let i = ctx.startLine + 1; i <= ctx.endLine; i++) {
        const clean = editor.getLine(i).replace(/^\s*>\s?/, '').trim();
        if (clean.startsWith('|')) tableLines.push(clean);
      }
      const colCount = tableLines.length ? splitMdRow(tableLines[0]).length : 2;
      let widths = normalizeWidths(null, colCount);
      if (colCount === 2 && /^\d+-\d+$/.test(activeRatio)) widths = activeRatio.split('-').map(Number);
      const tOut = tableLines.length >= 2 ? tableLines : ['| Column 1 | Column 2 |', '| --- | --- |', '|   |   |'];
      const block = [
        '```astrolabe-table',
        `title: ${parsed.rest.trim() || 'Table'}`,
        `header: ${normHdr}`,
        `stripe: ${activeStripe !== 'no-stripe' ? 'true' : 'false'}`,
        `widths: ${widths.join(', ')}`,
        '---',
        ...tOut,
        '```'
      ].join('\n');
      editor.replaceRange(block, { line: ctx.startLine, ch: 0 }, { line: ctx.endLine, ch: editor.getLine(ctx.endLine).length });
      this.closePopover();
      new Notice('Upgraded to interactive Table!');
    });
    upgSec.appendChild(upgBtn);

    const updateMeta = (catSet, newTok) => {
      const next = Object.assign({}, parsed, { tokens: replaceTokenInCategory(parsed.tokens, catSet, newTok) });
      editor.setLine(ctx.startLine, buildCalloutLine(next));
      refresh();
    };

    const hdrSec = this.makeSection(pop, 'Header Highlight');
    this.makePillRow(hdrSec, HEADER_MODES, normHdr, (v) => updateMeta(HEADER_TOKEN_SET, v));

    const strSec = this.makeSection(pop, 'Row Shading');
    this.makePillRow(strSec, STRIPE_MODES, activeStripe, (v) => updateMeta(STRIPE_TOKEN_SET, v));

    this.positionPopover(pop, anchorEl, ctx.endLine);
  }

  renderMultiColumnInspector(ctx, editor, anchorEl, refresh) {
    const pop = this.createPopover('✦ Adjust Columns', anchorEl, ctx.endLine);
    const parsed = ctx.parsed;
    const activeRatio = getActiveToken(parsed.tokens, RATIO_TOKEN_SET, 'equal');
    const isTitled = parsed.tokens.includes('titled');

    const ratSec = this.makeSection(pop, 'Column Ratio (2 columns)');
    this.makePillRow(ratSec, COL_RATIOS.map(r => ({ id: r, label: r === 'equal' ? 'Equal' : r.replace('-', '/') })), activeRatio, (v) => {
      const next = Object.assign({}, parsed, { tokens: replaceTokenInCategory(parsed.tokens, RATIO_TOKEN_SET, v) });
      editor.setLine(ctx.startLine, buildCalloutLine(next));
      refresh();
    });

    const titleSec = this.makeSection(pop, 'Section Title');
    this.makePillRow(titleSec, [
      { id: 'clean', label: 'Clean (no title)' },
      { id: 'titled', label: 'Pink Title' }
    ], isTitled ? 'titled' : 'clean', (v) => {
      const filtered = parsed.tokens.filter(t => t !== 'titled');
      if (v === 'titled') filtered.push('titled');
      const rest = (v === 'titled' && !parsed.rest.trim()) ? ' Comparison' : parsed.rest;
      editor.setLine(ctx.startLine, buildCalloutLine(Object.assign({}, parsed, { tokens: filtered, rest })));
      refresh();
    });

    const cardSec = this.makeSection(pop, 'Cards');
    const pills = document.createElement('div');
    pills.className = 'aster-pills';
    pills.appendChild(this.makeSimplePill('+ Add Side-by-Side Card', () => {
      const insertText = '\n>\n> > [!note] New Card\n> > Add notes here.';
      editor.replaceRange(insertText, { line: ctx.endLine, ch: editor.getLine(ctx.endLine).length });
      refresh();
    }));
    cardSec.appendChild(pills);

    this.positionPopover(pop, anchorEl, ctx.endLine);
  }

  renderStandardCalloutInspector(ctx, editor, anchorEl, refresh) {
    const pop = this.createPopover(`✦ Adjust [!${ctx.parsed.type}]`, anchorEl, ctx.endLine);
    const parsed = ctx.parsed;

    const foldSec = this.makeSection(pop, 'Folding');
    this.makePillRow(foldSec, [
      { id: '',  label: 'Always open' },
      { id: '+', label: 'Collapsible (open)' },
      { id: '-', label: 'Collapsed' }
    ], parsed.fold, (v) => {
      editor.setLine(ctx.startLine, buildCalloutLine(Object.assign({}, parsed, { fold: v })));
      refresh();
    });

    const typeSec = this.makeSection(pop, 'Callout Type & Color (32 Styles)');
    const grid = document.createElement('div');
    grid.className = 'aster-callout-grid';
    for (const c of CALLOUT_TYPES) {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'aster-pill' + (parsed.type === c.id ? ' is-active' : '');
      const dot = document.createElement('span');
      dot.className = 'aster-dot';
      dot.style.backgroundColor = c.color;
      p.appendChild(dot);
      p.appendChild(document.createTextNode(c.label));
      p.addEventListener('click', () => {
        editor.setLine(ctx.startLine, buildCalloutLine(Object.assign({}, parsed, { type: c.id })));
        refresh();
      });
      grid.appendChild(p);
    }
    typeSec.appendChild(grid);

    this.positionPopover(pop, anchorEl, ctx.endLine);
  }

  // =========================================================================
  // Quick-Insert Builders & Slash Commands (Now insert Interactive Widgets!)
  // =========================================================================

  insertSnippet(text) {
    const view = this.getActiveMarkdownView();
    if (!view || !view.editor) {
      new Notice('Open a Markdown note first.');
      return;
    }
    const editor = view.editor;
    const cursor = editor.getCursor();
    const curLine = editor.getLine(cursor.line);
    const prefix = curLine.trim().length ? '\n\n' : '';
    editor.replaceSelection(prefix + text + '\n\n');
    editor.focus();
    this.closePopover();
  }

  insertQuickCallout(editor, typeId, defaultTitle) {
    const sel = editor.getSelection();
    const cursor = editor.getCursor('from');
    const curLine = editor.getLine(cursor.line);
    const needLead = !sel && curLine.trim().length > 0;
    const lead = needLead ? '\n\n' : '';

    if (sel && sel.trim().length > 0) {
      const quoted = sel.split('\n').map(l => `> ${l}`).join('\n');
      editor.replaceSelection(`> [!${typeId}] ${defaultTitle}\n${quoted}\n`);
      return;
    }

    const startLine = cursor.line + (needLead ? 2 : 0);
    editor.replaceSelection(`${lead}> [!${typeId}] ${defaultTitle}\n> `);
    editor.setCursor({ line: startLine + 1, ch: 2 });
    editor.focus();
  }

  insertQuickCase(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    const block = [
      '```astrolabe-case',
      'title: Clinical Case',
      'widths: 50, 50',
      '---',
      'Click here to write the case scenario or summary.',
      '---',
      '| Key Points | Analysis / Notes |',
      '| --- | --- |',
      '|   |   |',
      '```'
    ].join('\n');
    editor.replaceSelection(lead + block + '\n\n');
    editor.focus();
  }

  insertQuickTable(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    const block = [
      '```astrolabe-table',
      'title: Comparison Table',
      'header: top',
      'stripe: true',
      'widths: 50, 50',
      '---',
      '| Column 1 | Column 2 |',
      '| --- | --- |',
      '|   |   |',
      '|   |   |',
      '```'
    ].join('\n');
    editor.replaceSelection(lead + block + '\n\n');
    editor.focus();
  }

  insertQuickColumns(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    const startLine = cursor.line + (needLead ? 2 : 0);
    const block = [
      '> [!multi-column]',
      '>',
      '> > [!note] Column 1',
      '> > ',
      '>',
      '> > [!tip] Column 2',
      '> > '
    ].join('\n');
    editor.replaceSelection(lead + block + '\n');
    editor.setCursor({ line: startLine + 3, ch: 4 });
    editor.focus();
  }

  openInsertCalloutPopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Callout', anchorEl);
    const sec = this.makeSection(pop, 'Pick a callout (click to insert)');
    const grid = document.createElement('div');
    grid.className = 'aster-callout-grid';
    for (const c of CALLOUT_TYPES) {
      const p = document.createElement('button');
      p.type = 'button';
      p.className = 'aster-pill';
      const dot = document.createElement('span');
      dot.className = 'aster-dot';
      dot.style.backgroundColor = c.color;
      p.appendChild(dot);
      p.appendChild(document.createTextNode(c.label));
      p.addEventListener('click', () => {
        this.insertSnippet(`> [!${c.id}] ${c.label}\n> `);
      });
      grid.appendChild(p);
    }
    sec.appendChild(grid);
    this.positionPopover(pop, anchorEl);
  }

  openInsertCasePopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Interactive Case Card', anchorEl);
    const state = { title: 'Clinical Case', ratio: '50-50', cols: 2, rows: 1 };

    const tSec = this.makeSection(pop, 'Case Header');
    const inp = document.createElement('input');
    inp.className = 'aster-input';
    inp.value = state.title;
    inp.addEventListener('input', () => { state.title = inp.value; });
    tSec.appendChild(inp);

    const rSec = this.makeSection(pop, 'Initial Column Split (drag later to resize freely)');
    this.makePillRow(rSec, ['30-70', '40-60', '50-50', '60-40', '70-30'].map(r => ({ id: r, label: r.replace('-', '/') })), state.ratio, (v) => { state.ratio = v; });

    const sSec = this.makeSection(pop, 'Bottom Boxes');
    this.makePillRow(sSec, [
      { id: '2x1', label: '2 cols × 1 row' },
      { id: '2x2', label: '2 cols × 2 rows' },
      { id: '3x1', label: '3 cols × 1 row' }
    ], '2x1', (v) => {
      const [c, r] = v.split('x').map(Number);
      state.cols = c; state.rows = r;
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.textContent = 'Insert Interactive Case';
    btn.addEventListener('click', () => {
      const widths = state.cols === 2 ? state.ratio.split('-').map(Number) : normalizeWidths(null, state.cols);
      const hdrs = Array.from({ length: state.cols }, (_, i) => i === 0 ? 'Key Points' : i === 1 ? 'Analysis / Notes' : `Box ${i + 1}`);
      const sep  = Array.from({ length: state.cols }, () => '---');
      const row  = Array.from({ length: state.cols }, () => ' ');
      const lines = [
        '```astrolabe-case',
        `title: ${state.title.trim() || 'Case Study'}`,
        `widths: ${widths.join(', ')}`,
        '---',
        'Click here to write the case scenario or summary.',
        '---',
        `| ${hdrs.join(' | ')} |`,
        `| ${sep.join(' | ')} |`
      ];
      for (let i = 0; i < state.rows; i++) lines.push(`| ${row.join(' | ')} |`);
      lines.push('```');
      this.insertSnippet(lines.join('\n'));
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl);
  }

  openInsertTablePopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Interactive Table', anchorEl);
    const state = { title: 'Comparison Table', header: 'top', stripe: true, ratio: '50-50', cols: 2, rows: 2 };

    const tSec = this.makeSection(pop, 'Table Title');
    const inp = document.createElement('input');
    inp.className = 'aster-input';
    inp.value = state.title;
    inp.addEventListener('input', () => { state.title = inp.value; });
    tSec.appendChild(inp);

    const hSec = this.makeSection(pop, 'Header Highlight');
    this.makePillRow(hSec, HEADER_MODES, state.header, (v) => { state.header = v; });

    const stSec = this.makeSection(pop, 'Row Shading');
    this.makePillRow(stSec, STRIPE_MODES, 'striped', (v) => { state.stripe = (v === 'striped'); });

    const gSec = this.makeSection(pop, 'Size');
    this.makePillRow(gSec, [
      { id: '2x2', label: '2 × 2' },
      { id: '2x3', label: '2 × 3' },
      { id: '3x2', label: '3 × 2' },
      { id: '3x3', label: '3 × 3' }
    ], '2x2', (v) => {
      const [c, r] = v.split('x').map(Number);
      state.cols = c; state.rows = r;
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.textContent = 'Insert Interactive Table';
    btn.addEventListener('click', () => {
      const widths = normalizeWidths(null, state.cols);
      const hdrs = Array.from({ length: state.cols }, (_, i) => `Column ${i + 1}`);
      const sep  = Array.from({ length: state.cols }, () => '---');
      const row  = Array.from({ length: state.cols }, () => ' ');
      const lines = [
        '```astrolabe-table',
        `title: ${state.title.trim() || 'Table'}`,
        `header: ${state.header}`,
        `stripe: ${state.stripe ? 'true' : 'false'}`,
        `widths: ${widths.join(', ')}`,
        '---',
        `| ${hdrs.join(' | ')} |`,
        `| ${sep.join(' | ')} |`
      ];
      for (let i = 0; i < state.rows; i++) lines.push(`| ${row.join(' | ')} |`);
      lines.push('```');
      this.insertSnippet(lines.join('\n'));
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl);
  }

  openInsertColumnsPopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Side-by-Side Columns', anchorEl);
    const state = { count: 2, ratio: 'equal', titled: false };

    const cSec = this.makeSection(pop, 'Number of Columns');
    this.makePillRow(cSec, [
      { id: '2', label: '2 Columns' },
      { id: '3', label: '3 Columns' }
    ], '2', (v) => { state.count = Number(v); });

    const rSec = this.makeSection(pop, 'Column Split');
    this.makePillRow(rSec, ['equal', '30-70', '40-60', '60-40', '70-30'].map(r => ({ id: r, label: r === 'equal' ? 'Equal' : r.replace('-', '/') })), state.ratio, (v) => { state.ratio = v; });

    const tSec = this.makeSection(pop, 'Section Title');
    this.makePillRow(tSec, [
      { id: 'clean', label: 'Clean (no title)' },
      { id: 'titled', label: 'Pink Title' }
    ], 'clean', (v) => { state.titled = v === 'titled'; });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.textContent = 'Insert [!multi-column]';
    btn.addEventListener('click', () => {
      const tokens = [];
      if (state.ratio !== 'equal' && state.count === 2) tokens.push(state.ratio);
      if (state.titled) tokens.push('titled');
      const meta = tokens.length ? '|' + tokens.join(' ') : '';
      const title = state.titled ? ' Comparison' : '';
      const lines = [
        `> [!multi-column${meta}]${title}`,
        '>',
        '> > [!note] Column 1',
        '> > First concept or side.',
        '>',
        '> > [!tip] Column 2',
        '> > Second concept or comparison.'
      ];
      if (state.count === 3) {
        lines.push('>', '> > [!success] Column 3', '> > Third concept or takeaway.');
      }
      this.insertSnippet(lines.join('\n'));
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl);
  }

  // =========================================================================
  // DSM-5-TR Builder: Paste & Auto-Parse, Pull from Vault, Live ICD-10 Lookup
  // =========================================================================

  insertQuickDsm(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    const block = [
      '```astrolabe-dsm',
      'title: Disorder Name',
      'code: F00.0',
      'duration: ≥ 2 weeks',
      'threshold: 5',
      'specifiers: Mild, Moderate, Severe',
      '---',
      'A | Core symptoms and threshold',
      '- [ ] Primary symptom ★',
      '- [ ] Additional symptom',
      'B | Clinically significant distress or functional impairment.',
      'C | Rule-out: Not attributable to a substance or another medical condition.',
      '```'
    ].join('\n');
    editor.replaceSelection(lead + block + '\n\n');
    editor.focus();
  }

  async scanVaultDsmCards() {
    const results = [];
    const folderFilter = (this.data.dsmFolder || '').trim().replace(/^\/+|\/+$/g, '');
    const files = this.app.vault.getMarkdownFiles();
    const fenceRe = /```(?:astrolabe-dsm|aster-dsm|dsm)[ \t]*\r?\n([\s\S]*?)```/gi;

    for (const file of files) {
      if (folderFilter && !file.path.toLowerCase().startsWith(folderFilter.toLowerCase() + '/')) {
        continue;
      }
      try {
        const content = await this.app.vault.cachedRead(file);
        if (!content.includes('dsm')) continue;
        fenceRe.lastIndex = 0;
        let m;
        while ((m = fenceRe.exec(content)) !== null) {
          const parsed = parseDsmBlock(m[1]);
          results.push({
            filePath: file.path,
            fileName: file.basename,
            data: parsed
          });
        }
      } catch (_) {}
    }
    return results;
  }

  async searchIcd10Codes(query) {
    const q = (query || '').trim();
    if (q.length < 2) return [];
    const url = `https://clinicaltables.nlm.nih.gov/api/icd10cm/v3/search?sf=code,name&terms=${encodeURIComponent(q)}&maxList=12`;
    const res = await requestUrl({ url, method: 'GET' });
    const json = res.json || JSON.parse(res.text);
    const pairs = Array.isArray(json) && Array.isArray(json[3]) ? json[3] : [];
    // Prioritize F-codes (DSM-5-TR Mental, Behavioral & Neurodevelopmental disorders)
    const fCodes = pairs.filter(p => /^F/i.test(p[0] || ''));
    const others = pairs.filter(p => !/^F/i.test(p[0] || ''));
    return [...fCodes, ...others].slice(0, 8).map(p => ({ code: p[0], name: p[1] }));
  }

  openInsertDsmPopover(anchorEl) {
    const pop = this.createPopover('✦ Insert DSM-5-TR Criteria Card', anchorEl);
    pop.classList.add('is-wide');

    let activeTab = 'paste';
    const tabBar = document.createElement('div');
    tabBar.className = 'aster-pills';
    tabBar.style.marginBottom = '10px';
    const bodyHost = document.createElement('div');

    const tabs = [
      { id: 'paste', label: '📋 Paste & Parse' },
      { id: 'vault', label: '📚 Pull from Vault' },
      { id: 'new',   label: '✦ New + ICD-10' }
    ];

    const renderTab = () => {
      bodyHost.innerHTML = '';
      Array.from(tabBar.children).forEach((b, idx) => {
        b.classList.toggle('is-active', tabs[idx].id === activeTab);
      });

      if (activeTab === 'paste') {
        const sec = this.makeSection(bodyHost, 'Paste criteria from your DSM-5-TR PDF, eBook, or slides');
        const ta = document.createElement('textarea');
        ta.className = 'aster-textarea';
        ta.rows = 6;
        ta.placeholder = 'Major Depressive Disorder F32.x\nA. Five (or more) of the following symptoms...\n1. Depressed mood...\n2. Markedly diminished interest...\nB. The symptoms cause clinically significant distress...';
        ta.addEventListener('keydown', (e) => e.stopPropagation());
        sec.appendChild(ta);

        const previewHint = document.createElement('div');
        previewHint.className = 'aster-empty-hint';
        previewHint.textContent = 'Auto-detects title, ICD-10 code, duration, threshold, Criteria A–I, checkable symptoms, core ★ symptoms, and Specifiers.';
        sec.appendChild(previewHint);

        const updatePreview = () => {
          if (!ta.value.trim()) {
            previewHint.textContent = 'Auto-detects title, ICD-10 code, duration, threshold, Criteria A–I, checkable symptoms, core ★ symptoms, and Specifiers.';
            return;
          }
          const parsed = parseRawDsmText(ta.value);
          const critSummary = parsed.criteria
            .map(c => c.symptoms && c.symptoms.length ? `${c.label}(${c.symptoms.length})` : c.label)
            .join(', ');
          const parts = [
            `"${parsed.title}"`,
            parsed.code || null,
            parsed.duration || null,
            parsed.threshold ? `≥${parsed.threshold}` : null,
            `Criteria: ${critSummary}`,
            parsed.specifiers.length ? `${parsed.specifiers.length} specifiers` : null
          ].filter(Boolean);
          previewHint.textContent = 'Detected: ' + parts.join(' · ');
        };
        ta.addEventListener('input', updatePreview);
        ta.addEventListener('paste', () => window.setTimeout(updatePreview, 10));

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'aster-action-btn';
        btn.style.width = '100%';
        btn.style.marginTop = '8px';
        btn.textContent = '✦ Auto-Parse & Insert DSM Card';
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
        btn.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); });
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!ta.value.trim()) {
            new Notice('Paste DSM-5-TR criteria text first.');
            return;
          }
          const parsed = parseRawDsmText(ta.value);
          this.insertSnippet('```astrolabe-dsm\n' + serializeDsmBlock(parsed) + '\n```');
          new Notice(`Inserted "${parsed.title}" DSM card!`);
        });
        bodyHost.appendChild(btn);
      } else if (activeTab === 'vault') {
        const sec = this.makeSection(bodyHost, this.data.dsmFolder ? `Search DSM cards in "${this.data.dsmFolder}/"` : 'Search existing DSM cards across your vault');
        const inp = document.createElement('input');
        inp.className = 'aster-input';
        inp.placeholder = 'Filter by disorder name or F-code…';
        sec.appendChild(inp);

        const listEl = document.createElement('div');
        listEl.className = 'aster-dsm-lookup-list';
        listEl.innerHTML = '<div class="aster-empty-hint">Scanning vault…</div>';
        bodyHost.appendChild(listEl);

        let allCards = [];
        const renderMatches = () => {
          listEl.innerHTML = '';
          const q = inp.value.trim().toLowerCase();
          const filtered = allCards.filter(item =>
            !q ||
            (item.data.title || '').toLowerCase().includes(q) ||
            (item.data.code || '').toLowerCase().includes(q) ||
            item.fileName.toLowerCase().includes(q)
          );
          if (filtered.length === 0) {
            const hint = document.createElement('div');
            hint.className = 'aster-empty-hint';
            hint.textContent = allCards.length === 0
              ? 'No saved DSM cards found in your vault yet. Create one via Paste & Parse and you can pull it into any case note!'
              : 'No matching DSM cards.';
            listEl.appendChild(hint);
            return;
          }
          filtered.slice(0, 12).forEach(item => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = 'aster-dsm-lookup-row';
            const left = document.createElement('span');
            left.className = 'aster-dsm-lookup-title';
            left.textContent = item.data.title || item.fileName;
            const right = document.createElement('span');
            right.className = 'aster-dsm-lookup-meta';
            right.textContent = [item.data.code, item.data.duration, `${item.data.criteria.length} crit.`].filter(Boolean).join(' · ');
            row.appendChild(left);
            row.appendChild(right);
            row.addEventListener('click', () => {
              // Deep-clone and reset checkboxes for a fresh case/note
              const cloned = JSON.parse(JSON.stringify(item.data));
              cloned.criteria.forEach(c => (c.symptoms || []).forEach(s => { s.checked = false; }));
              this.insertSnippet('```astrolabe-dsm\n' + serializeDsmBlock(cloned) + '\n```');
              new Notice(`Pulled "${cloned.title}" from ${item.fileName}!`);
            });
            listEl.appendChild(row);
          });
        };

        inp.addEventListener('input', renderMatches);
        this.scanVaultDsmCards().then(cards => {
          allCards = cards;
          renderMatches();
        });
      } else {
        const state = { title: 'Major Depressive Disorder', code: '', duration: '≥ 2 weeks', threshold: 5 };

        const lookupSec = this.makeSection(bodyHost, 'Search official ICD-10-CM / DSM-5-TR codes (NLM API)');
        const searchRow = document.createElement('div');
        searchRow.style.display = 'flex';
        searchRow.style.gap = '6px';
        const qInp = document.createElement('input');
        qInp.className = 'aster-input';
        qInp.placeholder = 'e.g. depressive, anxiety, PTSD, ADHD, bipolar…';
        const goBtn = document.createElement('button');
        goBtn.type = 'button';
        goBtn.className = 'aster-pill';
        goBtn.textContent = 'Lookup';
        searchRow.appendChild(qInp);
        searchRow.appendChild(goBtn);
        lookupSec.appendChild(searchRow);

        const resList = document.createElement('div');
        resList.className = 'aster-dsm-lookup-list';
        lookupSec.appendChild(resList);

        const titleSec = this.makeSection(bodyHost, 'Disorder Title');
        const titleInp = document.createElement('input');
        titleInp.className = 'aster-input';
        titleInp.value = state.title;
        titleInp.addEventListener('input', () => { state.title = titleInp.value; });
        titleSec.appendChild(titleInp);

        const metaRow = document.createElement('div');
        metaRow.style.display = 'grid';
        metaRow.style.gridTemplateColumns = '1fr 1fr';
        metaRow.style.gap = '8px';
        metaRow.style.marginBottom = '10px';

        const codeWrap = document.createElement('div');
        codeWrap.innerHTML = '<div class="aster-label">ICD-10-CM Code</div>';
        const codeInp = document.createElement('input');
        codeInp.className = 'aster-input';
        codeInp.placeholder = 'e.g. F32.9';
        codeInp.addEventListener('input', () => { state.code = codeInp.value; });
        codeWrap.appendChild(codeInp);

        const durWrap = document.createElement('div');
        durWrap.innerHTML = '<div class="aster-label">Duration</div>';
        const durInp = document.createElement('input');
        durInp.className = 'aster-input';
        durInp.value = state.duration;
        durInp.addEventListener('input', () => { state.duration = durInp.value; });
        durWrap.appendChild(durInp);

        metaRow.appendChild(codeWrap);
        metaRow.appendChild(durWrap);
        bodyHost.appendChild(metaRow);

        const doLookup = async () => {
          const q = qInp.value.trim();
          if (q.length < 2) return;
          resList.innerHTML = '<div class="aster-empty-hint">Searching NLM ICD-10-CM…</div>';
          try {
            const hits = await this.searchIcd10Codes(q);
            resList.innerHTML = '';
            if (hits.length === 0) {
              resList.innerHTML = '<div class="aster-empty-hint">No ICD-10-CM matches found.</div>';
              return;
            }
            hits.forEach(h => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'aster-dsm-lookup-row';
              const t = document.createElement('span');
              t.className = 'aster-dsm-lookup-title';
              t.textContent = h.name;
              const c = document.createElement('span');
              c.className = 'aster-dsm-lookup-meta';
              c.textContent = h.code;
              b.appendChild(t);
              b.appendChild(c);
              b.addEventListener('click', () => {
                state.title = h.name;
                state.code = h.code;
                titleInp.value = h.name;
                codeInp.value = h.code;
                resList.innerHTML = '';
              });
              resList.appendChild(b);
            });
          } catch (_) {
            resList.innerHTML = '<div class="aster-empty-hint">Offline or NLM API unreachable — enter title & code manually.</div>';
          }
        };

        goBtn.addEventListener('click', doLookup);
        qInp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); doLookup(); }
        });

        const insBtn = document.createElement('button');
        insBtn.type = 'button';
        insBtn.className = 'aster-action-btn';
        insBtn.style.width = '100%';
        insBtn.textContent = 'Insert Interactive DSM Card';
        insBtn.addEventListener('click', () => {
          const data = {
            title: state.title.trim() || 'Disorder Name',
            code: state.code.trim(),
            duration: state.duration.trim(),
            threshold: state.threshold,
            specifiers: ['Mild', 'Moderate', 'Severe'],
            criteria: [
              { label: 'A', text: 'Core symptoms and threshold', symptoms: [{ checked: false, text: 'Primary symptom', core: true }, { checked: false, text: 'Additional symptom', core: false }] },
              { label: 'B', text: 'Clinically significant distress or impairment in social, occupational, or other functioning.', symptoms: [] },
              { label: 'C', text: 'Rule-out: Not attributable to physiological effects of a substance or another medical condition.', symptoms: [] }
            ]
          };
          this.insertSnippet('```astrolabe-dsm\n' + serializeDsmBlock(data) + '\n```');
        });
        bodyHost.appendChild(insBtn);
      }

      this.positionPopover(pop, anchorEl);
    };

    for (const t of tabs) {
      tabBar.appendChild(this.makeSimplePill(t.label, () => {
        activeTab = t.id;
        renderTab();
      }));
    }

    pop.appendChild(tabBar);
    pop.appendChild(bodyHost);
    renderTab();
  }

  // =========================================================================
  // Shared Tiny UI Builders
  // =========================================================================

  makeSection(parent, labelText) {
    const sec = document.createElement('div');
    sec.className = 'aster-section';
    const lbl = document.createElement('div');
    lbl.className = 'aster-label';
    lbl.textContent = labelText;
    sec.appendChild(lbl);
    parent.appendChild(sec);
    return sec;
  }

  makePillRow(parent, items, activeId, onSelect) {
    const row = document.createElement('div');
    row.className = 'aster-pills';
    const buttons = [];
    for (const item of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-pill' + (item.id === activeId ? ' is-active' : '');
      b.textContent = item.label;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      b.addEventListener('mousedown', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
      b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        buttons.forEach(x => x.classList.remove('is-active'));
        b.classList.add('is-active');
        onSelect(item.id);
      });
      buttons.push(b);
      row.appendChild(b);
    }
    parent.appendChild(row);
    return row;
  }

  makeSimplePill(label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'aster-pill';
    b.textContent = label;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onClick(e);
    });
    return b;
  }
}

// ===========================================================================
// Astrolabe Settings Tab (Select & Reorder Toolbar Buttons Without Clutter)
// ===========================================================================

class AstrolabeSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: 'Astrolabe' });

    new Setting(containerEl)
      .setName('Show floating toolbar')
      .setDesc('Display the customizable Astrolabe bar (can also be toggled from the left ribbon ✦ icon).')
      .addToggle(t => t
        .setValue(!!this.plugin.data.showBar)
        .onChange(async (val) => {
          this.plugin.data.showBar = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.updateBarVisibility();
          this.plugin.positionStudioBar();
        })
      );

    new Setting(containerEl)
      .setName('Toolbar style')
      .setDesc('Choose a frosted glass pill or solid theme-matched surface.')
      .addDropdown(d => d
        .addOption('glass', 'Glass')
        .addOption('solid', 'Solid')
        .setValue(this.plugin.data.toolbarStyle || 'glass')
        .onChange(async (val) => {
          this.plugin.data.toolbarStyle = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.rebuildToolbarItems();
        })
      );

    new Setting(containerEl)
      .setName('Toolbar position')
      .setDesc('Anchor the toolbar at the top (auto-docking below Editing Toolbar if active) or bottom of the editor.')
      .addDropdown(d => d
        .addOption('top', 'Top (centered)')
        .addOption('bottom', 'Bottom (centered)')
        .setValue(this.plugin.data.toolbarPosition || 'top')
        .onChange(async (val) => {
          this.plugin.data.toolbarPosition = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.rebuildToolbarItems();
        })
      );

    // Presets
    const presetSetting = new Setting(containerEl)
      .setName('Toolbar presets')
      .setDesc('Start from a clean preset, then toggle individual tools below.');
    for (const pr of TOOLBAR_PRESETS) {
      presetSetting.addButton(btn => btn
        .setButtonText(pr.label)
        .onClick(async () => {
          this.plugin.data.toolbarItems = pr.items.slice();
          await this.plugin.saveData(this.plugin.data);
          this.plugin.rebuildToolbarItems();
          this.display();
        })
      );
    }

    // Active Order Strip
    containerEl.createEl('h3', { text: 'Active toolbar order' });
    const orderDesc = containerEl.createEl('p', {
      cls: 'setting-item-description',
      text: 'Reorder your selected buttons left/right or click × to remove.'
    });
    orderDesc.style.marginTop = '-4px';

    const orderWrap = containerEl.createDiv({ cls: 'aster-settings-order' });
    const items = this.plugin.data.toolbarItems || [];
    if (items.length === 0) {
      orderWrap.createSpan({ cls: 'aster-empty-hint', text: 'No buttons selected — toggle tools below to add them.' });
    } else {
      items.forEach((id, idx) => {
        const tool = TOOLBAR_TOOL_MAP.get(id);
        if (!tool) return;
        const chip = orderWrap.createDiv({ cls: 'aster-order-chip' });
        chip.createSpan({ text: tool.label });

        if (idx > 0) {
          const leftBtn = chip.createEl('button', { cls: 'aster-order-btn', text: '←', title: 'Move left' });
          leftBtn.type = 'button';
          leftBtn.addEventListener('click', async () => {
            const arr = this.plugin.data.toolbarItems;
            [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
            await this.plugin.saveData(this.plugin.data);
            this.plugin.rebuildToolbarItems();
            this.display();
          });
        }
        if (idx < items.length - 1) {
          const rightBtn = chip.createEl('button', { cls: 'aster-order-btn', text: '→', title: 'Move right' });
          rightBtn.type = 'button';
          rightBtn.addEventListener('click', async () => {
            const arr = this.plugin.data.toolbarItems;
            [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
            await this.plugin.saveData(this.plugin.data);
            this.plugin.rebuildToolbarItems();
            this.display();
          });
        }
        const rmBtn = chip.createEl('button', { cls: 'aster-order-btn is-rm', text: '×', title: 'Remove from toolbar' });
        rmBtn.type = 'button';
        rmBtn.addEventListener('click', async () => {
          this.plugin.data.toolbarItems = this.plugin.data.toolbarItems.filter(x => x !== id);
          await this.plugin.saveData(this.plugin.data);
          this.plugin.rebuildToolbarItems();
          this.display();
        });
      });
    }

    // Grouped Toggles
    const enabledSet = new Set(items);
    for (const grp of TOOLBAR_GROUPS) {
      containerEl.createEl('h3', { text: grp.label });
      for (const tool of TOOLBAR_TOOLS.filter(t => t.group === grp.id)) {
        new Setting(containerEl)
          .setName(tool.label)
          .setDesc(tool.desc)
          .addToggle(t => t
            .setValue(enabledSet.has(tool.id))
            .onChange(async () => {
              this.plugin.toggleToolbarItem(tool.id);
              this.display();
            })
          );
      }
    }

    // Callout Shorthands
    containerEl.createEl('h2', { text: 'Callout Shorthands' });

    new Setting(containerEl)
      .setName('Enable callout shorthands')
      .setDesc('Type a trigger at the start of a line followed by Space (e.g. "!! ") to expand into a callout. Press Ctrl+Z to undo.')
      .addToggle(t => t
        .setValue(this.plugin.data.enableShorthands !== false)
        .onChange(async (val) => {
          this.plugin.data.enableShorthands = val;
          await this.plugin.saveData(this.plugin.data);
        })
      )
      .addButton(btn => btn
        .setButtonText('Reset defaults')
        .onClick(async () => {
          this.plugin.data.shorthands = DEFAULT_SHORTHANDS.map(s => Object.assign({}, s));
          await this.plugin.saveData(this.plugin.data);
          this.display();
        })
      );

    const shList = Array.isArray(this.plugin.data.shorthands) ? this.plugin.data.shorthands : [];
    shList.forEach((sh, idx) => {
      const targetLabel =
        sh.type === 'case' ? 'Interactive Case' :
        sh.type === 'table' ? 'Interactive Table' :
        sh.type === 'dsm' ? 'Interactive DSM-5 Card' :
        `[!${sh.type}]`;
      new Setting(containerEl)
        .setName(`${sh.trigger}  →  ${targetLabel}`)
        .setDesc(`Default title: ${sh.title || '(none)'}`)
        .addButton(btn => btn
          .setButtonText('Remove')
          .onClick(async () => {
            this.plugin.data.shorthands.splice(idx, 1);
            await this.plugin.saveData(this.plugin.data);
            this.display();
          })
        );
    });

    // Add Custom Shorthand Row
    const draft = { trigger: '', type: 'important', title: '' };
    const addRow = new Setting(containerEl)
      .setName('Add custom shorthand')
      .setDesc('Enter a short trigger (e.g. "!!" or "rx:") and pick a callout or interactive block.');

    addRow.addText(txt => txt
      .setPlaceholder('Trigger (e.g. rx:)')
      .onChange(val => { draft.trigger = val.trim(); })
    );

    addRow.addDropdown(dd => {
      for (const c of CALLOUT_TYPES) dd.addOption(c.id, `[!${c.id}] ${c.label}`);
      dd.addOption('case', 'Interactive Case');
      dd.addOption('table', 'Interactive Table');
      dd.addOption('dsm', 'Interactive DSM-5 Card');
      dd.setValue(draft.type);
      dd.onChange(val => { draft.type = val; });
    });

    addRow.addText(txt => txt
      .setPlaceholder('Title (optional)')
      .onChange(val => { draft.title = val.trim(); })
    );

    addRow.addButton(btn => btn
      .setButtonText('Add')
      .setCta()
      .onClick(async () => {
        if (!draft.trigger || /\s/.test(draft.trigger)) {
          new Notice('Enter a trigger with no spaces (e.g. "!!" or "ex:").');
          return;
        }
        const existingIdx = this.plugin.data.shorthands.findIndex(s => s && s.trigger.toLowerCase() === draft.trigger.toLowerCase());
        const calloutMeta = CALLOUT_TYPES.find(c => c.id === draft.type);
        const defaultTitle = draft.title || (
          draft.type === 'case' ? 'Clinical Case' :
          draft.type === 'table' ? 'Comparison Table' :
          draft.type === 'dsm' ? 'Disorder Name' :
          (calloutMeta ? calloutMeta.label : draft.type)
        );
        const entry = { trigger: draft.trigger, type: draft.type, title: defaultTitle };
        if (existingIdx >= 0) this.plugin.data.shorthands[existingIdx] = entry;
        else this.plugin.data.shorthands.push(entry);
        await this.plugin.saveData(this.plugin.data);
        this.display();
      })
    );

    // DSM-5-TR Vault Library Folder
    containerEl.createEl('h2', { text: 'DSM-5-TR Library' });
    new Setting(containerEl)
      .setName('Vault DSM folder (optional)')
      .setDesc('Limit "Pull from Vault" to a specific folder (e.g. DSM-5-TR). Leave blank to search DSM cards across your entire vault.')
      .addText(txt => txt
        .setPlaceholder('e.g. DSM-5-TR (or leave blank)')
        .setValue(this.plugin.data.dsmFolder || '')
        .onChange(async (val) => {
          this.plugin.data.dsmFolder = val.trim();
          await this.plugin.saveData(this.plugin.data);
        })
      );
  }
}

module.exports = AstrolabePlugin;
