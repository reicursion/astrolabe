/* Astrolabe — Native Interactive Case & Table Widgets + Floating Toolbar */
'use strict';

const { Plugin, PluginSettingTab, Setting, Modal, ItemView, MarkdownView, MarkdownRenderChild, MarkdownRenderer, Component, Menu, Notice, setIcon, requestUrl, TextFileView, normalizePath } = require('obsidian');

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
  { id: 'exam',      label: 'Exam',      color: '#cf7020' },
  { id: 'formula',   label: 'Formula',   color: '#458a85' }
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
  { id: 'flow',          group: 'blocks',    label: 'Flowchart',        pillText: 'Flow',      icon: 'workflow',       desc: 'Insert an editable flowchart / diagram' },
  { id: 'board',         group: 'blocks',    label: 'Whiteboard',       pillText: 'Board',     icon: 'pencil-ruler',   desc: 'Insert a freeform whiteboard (pen, LaTeX, chemistry)' },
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
  { id: 'format-style',  group: 'format',    label: 'Format with My Style', icon: 'wand-sparkles', desc: 'Format note, selection, or pasted block to match your learned style' },
  { id: 'ai-sidebar',    group: 'format',    label: 'AI Study Sidebar', icon: 'bot',           desc: 'Open the Astrolabe AI Study & Revision Sidebar' },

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
  'bold', 'italic', 'underline', 'highlight', 'format-style',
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
      'inline-math', 'math-block', 'align', 'wikilink', 'divider', 'clear-format', 'format-style'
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
  { trigger: 'eq:',   type: 'formula',   title: 'Formula' },
  { trigger: 'exam:', type: 'exam',      title: 'Exam' },
  { trigger: 'case:', type: 'case',      title: 'Clinical Case' },
  { trigger: 'tbl:',  type: 'table',     title: 'Comparison Table' },
  { trigger: 'dsm:',  type: 'dsm',       title: 'Disorder Name' },
  { trigger: 'flow:', type: 'flow',      title: 'Flowchart' },
  { trigger: 'board:', type: 'board',    title: 'Whiteboard' }
];

const DEFAULT_STYLE_LEARNER = {
  folder: 'SCHOOL',
  pinnedNotes: [],
  liveOnEnter: false,
  lockedRules: {},
  rules: {
    convertArrows: true,
    boldLeadIns: true,
    normalizeSep: 'arrow',
    fixBrokenEmphasis: true,
    convertExampleCue: true,
    convertImportantCue: false,
    structureProseBlocks: true
  },
  stats: null
};

const DEFAULT_AI_POLISH = {
  provider: 'gemini',
  apiKey: '',
  model: 'gemini-2.5-flash',
  baseUrl: 'https://api.openai.com/v1'
};

const DEFAULT_SETTINGS = {
  showBar: true,
  toolbarStyle: 'glass',
  toolbarPosition: 'top',
  toolbarItems: DEFAULT_TOOLBAR_ITEMS.slice(),
  enableShorthands: true,
  shorthands: DEFAULT_SHORTHANDS.map(s => Object.assign({}, s)),
  dsmFolder: '',
  boardFolder: '',
  lastTextColor: '#b56178',
  lastBgColor: 'rgba(214, 134, 158, 0.34)',
  boardSmooth: 1,
  showFileIcons: true,
  fileIconColor: '',
  fileIconFill: 'soft',
  fileBgStyle: 'pill',
  fileColorPalette: 'gleam',
  fileIcons: {},
  styleLearner: JSON.parse(JSON.stringify(DEFAULT_STYLE_LEARNER)),
  aiPolish: Object.assign({}, DEFAULT_AI_POLISH)
};

const EXPLORER_ICON_CHOICES = [
  'file-text', 'folder', 'folder-open', 'book-open', 'book-marked', 'notebook-pen', 'graduation-cap',
  'brain', 'heart-pulse', 'stethoscope', 'clipboard-list', 'flask-conical', 'microscope', 'atom', 'dna',
  'sigma', 'calculator', 'compass', 'sparkles', 'star', 'bookmark', 'tag', 'pin', 'flag',
  'pencil-ruler', 'pen-tool', 'palette', 'workflow', 'git-branch', 'table', 'layout-dashboard', 'columns-2',
  'calendar', 'clock', 'check-square', 'list-todo', 'lightbulb', 'flame', 'zap', 'target',
  'trophy', 'award', 'briefcase', 'home', 'user', 'users', 'archive', 'inbox',
  'file-code', 'terminal', 'database', 'globe', 'music', 'image', 'film', 'paperclip',
  'lock', 'shield', 'alert-triangle', 'help-circle', 'message-square', 'quote', 'feather', 'leaf'
];

const EXPLORER_COLOR_SETS = {
  gleam: [
    { label: 'Default', value: '' },
    { label: 'Blue',    value: '#337ea9' },
    { label: 'Teal',    value: '#2f8f8a' },
    { label: 'Green',   value: '#448361' },
    { label: 'Yellow',  value: '#cb912f' },
    { label: 'Sun',     value: '#e5a812' },
    { label: 'Orange',  value: '#cf7020' },
    { label: 'Red',     value: '#d44c47' },
    { label: 'Purple',  value: '#8a66ad' },
    { label: 'Pink',    value: '#c0567f' },
    { label: 'Slate',   value: '#5f7488' },
    { label: 'Brown',   value: '#94694f' },
    { label: 'Steel',   value: '#6d83b0' },
    { label: 'Gray',    value: '#85837d' }
  ],
  mist: [
    { label: 'Default',     value: '' },
    { label: 'Blue Mist',   value: '#5e8fa8' },
    { label: 'Teal Mist',   value: '#5b9995' },
    { label: 'Green Mist',  value: '#69967d' },
    { label: 'Yellow Mist', value: '#c7a265' },
    { label: 'Sun Mist',    value: '#d4b157' },
    { label: 'Orange Mist', value: '#c78654' },
    { label: 'Red Mist',    value: '#bf726f' },
    { label: 'Purple Mist', value: '#9b83b5' },
    { label: 'Pink Mist',   value: '#bf7a95' },
    { label: 'Slate Mist',  value: '#7d8d9c' },
    { label: 'Brown Mist',  value: '#a38470' },
    { label: 'Steel Mist',  value: '#899ab8' },
    { label: 'Gray Mist',   value: '#9c9a95' }
  ]
};

const EXPLORER_COLOR_SWATCHES = EXPLORER_COLOR_SETS.gleam;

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
    if (this.el.closest('.aster-board-html')) return true;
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
    if (this.el.closest('.aster-board-html')) return true;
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
// Shared helpers: SVG, ids, fenced-block persistence
// ===========================================================================

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(SVG_NS, tag);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

function iconInto(el, name, fallback) {
  try { setIcon(el, name); } catch (_) {}
  if (!el.querySelector('svg')) el.textContent = fallback || name.slice(0, 1).toUpperCase();
}

function shortId() {
  return Math.random().toString(36).slice(2, 8);
}

const FLOW_FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(?:astrolabe-flow|aster-flow)\b/i;
const BOARD_FENCE_OPEN_RE = /^\s*(`{3,}|~{3,})\s*(?:astrolabe-board|aster-board)\b/i;

function persistFencedBlock(plugin, ctx, el, oldBody, newBody, openRe) {
  const info = ctx.getSectionInfo(el);
  return plugin.queueWrite(async () => {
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
          if (openRe.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
            lines.splice(sec.lineStart, sec.lineEnd - sec.lineStart + 1, open, ...newBody.split('\n'), close);
            return lines.join(eol);
          }
        }
        if (oldBody && oldBody.trim()) {
          const idx = normalized.indexOf(oldBody);
          if (idx !== -1 && normalized.indexOf(oldBody, idx + 1) === -1) {
            return (normalized.slice(0, idx) + newBody + normalized.slice(idx + oldBody.length)).split('\n').join(eol);
          }
        }
        return content;
      });
    } catch (err) {
      console.error('Astrolabe: save failed', err);
      new Notice('Astrolabe: failed to save changes.');
    }
  });
}

function deleteFencedBlock(plugin, ctx, el, oldBody, openRe, label) {
  const info = ctx.getSectionInfo(el);
  return plugin.queueWrite(async () => {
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
          if (openRe.test(open || '') && FENCE_CLOSE_RE.test(close || '')) {
            let end = sec.lineEnd;
            if ((lines[end + 1] || '').trim() === '') end++;
            lines.splice(sec.lineStart, end - sec.lineStart + 1);
            return lines.join(eol);
          }
        }
        return content;
      });
      new Notice(`Astrolabe: ${label} deleted.`);
    } catch (err) {
      console.error('Astrolabe: delete failed', err);
    }
  });
}

// ===========================================================================
// Flowchart: parser, serializer, auto-layout, Mermaid export
// ===========================================================================

const FLOW_SHAPES = {
  terminal: 'Start / End',
  process: 'Step',
  decision: 'Decision',
  data: 'I/O',
  note: 'Note'
};

const FLOW_COLORS = [
  { id: 'auto',   label: 'Default', hex: 'var(--aster-edge, var(--background-modifier-border))' },
  { id: 'rose',   label: 'Rose',    hex: '#b56178' },
  { id: 'cobalt', label: 'Cobalt',  hex: '#5d87a4' },
  { id: 'sage',   label: 'Sage',    hex: '#448361' },
  { id: 'amber',  label: 'Amber',   hex: '#c79244' },
  { id: 'plum',   label: 'Plum',    hex: '#8a74b8' }
];
const FLOW_COLOR_SET = new Set(FLOW_COLORS.map(c => c.id));

const FLOW_SVG = '<svg viewBox="0 0 24 24"><path d="M4 4h6v5H4zM14 15h6v5h-6zM7 9v3a2 2 0 0 0 2 2h6"/></svg>';

function splitPipes(line) {
  const parts = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '\\' && line[i + 1] === '|') { cur += '|'; i++; }
    else if (line[i] === '|') { parts.push(cur.trim()); cur = ''; }
    else cur += line[i];
  }
  parts.push(cur.trim());
  return parts;
}

function flowEsc(s) {
  return String(s == null ? '' : s).replace(/\r?\n/g, '<br>').replace(/\|/g, '\\|').trim();
}

function flowUnesc(s) {
  return String(s == null ? '' : s).replace(/<br\s*\/?>/gi, '\n').replace(/\\\|/g, '|');
}

function defaultFlowData() {
  return {
    title: 'Flowchart',
    dir: 'TB',
    route: 'curved',
    spacing: 'compact',
    nodes: [
      { id: 'n1', shape: 'terminal', label: 'Start', x: null, y: null, color: 'auto' },
      { id: 'n2', shape: 'process', label: 'Step', x: null, y: null, color: 'auto' },
      { id: 'n3', shape: 'decision', label: 'Decision?', x: null, y: null, color: 'auto' },
      { id: 'n4', shape: 'terminal', label: 'End', x: null, y: null, color: 'auto' }
    ],
    edges: [
      { from: 'n1', to: 'n2', label: '', dashed: false, both: false },
      { from: 'n2', to: 'n3', label: '', dashed: false, both: false },
      { from: 'n3', to: 'n4', label: 'yes', dashed: false, both: false }
    ]
  };
}

function parseFlowBlock(source) {
  const data = { title: 'Flowchart', dir: 'TB', route: 'curved', spacing: 'compact', nodes: [], edges: [] };
  const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  for (; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (ln === '---') { i++; break; }
    if (!ln) continue;
    const kv = /^(title|dir|route|spacing)\s*:\s*(.*)$/i.exec(ln);
    if (kv) {
      const k = kv[1].toLowerCase(), v = kv[2].trim();
      if (k === 'title') data.title = v || 'Flowchart';
      else if (k === 'dir') data.dir = /^lr$/i.test(v) ? 'LR' : 'TB';
      else if (k === 'route') data.route = /^elbow$/i.test(v) ? 'elbow' : 'curved';
      else if (k === 'spacing') data.spacing = /^normal$/i.test(v) ? 'normal' : 'compact';
      continue;
    }
    break;
  }
  for (; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (!ln) continue;
    const em = /^([A-Za-z0-9_]+)\s*->\s*([A-Za-z0-9_]+)\s*(?:\|(.*))?$/.exec(ln);
    if (em) {
      const rest = em[3] != null ? splitPipes(em[3]) : [];
      const label = flowUnesc((rest[0] || '').trim());
      const styleToks = (rest[1] || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
      data.edges.push({
        from: em[1],
        to: em[2],
        label,
        dashed: styleToks.includes('dashed'),
        both: styleToks.includes('both')
      });
      continue;
    }
    const p = splitPipes(ln);
    if (p.length >= 3 && /^[A-Za-z0-9_]+$/.test(p[0])) {
      const node = {
        id: p[0],
        shape: FLOW_SHAPES[p[1]] ? p[1] : 'process',
        label: flowUnesc(p[2]),
        x: null,
        y: null,
        color: 'auto'
      };
      if (p[3]) {
        const m = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/.exec(p[3]);
        if (m) { node.x = Number(m[1]); node.y = Number(m[2]); }
        else if (FLOW_COLOR_SET.has(p[3].toLowerCase())) node.color = p[3].toLowerCase();
      }
      if (p[4] && FLOW_COLOR_SET.has(p[4].toLowerCase())) {
        node.color = p[4].toLowerCase();
      }
      data.nodes.push(node);
    }
  }
  const ids = new Set(data.nodes.map(n => n.id));
  data.edges = data.edges.filter(e => ids.has(e.from) && ids.has(e.to));
  if (data.nodes.length === 0) {
    return Object.assign(defaultFlowData(), { title: data.title, dir: data.dir, route: data.route, spacing: data.spacing });
  }
  return data;
}

function serializeFlowBlock(d) {
  const L = [`title: ${d.title || 'Flowchart'}`, `dir: ${d.dir === 'LR' ? 'LR' : 'TB'}`];
  if (d.route === 'elbow') L.push('route: elbow');
  if (d.spacing === 'normal') L.push('spacing: normal');
  L.push('---');
  for (const n of d.nodes) {
    const hasPos = n.x != null && n.y != null;
    const hasColor = n.color && n.color !== 'auto';
    let tail = '';
    if (hasPos) tail += ` | ${Math.round(n.x)},${Math.round(n.y)}`;
    else if (hasColor) tail += ' | ';
    if (hasColor) tail += ` | ${n.color}`;
    L.push(`${n.id} | ${n.shape} | ${flowEsc(n.label)}${tail}`);
  }
  for (const e of d.edges) {
    const style = [e.dashed ? 'dashed' : '', e.both ? 'both' : ''].filter(Boolean).join(',');
    let tail = '';
    if (style) tail = ` | ${flowEsc(e.label)} | ${style}`;
    else if (e.label) tail = ` | ${flowEsc(e.label)}`;
    L.push(`${e.from} -> ${e.to}${tail}`);
  }
  return L.join('\n');
}

// Layered layout with compact default spacing (shorter arrows!).
function flowAutoLayout(data, sizes) {
  const ids = data.nodes.map(n => n.id);
  const adj = new Map(ids.map(i => [i, []]));
  data.edges.forEach(e => adj.get(e.from).push(e.to));
  const color = new Map();
  const fwd = [];
  const dfs = (u) => {
    color.set(u, 1);
    for (const v of adj.get(u)) {
      if (color.get(v) === 1) continue;
      fwd.push([u, v]);
      if (!color.get(v)) dfs(v);
    }
    color.set(u, 2);
  };
  const hasIn = new Set(data.edges.map(e => e.to));
  ids.filter(i => !hasIn.has(i)).concat(ids).forEach(i => { if (!color.get(i)) dfs(i); });

  const layer = new Map(ids.map(i => [i, 0]));
  for (let it = 0; it < ids.length + 1; it++) {
    let changed = false;
    for (const [u, v] of fwd) {
      if (layer.get(v) < layer.get(u) + 1) { layer.set(v, layer.get(u) + 1); changed = true; }
    }
    if (!changed) break;
  }

  const maxL = Math.max(0, ...layer.values());
  const rows = Array.from({ length: maxL + 1 }, () => []);
  ids.forEach(i => rows[layer.get(i)].push(i));
  const preds = new Map(ids.map(i => [i, []]));
  fwd.forEach(([u, v]) => preds.get(v).push(u));
  const pos = new Map();
  const setPos = () => rows.forEach(r => r.forEach((id, idx) => pos.set(id, idx)));
  setPos();
  const bary = (id) => {
    const ps = preds.get(id);
    if (!ps.length) return pos.get(id);
    return ps.reduce((s, p) => s + pos.get(p), 0) / ps.length;
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let l = 1; l < rows.length; l++) rows[l].sort((a, b) => bary(a) - bary(b));
    setPos();
  }

  const TB = data.dir !== 'LR';
  const compact = data.spacing !== 'normal';
  const mainGap = compact ? 30 : 56;
  const crossGap = compact ? 22 : 40;
  const pad = compact ? 18 : 28;
  const size = (id) => sizes.get(id) || { w: 96, h: 36 };
  const crossOf = (id) => (TB ? size(id).w : size(id).h);
  const mainOf = (id) => (TB ? size(id).h : size(id).w);
  const extents = rows.map(r => r.reduce((s, id) => s + crossOf(id), 0) + Math.max(0, r.length - 1) * crossGap);
  const maxExt = Math.max(0, ...extents);
  const out = new Map();
  let main = pad;
  rows.forEach((r, li) => {
    let cross = pad + (maxExt - extents[li]) / 2;
    const rowMain = Math.max(0, ...r.map(mainOf));
    r.forEach(id => {
      out.set(id, TB ? { x: Math.round(cross), y: Math.round(main) } : { x: Math.round(main), y: Math.round(cross) });
      cross += crossOf(id) + crossGap;
    });
    main += rowMain + mainGap;
  });
  return out;
}

function flowToMermaid(d) {
  const q = (s) => `"${String(s || '').replace(/"/g, '#quot;').replace(/\n/g, '<br/>')}"`;
  const lines = [`flowchart ${d.dir === 'LR' ? 'LR' : 'TD'}`];
  for (const n of d.nodes) {
    const t = q(n.label);
    const body =
      n.shape === 'terminal' ? `([${t}])` :
      n.shape === 'decision' ? `{${t}}` :
      n.shape === 'data'     ? `[/${t}/]` :
      n.shape === 'note'     ? `>${t}]` :
      `[${t}]`;
    lines.push(`  ${n.id}${body}`);
  }
  for (const e of d.edges) {
    const arrow = e.dashed
      ? (e.both ? '<-.->' : '-.->')
      : (e.both ? '<-->' : '-->');
    lines.push(e.label ? `  ${e.from} ${arrow}|${String(e.label).replace(/\|/g, '/')}| ${e.to}` : `  ${e.from} ${arrow} ${e.to}`);
  }
  return lines.join('\n');
}

// ===========================================================================
// Interactive Flowchart Widget (astrolabe-flow)
// ===========================================================================

class AstrolabeFlowWidget {
  constructor(plugin, source, el, ctx) {
    this.plugin = plugin;
    this.source = String(source || '').replace(/\r\n/g, '\n');
    this.el = el;
    this.ctx = ctx;
    this.data = parseFlowBlock(this.source);
    this.nodeEls = new Map();
    this.rects = new Map();
    this.destroyed = false;
    this.uid = shortId();
    const sec = ctx.getSectionInfo(el);
    this.stateKey = sec ? `flow:${ctx.sourcePath}:${sec.lineStart}` : null;
    const st = this.stateKey ? plugin.flowState.get(this.stateKey) : null;
    this.selNodes = st && st.selNodes ? new Set(st.selNodes) : new Set();
    this.selEdge = st && typeof st.selEdge === 'number' ? st.selEdge : null;
    this.snap = st && typeof st.snap === 'boolean' ? st.snap : true;
    this.undoStack = (st && st.undo) ? st.undo : [];
    this.redoStack = (st && st.redo) ? st.redo : [];
    this.pendingEdit = st ? st.pendingEdit : null;
    if (st) st.pendingEdit = null;
  }

  isReadingView() {
    if (this.el.closest('.aster-board-html')) return true;
    const editRoot = this.el.closest('.markdown-source-view, .cm-editor, .cm-content, .cm-contentContainer, .cm-scroller, .cm-preview-code-block, .cm-embed-block');
    if (editRoot) return false;
    return !!this.el.closest('.markdown-reading-view, .markdown-preview-view');
  }

  persistState() {
    if (this.stateKey) {
      this.plugin.flowState.set(this.stateKey, {
        selNodes: Array.from(this.selNodes),
        selEdge: this.selEdge,
        snap: this.snap,
        undo: this.undoStack,
        redo: this.redoStack,
        pendingEdit: this.pendingEdit
      });
    }
  }

  checkpoint() {
    this.undoStack.push(JSON.stringify(this.data));
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(JSON.stringify(this.data));
    this.data = JSON.parse(this.undoStack.pop());
    this.selNodes.clear();
    this.selEdge = null;
    this.save(true);
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(JSON.stringify(this.data));
    this.data = JSON.parse(this.redoStack.pop());
    this.selNodes.clear();
    this.selEdge = null;
    this.save(true);
  }

  save(rerender) {
    const oldBody = this.source;
    const newBody = serializeFlowBlock(this.data);
    this.source = newBody;
    this.persistState();
    persistFencedBlock(this.plugin, this.ctx, this.el, oldBody, newBody, FLOW_FENCE_OPEN_RE);
    if (rerender) this.render();
  }

  deleteBlock() {
    deleteFencedBlock(this.plugin, this.ctx, this.el, this.source, FLOW_FENCE_OPEN_RE, 'Flowchart');
  }

  nextId() {
    const used = new Set(this.data.nodes.map(n => n.id));
    let i = this.data.nodes.length + 1;
    while (used.has(`n${i}`)) i++;
    return `n${i}`;
  }

  whenConnected(fn, tries) {
    if (this.destroyed) return;
    const t = tries == null ? 40 : tries;
    if (this.el.isConnected || t <= 0) { fn(); return; }
    window.requestAnimationFrame(() => this.whenConnected(fn, t - 1));
  }

  render() {
    this.readOnly = this.isReadingView();
    this.el.empty();
    this.nodeEls.clear();

    const wrap = this.el.createDiv({ cls: 'aster-widget aster-flow-widget' + (this.readOnly ? ' is-readonly' : '') });
    if (!this.readOnly) {
      ['pointerdown', 'pointermove', 'mousedown', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(t =>
      wrap.addEventListener(t, (e) => e.stopPropagation(), t.startsWith('touch') ? { passive: true } : false)
    );
    }
    const card = wrap.createDiv({ cls: 'aster-flow-card' });

    const head = card.createDiv({ cls: 'aster-flow-header' });
    const left = head.createDiv({ cls: 'aster-flow-header-left' });
    left.createSpan({ cls: 'aster-widget-icon' }).innerHTML = FLOW_SVG;
    const titleEl = left.createSpan({ cls: 'aster-widget-title', text: this.data.title || 'Flowchart' });
    if (!this.readOnly) {
      titleEl.setAttribute('contenteditable', 'true');
      titleEl.setAttribute('spellcheck', 'false');
      titleEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); titleEl.blur(); }
      });
      titleEl.addEventListener('blur', () => {
        const next = titleEl.innerText.replace(/\r?\n/g, ' ').trim() || 'Flowchart';
        if (next !== this.data.title) { this.checkpoint(); this.data.title = next; this.save(false); }
      });
    }

    if (!this.readOnly) {
      this.buildTools(head);
      this.inspectorEl = card.createDiv({ cls: 'aster-flow-inspector is-hidden' });
      this.renderInspector();
    }

    const stage = this.stage = card.createDiv({ cls: 'aster-flow-stage' });
    const canvas = this.canvas = stage.createDiv({ cls: 'aster-flow-canvas' });
    canvas.style.visibility = 'hidden';

    const svg = this.svg = svgEl('svg', { class: 'aster-flow-edges' }, canvas);
    const defs = svgEl('defs', null, svg);
    this.markerId = `afa-${this.uid}`;
    this.markerSelId = `afs-${this.uid}`;
    for (const [id, cls] of [[this.markerId, 'aster-flow-arrow'], [this.markerSelId, 'aster-flow-arrow is-selected']]) {
      const m = svgEl('marker', { id, viewBox: '0 0 10 10', refX: '8.5', refY: '5', markerWidth: '6.5', markerHeight: '6.5', orient: 'auto-start-reverse' }, defs);
      svgEl('path', { d: 'M0 0L10 5L0 10z', class: cls }, m);
    }
    this.guideG = svgEl('g', { class: 'aster-flow-guides' }, svg);
    this.layer = canvas.createDiv({ cls: 'aster-flow-layer' });

    if (!this.readOnly) {
      stage.tabIndex = 0;
      stage.addEventListener('keydown', (e) => {
        const t = e.target;
        if (t && (t.isContentEditable || t.tagName === 'INPUT')) return;
        const mod = e.ctrlKey || e.metaKey;
        if (mod && (e.key === 'z' || e.key === 'Z')) {
          e.preventDefault(); e.stopPropagation();
          if (e.shiftKey) this.redo(); else this.undo();
          return;
        }
        if (mod && (e.key === 'y' || e.key === 'Y')) {
          e.preventDefault(); e.stopPropagation(); this.redo(); return;
        }
        if (mod && (e.key === 'a' || e.key === 'A')) {
          e.preventDefault(); e.stopPropagation();
          this.selEdge = null;
          this.selNodes = new Set(this.data.nodes.map(n => n.id));
          this.applySelection();
          return;
        }
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault(); e.stopPropagation(); this.deleteSelected();
        } else if (e.key === 'Escape') {
          e.stopPropagation(); this.clearSelection();
        }
      });
      stage.addEventListener('pointerdown', (e) => {
        if (e.target === stage || e.target === canvas || e.target === this.layer || e.target === svg) {
          stage.focus({ preventScroll: true });
          this.startMarquee(e);
        }
      });
    }

    for (const n of this.data.nodes) this.createNodeEl(n);
    this.whenConnected(() => this.afterRender());
  }

  buildTools(header) {
    const tools = header.createDiv({ cls: 'aster-flow-tools-compact' });
    const mkIcon = (icon, fb, title, fn, active, cls) => {
      const b = tools.createEl('button', { cls: 'aster-flow-icon-btn' + (active ? ' is-active' : '') + (cls ? ' ' + cls : '') });
      b.type = 'button';
      b.title = title;
      b.setAttribute('aria-label', title);
      iconInto(b.createSpan({ cls: 'aster-icon-slot' }), icon, fb);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(b); });
      return b;
    };

    mkIcon('square', '▭', 'Add Step', () => this.addNode('process'));
    mkIcon('diamond', '◇', 'Add Decision', () => this.addNode('decision'));
    mkIcon('circle', '◯', 'Add Start / End', () => this.addNode('terminal'));
    mkIcon('parallelogram', '▱', 'Add Input / Output', () => this.addNode('data'));
    mkIcon('sticky-note', '✎', 'Add Note', () => this.addNode('note'));
    tools.createSpan({ cls: 'aster-flow-sep' });
    mkIcon('undo-2', '↶', 'Undo (Ctrl+Z)', () => this.undo());
    mkIcon('redo-2', '↷', 'Redo (Ctrl+Shift+Z)', () => this.redo());
    tools.createSpan({ cls: 'aster-flow-sep' });
    mkIcon('layout-grid', '⊞', 'Auto-layout neatly', () => this.autoLayout());
    mkIcon(this.data.dir === 'LR' ? 'arrow-right' : 'arrow-down', this.data.dir === 'LR' ? '→' : '↓',
      this.data.dir === 'LR' ? 'Direction: Left → Right (click to switch)' : 'Direction: Top ↓ Bottom (click to switch)', () => {
        this.checkpoint();
        this.data.dir = this.data.dir === 'LR' ? 'TB' : 'LR';
        this.autoLayout();
      });
    mkIcon(this.data.route === 'elbow' ? 'corner-down-right' : 'spline', this.data.route === 'elbow' ? '┐' : '∿',
      this.data.route === 'elbow' ? 'Arrows: Elbow 90° (click for Curved)' : 'Arrows: Curved (click for Elbow 90°)', () => {
        this.checkpoint();
        this.data.route = this.data.route === 'elbow' ? 'curved' : 'elbow';
        this.save(true);
      }, this.data.route === 'elbow');
    mkIcon('minimize-2', '⇕',
      this.data.spacing === 'normal' ? 'Spacing: Normal (click for Compact)' : 'Spacing: Compact (click for Normal)', () => {
        this.checkpoint();
        this.data.spacing = this.data.spacing === 'normal' ? 'compact' : 'normal';
        this.autoLayout();
      }, this.data.spacing !== 'normal');
    mkIcon('magnet', '🧲', this.snap ? 'Snap-to-grid: ON (hold Alt to bypass)' : 'Snap-to-grid: OFF', (b) => {
      this.snap = !this.snap;
      b.classList.toggle('is-active', this.snap);
      this.persistState();
    }, this.snap);
    tools.createSpan({ cls: 'aster-flow-sep' });
    mkIcon('copy', '📋', 'Copy as Mermaid code', () => {
      navigator.clipboard.writeText('```mermaid\n' + flowToMermaid(this.data) + '\n```').then(
        () => new Notice('Mermaid code copied.'),
        () => new Notice('Could not access clipboard.')
      );
    });
    mkIcon('trash-2', '×', 'Delete flowchart', () => this.deleteBlock(), false, 'is-danger');
  }

  renderInspector() {
    if (!this.inspectorEl) return;
    const bar = this.inspectorEl;
    bar.empty();

    if (this.selNodes.size > 0) {
      bar.classList.remove('is-hidden');
      const selected = this.data.nodes.filter(n => this.selNodes.has(n.id));
      const first = selected[0];
      bar.createSpan({
        cls: 'aster-flow-insp-lbl',
        text: selected.length > 1 ? `${selected.length} nodes` : 'Node'
      });

      const shapeWrap = bar.createDiv({ cls: 'aster-flow-insp-group' });
      for (const [k, lbl] of Object.entries(FLOW_SHAPES)) {
        const b = shapeWrap.createEl('button', {
          cls: 'aster-flow-btn' + (selected.every(n => n.shape === k) ? ' is-active' : ''),
          text: lbl
        });
        b.type = 'button';
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
        b.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          this.checkpoint();
          selected.forEach(n => { n.shape = k; });
          this.save(true);
        });
      }

      bar.createSpan({ cls: 'aster-flow-sep' });
      const colWrap = bar.createDiv({ cls: 'aster-flow-insp-group' });
      for (const c of FLOW_COLORS) {
        const sw = colWrap.createEl('button', {
          cls: 'aster-board-swatch' + (first && (first.color || 'auto') === c.id ? ' is-active' : '')
        });
        sw.type = 'button';
        sw.title = `Color: ${c.label}`;
        sw.style.background = c.hex;
        sw.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
        sw.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          this.checkpoint();
          selected.forEach(n => { n.color = c.id; });
          this.save(true);
        });
      }

      bar.createSpan({ cls: 'aster-flow-sep' });
      const del = bar.createEl('button', { cls: 'aster-flow-btn is-danger', text: 'Delete' });
      del.type = 'button';
      del.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      del.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.deleteSelected(); });
      return;
    }

    if (this.selEdge != null && this.data.edges[this.selEdge]) {
      bar.classList.remove('is-hidden');
      const e = this.data.edges[this.selEdge];
      const idx = this.selEdge;
      bar.createSpan({ cls: 'aster-flow-insp-lbl', text: 'Arrow' });

      const g1 = bar.createDiv({ cls: 'aster-flow-insp-group' });
      const solidBtn = g1.createEl('button', { cls: 'aster-flow-btn' + (!e.dashed ? ' is-active' : ''), text: 'Solid' });
      const dashBtn  = g1.createEl('button', { cls: 'aster-flow-btn' + (e.dashed ? ' is-active' : ''), text: 'Dashed' });
      [solidBtn, dashBtn].forEach(b => { b.type = 'button'; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); }); });
      solidBtn.addEventListener('click', () => { this.checkpoint(); e.dashed = false; this.save(true); });
      dashBtn.addEventListener('click',  () => { this.checkpoint(); e.dashed = true;  this.save(true); });

      bar.createSpan({ cls: 'aster-flow-sep' });
      const g2 = bar.createDiv({ cls: 'aster-flow-insp-group' });
      const oneBtn  = g2.createEl('button', { cls: 'aster-flow-btn' + (!e.both ? ' is-active' : ''), text: 'One-way →' });
      const bothBtn = g2.createEl('button', { cls: 'aster-flow-btn' + (e.both ? ' is-active' : ''), text: 'Two-way ↔' });
      [oneBtn, bothBtn].forEach(b => { b.type = 'button'; b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); }); });
      oneBtn.addEventListener('click',  () => { this.checkpoint(); e.both = false; this.save(true); });
      bothBtn.addEventListener('click', () => { this.checkpoint(); e.both = true;  this.save(true); });

      bar.createSpan({ cls: 'aster-flow-sep' });
      const lblBtn = bar.createEl('button', { cls: 'aster-flow-btn', text: e.label ? 'Edit label' : '+ Label' });
      lblBtn.type = 'button';
      lblBtn.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); });
      lblBtn.addEventListener('click', () => this.editEdgeLabel(idx));

      const del = bar.createEl('button', { cls: 'aster-flow-btn is-danger', text: 'Delete' });
      del.type = 'button';
      del.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); });
      del.addEventListener('click', () => this.deleteSelected());
      return;
    }

    bar.classList.add('is-hidden');
  }

  createNodeEl(n) {
    const colCls = n.color && n.color !== 'auto' ? ` color-${n.color}` : '';
    const el = this.layer.createDiv({ cls: `aster-flow-node shape-${n.shape}${colCls}` });
    el.dataset.id = n.id;
    el.style.left = `${n.x || 0}px`;
    el.style.top = `${n.y || 0}px`;
    const bg = el.createDiv({ cls: 'aster-flow-bg' });
    bg.createDiv({ cls: 'aster-flow-bg-in' });
    el.createDiv({ cls: 'aster-flow-label', text: n.label });
    this.nodeEls.set(n.id, el);
    if (this.readOnly) return el;

    const handle = el.createDiv({ cls: 'aster-flow-handle', attr: { title: 'Drag to connect (or drop on empty space for a new step)' } });
    handle.addEventListener('pointerdown', (e) => this.startLink(e, n));
    let lastTap = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.aster-flow-handle')) return;
      if (el.classList.contains('is-editing')) return;
      const now = Date.now();
      if (now - lastTap < 350 && !e.shiftKey) { lastTap = 0; e.preventDefault(); e.stopPropagation(); this.startNodeEdit(n.id); return; }
      lastTap = now;
      this.startNodeDrag(e, n, el);
    });
    el.addEventListener('dblclick', (e) => { e.preventDefault(); e.stopPropagation(); this.startNodeEdit(n.id); });
    return el;
  }

  clearSelection() {
    this.selNodes.clear();
    this.selEdge = null;
    this.persistState();
    this.applySelection();
  }

  selectEdge(i) {
    this.selNodes.clear();
    this.selEdge = i;
    this.persistState();
    this.applySelection();
  }

  applySelection() {
    this.nodeEls.forEach((el, id) => {
      el.classList.toggle('is-selected', this.selNodes.has(id));
    });
    this.renderInspector();
    this.redraw();
  }

  clearGuides() {
    if (this.guideG) this.guideG.replaceChildren();
  }

  drawGuides(guides) {
    if (!this.guideG) return;
    this.guideG.replaceChildren();
    const cw = this.canvas.offsetWidth || 400;
    const ch = this.canvas.offsetHeight || 200;
    for (const g of guides) {
      if (g.axis === 'x') {
        svgEl('line', { x1: g.pos, y1: 0, x2: g.pos, y2: ch, class: 'aster-flow-guide' }, this.guideG);
      } else {
        svgEl('line', { x1: 0, y1: g.pos, x2: cw, y2: g.pos, class: 'aster-flow-guide' }, this.guideG);
      }
    }
  }

  startMarquee(e) {
    if (e.button !== 0) return;
    const r = this.canvas.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    let box = null;
    let moved = false;

    const mv = (ev) => {
      const cx = ev.clientX - r.left, cy = ev.clientY - r.top;
      if (!moved && Math.hypot(cx - sx, cy - sy) < 5) return;
      if (!moved) {
        moved = true;
        box = this.layer.createDiv({ cls: 'aster-marquee' });
      }
      const x1 = Math.min(sx, cx), y1 = Math.min(sy, cy);
      const w = Math.abs(cx - sx), h = Math.abs(cy - sy);
      box.style.left = `${x1}px`;
      box.style.top = `${y1}px`;
      box.style.width = `${w}px`;
      box.style.height = `${h}px`;
    };

    const up = (ev) => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (box) box.remove();
      if (!moved) {
        if (!ev.shiftKey) this.clearSelection();
        return;
      }
      const cx = ev.clientX - r.left, cy = ev.clientY - r.top;
      const x1 = Math.min(sx, cx), y1 = Math.min(sy, cy);
      const x2 = Math.max(sx, cx), y2 = Math.max(sy, cy);
      if (!ev.shiftKey) this.selNodes.clear();
      this.selEdge = null;
      this.rects.forEach((nr, id) => {
        if (nr.x < x2 && nr.x + nr.w > x1 && nr.y < y2 && nr.y + nr.h > y1) {
          this.selNodes.add(id);
        }
      });
      this.persistState();
      this.applySelection();
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  startNodeDrag(e, n, el) {
    e.preventDefault();
    e.stopPropagation();
    if (this.stage) this.stage.focus({ preventScroll: true });
    this.selEdge = null;

    if (e.shiftKey) {
      if (this.selNodes.has(n.id)) this.selNodes.delete(n.id);
      else this.selNodes.add(n.id);
      this.persistState();
      this.applySelection();
      return;
    }

    if (!this.selNodes.has(n.id)) {
      this.selNodes.clear();
      this.selNodes.add(n.id);
      this.persistState();
      this.applySelection();
    }

    const dragNodes = this.data.nodes.filter(x => this.selNodes.has(x.id));
    const origins = new Map(dragNodes.map(x => [x.id, { x: x.x || 0, y: x.y || 0 }]));
    const primaryRect = this.rects.get(n.id) || { w: 96, h: 36 };
    const others = this.data.nodes
      .filter(x => !this.selNodes.has(x.id))
      .map(x => this.rects.get(x.id))
      .filter(Boolean);

    const sx = e.clientX, sy = e.clientY;
    let moved = false;

    const mv = (ev) => {
      let dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) { moved = true; this.checkpoint(); }

      const orig = origins.get(n.id);
      let nx = Math.max(0, orig.x + dx);
      let ny = Math.max(0, orig.y + dy);
      const guides = [];

      if (this.snap && !ev.altKey) {
        const GRID = 12;
        nx = Math.round(nx / GRID) * GRID;
        ny = Math.round(ny / GRID) * GRID;

        // Smart alignment guides against unselected nodes (edges + centers within 6px)
        const tol = 6;
        let snappedX = false, snappedY = false;
        const pCx = nx + primaryRect.w / 2, pR = nx + primaryRect.w;
        const pCy = ny + primaryRect.h / 2, pB = ny + primaryRect.h;

        for (const o of others) {
          if (!snappedX) {
            const oCx = o.x + o.w / 2, oR = o.x + o.w;
            if (Math.abs(pCx - oCx) <= tol) { nx = Math.round(oCx - primaryRect.w / 2); guides.push({ axis: 'x', pos: oCx }); snappedX = true; }
            else if (Math.abs(nx - o.x) <= tol) { nx = o.x; guides.push({ axis: 'x', pos: o.x }); snappedX = true; }
            else if (Math.abs(pR - oR) <= tol) { nx = Math.round(oR - primaryRect.w); guides.push({ axis: 'x', pos: oR }); snappedX = true; }
          }
          if (!snappedY) {
            const oCy = o.y + o.h / 2, oB = o.y + o.h;
            if (Math.abs(pCy - oCy) <= tol) { ny = Math.round(oCy - primaryRect.h / 2); guides.push({ axis: 'y', pos: oCy }); snappedY = true; }
            else if (Math.abs(ny - o.y) <= tol) { ny = o.y; guides.push({ axis: 'y', pos: o.y }); snappedY = true; }
            else if (Math.abs(pB - oB) <= tol) { ny = Math.round(oB - primaryRect.h); guides.push({ axis: 'y', pos: oB }); snappedY = true; }
          }
        }
      }

      const appliedDx = nx - orig.x;
      const appliedDy = ny - orig.y;
      for (const dn of dragNodes) {
        const o0 = origins.get(dn.id);
        dn.x = Math.max(0, Math.round(o0.x + appliedDx));
        dn.y = Math.max(0, Math.round(o0.y + appliedDy));
        const nel = this.nodeEls.get(dn.id);
        if (nel) { nel.style.left = `${dn.x}px`; nel.style.top = `${dn.y}px`; }
      }
      this.drawGuides(guides);
      this.redraw();
    };

    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this.clearGuides();
      if (moved) this.save(false);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  startLink(e, node) {
    e.preventDefault();
    e.stopPropagation();
    const ghost = svgEl('path', { class: 'aster-flow-ghost' }, this.svg);
    const a = this.rects.get(node.id);
    if (!a) { ghost.remove(); return; }
    const sx = a.x + a.w / 2, sy = a.y + a.h / 2;
    const rel = (ev) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top };
    };
    const mv = (ev) => {
      const p = rel(ev);
      ghost.setAttribute('d', `M${sx} ${sy} L${p.x} ${p.y}`);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      ghost.remove();
      const p = rel(ev);
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      const tn = hit && hit.closest ? hit.closest('.aster-flow-node') : null;
      if (tn && tn.closest('.aster-flow-canvas') === this.canvas) {
        const toId = tn.dataset.id;
        if (toId && toId !== node.id && !this.data.edges.some(x => x.from === node.id && x.to === toId)) {
          this.checkpoint();
          this.data.edges.push({ from: node.id, to: toId, label: '', dashed: false, both: false });
          this.selNodes.clear();
          this.selEdge = this.data.edges.length - 1;
          this.save(true);
        }
      } else if (!tn && p.x > 0 && p.y > 0 && Math.hypot(p.x - sx, p.y - sy) > 22) {
        this.checkpoint();
        const id = this.nextId();
        const gx = this.snap ? Math.round(Math.max(0, p.x - 48) / 12) * 12 : Math.max(0, Math.round(p.x - 48));
        const gy = this.snap ? Math.round(Math.max(0, p.y - 18) / 12) * 12 : Math.max(0, Math.round(p.y - 18));
        this.data.nodes.push({ id, shape: 'process', label: 'New step', x: gx, y: gy, color: 'auto' });
        this.data.edges.push({ from: node.id, to: id, label: '', dashed: false, both: false });
        this.selNodes = new Set([id]);
        this.selEdge = null;
        this.pendingEdit = id;
        this.save(false);
        this.render();
      }
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  startNodeEdit(id) {
    const n = this.data.nodes.find(x => x.id === id);
    const el = this.nodeEls.get(id);
    if (!n || !el || el.classList.contains('is-editing')) return;
    const lbl = el.querySelector('.aster-flow-label');
    el.classList.add('is-editing');
    lbl.setAttribute('contenteditable', 'true');
    lbl.setAttribute('spellcheck', 'false');
    lbl.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(lbl);
      const s = window.getSelection();
      if (s) { s.removeAllRanges(); s.addRange(range); }
    } catch (_) {}
    let done = false;
    const commit = (cancel) => {
      if (done) return;
      done = true;
      lbl.removeEventListener('keydown', onKey);
      lbl.removeEventListener('blur', onBlur);
      lbl.removeAttribute('contenteditable');
      el.classList.remove('is-editing');
      const val = lbl.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '').trim();
      if (!cancel && val && val !== n.label) {
        this.checkpoint();
        n.label = val;
        lbl.textContent = val;
        this.save(false);
      } else {
        lbl.textContent = n.label;
      }
      this.redraw();
    };
    const onBlur = () => commit(false);
    const onKey = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); commit(false); }
      else if (e.key === 'Escape') { e.preventDefault(); commit(true); }
    };
    lbl.addEventListener('keydown', onKey);
    lbl.addEventListener('blur', onBlur);
  }

  edgeGeom(i) {
    const e = this.data.edges[i];
    if (!e || e.from === e.to) return null;
    const a = this.rects.get(e.from), b = this.rects.get(e.to);
    if (!a || !b) return null;
    const ca = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    const cb = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const dx = cb.x - ca.x, dy = cb.y - ca.y;
    const vertical = Math.abs(dy) * (a.w + b.w) >= Math.abs(dx) * (a.h + b.h);
    let p1, p2, d, mid;

    if (vertical) {
      const s = dy >= 0 ? 1 : -1;
      p1 = { x: ca.x, y: ca.y + s * a.h / 2 };
      p2 = { x: cb.x, y: cb.y - s * b.h / 2 };
      if (this.data.route === 'elbow') {
        const my = (p1.y + p2.y) / 2;
        d = `M${p1.x} ${p1.y} L${p1.x} ${my} L${p2.x} ${my} L${p2.x} ${p2.y}`;
        mid = { x: (p1.x + p2.x) / 2, y: my };
      } else {
        const k = Math.max(14, Math.abs(p2.y - p1.y) * 0.42);
        const c1 = { x: p1.x, y: p1.y + s * k };
        const c2 = { x: p2.x, y: p2.y - s * k };
        d = `M${p1.x} ${p1.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
        mid = { x: (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, y: (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8 };
      }
    } else {
      const s = dx >= 0 ? 1 : -1;
      p1 = { x: ca.x + s * a.w / 2, y: ca.y };
      p2 = { x: cb.x - s * b.w / 2, y: cb.y };
      if (this.data.route === 'elbow') {
        const mx = (p1.x + p2.x) / 2;
        d = `M${p1.x} ${p1.y} L${mx} ${p1.y} L${mx} ${p2.y} L${p2.x} ${p2.y}`;
        mid = { x: mx, y: (p1.y + p2.y) / 2 };
      } else {
        const k = Math.max(14, Math.abs(p2.x - p1.x) * 0.42);
        const c1 = { x: p1.x + s * k, y: p1.y };
        const c2 = { x: p2.x - s * k, y: p2.y };
        d = `M${p1.x} ${p1.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
        mid = { x: (p1.x + 3 * c1.x + 3 * c2.x + p2.x) / 8, y: (p1.y + 3 * c1.y + 3 * c2.y + p2.y) / 8 };
      }
    }
    return { p1, p2, d, mid };
  }

  redraw() {
    if (!this.canvas) return;
    const rects = new Map();
    let maxX = 0, maxY = 0;
    for (const n of this.data.nodes) {
      const el = this.nodeEls.get(n.id);
      if (!el) continue;
      const w = el.offsetWidth || 96, h = el.offsetHeight || 36;
      const x = n.x || 0, y = n.y || 0;
      rects.set(n.id, { x, y, w, h });
      maxX = Math.max(maxX, x + w);
      maxY = Math.max(maxY, y + h);
    }
    this.rects = rects;
    const pad = this.data.spacing === 'normal' ? 40 : 26;
    const cw = Math.max(maxX + pad, 280), ch = Math.max(maxY + pad, 120);
    this.canvas.style.width = `${cw}px`;
    this.canvas.style.height = `${ch}px`;
    this.svg.setAttribute('width', cw);
    this.svg.setAttribute('height', ch);
    this.stage.style.height = `${Math.min(Math.max(ch, 130), 540)}px`;

    this.svg.querySelectorAll('.aster-flow-edge').forEach(x => x.remove());
    this.layer.querySelectorAll('.aster-flow-edge-label').forEach(x => x.remove());

    this.data.edges.forEach((e, i) => {
      const g = this.edgeGeom(i);
      if (!g) return;
      const isSel = this.selEdge === i;
      const grp = svgEl('g', { class: 'aster-flow-edge' + (isSel ? ' is-selected' : '') }, this.svg);
      if (!this.readOnly) {
        const hit = svgEl('path', { d: g.d, class: 'aster-flow-edge-hit' }, grp);
        hit.addEventListener('pointerdown', (ev) => {
          ev.preventDefault(); ev.stopPropagation();
          this.stage.focus({ preventScroll: true });
          this.selectEdge(i);
        });
        hit.addEventListener('dblclick', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.editEdgeLabel(i); });
      }
      const lineAttrs = {
        d: g.d,
        class: 'aster-flow-edge-line' + (e.dashed ? ' is-dashed' : ''),
        'marker-end': `url(#${isSel ? this.markerSelId : this.markerId})`
      };
      if (e.both) lineAttrs['marker-start'] = `url(#${isSel ? this.markerSelId : this.markerId})`;
      svgEl('path', lineAttrs, grp);

      if (e.label) {
        const lab = this.layer.createDiv({ cls: 'aster-flow-edge-label' + (isSel ? ' is-selected' : ''), text: e.label });
        lab.style.left = `${g.mid.x}px`;
        lab.style.top = `${g.mid.y}px`;
        if (!this.readOnly) {
          lab.addEventListener('pointerdown', (ev) => {
            ev.preventDefault(); ev.stopPropagation();
            this.selectEdge(i);
          });
          lab.addEventListener('dblclick', (ev) => { ev.preventDefault(); ev.stopPropagation(); this.editEdgeLabel(i); });
        }
      }
    });
  }

  editEdgeLabel(i) {
    const e = this.data.edges[i];
    const g = this.edgeGeom(i);
    if (!e || !g) return;
    this.layer.querySelectorAll('.aster-flow-edge-input').forEach(x => x.remove());
    const inp = this.layer.createEl('input', { cls: 'aster-flow-edge-input' });
    inp.type = 'text';
    inp.value = e.label || '';
    inp.placeholder = 'label';
    inp.style.left = `${g.mid.x}px`;
    inp.style.top = `${g.mid.y}px`;
    inp.focus();
    inp.select();
    let done = false;
    const commit = (cancel) => {
      if (done) return;
      done = true;
      const v = inp.value.trim();
      inp.remove();
      if (!cancel && v !== (e.label || '')) { this.checkpoint(); e.label = v; this.save(false); }
      this.renderInspector();
      this.redraw();
    };
    inp.addEventListener('keydown', (ev) => {
      ev.stopPropagation();
      if (ev.key === 'Enter') { ev.preventDefault(); commit(false); }
      else if (ev.key === 'Escape') { ev.preventDefault(); commit(true); }
    });
    inp.addEventListener('blur', () => commit(false));
  }

  afterRender() {
    if (this.destroyed) return;
    this.redraw();
    const missing = this.data.nodes.filter(n => n.x == null || n.y == null);
    if (missing.length) {
      if (missing.length === this.data.nodes.length) {
        this.runLayout();
      } else {
        let bottom = 0;
        this.data.nodes.forEach(n => {
          const r = this.rects.get(n.id);
          if (n.x != null && r) bottom = Math.max(bottom, (n.y || 0) + r.h);
        });
        let x = 20;
        const gap = this.data.spacing === 'normal' ? 48 : 30;
        missing.forEach(n => {
          n.x = x; n.y = bottom + gap;
          const r = this.rects.get(n.id);
          x += (r ? r.w : 96) + 24;
        });
      }
      this.applyPositions();
      this.redraw();
      if (!this.readOnly) this.save(false);
    }
    this.canvas.style.visibility = 'visible';
    this.applySelection();
    if (this.pendingEdit && !this.readOnly) {
      const id = this.pendingEdit;
      this.pendingEdit = null;
      this.persistState();
      if (this.nodeEls.has(id)) this.startNodeEdit(id);
    }
  }

  runLayout() {
    const sizes = new Map();
    this.data.nodes.forEach(n => {
      const r = this.rects.get(n.id);
      sizes.set(n.id, r ? { w: r.w, h: r.h } : { w: 96, h: 36 });
    });
    const out = flowAutoLayout(this.data, sizes);
    this.data.nodes.forEach(n => {
      const p = out.get(n.id);
      if (p) { n.x = p.x; n.y = p.y; }
    });
  }

  applyPositions() {
    this.data.nodes.forEach(n => {
      const el = this.nodeEls.get(n.id);
      if (el) { el.style.left = `${n.x || 0}px`; el.style.top = `${n.y || 0}px`; }
    });
  }

  autoLayout() {
    this.checkpoint();
    this.runLayout();
    this.save(true);
  }

  addNode(shape) {
    this.checkpoint();
    const id = this.nextId();
    const label = shape === 'decision' ? 'Decision?' : shape === 'terminal' ? 'End' : shape === 'data' ? 'I/O' : shape === 'note' ? 'Note' : 'New step';
    const node = { id, shape, label, x: null, y: null, color: 'auto' };
    const firstSelId = this.selNodes.size === 1 ? Array.from(this.selNodes)[0] : null;
    const from = firstSelId ? this.data.nodes.find(n => n.id === firstSelId) : null;
    const fr = from ? this.rects.get(from.id) : null;
    const gap = this.data.spacing === 'normal' ? 56 : 32;
    if (from && fr) {
      const TB = this.data.dir !== 'LR';
      node.x = Math.round(TB ? from.x : from.x + fr.w + gap);
      node.y = Math.round(TB ? from.y + fr.h + gap : from.y);
      let guard = 0;
      while (guard++ < 20 && this.data.nodes.some(o => o.x != null && Math.abs(o.x - node.x) < 18 && Math.abs(o.y - node.y) < 18)) {
        if (TB) node.x += 120; else node.y += 60;
      }
      if (shape !== 'note') this.data.edges.push({ from: from.id, to: id, label: '', dashed: false, both: false });
    }
    this.data.nodes.push(node);
    this.selNodes = new Set([id]);
    this.selEdge = null;
    this.pendingEdit = id;
    this.save(false);
    this.render();
  }

  deleteSelected() {
    if (this.selNodes.size === 0 && this.selEdge == null) return;
    this.checkpoint();
    if (this.selNodes.size > 0) {
      const delSet = this.selNodes;
      this.data.nodes = this.data.nodes.filter(n => !delSet.has(n.id));
      this.data.edges = this.data.edges.filter(e => !delSet.has(e.from) && !delSet.has(e.to));
      this.selNodes.clear();
    } else if (this.selEdge != null) {
      this.data.edges.splice(this.selEdge, 1);
      this.selEdge = null;
    }
    if (this.data.nodes.length === 0) {
      this.data.nodes.push({ id: 'n1', shape: 'process', label: 'Step', x: null, y: null, color: 'auto' });
    }
    this.save(true);
  }

  destroy() {
    this.destroyed = true;
  }
}

// ===========================================================================
// Whiteboard: format, geometry helpers
// ===========================================================================

const BOARD_TOOLS = [
  { id: 'select',  icon: 'mouse-pointer-2', fb: '↖', label: 'Select / move (V)' },
  { id: 'hand',    icon: 'hand',            fb: '✋', label: 'Pan (H or hold Space)' },
  { id: 'pen',     icon: 'pen-line',        fb: '✎', label: 'Pen (P)' },
  { id: 'hl',      icon: 'highlighter',     fb: 'H', label: 'Highlighter' },
  { id: 'eraser',  icon: 'eraser',          fb: 'E', label: 'Eraser (E)' },
  { id: 'text',    icon: 'type',            fb: 'T', label: 'Text block: Markdown, LaTeX $x^2$, chemistry $\\ce{H2O}$ (T)' },
  { id: 'rect',    icon: 'square',          fb: '▭', label: 'Rectangle' },
  { id: 'ellipse', icon: 'circle',          fb: '○', label: 'Ellipse' },
  { id: 'arrow',   icon: 'move-up-right',   fb: '→', label: 'Arrow' },
  { id: 'line',    icon: 'minus',           fb: '—', label: 'Line' }
];

const BOARD_SWATCHES = [
  { id: 'auto',    label: 'Ink / Gray', hl: '#9b9691' },
  { id: '#85837d', label: 'Gray',       hl: '#a3a09a' },
  { id: '#b56178', label: 'Rose',       hl: '#d47490' },
  { id: '#d44c47', label: 'Red',        hl: '#e55c57' },
  { id: '#e07b39', label: 'Orange',     hl: '#f28c42' },
  { id: '#e5a812', label: 'Yellow',     hl: '#e5a812' },
  { id: '#448361', label: 'Sage',       hl: '#5aa67c' },
  { id: '#5d87a4', label: 'Cobalt',     hl: '#6ca0c4' },
  { id: '#2f4b7c', label: 'Navy Blue',  hl: '#4a6fa5' },
  { id: '#8a74b8', label: 'Plum',       hl: '#a088d1' }
];

const BOARD_SWATCH_MAP = new Map(BOARD_SWATCHES.map(s => [s.id, s]));

const BOARD_SIZES = [2, 4, 8];

const BOARD_BGS = [
  { id: 'dot',   label: 'Dot grid' },
  { id: 'grid',  label: 'Graph paper' },
  { id: 'lined', label: 'Ruled lines' },
  { id: 'blank', label: 'Blank paper' }
];

const BOARD_STAMPS = [
  { id: 'axes',    label: 'X / Y Coordinate Axes',  icon: 'axis-3d',  w: 180, h: 150 },
  { id: 'benzene', label: 'Benzene Ring (aromatic)', icon: 'hexagon',  w: 92,  h: 100 },
  { id: 'hex',     label: 'Hexagon / Cyclohexane',  icon: 'hexagon',  w: 92,  h: 100 },
  { id: 'eq',      label: 'Equilibrium Arrow (⇌)',  icon: 'arrow-left-right', w: 120, h: 36 },
  { id: 'rxn',     label: 'Reaction Arrow (→)',     icon: 'arrow-right',      w: 130, h: 36 },
  { id: 'frame',   label: 'Dashed Formula Box',     icon: 'box-select',       w: 220, h: 110 }
];

function boardColor(c, kind) {
  if (kind === 'hl') {
    if (!c || c === 'auto') return '#9b9691';
    if (c === '#c79244') return '#e5a812';
    const sw = BOARD_SWATCH_MAP.get(c);
    return (sw && sw.hl) || c;
  }
  if (!c || c === 'auto') return 'var(--aster-ink, var(--text-normal))';
  return c;
}

function parseBoardText(text) {
  const out = { id: '', file: '', height: 420, bg: 'dot', view: { x: 40, y: 40, z: 1 }, items: [] };
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  let i = 0;
  for (; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (ln === '---') { i++; break; }
    if (ln.startsWith('{')) break;
    const kv = /^([a-zA-Z_-]+)\s*:\s*(.*)$/.exec(ln);
    if (!kv) continue;
    const k = kv[1].toLowerCase(), v = kv[2].trim();
    if (k === 'id') out.id = v;
    else if (k === 'file') out.file = v;
    else if (k === 'bg' && ['dot', 'grid', 'lined', 'blank'].includes(v.toLowerCase())) out.bg = v.toLowerCase();
    else if (k === 'height') {
      const n = parseInt(v, 10);
      if (n >= 160 && n <= 2400) out.height = n;
    } else if (k === 'view') {
      const p = v.split(',').map(Number);
      if (p.length === 3 && p.every(Number.isFinite) && p[2] > 0.05 && p[2] < 20) out.view = { x: p[0], y: p[1], z: p[2] };
    }
  }
  for (; i < lines.length; i++) {
    const ln = lines[i].trim();
    if (!ln.startsWith('{')) continue;
    try {
      const o = JSON.parse(ln);
      if (o && o.t) out.items.push(o);
    } catch (_) {}
  }
  return out;
}

function serializeBoardText(b) {
  const lines = [];
  if (b.id) lines.push(`id: ${b.id}`);
  lines.push(`height: ${Math.round(b.height || 420)}`);
  if (b.bg && b.bg !== 'dot') lines.push(`bg: ${b.bg}`);
  const v = b.view || { x: 40, y: 40, z: 1 };
  lines.push(`view: ${[v.x, v.y, v.z].map(n => Math.round(n * 100) / 100).join(',')}`);
  lines.push('---');
  const strip = (k, val) => (k.charAt(0) === '_' ? undefined : val);
  for (const it of b.items) lines.push(JSON.stringify(it, strip));
  return lines.join('\n');
}

function boardPts(it) {
  const a = [];
  for (let i = 0; i + 2 < it.p.length; i += 3) a.push([it.p[i], it.p[i + 1], it.p[i + 2]]);
  return a;
}

function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}h0.01`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += `Q${pts[i][0]} ${pts[i][1]} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const l = pts[pts.length - 1];
  return d + `L${l[0]} ${l[1]}`;
}

function stabilizeStrokePoints(pts, passes) {
  if (!pts || pts.length < 3 || !passes) return pts;
  let cur = pts;
  for (let pass = 0; pass < passes; pass++) {
    const next = [cur[0]];
    for (let i = 1; i < cur.length - 1; i++) {
      const a = cur[i - 1], b = cur[i], c = cur[i + 1];
      next.push([
        Math.round((a[0] * 0.25 + b[0] * 0.5 + c[0] * 0.25) * 10) / 10,
        Math.round((a[1] * 0.25 + b[1] * 0.5 + c[1] * 0.25) * 10) / 10,
        Math.round((a[2] * 0.25 + b[2] * 0.5 + c[2] * 0.25) * 100) / 100
      ]);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

function pressureVaries(pts) {
  let lo = 1, hi = 0;
  for (const p of pts) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
  return hi - lo > 0.12;
}

function outlinePath(pts, w) {
  const n = pts.length;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const r = w * (0.25 + 0.95 * (pts[i][2] || 0.5)) / 2;
    L.push([pts[i][0] + nx * r, pts[i][1] + ny * r]);
    R.push([pts[i][0] - nx * r, pts[i][1] - ny * r]);
  }
  const poly = L.concat(R.reverse());
  let d = `M${poly[0][0].toFixed(1)} ${poly[0][1].toFixed(1)}`;
  for (let i = 1; i < poly.length; i++) d += `L${poly[i][0].toFixed(1)} ${poly[i][1].toFixed(1)}`;
  return d + 'Z';
}

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// ===========================================================================
// Whiteboard core: freehand + positioned Markdown/LaTeX/chemistry text blocks
// ===========================================================================

class AstrolabeBoardCore {
  constructor(plugin, host, opts) {
    this.plugin = plugin;
    this.host = host;
    this.opts = opts;
    this.board = opts.board;
    this.readOnly = !!opts.readOnly;
    this.isTab = !!opts.isTab;
    this.ui = opts.state || {};
    this.tool = this.ui.tool || 'pen';
    this.color = this.ui.color || 'auto';
    this.size = this.ui.size || 4;
    this.penSmooth = typeof this.ui.penSmooth === 'number'
      ? this.ui.penSmooth
      : (plugin && plugin.data && typeof plugin.data.boardSmooth === 'number' ? plugin.data.boardSmooth : 1);
    this.undoStack = this.ui.undo || (this.ui.undo = []);
    this.redoStack = this.ui.redo || (this.ui.redo = []);
    this.items = this.board.items;
    this.uid = 1;
    this.items.forEach(it => { it._id = this.uid++; });
    this.selectedIds = new Set(Array.isArray(this.ui.selectedIds) ? this.ui.selectedIds : []);
    this.els = new Map();
    this.cur = null;
    this.touches = new Map();
    this.gesture = null;
    this.activeMenu = null;
    this.penSeen = false;
    this.spaceDown = false;
    this.saveTimer = null;
    this.dirty = false;
    this.fullscreen = false;
    this.destroyed = false;
    this.mdComp = new Component();
    this.mdComp.load();
    this.build();
    this.renderAll();
    this.applyView();
    this.setTool(this.tool, true);
    if (this.ui.fullscreen && !this.isTab && !this.readOnly) this.setFullscreen(true);
  }

  // ---- DOM ----------------------------------------------------------------

  build() {
    const root = this.root = this.host.createDiv({
      cls: 'aster-board' + (this.isTab ? ' is-tab' : '') + (this.readOnly ? ' is-readonly' : '')
    });
    root.tabIndex = 0;
    if (!this.isTab) root.style.height = `${this.board.height}px`;
    ['pointerdown', 'pointermove', 'mousedown', 'click', 'dblclick', 'contextmenu'].forEach(t => root.addEventListener(t, (e) => {
      if ((t === 'pointerdown' || t === 'mousedown') && this.activeMenu && !(e.target && e.target.closest && e.target.closest('.menu, .aster-board-btn'))) {
        this.closeBoardMenu();
      }
      e.stopPropagation();
    }));
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(t => root.addEventListener(t, (e) => {
      if (t === 'touchstart' && this.activeMenu && !(e.target && e.target.closest && e.target.closest('.menu, .aster-board-btn'))) {
        this.closeBoardMenu();
      }
      e.stopPropagation();
    }, { passive: true }));

    if (!this.readOnly) this.buildToolbar();

    const vp = this.vp = root.createDiv({ cls: `aster-board-viewport bg-${this.board.bg || 'dot'}` });
    this.bgHtmlLayer = vp.createDiv({ cls: 'aster-board-html is-under-ink' });
    this.svg = svgEl('svg', { class: 'aster-board-svg' }, vp);
    this.world = svgEl('g', null, this.svg);
    this.itemsG = svgEl('g', null, this.world);
    this.selG = svgEl('g', null, this.world);
    this.previewG = svgEl('g', null, this.world);
    this.htmlLayer = vp.createDiv({ cls: 'aster-board-html' });

    // Prevent iPad / Obsidian Mobile sidebar swipe-open & page scroll while drawing or panning
    const isInteractiveTouch = (t) => !!(t && t.closest && t.closest('input, textarea, select, button, [contenteditable="true"], .aster-board-text.is-editing'));
    const guardBoardTouch = (e) => {
      e.stopPropagation();
      if (!this.readOnly && !isInteractiveTouch(e.target) && e.cancelable) {
        e.preventDefault();
      }
    };
    vp.addEventListener('touchstart', guardBoardTouch, { passive: false });
    vp.addEventListener('touchmove', guardBoardTouch, { passive: false });
    vp.addEventListener('touchend', (e) => e.stopPropagation(), { passive: true });
    vp.addEventListener('touchcancel', (e) => e.stopPropagation(), { passive: true });

    if (!this.readOnly) {
      vp.addEventListener('pointerdown', (e) => this.onPointerDown(e));
      vp.addEventListener('pointermove', (e) => this.onPointerMove(e));
      vp.addEventListener('pointerup', (e) => this.onPointerUp(e));
      vp.addEventListener('pointercancel', (e) => this.onPointerUp(e));
      root.addEventListener('keydown', (e) => this.onKeyDown(e));
      root.addEventListener('keyup', (e) => { if (e.key === ' ') this.spaceDown = false; });
      root.addEventListener('paste', (e) => this.onPaste(e));
    }
    vp.addEventListener('wheel', (e) => this.onWheel(e), { passive: false });

    if (!this.isTab && !this.readOnly) {
      const rz = root.createDiv({ cls: 'aster-board-resize', attr: { title: 'Drag to resize height' } });
      rz.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const sy = e.clientY, sh = this.board.height;
        const mv = (ev) => {
          this.board.height = Math.max(200, Math.min(2400, Math.round(sh + ev.clientY - sy)));
          if (!this.fullscreen) this.root.style.height = `${this.board.height}px`;
        };
        const up = () => {
          window.removeEventListener('pointermove', mv);
          window.removeEventListener('pointerup', up);
          this.markDirty();
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      });
    }
  }

  buildToolbar() {
    const bar = this.bar = this.root.createDiv({ cls: 'aster-board-toolbar' });
    this.toolBtns = new Map();
    this.swatchBtns = new Map();
    this.sizeBtns = new Map();
    const group = () => bar.createDiv({ cls: 'aster-board-group' });
    const btn = (parent, icon, fb, title, fn) => {
      const b = parent.createEl('button', { cls: 'aster-board-btn' });
      b.type = 'button';
      b.title = title;
      b.setAttribute('aria-label', title);
      iconInto(b.createSpan({ cls: 'aster-icon-slot' }), icon, fb);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); fn(b); });
      return b;
    };

    let g = group();
    for (const t of BOARD_TOOLS) this.toolBtns.set(t.id, btn(g, t.icon, t.fb, t.label, () => this.setTool(t.id)));

    g = group();
    for (const s of BOARD_SWATCHES) {
      const b = g.createEl('button', { cls: 'aster-board-swatch' });
      b.type = 'button';
      b.title = s.label;
      b.style.background = s.id === 'auto' ? 'var(--aster-ink, var(--text-normal))' : s.id;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.setColor(s.id); });
      this.swatchBtns.set(s.id, b);
    }

    g = group();
    for (const sz of BOARD_SIZES) {
      const b = g.createEl('button', { cls: 'aster-board-size' });
      b.type = 'button';
      b.title = `Stroke ${sz}`;
      const dot = b.createSpan({ cls: 'aster-board-size-dot' });
      const d = sz <= 2 ? 5 : sz <= 4 ? 8 : 12;
      dot.style.width = dot.style.height = `${d}px`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
      b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.setSize(sz); });
      this.sizeBtns.set(sz, b);
    }
    this.smoothBtn = btn(g, 'spline', '〰', '', () => this.cycleSmooth());
    this.refreshSmoothBtn();

    g = group();
    btn(g, 'hexagon', '⬡', 'Math & Chemistry Stamps (Axes, Benzene, ⇌, →)', (b) => this.openStampsMenu(b));
    btn(g, 'layout-template', '⊞', 'Insert Callout, Formula, Case, Table, or DSM Card', (b) => this.openBlocksMenu(b));
    btn(g, 'grid-3x3', '▦', 'Paper background (Dot / Graph / Lined / Blank)', (b) => this.openBgMenu(b));

    g = group();
    btn(g, 'undo-2', '↶', 'Undo (Ctrl+Z)', () => this.undo());
    btn(g, 'redo-2', '↷', 'Redo (Ctrl+Shift+Z)', () => this.redo());
    btn(g, 'zoom-out', '−', 'Zoom out', () => this.zoomBy(1 / 1.25));
    btn(g, 'zoom-in', '+', 'Zoom in', () => this.zoomBy(1.25));
    btn(g, 'scan', '⌖', 'Fit all content', () => this.fit());

    g = group();
    if (!this.isTab) {
      this.fsBtn = btn(g, 'maximize-2', '⛶', 'Full screen (Esc to exit)', () => this.setFullscreen(!this.fullscreen));
    }
    btn(g, 'more-horizontal', '⋯', 'More', (b) => this.openMenu(b));
  }

  viewportCenterWorld() {
    const r = this.vp.getBoundingClientRect();
    const v = this.board.view;
    return {
      x: Math.round(((r.width || 500) / 2 - v.x) / v.z),
      y: Math.round(((r.height || 360) / 2 - v.y) / v.z)
    };
  }

  showBoardMenu(menu, anchor) {
    this.closeBoardMenu();
    this.activeMenu = menu;
    if (typeof menu.onHide === 'function') {
      menu.onHide(() => {
        if (this.activeMenu === menu) this.activeMenu = null;
      });
    }
    const r = anchor.getBoundingClientRect();
    menu.showAtPosition({ x: r.left, y: r.bottom + 4 });
  }

  closeBoardMenu() {
    if (!this.activeMenu) return false;
    const m = this.activeMenu;
    this.activeMenu = null;
    try { m.hide(); } catch (_) {}
    return true;
  }

  openBgMenu(anchor) {
    const m = new Menu();
    const cur = this.board.bg || 'dot';
    for (const bg of BOARD_BGS) {
      m.addItem(i => i.setTitle(bg.label).setChecked(cur === bg.id).onClick(() => {
        this.board.bg = bg.id;
        this.vp.className = `aster-board-viewport bg-${bg.id}`;
        this.applyView();
        this.markDirty();
      }));
    }
    this.showBoardMenu(m, anchor);
  }

  openStampsMenu(anchor) {
    const m = new Menu();
    for (const st of BOARD_STAMPS) {
      m.addItem(i => i.setTitle(st.label).setIcon(st.icon).onClick(() => this.insertStamp(st)));
    }
    this.showBoardMenu(m, anchor);
  }

  insertStamp(st) {
    const c = this.viewportCenterWorld();
    this.checkpoint();
    const it = {
      t: 'st',
      k: st.id,
      x: Math.round(c.x - st.w / 2),
      y: Math.round(c.y - st.h / 2),
      w: st.w,
      h: st.h,
      c: this.color,
      sw: Math.max(2, Math.min(4, this.size)),
      _id: this.uid++
    };
    this.items.push(it);
    this.renderItem(it);
    this.setTool('select', true);
    this.select(it._id);
    this.markDirty();
  }

  openBlocksMenu(anchor) {
    const m = new Menu();
    const addCard = (md, width) => {
      const c = this.viewportCenterWorld();
      const w = width || 340;
      this.checkpoint();
      const it = {
        t: 't',
        card: true,
        x: Math.round(c.x - w / 2),
        y: Math.round(c.y - 60),
        w,
        s: md,
        _id: this.uid++
      };
      this.items.push(it);
      this.renderItem(it);
      this.setTool('select', true);
      this.select(it._id);
      this.markDirty();
    };

    m.addItem(i => i.setTitle('Formula Callout').setIcon('sigma').onClick(() => {
      addCard('> [!formula] Formula\n> $$\\Delta G = \\Delta H - T\\Delta S$$', 320);
    }));
    m.addItem(i => i.setTitle('Important Callout').setIcon('alert-circle').onClick(() => {
      addCard('> [!important] Important\n> Key concept or takeaway.', 320);
    }));
    m.addItem(i => i.setTitle('Example Callout').setIcon('sparkles').onClick(() => {
      addCard('> [!example] Example\n> Worked example or calculation.', 320);
    }));
    m.addItem(i => i.setTitle('Note Callout').setIcon('pencil').onClick(() => {
      addCard('> [!note] Note\n> Add note text here.', 320);
    }));
    m.addSeparator();
    m.addItem(i => i.setTitle('Case Card').setIcon('briefcase').onClick(() => {
      addCard([
        '```astrolabe-case',
        'title: Clinical Case',
        'widths: 50, 50',
        '---',
        'Case scenario or problem statement.',
        '---',
        '| Key Points | Analysis |',
        '| --- | --- |',
        '| Point 1 | Notes |',
        '```'
      ].join('\n'), 400);
    }));
    m.addItem(i => i.setTitle('Table').setIcon('table').onClick(() => {
      addCard([
        '```astrolabe-table',
        'title: Comparison Table',
        'header: top',
        'stripe: true',
        'widths: 50, 50',
        '---',
        '| Column 1 | Column 2 |',
        '| --- | --- |',
        '| Value A | Value B |',
        '```'
      ].join('\n'), 380);
    }));
    m.addItem(i => i.setTitle('DSM-5 Criteria Card').setIcon('clipboard-list').onClick(() => {
      addCard([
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
        'B | Clinically significant distress or impairment.',
        'C | Rule-out: Not attributable to a substance or medical condition.',
        '```'
      ].join('\n'), 420);
    }));
    m.addItem(i => i.setTitle('Pull DSM Card from Vault…').setIcon('book-open').onClick(async () => {
      const cards = await this.plugin.scanVaultDsmCards();
      if (!cards.length) {
        new Notice('No saved DSM cards found in your vault yet.');
        return;
      }
      const sub = new Menu();
      cards.slice(0, 18).forEach(entry => {
        const lbl = entry.data.code ? `${entry.data.title} (${entry.data.code})` : entry.data.title;
        sub.addItem(si => si.setTitle(lbl).onClick(() => {
          const cloned = JSON.parse(JSON.stringify(entry.data));
          cloned.criteria.forEach(cr => (cr.symptoms || []).forEach(s => { s.checked = false; }));
          addCard('```astrolabe-dsm\n' + serializeDsmBlock(cloned) + '\n```', 420);
        }));
      });
      this.showBoardMenu(sub, anchor);
    }));
    this.showBoardMenu(m, anchor);
  }

  refreshToolbar() {
    if (!this.bar) return;
    this.toolBtns.forEach((b, id) => b.classList.toggle('is-active', id === this.tool));
    this.swatchBtns.forEach((b, id) => b.classList.toggle('is-active', id === this.color));
    this.sizeBtns.forEach((b, sz) => b.classList.toggle('is-active', sz === this.size));
    this.refreshSmoothBtn();
  }

  cycleSmooth() {
    this.penSmooth = ((this.penSmooth || 0) + 1) % 3;
    this.ui.penSmooth = this.penSmooth;
    if (this.plugin && this.plugin.data) {
      this.plugin.data.boardSmooth = this.penSmooth;
      this.plugin.saveData(this.plugin.data);
    }
    this.refreshSmoothBtn();
    const names = ['Off', 'Smooth', 'High'];
    new Notice(`Pen stabilization: ${names[this.penSmooth]}`);
  }

  refreshSmoothBtn() {
    if (!this.smoothBtn) return;
    const names = ['Off', 'Smooth', 'High'];
    const lvl = this.penSmooth || 0;
    this.smoothBtn.classList.toggle('is-active', lvl > 0);
    this.smoothBtn.title = `Pen stabilization: ${names[lvl]} (click to cycle Off / Smooth / High)`;
    this.smoothBtn.setAttribute('aria-label', this.smoothBtn.title);
  }

  openMenu(anchor) {
    const m = new Menu();
    if (this.selectedIds.size > 0) {
      m.addItem(i => i.setTitle('Duplicate selected (Ctrl+D)').setIcon('copy').onClick(() => this.duplicateSelected()));
      m.addItem(i => i.setTitle('Delete selected').setIcon('trash-2').onClick(() => this.deleteSelected()));
      m.addSeparator();
    }
    m.addItem(i => i.setTitle('Fit all content').setIcon('scan').onClick(() => this.fit()));
    m.addItem(i => i.setTitle('Clear board').setIcon('trash-2').onClick(() => {
      if (!this.items.length) return;
      this.checkpoint();
      this.items.length = 0;
      this.board.items = this.items;
      this.selectedIds.clear();
      this.renderAll();
      this.markDirty();
    }));
    if (this.opts.extraMenu) this.opts.extraMenu(m);
    this.showBoardMenu(m, anchor);
  }

  setTool(t, silent) {
    this.tool = t;
    this.ui.tool = t;
    this.root.dataset.tool = t;
    if (!silent && t !== 'select') this.select(null);
    this.refreshToolbar();
  }

  setColor(c) {
    this.color = c;
    this.ui.color = c;
    if (this.selectedIds.size > 0) {
      let changed = false;
      for (const id of this.selectedIds) {
        const it = this.byId(id);
        if (it && it.t !== 't' && it.t !== 'img') {
          if (!changed) { this.checkpoint(); changed = true; }
          it.c = c;
          this.renderItem(it);
        }
      }
      if (changed) { this.updateSelection(); this.markDirty(); }
    }
    this.refreshToolbar();
  }

  setSize(s) {
    this.size = s;
    this.ui.size = s;
    this.refreshToolbar();
  }

  setFullscreen(on) {
    if (on === this.fullscreen) return;
    if (on && !this.root.parentNode) return;
    this.fullscreen = on;
    this.ui.fullscreen = on;
    if (on) {
      this.ph = document.createElement('div');
      this.ph.style.height = `${this.root.offsetHeight}px`;
      this.root.parentNode.insertBefore(this.ph, this.root);
      document.body.appendChild(this.root);
      this.root.classList.add('is-fullscreen');
      this.root.style.height = '';
    } else {
      this.root.classList.remove('is-fullscreen');
      this.root.style.height = `${this.board.height}px`;
      if (this.ph && this.ph.parentNode) { this.ph.parentNode.insertBefore(this.root, this.ph); this.ph.remove(); }
      this.ph = null;
    }
    this.root.focus({ preventScroll: true });
  }

  // ---- view ---------------------------------------------------------------

  applyView() {
    const v = this.board.view;
    this.world.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.z})`);
    const tf = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
    this.htmlLayer.style.transform = tf;
    if (this.bgHtmlLayer) this.bgHtmlLayer.style.transform = tf;
    const bg = this.board.bg || 'dot';
    if (bg === 'blank') {
      this.vp.style.backgroundSize = '';
      this.vp.style.backgroundPosition = '';
    } else if (bg === 'lined') {
      const lh = 30 * v.z;
      this.vp.style.backgroundSize = `100% ${lh}px`;
      this.vp.style.backgroundPosition = `0 ${v.y}px`;
    } else {
      const g = 28 * v.z;
      this.vp.style.backgroundSize = `${g}px ${g}px`;
      this.vp.style.backgroundPosition = `${v.x}px ${v.y}px`;
    }
  }

  toWorld(ev) {
    const r = this.vp.getBoundingClientRect();
    const v = this.board.view;
    return { x: (ev.clientX - r.left - v.x) / v.z, y: (ev.clientY - r.top - v.y) / v.z };
  }

  zoomAt(cx, cy, factor) {
    const r = this.vp.getBoundingClientRect();
    const v = this.board.view;
    const z1 = Math.max(0.2, Math.min(4, v.z * factor));
    const wx = (cx - r.left - v.x) / v.z, wy = (cy - r.top - v.y) / v.z;
    v.z = z1;
    v.x = cx - r.left - wx * z1;
    v.y = cy - r.top - wy * z1;
    this.applyView();
  }

  zoomBy(f) {
    const r = this.vp.getBoundingClientRect();
    this.zoomAt(r.left + r.width / 2, r.top + r.height / 2, f);
  }

  bboxOf(it) {
    if (it.t === 's') {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (let i = 0; i + 2 < it.p.length; i += 3) {
        x1 = Math.min(x1, it.p[i]); x2 = Math.max(x2, it.p[i]);
        y1 = Math.min(y1, it.p[i + 1]); y2 = Math.max(y2, it.p[i + 1]);
      }
      const pad = (it.k === 'hl' ? it.w * 5 : it.w) / 2 + 2;
      return { x1: x1 - pad, y1: y1 - pad, x2: x2 + pad, y2: y2 + pad };
    }
    if (it.t === 't') {
      const el = this.els.get(it._id);
      const h = (el && el.offsetHeight) || it._h || 40;
      return { x1: it.x, y1: it.y, x2: it.x + (it.w || 240), y2: it.y + h };
    }
    if (it.t === 'img' || it.t === 'st') {
      return { x1: it.x, y1: it.y, x2: it.x + (it.w || 160), y2: it.y + (it.h || 120) };
    }
    const pad = (it.w || 2) / 2 + 2;
    return {
      x1: Math.min(it.x1, it.x2) - pad, y1: Math.min(it.y1, it.y2) - pad,
      x2: Math.max(it.x1, it.x2) + pad, y2: Math.max(it.y1, it.y2) + pad
    };
  }

  fit() {
    if (!this.items.length) { this.board.view = { x: 40, y: 40, z: 1 }; this.applyView(); return; }
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const it of this.items) {
      const b = this.bboxOf(it);
      x1 = Math.min(x1, b.x1); y1 = Math.min(y1, b.y1); x2 = Math.max(x2, b.x2); y2 = Math.max(y2, b.y2);
    }
    const r = this.vp.getBoundingClientRect();
    const pad = 40;
    const bw = Math.max(40, x2 - x1), bh = Math.max(40, y2 - y1);
    const z = Math.max(0.2, Math.min(1.6, Math.min((r.width - pad * 2) / bw, (r.height - pad * 2) / bh)));
    this.board.view = { z, x: (r.width - bw * z) / 2 - x1 * z, y: (r.height - bh * z) / 2 - y1 * z };
    this.applyView();
  }

  // ---- rendering ----------------------------------------------------------

  renderAll() {
    this.itemsG.replaceChildren();
    this.htmlLayer.replaceChildren();
    if (this.bgHtmlLayer) this.bgHtmlLayer.replaceChildren();
    this.els.clear();
    for (const it of this.items) this.renderItem(it);
    this.updateSelection();
  }

  renderItem(it) {
    const old = this.els.get(it._id);
    if (old) { old.remove(); this.els.delete(it._id); }
    const el = it.t === 't' ? this.makeTextEl(it) : it.t === 'img' ? this.makeImgEl(it) : this.makeSvgItem(it);
    if (el) this.els.set(it._id, el);
  }

  makeStampSvg(it, col) {
    const g = svgEl('g', { transform: `translate(${it.x} ${it.y})` }, this.itemsG);
    const sw = it.sw || 2;
    const w = it.w || 120, h = it.h || 100;
    const strokeAttrs = { fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

    if (it.k === 'axes') {
      const cx = Math.round(w * 0.5), cy = Math.round(h * 0.5);
      // X & Y axes
      svgEl('line', Object.assign({ x1: 8, y1: cy, x2: w - 8, y2: cy }, strokeAttrs), g);
      svgEl('line', Object.assign({ x1: cx, y1: h - 8, x2: cx, y2: 8 }, strokeAttrs), g);
      // Arrowheads
      svgEl('path', Object.assign({ d: `M${w - 15} ${cy - 5}L${w - 8} ${cy}L${w - 15} ${cy + 5}` }, strokeAttrs), g);
      svgEl('path', Object.assign({ d: `M${cx - 5} 15L${cx} 8L${cx + 5} 15` }, strokeAttrs), g);
      // Subtle tick marks
      const step = 24;
      for (let dx = step; cx + dx < w - 18; dx += step) {
        svgEl('line', Object.assign({ x1: cx + dx, y1: cy - 3.5, x2: cx + dx, y2: cy + 3.5 }, strokeAttrs, { 'stroke-width': 1.3 }), g);
        svgEl('line', Object.assign({ x1: cx - dx, y1: cy - 3.5, x2: cx - dx, y2: cy + 3.5 }, strokeAttrs, { 'stroke-width': 1.3 }), g);
      }
      for (let dy = step; cy + dy < h - 18; dy += step) {
        svgEl('line', Object.assign({ x1: cx - 3.5, y1: cy + dy, x2: cx + 3.5, y2: cy + dy }, strokeAttrs, { 'stroke-width': 1.3 }), g);
        svgEl('line', Object.assign({ x1: cx - 3.5, y1: cy - dy, x2: cx + 3.5, y2: cy - dy }, strokeAttrs, { 'stroke-width': 1.3 }), g);
      }
    } else if (it.k === 'benzene' || it.k === 'hex') {
      const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.44;
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k - Math.PI / 2;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
      }
      svgEl('polygon', Object.assign({ points: pts.join(' ') }, strokeAttrs), g);
      if (it.k === 'benzene') {
        svgEl('circle', Object.assign({ cx, cy, r: (r * 0.58).toFixed(1) }, strokeAttrs), g);
      }
    } else if (it.k === 'eq') {
      const y1 = Math.round(h * 0.38), y2 = Math.round(h * 0.62);
      svgEl('path', Object.assign({ d: `M10 ${y1}H${w - 10}L${w - 20} ${y1 - 6}` }, strokeAttrs), g);
      svgEl('path', Object.assign({ d: `M${w - 10} ${y2}H10L20 ${y2 + 6}` }, strokeAttrs), g);
    } else if (it.k === 'rxn') {
      const cy = Math.round(h * 0.55);
      svgEl('line', Object.assign({ x1: 8, y1: cy, x2: w - 10, y2: cy }, strokeAttrs), g);
      svgEl('path', Object.assign({ d: `M${w - 19} ${cy - 6}L${w - 9} ${cy}L${w - 19} ${cy + 6}` }, strokeAttrs), g);
    } else if (it.k === 'frame') {
      svgEl('rect', Object.assign({ x: 2, y: 2, width: w - 4, height: h - 4, rx: 10, 'stroke-dasharray': '6 5' }, strokeAttrs), g);
    }
    return g;
  }

  makeImgEl(it) {
    const layer = this.bgHtmlLayer || this.htmlLayer;
    const el = layer.createDiv({ cls: 'aster-board-img' });
    el.style.left = `${it.x}px`;
    el.style.top = `${it.y}px`;
    el.style.width = `${it.w || 320}px`;
    if (it.h) el.style.height = `${it.h}px`;

    const f = this.plugin.app.vault.getAbstractFileByPath(normalizePath(it.src || ''));
    if (f) {
      const img = el.createEl('img', { cls: 'aster-board-img-el' });
      img.src = this.plugin.app.vault.adapter.getResourcePath(f.path);
      img.draggable = false;
      img.addEventListener('load', () => {
        if (!it.h && img.naturalWidth > 0) {
          it.h = Math.round((it.w || 320) * (img.naturalHeight / img.naturalWidth));
          el.style.height = `${it.h}px`;
        }
      });
    } else {
      el.createDiv({ cls: 'aster-board-missing', text: `Image not found: ${it.src || ''}` });
    }

    if (this.readOnly) return el;

    const grip = el.createDiv({ cls: 'aster-board-text-grip', attr: { title: 'Drag to move image' } });
    grip.textContent = '⠿';
    const rz = el.createDiv({ cls: 'aster-board-img-rz', attr: { title: 'Drag to resize image' } });

    grip.addEventListener('pointerdown', (e) => this.startHtmlGroupDrag(e, it, el));
    rz.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const sx = e.clientX, ow = it.w || 320, oh = it.h || el.offsetHeight || 200;
      const ratio = oh / Math.max(1, ow);
      const z = this.board.view.z;
      let moved = false;
      const mv = (ev) => {
        if (!moved) { moved = true; this.checkpoint(); }
        it.w = Math.max(80, Math.round(ow + (ev.clientX - sx) / z));
        it.h = Math.max(50, Math.round(it.w * ratio));
        el.style.width = `${it.w}px`;
        el.style.height = `${it.h}px`;
        this.updateSelection();
      };
      const up = () => {
        window.removeEventListener('pointermove', mv);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (moved) this.markDirty();
      };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });

    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.aster-board-text-grip, .aster-board-img-rz')) return;
      if (this.tool === 'select') {
        e.stopPropagation();
        this.startHtmlGroupDrag(e, it, el);
      }
    });
    return el;
  }

  async onPaste(e) {
    if (this.readOnly) return;
    const t = e.target;
    if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const cd = e.clipboardData;
    if (!cd || !cd.items) return;
    let imgFile = null;
    for (const item of Array.from(cd.items)) {
      if (item.type && item.type.startsWith('image/')) {
        imgFile = item.getAsFile();
        break;
      }
    }
    if (!imgFile) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      const ext = (imgFile.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
      const fname = `astrolabe-board-${Date.now()}.${ext}`;
      const srcPath = this.opts.sourcePath || '';
      const targetPath = this.plugin.app.fileManager && this.plugin.app.fileManager.getAvailablePathForAttachment
        ? await this.plugin.app.fileManager.getAvailablePathForAttachment(fname, srcPath)
        : fname;
      const buf = await imgFile.arrayBuffer();
      await this.plugin.app.vault.createBinary(normalizePath(targetPath), buf);

      const c = this.viewportCenterWorld();
      const w = 360;
      this.checkpoint();
      const it = { t: 'img', src: targetPath, x: Math.round(c.x - w / 2), y: Math.round(c.y - 120), w, h: 0, _id: this.uid++ };
      this.items.push(it);
      this.renderItem(it);
      this.setTool('select', true);
      this.select(it._id);
      this.markDirty();
      new Notice(`Pasted image saved to ${targetPath}`);
    } catch (err) {
      console.error('Astrolabe board image paste failed', err);
      new Notice('Astrolabe: could not save pasted image.');
    }
  }

  makeSvgItem(it) {
    const col = boardColor(it.c, it.k);
    const w = it.w || 3;
    if (it.t === 'st') return this.makeStampSvg(it, col);
    if (it.t === 's') {
      const pts = boardPts(it);
      if (!pts.length) return null;
      if (it.k === 'hl') {
        return svgEl('path', { d: smoothPath(pts), fill: 'none', stroke: col, 'stroke-width': w * 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.35 }, this.itemsG);
      }
      if (pts.length > 2 && pressureVaries(pts)) {
        return svgEl('path', { d: outlinePath(pts, w), fill: col, stroke: col, 'stroke-width': 0.6, 'stroke-linejoin': 'round' }, this.itemsG);
      }
      return svgEl('path', { d: smoothPath(pts), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.itemsG);
    }
    if (it.t === 'r') {
      return svgEl('rect', { x: Math.min(it.x1, it.x2), y: Math.min(it.y1, it.y2), width: Math.abs(it.x2 - it.x1), height: Math.abs(it.y2 - it.y1), rx: 4, fill: 'none', stroke: col, 'stroke-width': w }, this.itemsG);
    }
    if (it.t === 'e') {
      return svgEl('ellipse', { cx: (it.x1 + it.x2) / 2, cy: (it.y1 + it.y2) / 2, rx: Math.abs(it.x2 - it.x1) / 2, ry: Math.abs(it.y2 - it.y1) / 2, fill: 'none', stroke: col, 'stroke-width': w }, this.itemsG);
    }
    if (it.t === 'l' || it.t === 'a') {
      const g = svgEl('g', null, this.itemsG);
      svgEl('line', { x1: it.x1, y1: it.y1, x2: it.x2, y2: it.y2, stroke: col, 'stroke-width': w, 'stroke-linecap': 'round' }, g);
      if (it.t === 'a') {
        const a = Math.atan2(it.y2 - it.y1, it.x2 - it.x1), s = 10 + w * 2;
        const h1 = [it.x2 - s * Math.cos(a - 0.45), it.y2 - s * Math.sin(a - 0.45)];
        const h2 = [it.x2 - s * Math.cos(a + 0.45), it.y2 - s * Math.sin(a + 0.45)];
        svgEl('path', { d: `M${h1[0]} ${h1[1]}L${it.x2} ${it.y2}L${h2[0]} ${h2[1]}`, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      }
      return g;
    }
    return null;
  }

  makeTextEl(it) {
    const el = this.htmlLayer.createDiv({ cls: 'aster-board-text' + (it.card ? ' is-card' : '') });
    el.style.left = `${it.x}px`;
    el.style.top = `${it.y}px`;
    el.style.width = `${it.w || 240}px`;
    const body = el.createDiv({ cls: 'aster-board-text-body' });
    this.renderTextBody(it, body, el);
    if (this.readOnly) return el;

    const grip = el.createDiv({ cls: 'aster-board-text-grip', attr: { title: 'Drag to move' } });
    grip.textContent = '⠿';
    const editBtn = el.createEl('button', { cls: 'aster-board-text-edit', text: '✎', attr: { title: 'Edit Markdown / block' } });
    editBtn.type = 'button';
    editBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
    editBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); this.editText(it, el); });

    const rz = el.createDiv({ cls: 'aster-board-text-rz', attr: { title: 'Drag to resize width' } });
    grip.addEventListener('pointerdown', (e) => this.startHtmlGroupDrag(e, it, el));
    rz.addEventListener('pointerdown', (e) => this.startTextResize(e, it, el));
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.aster-board-text-grip, .aster-board-text-rz, .aster-board-text-edit')) return;
      if (body.classList.contains('is-editing')) return;
      if (this.tool === 'select') { e.stopPropagation(); this.startHtmlGroupDrag(e, it, el); }
      else if (this.tool === 'text') { e.stopPropagation(); }
    });
    el.addEventListener('click', (e) => {
      if (this.tool === 'text' && !body.classList.contains('is-editing') && !e.target.closest('.aster-board-text-grip, .aster-board-text-rz, .aster-board-text-edit')) {
        this.editText(it, el);
      }
    });
    el.addEventListener('dblclick', (e) => {
      if (this.tool === 'select') { e.preventDefault(); this.editText(it, el); }
    });
    return el;
  }

  renderTextBody(it, body, el) {
    body.empty();
    const raw = it.s || '';
    if (!raw.trim()) {
      body.createSpan({ cls: 'aster-board-text-empty', text: 'Empty text' });
      return;
    }
    const mdWrap = body.createDiv({ cls: 'aster-md-render' });
    const owner = this.mdComp;
    let p;
    try {
      p = MarkdownRenderer.render
        ? MarkdownRenderer.render(this.plugin.app, raw, mdWrap, this.opts.sourcePath || '', owner)
        : MarkdownRenderer.renderMarkdown(raw, mdWrap, this.opts.sourcePath || '', owner);
    } catch (_) { mdWrap.setText(raw); return; }
    Promise.resolve(p).then(() => {
      if (!this.destroyed && el) it._h = el.offsetHeight;
    }).catch(() => mdWrap.setText(raw));
  }

  // ---- text editing / dragging -------------------------------------------

  editText(it, el) {
    if (this.readOnly) return;
    const body = el.querySelector('.aster-board-text-body');
    if (!body || body.classList.contains('is-editing')) return;
    const before = it.s || '';
    body.empty();
    body.classList.add('is-editing');
    el.classList.add('is-editing');
    body.contentEditable = 'true';
    body.spellcheck = false;
    body.textContent = before;
    body.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(body);
      range.collapse(false);
      const s = window.getSelection();
      if (s) { s.removeAllRanges(); s.addRange(range); }
    } catch (_) {}
    let done = false;
    const commit = () => {
      if (done) return;
      done = true;
      body.removeEventListener('keydown', onKey);
      body.removeEventListener('blur', commit);
      body.contentEditable = 'false';
      body.classList.remove('is-editing');
      el.classList.remove('is-editing');
      const val = body.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
      if (!val.trim()) {
        const idx = this.items.indexOf(it);
        if (idx >= 0) {
          if (!it._new) this.checkpoint();
          this.items.splice(idx, 1);
          this.els.delete(it._id);
          el.remove();
          this.selected = null;
          this.updateSelection();
          this.markDirty();
        }
        return;
      }
      if (val !== before || it._new) {
        if (it._new) {
          this.undoStack.push(JSON.stringify(this.items.filter(x => x !== it), (k, v) => (k.charAt(0) === '_' ? undefined : v)));
          this.redoStack.length = 0;
          delete it._new;
        } else {
          this.checkpoint();
        }
        it.s = val;
        this.markDirty();
      }
      this.renderTextBody(it, body, el);
      this.updateSelection();
    };
    const onKey = (e) => {
      e.stopPropagation();
      if (e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) { e.preventDefault(); commit(); }
    };
    body.addEventListener('keydown', onKey);
    body.addEventListener('blur', commit);
  }

  startHtmlGroupDrag(e, it, el) {
    e.preventDefault();
    e.stopPropagation();
    this.root.focus({ preventScroll: true });
    if (e.shiftKey) {
      if (this.selectedIds.has(it._id)) this.selectedIds.delete(it._id);
      else this.selectedIds.add(it._id);
      this.ui.selectedIds = Array.from(this.selectedIds);
      this.updateSelection();
      return;
    }
    if (!this.selectedIds.has(it._id)) this.select(it._id);

    const groupItems = this.items.filter(x => this.selectedIds.has(x._id));
    const sx = e.clientX, sy = e.clientY, z = this.board.view.z;
    const htmlOrigins = new Map();
    for (const gi of groupItems) {
      if (gi.t === 't' || gi.t === 'img') htmlOrigins.set(gi._id, { x: gi.x, y: gi.y });
    }
    let moved = false, lastDx = 0, lastDy = 0;

    const mv = (ev) => {
      const dx = (ev.clientX - sx) / z, dy = (ev.clientY - sy) / z;
      if (!moved && Math.hypot(dx, dy) * z < 3) return;
      if (!moved) { moved = true; this.checkpoint(); }
      lastDx = dx; lastDy = dy;
      for (const gi of groupItems) {
        const gel = this.els.get(gi._id);
        if (!gel) continue;
        if (gi.t === 't' || gi.t === 'img') {
          const o = htmlOrigins.get(gi._id);
          gi.x = Math.round((o.x + dx) * 10) / 10;
          gi.y = Math.round((o.y + dy) * 10) / 10;
          gel.style.left = `${gi.x}px`;
          gel.style.top = `${gi.y}px`;
        } else if (gi.t === 'st') {
          gel.setAttribute('transform', `translate(${gi.x + dx} ${gi.y + dy})`);
        } else {
          gel.setAttribute('transform', `translate(${dx} ${dy})`);
        }
      }
      this.selG.setAttribute('transform', `translate(${dx} ${dy})`);
    };

    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      this.selG.removeAttribute('transform');
      if (moved) {
        for (const gi of groupItems) {
          if (gi.t !== 't' && gi.t !== 'img') {
            const gel = this.els.get(gi._id);
            if (gel) {
              if (gi.t === 'st') gel.setAttribute('transform', `translate(${gi.x} ${gi.y})`);
              else gel.removeAttribute('transform');
            }
            this.translateItem(gi, lastDx, lastDy);
            this.renderItem(gi);
          }
        }
        this.updateSelection();
        this.markDirty();
      } else {
        for (const gi of groupItems) {
          if (gi.t === 'st') {
            const gel = this.els.get(gi._id);
            if (gel) gel.setAttribute('transform', `translate(${gi.x} ${gi.y})`);
          }
        }
      }
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  startTextResize(e, it, el) {
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX, ow = it.w || 240, z = this.board.view.z;
    let moved = false;
    const mv = (ev) => {
      if (!moved) { moved = true; this.checkpoint(); }
      it.w = Math.max(80, Math.round(ow + (ev.clientX - sx) / z));
      el.style.width = `${it.w}px`;
      it._h = el.offsetHeight;
      this.updateSelection();
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (moved) this.markDirty();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  // ---- selection / history -----------------------------------------------

  byId(id) { return this.items.find(x => x._id === id) || null; }

  select(id) {
    this.selectedIds.clear();
    if (id != null) this.selectedIds.add(id);
    this.ui.selectedIds = Array.from(this.selectedIds);
    this.updateSelection();
  }

  updateSelection() {
    this.selG.replaceChildren();
    this.els.forEach((el, id) => { if (el.classList) el.classList.toggle('is-selected', this.selectedIds.has(id)); });
    for (const id of this.selectedIds) {
      const it = this.byId(id);
      if (!it || it.t === 't' || it.t === 'img') continue;
      const b = this.bboxOf(it);
      svgEl('rect', { x: b.x1 - 3, y: b.y1 - 3, width: b.x2 - b.x1 + 6, height: b.y2 - b.y1 + 6, class: 'aster-board-sel', rx: 4 }, this.selG);
    }
  }

  snapshot() {
    return JSON.stringify(this.items, (k, v) => (k.charAt(0) === '_' ? undefined : v));
  }

  checkpoint() {
    this.undoStack.push(this.snapshot());
    if (this.undoStack.length > 80) this.undoStack.shift();
    this.redoStack.length = 0;
  }

  restore(json) {
    this.items = JSON.parse(json);
    this.board.items = this.items;
    this.uid = 1;
    this.items.forEach(it => { it._id = this.uid++; });
    this.selectedIds.clear();
    this.renderAll();
    this.markDirty();
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(this.snapshot());
    this.restore(this.undoStack.pop());
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(this.snapshot());
    this.restore(this.redoStack.pop());
  }

  removeItem(it) {
    const idx = this.items.indexOf(it);
    if (idx < 0) return;
    this.items.splice(idx, 1);
    const el = this.els.get(it._id);
    if (el) { el.remove(); this.els.delete(it._id); }
  }

  deleteSelected() {
    if (this.selectedIds.size === 0) return;
    this.checkpoint();
    for (const id of Array.from(this.selectedIds)) {
      const it = this.byId(id);
      if (it) this.removeItem(it);
    }
    this.selectedIds.clear();
    this.ui.selectedIds = [];
    this.updateSelection();
    this.markDirty();
  }

  duplicateSelected() {
    if (this.selectedIds.size === 0) return;
    this.checkpoint();
    const nextSel = new Set();
    const clones = [];
    for (const it of this.items) {
      if (!this.selectedIds.has(it._id)) continue;
      const copy = JSON.parse(JSON.stringify(it, (k, v) => (k.charAt(0) === '_' ? undefined : v)));
      this.translateItem(copy, 22, 22);
      copy._id = this.uid++;
      clones.push(copy);
      nextSel.add(copy._id);
    }
    for (const c of clones) {
      this.items.push(c);
      this.renderItem(c);
    }
    this.selectedIds = nextSel;
    this.ui.selectedIds = Array.from(nextSel);
    this.updateSelection();
    this.markDirty();
  }

  // ---- hit testing --------------------------------------------------------

  hitItem(it, p, tol) {
    if (it.t === 's') {
      const r = (it.k === 'hl' ? it.w * 5 : it.w) / 2 + tol;
      const a = it.p;
      if (a.length <= 3) return Math.hypot(p.x - a[0], p.y - a[1]) <= r;
      for (let i = 0; i + 5 < a.length; i += 3) {
        if (distToSeg(p.x, p.y, a[i], a[i + 1], a[i + 3], a[i + 4]) <= r) return true;
      }
      return false;
    }
    if (it.t === 'l' || it.t === 'a') return distToSeg(p.x, p.y, it.x1, it.y1, it.x2, it.y2) <= (it.w || 2) / 2 + tol;
    const b = this.bboxOf(it);
    return p.x >= b.x1 - tol && p.x <= b.x2 + tol && p.y >= b.y1 - tol && p.y <= b.y2 + tol;
  }

  topHit(p, skipHtml) {
    const tol = 6 / this.board.view.z;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (skipHtml && (it.t === 't' || it.t === 'img')) continue;
      if (this.hitItem(it, p, tol)) return it;
    }
    return null;
  }

  translateItem(it, dx, dy) {
    const r = (n) => Math.round(n * 10) / 10;
    if (it.t === 's') {
      for (let i = 0; i + 2 < it.p.length; i += 3) { it.p[i] = r(it.p[i] + dx); it.p[i + 1] = r(it.p[i + 1] + dy); }
    } else if (it.t === 't' || it.t === 'img' || it.t === 'st') {
      it.x = r(it.x + dx); it.y = r(it.y + dy);
    } else {
      it.x1 = r(it.x1 + dx); it.x2 = r(it.x2 + dx); it.y1 = r(it.y1 + dy); it.y2 = r(it.y2 + dy);
    }
  }

  // ---- pointer handling ---------------------------------------------------

  onPointerDown(e) {
    e.stopPropagation();
    if (this.closeBoardMenu()) {
      if (e.cancelable) e.preventDefault();
      return;
    }
    this.root.focus({ preventScroll: true });
    if (e.pointerType === 'pen') this.penSeen = true;
    if (e.pointerType === 'touch') {
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.touches.size >= 2) {
        this.cancelCurrent();
        this.beginGesture();
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (this.penSeen) {
        if (e.cancelable) e.preventDefault();
        return; // palm rejection: with a pen active, single touches never draw or swipe sidebars
      }
    }
    if (this.gesture) {
      if (e.cancelable) e.preventDefault();
      return;
    }
    if (e.pointerType === 'mouse' && e.button > 1) return;

    let tool = this.tool;
    if (e.button === 1 || this.spaceDown) tool = 'hand';
    if (e.pointerType === 'pen' && ((e.buttons & 32) || e.button === 5)) tool = 'eraser';

    try { this.vp.setPointerCapture(e.pointerId); } catch (_) {}
    const w = this.toWorld(e);
    const v = this.board.view;

    if (tool === 'hand') {
      this.cur = { id: e.pointerId, mode: 'pan', sx: e.clientX, sy: e.clientY, vx: v.x, vy: v.y };
    } else if (tool === 'pen' || tool === 'hl') {
      const kind = tool === 'hl' ? 'hl' : 'pen';
      const path = svgEl('path', {
        fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        stroke: boardColor(this.color, kind), 'stroke-width': kind === 'hl' ? this.size * 5 : this.size,
        opacity: kind === 'hl' ? 0.35 : 1
      }, this.previewG);
      this.cur = { id: e.pointerId, mode: 'stroke', kind, pts: [], path };
      this.addStrokePoint(e);
      this.drawPreviewStroke();
    } else if (tool === 'eraser') {
      this.cur = { id: e.pointerId, mode: 'erase', checkpointed: false };
      this.eraseAt(w);
    } else if (tool === 'text') {
      this.cur = { id: e.pointerId, mode: 'textclick', sx: e.clientX, sy: e.clientY, moved: false, at: w };
    } else if (tool === 'rect' || tool === 'ellipse' || tool === 'arrow' || tool === 'line') {
      this.cur = { id: e.pointerId, mode: 'shape', shape: tool, start: w, preview: null };
    } else if (tool === 'select') {
      const hit = this.topHit(w, true);
      if (hit) {
        if (e.shiftKey) {
          if (this.selectedIds.has(hit._id)) this.selectedIds.delete(hit._id);
          else this.selectedIds.add(hit._id);
          this.ui.selectedIds = Array.from(this.selectedIds);
          this.updateSelection();
        } else {
          if (!this.selectedIds.has(hit._id)) this.select(hit._id);
          const groupItems = this.items.filter(x => this.selectedIds.has(x._id));
          const htmlOrigins = new Map();
          groupItems.forEach(gi => { if (gi.t === 't' || gi.t === 'img') htmlOrigins.set(gi._id, { x: gi.x, y: gi.y }); });
          this.cur = { id: e.pointerId, mode: 'move', items: groupItems, htmlOrigins, start: w, dx: 0, dy: 0 };
        }
      } else {
        if (!e.shiftKey) this.select(null);
        const rect = svgEl('rect', { x: w.x, y: w.y, width: 0, height: 0, class: 'aster-board-marquee' }, this.previewG);
        this.cur = { id: e.pointerId, mode: 'marquee', start: w, end: w, rect, additive: e.shiftKey };
      }
    }
    e.preventDefault();
  }

  addStrokePoint(ev) {
    const c = this.cur;
    const w = this.toWorld(ev);
    let pr = ev.pointerType === 'mouse' ? 0.5 : (ev.pressure > 0 ? ev.pressure : 0.5);
    let x = w.x, y = w.y;
    const lvl = this.penSmooth || 0;
    const last = c.pts[c.pts.length - 1];
    if (last && lvl > 0) {
      const alpha = lvl === 2 ? 0.34 : 0.58;
      x = last[0] + (x - last[0]) * alpha;
      y = last[1] + (y - last[1]) * alpha;
      pr = last[2] + (pr - last[2]) * 0.45;
    }
    const pt = [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(pr * 100) / 100];
    const minDist = (lvl === 2 ? 1.8 : lvl === 1 ? 1.2 : 0.8) / this.board.view.z;
    if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < minDist) return;
    c.pts.push(pt);
  }

  drawPreviewStroke() {
    this.cur.path.setAttribute('d', smoothPath(this.cur.pts));
  }

  onPointerMove(e) {
    e.stopPropagation();
    if (e.pointerType === 'touch' && this.touches.has(e.pointerId)) {
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.gesture) { this.updateGesture(); if (e.cancelable) e.preventDefault(); return; }
      if (this.penSeen) { if (e.cancelable) e.preventDefault(); return; }
    }
    const c = this.cur;
    if (!c || c.id !== e.pointerId) return;
    const v = this.board.view;

    if (c.mode === 'pan') {
      v.x = c.vx + (e.clientX - c.sx);
      v.y = c.vy + (e.clientY - c.sy);
      this.applyView();
    } else if (c.mode === 'stroke') {
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) this.addStrokePoint(ev);
      this.drawPreviewStroke();
    } else if (c.mode === 'erase') {
      this.eraseAt(this.toWorld(e));
    } else if (c.mode === 'textclick') {
      if (Math.hypot(e.clientX - c.sx, e.clientY - c.sy) > 5) c.moved = true;
    } else if (c.mode === 'shape') {
      const w = this.toWorld(e);
      let x2 = w.x, y2 = w.y;
      if (e.shiftKey) {
        const dx = w.x - c.start.x, dy = w.y - c.start.y;
        if (c.shape === 'rect' || c.shape === 'ellipse') {
          const m = Math.max(Math.abs(dx), Math.abs(dy));
          x2 = c.start.x + Math.sign(dx || 1) * m; y2 = c.start.y + Math.sign(dy || 1) * m;
        } else {
          const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4), d = Math.hypot(dx, dy);
          x2 = c.start.x + d * Math.cos(a); y2 = c.start.y + d * Math.sin(a);
        }
      }
      c.end = { x: x2, y: y2 };
      if (c.preview) c.preview.remove();
      const tmp = this.shapeItem(c.shape, c.start, c.end);
      const keep = this.itemsG;
      this.itemsG = this.previewG;
      c.preview = this.makeSvgItem(tmp);
      this.itemsG = keep;
    } else if (c.mode === 'move') {
      const w = this.toWorld(e);
      c.dx = w.x - c.start.x; c.dy = w.y - c.start.y;
      for (const gi of c.items) {
        const gel = this.els.get(gi._id);
        if (!gel) continue;
        if (gi.t === 't' || gi.t === 'img') {
          const o = c.htmlOrigins.get(gi._id);
          gi.x = Math.round((o.x + c.dx) * 10) / 10;
          gi.y = Math.round((o.y + c.dy) * 10) / 10;
          gel.style.left = `${gi.x}px`;
          gel.style.top = `${gi.y}px`;
        } else if (gi.t === 'st') {
          gel.setAttribute('transform', `translate(${gi.x + c.dx} ${gi.y + c.dy})`);
        } else {
          gel.setAttribute('transform', `translate(${c.dx} ${c.dy})`);
        }
      }
      this.selG.setAttribute('transform', `translate(${c.dx} ${c.dy})`);
    } else if (c.mode === 'marquee') {
      const w = this.toWorld(e);
      c.end = w;
      const x = Math.min(c.start.x, w.x), y = Math.min(c.start.y, w.y);
      c.rect.setAttribute('x', x);
      c.rect.setAttribute('y', y);
      c.rect.setAttribute('width', Math.abs(w.x - c.start.x));
      c.rect.setAttribute('height', Math.abs(w.y - c.start.y));
    }
    e.preventDefault();
  }

  shapeItem(shape, a, b) {
    const t = shape === 'rect' ? 'r' : shape === 'ellipse' ? 'e' : shape === 'arrow' ? 'a' : 'l';
    const r = (n) => Math.round(n * 10) / 10;
    return { t, x1: r(a.x), y1: r(a.y), x2: r(b.x), y2: r(b.y), c: this.color, w: this.size };
  }

  onPointerUp(e) {
    if (e.pointerType === 'touch') {
      this.touches.delete(e.pointerId);
      if (this.gesture && this.touches.size < 2) this.gesture = null;
    }
    const c = this.cur;
    if (!c || c.id !== e.pointerId) return;
    this.cur = null;
    try { this.vp.releasePointerCapture(e.pointerId); } catch (_) {}
    const z = this.board.view.z;

    if (c.mode === 'stroke') {
      c.path.remove();
      if (c.pts.length) {
        const finalPts = this.penSmooth > 0 ? stabilizeStrokePoints(c.pts, this.penSmooth) : c.pts;
        const flat = [];
        finalPts.forEach(p => flat.push(p[0], p[1], p[2]));
        this.checkpoint();
        const it = { t: 's', k: c.kind, c: this.color, w: this.size, p: flat, _id: this.uid++ };
        this.items.push(it);
        this.renderItem(it);
        this.markDirty();
      }
    } else if (c.mode === 'shape') {
      if (c.preview) c.preview.remove();
      if (c.end && Math.hypot(c.end.x - c.start.x, c.end.y - c.start.y) * z >= 5) {
        this.checkpoint();
        const it = this.shapeItem(c.shape, c.start, c.end);
        it._id = this.uid++;
        this.items.push(it);
        this.renderItem(it);
        this.select(it._id);
        this.markDirty();
      }
    } else if (c.mode === 'move') {
      this.selG.removeAttribute('transform');
      for (const gi of c.items) {
        if (gi.t !== 't' && gi.t !== 'img') {
          const gel = this.els.get(gi._id);
          if (gel) {
            if (gi.t === 'st') gel.setAttribute('transform', `translate(${gi.x} ${gi.y})`);
            else gel.removeAttribute('transform');
          }
        }
      }
      if (Math.hypot(c.dx, c.dy) * z >= 2) {
        // Restore HTML origins briefly so checkpoint captures pre-move coordinates cleanly
        for (const gi of c.items) {
          if (gi.t === 't' || gi.t === 'img') {
            const o = c.htmlOrigins.get(gi._id);
            gi.x = o.x; gi.y = o.y;
          }
        }
        this.checkpoint();
        for (const gi of c.items) {
          this.translateItem(gi, c.dx, c.dy);
          if (gi.t === 't' || gi.t === 'img') {
            const gel = this.els.get(gi._id);
            if (gel) { gel.style.left = `${gi.x}px`; gel.style.top = `${gi.y}px`; }
          } else {
            this.renderItem(gi);
          }
        }
        this.updateSelection();
        this.markDirty();
      }
    } else if (c.mode === 'marquee') {
      c.rect.remove();
      const x1 = Math.min(c.start.x, c.end.x), y1 = Math.min(c.start.y, c.end.y);
      const x2 = Math.max(c.start.x, c.end.x), y2 = Math.max(c.start.y, c.end.y);
      if (Math.hypot(x2 - x1, y2 - y1) * z >= 5) {
        if (!c.additive) this.selectedIds.clear();
        for (const it of this.items) {
          const b = this.bboxOf(it);
          if (b.x1 < x2 && b.x2 > x1 && b.y1 < y2 && b.y2 > y1) {
            this.selectedIds.add(it._id);
          }
        }
        this.ui.selectedIds = Array.from(this.selectedIds);
        this.updateSelection();
      }
    } else if (c.mode === 'textclick') {
      if (!c.moved) {
        const hit = this.topHit(c.at, false);
        if (hit && hit.t === 't') {
          const el = this.els.get(hit._id);
          if (el) this.editText(hit, el);
        } else {
          const it = { t: 't', x: Math.round(c.at.x), y: Math.round(c.at.y), w: 260, s: '', _id: this.uid++, _new: true };
          this.items.push(it);
          this.renderItem(it);
          this.select(it._id);
          const el = this.els.get(it._id);
          if (el) window.requestAnimationFrame(() => this.editText(it, el));
        }
      }
    }
  }

  cancelCurrent() {
    const c = this.cur;
    if (!c) return;
    if (c.path) c.path.remove();
    if (c.preview) c.preview.remove();
    if (c.rect) c.rect.remove();
    if (c.mode === 'move') {
      this.selG.removeAttribute('transform');
      for (const gi of (c.items || [])) {
        const gel = this.els.get(gi._id);
        if (!gel) continue;
        if (gi.t === 'st') gel.setAttribute('transform', `translate(${gi.x} ${gi.y})`);
        else if (gi.t !== 't' && gi.t !== 'img') gel.removeAttribute('transform');
      }
    }
    this.cur = null;
  }

  eraseAt(p) {
    const tol = 8 / this.board.view.z;
    let removed = false;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.t === 'img') continue; // Don't accidentally erase pasted reference images with pen eraser
      if (this.hitItem(it, p, tol)) {
        if (!this.cur.checkpointed) { this.checkpoint(); this.cur.checkpointed = true; }
        this.removeItem(it);
        this.selectedIds.delete(it._id);
        removed = true;
      }
    }
    if (removed) { this.updateSelection(); this.markDirty(); }
  }

  beginGesture() {
    const pts = Array.from(this.touches.values());
    const a = pts[0], b = pts[1];
    this.gesture = {
      d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      cx0: (a.x + b.x) / 2, cy0: (a.y + b.y) / 2,
      v0: Object.assign({}, this.board.view)
    };
  }

  updateGesture() {
    const g = this.gesture;
    const pts = Array.from(this.touches.values());
    if (!g || pts.length < 2) return;
    const a = pts[0], b = pts[1];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    const r = this.vp.getBoundingClientRect();
    const z = Math.max(0.2, Math.min(4, g.v0.z * d / g.d0));
    const wx = (g.cx0 - r.left - g.v0.x) / g.v0.z, wy = (g.cy0 - r.top - g.v0.y) / g.v0.z;
    const v = this.board.view;
    v.z = z;
    v.x = cx - r.left - wx * z;
    v.y = cy - r.top - wy * z;
    this.applyView();
  }

  onWheel(e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      this.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    } else if (this.fullscreen || this.isTab) {
      e.preventDefault();
      this.board.view.x -= e.deltaX;
      this.board.view.y -= e.deltaY;
      this.applyView();
    }
  }

  onKeyDown(e) {
    const t = e.target;
    if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) this.redo(); else this.undo(); return; }
    if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); e.stopPropagation(); this.redo(); return; }
    if (mod && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); e.stopPropagation(); this.duplicateSelected(); return; }
    if (mod && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); e.stopPropagation(); this.selectedIds = new Set(this.items.map(x => x._id)); this.updateSelection(); return; }
    if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); this.spaceDown = true; return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); this.deleteSelected(); return; }
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (this.fullscreen) this.setFullscreen(false); else this.select(null);
      return;
    }
    if (!mod && !e.altKey) {
      const map = { v: 'select', h: 'hand', p: 'pen', e: 'eraser', t: 'text' };
      const tool = map[e.key.toLowerCase()];
      if (tool) { e.preventDefault(); e.stopPropagation(); this.setTool(tool); }
    }
  }

  // ---- persistence --------------------------------------------------------

  markDirty() {
    this.dirty = true;
    this.scheduleSave();
  }

  scheduleSave() {
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      if (this.destroyed) return;
      if (this.cur || this.root.querySelector('.is-editing')) { this.scheduleSave(); return; }
      this.flush();
    }, this.opts.saveDelay || 900);
  }

  serialize() {
    this.board.items = this.items;
    return serializeBoardText(this.board);
  }

  flush() {
    if (this.saveTimer) { window.clearTimeout(this.saveTimer); this.saveTimer = null; }
    if (!this.dirty) return;
    this.dirty = false;
    try { this.opts.save(this.serialize()); } catch (e) { console.error('Astrolabe board save failed', e); }
  }

  destroy() {
    if (this.destroyed) return;
    this.flush();
    this.destroyed = true;
    this.mdComp.unload();
    this.root.remove();
    if (this.ph) { this.ph.remove(); this.ph = null; }
  }
}

// ===========================================================================
// Inline whiteboard block (astrolabe-board) — inline data or `file:` embed
// ===========================================================================

class AstrolabeBoardWidget {
  constructor(plugin, source, el, ctx) {
    this.plugin = plugin;
    this.source = String(source || '').replace(/\r\n/g, '\n');
    this.el = el;
    this.ctx = ctx;
    this.meta = parseBoardText(this.source);
    this.core = null;
    this.tfile = null;
    this.destroyed = false;
    const sec = ctx.getSectionInfo(el);
    this.stateKey = this.meta.id ? `board:${this.meta.id}` : (sec ? `board:${ctx.sourcePath}:${sec.lineStart}` : null);
  }

  isReadingView() {
    const editRoot = this.el.closest('.markdown-source-view, .cm-editor, .cm-content, .cm-contentContainer, .cm-scroller, .cm-preview-code-block, .cm-embed-block');
    if (editRoot) return false;
    return !!this.el.closest('.markdown-reading-view, .markdown-preview-view');
  }

  async render() {
    this.el.empty();
    const host = this.el.createDiv({ cls: 'aster-board-host aster-widget' });
    const readOnly = this.isReadingView();
    let board = this.meta;
    let save;

    if (this.meta.file) {
      const path = this.meta.file;
      const f = this.plugin.app.metadataCache.getFirstLinkpathDest(path, this.ctx.sourcePath) ||
        this.plugin.app.vault.getAbstractFileByPath(normalizePath(path));
      if (!f || !f.extension) {
        host.createDiv({ cls: 'aster-board-missing', text: `Whiteboard file not found: ${path}` });
        return;
      }
      this.tfile = f;
      const text = await this.plugin.app.vault.cachedRead(f);
      if (this.destroyed) return;
      board = parseBoardText(text);
      save = (t) => this.plugin.queueWrite(() => this.plugin.app.vault.modify(f, t));
    } else {
      save = (t) => this.saveInline(t);
    }

    if (!this.stateKey) this.stateKey = `board:${this.ctx.sourcePath}:${this.meta.file || 'x'}`;
    let state = this.plugin.boardState.get(this.stateKey);
    if (!state) { state = {}; this.plugin.boardState.set(this.stateKey, state); }
    if (this.meta.file) board.id = '';

    this.core = new AstrolabeBoardCore(this.plugin, host, {
      board,
      readOnly,
      state,
      sourcePath: this.ctx.sourcePath,
      save,
      extraMenu: (m) => this.extraMenu(m, board)
    });
  }

  saveInline(text) {
    const oldBody = this.source;
    this.source = text;
    persistFencedBlock(this.plugin, this.ctx, this.el, oldBody, text, BOARD_FENCE_OPEN_RE);
  }

  extraMenu(m, board) {
    if (this.tfile) {
      m.addItem(i => i.setTitle('Open in its own tab').setIcon('external-link').onClick(() => {
        this.plugin.app.workspace.getLeaf('tab').openFile(this.tfile);
      }));
    } else {
      m.addItem(i => i.setTitle('Save as whiteboard file (own tab + reusable)').setIcon('file-output').onClick(async () => {
        if (!this.core) return;
        this.core.flush();
        const content = this.core.serialize().replace(/^id:.*\n/, '');
        const folder = (this.plugin.data.boardFolder || '').trim() || (this.ctx.sourcePath.includes('/') ? this.ctx.sourcePath.replace(/\/[^/]*$/, '') : '');
        const file = await this.plugin.createBoardFile(folder, 'Whiteboard', content);
        const id = this.meta.id || shortId();
        const body = `id: ${id}\nfile: ${file.path}\nheight: ${Math.round(board.height)}`;
        const old = this.source;
        this.source = body;
        persistFencedBlock(this.plugin, this.ctx, this.el, old, body, BOARD_FENCE_OPEN_RE);
        new Notice(`Saved to ${file.path}`);
      }));
    }
    m.addItem(i => i.setTitle('Delete this board block').setIcon('trash').onClick(() => {
      deleteFencedBlock(this.plugin, this.ctx, this.el, this.source, BOARD_FENCE_OPEN_RE, 'Whiteboard');
    }));
  }

  destroy() {
    this.destroyed = true;
    if (this.core) this.core.destroy();
  }
}

// ===========================================================================
// Standalone whiteboard tab (.board files)
// ===========================================================================

const BOARD_VIEW_TYPE = 'astrolabe-board';

class AstrolabeBoardView extends TextFileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.core = null;
    this.uiState = {};
  }

  getViewType() { return BOARD_VIEW_TYPE; }
  getDisplayText() { return this.file ? this.file.basename : 'Whiteboard'; }
  getIcon() { return 'pencil-ruler'; }

  setViewData(data) {
    if (this.core) { this.core.dirty = false; this.core.destroy(); this.core = null; }
    this.contentEl.empty();
    this.contentEl.addClass('aster-board-tab');
    const board = parseBoardText(data);
    board.id = '';
    this.core = new AstrolabeBoardCore(this.plugin, this.contentEl, {
      board,
      isTab: true,
      state: this.uiState,
      sourcePath: this.file ? this.file.path : '',
      saveDelay: 500,
      save: () => this.requestSave(),
      extraMenu: () => {}
    });
    window.requestAnimationFrame(() => { if (this.core && !this.core.items.length) this.core.fit(); });
  }

  getViewData() {
    return this.core ? this.core.serialize() : (this.data || '');
  }

  clear() {
    if (this.core) { this.core.dirty = false; this.core.destroy(); this.core = null; }
    this.contentEl.empty();
  }

  async onClose() {
    if (this.core) {
      const text = this.core.serialize();
      const wasDirty = this.core.dirty;
      this.core.dirty = false;
      this.core.destroy();
      this.core = null;
      if (wasDirty && this.file) {
        try { await this.app.vault.modify(this.file, text); } catch (_) {}
      }
    }
  }
}

// ===========================================================================
// Personal Style Learner & Hybrid Formatter Engine (Pure, Safe, Offline-First)
// ===========================================================================

const STYLE_INLINE_PROTECT_RE = /(`[^`]+`|\$\$[^$]+\$\$|\$(?!\s)[^$\n]+?(?<!\s)\$|\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s)]+|<[^>]+>)/g;

const STYLE_ABBREV_RE = /\b(?:e\.g|i\.e|vs|etc|dr|mr|mrs|ms|prof|sr|jr|st|fig|no|vol|ch|sec|pp|p|al|u\.s|u\.k|a\.m|p\.m|[A-Z])$/i;

function normalizeStyleLearnerSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    folder: typeof src.folder === 'string' ? src.folder : DEFAULT_STYLE_LEARNER.folder,
    pinnedNotes: Array.isArray(src.pinnedNotes) ? src.pinnedNotes.filter(x => typeof x === 'string' && x.trim()) : [],
    liveOnEnter: !!src.liveOnEnter,
    lockedRules: src.lockedRules && typeof src.lockedRules === 'object' ? Object.assign({}, src.lockedRules) : {},
    rules: Object.assign({}, DEFAULT_STYLE_LEARNER.rules, src.rules && typeof src.rules === 'object' ? src.rules : {}),
    stats: src.stats && typeof src.stats === 'object' ? Object.assign({}, src.stats) : null
  };
}

function normalizeAiPolishSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return Object.assign({}, DEFAULT_AI_POLISH, src);
}

function transformSafeInline(line, fn) {
  if (!line) return line;
  const parts = line.split(STYLE_INLINE_PROTECT_RE);
  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i]) parts[i] = fn(parts[i]);
  }
  return parts.join('');
}

function fixBrokenEmphasisInText(text) {
  let out = text;
  // Fix mismatched **word*** or ***word** -> **word**
  out = out.replace(/(?<!\*)\*\*([^*\n]+?)\*\*\*(?!\*)/g, '**$1**');
  out = out.replace(/(?<!\*)\*\*\*([^*\n]+?)\*\*(?!\*)/g, '**$1**');
  // Fix accidental trailing single star on bold: **word* (followed by space/punctuation/end)
  out = out.replace(/(?<!\*)\*\*([^*\n]{2,}?)\*(?=\s|[.,;:!?)\]]|$)/g, '**$1**');
  return out;
}

function convertArrowsInText(text) {
  return text
    .replace(/<->/g, '↔')
    .replace(/(?<![-<])->(?!>)/g, '→')
    .replace(/(?<!<)<-(?![->])/g, '←');
}

function applyLeadInFormatting(content, rules) {
  if (!content || !rules.boldLeadIns) return { text: content, changed: false };
  const trimmed = content.trim();
  // Skip if already starts with bold, italic, code, math, link, or checkbox
  if (/^(?:\*\*|__|`|\[|https?:\/\/|\$|!)/.test(trimmed)) {
    return { text: content, changed: false };
  }

  // Match "Term → desc", "Term -> desc", "Term — desc", "Term – desc", "Term - desc", or "Term: desc"
  const m = /^([^:\n→←↔—–|`[\]]+?)\s*(→|->|—|–|\s-\s|:)\s+(.+)$/.exec(trimmed);
  if (!m) return { text: content, changed: false };

  const rawTerm = m[1].trim();
  const rawSep = m[2].trim();
  const desc = m[3].trim();
  if (!rawTerm || !desc) return { text: content, changed: false };
  // Guard: term should be concise (1–6 words, <= 48 chars) and not look like a full sentence
  const words = rawTerm.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 6 || rawTerm.length > 48) {
    return { text: content, changed: false };
  }
  if (/[.?!]/.test(rawTerm) || /\*/.test(rawTerm)) {
    return { text: content, changed: false };
  }

  let sep = rawSep;
  if (rules.normalizeSep === 'arrow') {
    sep = '→';
  } else if (rules.normalizeSep === 'dash') {
    sep = '-';
  } else if (rawSep === '->' && rules.convertArrows) {
    sep = '→';
  }

  const out = sep === ':' ? `**${rawTerm}:** ${desc}` : `**${rawTerm}** ${sep} ${desc}`;
  return { text: out, changed: out !== trimmed };
}

function formatSingleLineInline(line, rules) {
  const changes = [];
  if (!line || !line.trim()) return { text: line, changes };
  const trimmed = line.trim();
  // Skip headings, blockquotes/callouts, tables, horizontal rules, fences
  if (/^(?:#{1,6}\s|>|\||---+|\*\*\*+|___+|```|~~~)/.test(trimmed)) {
    return { text: line, changes };
  }

  let out = line.replace(/[ \t]+$/, '');
  if (out !== line) changes.push('whitespace');

  if (rules.fixBrokenEmphasis) {
    const fixed = transformSafeInline(out, fixBrokenEmphasisInText);
    if (fixed !== out) {
      out = fixed;
      changes.push('emphasis');
    }
  }

  if (rules.convertArrows) {
    const arrowed = transformSafeInline(out, convertArrowsInText);
    if (arrowed !== out) {
      out = arrowed;
      changes.push('arrows');
    }
  }

  if (rules.boldLeadIns) {
    const bm = /^(\s*(?:[-*+]|\d+\.)\s+)(.*)$/.exec(out);
    if (bm) {
      const lead = applyLeadInFormatting(bm[2], rules);
      if (lead.changed) {
        out = bm[1] + lead.text;
        changes.push('lead-ins');
      }
    }
  }

  return { text: out, changes };
}

function splitSentencesSmart(text) {
  if (!text) return [];
  // Protect inline spans with placeholders so periods inside links/code/math don't split
  const tokens = [];
  const masked = text.replace(STYLE_INLINE_PROTECT_RE, (m) => {
    const id = `__ASTRO_TOK_${tokens.length}__`;
    tokens.push(m);
    return id;
  });

  const sentences = [];
  let start = 0;
  for (let i = 0; i < masked.length; i++) {
    const ch = masked[i];
    if (ch !== '.' && ch !== '?' && ch !== '!') continue;
    // Skip decimals like 3.5 or ellipsis ...
    if (ch === '.' && (/\d/.test(masked[i - 1] || '') && /\d/.test(masked[i + 1] || ''))) continue;
    if (ch === '.' && masked[i + 1] === '.') continue;
    // Must be followed by whitespace + uppercase/quote/bullet/asterisk/token
    const rest = masked.slice(i + 1);
    const spaceMatch = /^\s+([A-Z"'(★*]|__ASTRO_TOK_)/.exec(rest);
    if (!spaceMatch) continue;
    // Skip abbreviations like e.g., i.e., Dr., vs., et al., Fig.
    if (ch === '.') {
      const before = masked.slice(start, i);
      if (STYLE_ABBREV_RE.test(before)) continue;
    }
    const piece = masked.slice(start, i + 1).trim();
    if (piece) sentences.push(piece);
    start = i + 1;
  }
  const tail = masked.slice(start).trim();
  if (tail) sentences.push(tail);

  return sentences.map(s => s.replace(/__ASTRO_TOK_(\d+)__/g, (_, idx) => tokens[Number(idx)] || ''));
}

function isPlainProseLine(line) {
  const t = line.trim();
  if (!t) return false;
  if (/^(?:#{1,6}\s|>|\||[-*+]\s|\d+\.\s|---+|\*\*\*+|___+|```|~~~|!\[\[|!\[|<[a-zA-Z/])/.test(t)) return false;
  return true;
}

function isShortHeadingCandidate(line) {
  const t = line.trim();
  if (!t || t.length > 64) return false;
  if (/[.?!:;→←—–]$/.test(t)) return false;
  if (/^\s*[-*+\d]/.test(t)) return false;
  if (/(?:→|->|—|–|:|\s-\s)/.test(t)) return false;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length < 1 || words.length > 8) return false;
  return /^[A-Z0-9*]/.test(t);
}

function extractExampleCue(text) {
  const m = /^(?:[-*+]\s+)?(?:for\s+example[,:]?|e\.g\.[,:]?|example\s*[:.-]|ex\.\s*|ex:\s*)\s*(.+)$/i.exec(text.trim());
  if (!m || !m[1].trim()) return null;
  let body = m[1].trim();
  body = body.charAt(0).toUpperCase() + body.slice(1);
  return body;
}

function extractImportantCue(text) {
  const m = /^(?:!!\s+|important\s*[:!-]\s*|key\s+takeaway\s*[:!-]\s*)(.+)$/i.exec(text.trim());
  if (!m || !m[1].trim()) return null;
  return m[1].trim();
}

function formatMarkdownLocal(text, rawRules) {
  const rules = Object.assign({}, DEFAULT_STYLE_LEARNER.rules, rawRules || {});
  const normalizedInput = String(text || '').replace(/\r\n/g, '\n');
  const lines = normalizedInput.split('\n');
  const out = [];
  const counts = {
    arrows: 0,
    leadIns: 0,
    emphasis: 0,
    examples: 0,
    important: 0,
    structured: 0,
    whitespace: 0
  };

  let inFrontmatter = false;
  let inFence = false;
  let fenceChar = '';
  let inMathBlock = false;

  const formatSentenceItem = (sentence, targetOut) => {
    let s = sentence.trim();
    if (!s) return;
    if (rules.fixBrokenEmphasis) {
      const f = transformSafeInline(s, fixBrokenEmphasisInText);
      if (f !== s) { s = f; counts.emphasis++; }
    }
    if (rules.convertArrows) {
      const a = transformSafeInline(s, convertArrowsInText);
      if (a !== s) { s = a; counts.arrows++; }
    }
    if (rules.convertExampleCue) {
      const exBody = extractExampleCue(s);
      if (exBody) {
        targetOut.push('> [!example] Example');
        targetOut.push(`> ${exBody}`);
        counts.examples++;
        return;
      }
    }
    if (rules.convertImportantCue) {
      const impBody = extractImportantCue(s);
      if (impBody) {
        targetOut.push('> [!important] Important');
        targetOut.push(`> ${impBody}`);
        counts.important++;
        return;
      }
    }
    if (rules.boldLeadIns) {
      const lead = applyLeadInFormatting(s, rules);
      if (lead.changed) {
        s = lead.text;
        counts.leadIns++;
      }
    }
    targetOut.push(`- ${s}`);
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // 1. YAML Frontmatter (safe zone)
    if (i === 0 && trimmed === '---') {
      inFrontmatter = true;
      out.push(line);
      i++;
      continue;
    }
    if (inFrontmatter) {
      out.push(line);
      if (trimmed === '---' || trimmed === '...') inFrontmatter = false;
      i++;
      continue;
    }

    // 2. Fenced code blocks including astrolabe-* / dsm (safe zone)
    const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar && trimmed === fenceMatch[1]) {
        inFence = false;
        fenceChar = '';
      }
      out.push(line);
      i++;
      continue;
    }
    if (inFence) {
      out.push(line);
      i++;
      continue;
    }

    // 3. Multi-line $$ math block (safe zone)
    if (trimmed === '$$') {
      inMathBlock = !inMathBlock;
      out.push(line);
      i++;
      continue;
    }
    if (inMathBlock) {
      out.push(line);
      i++;
      continue;
    }

    // 4. Standalone example / important cues
    if (rules.convertExampleCue && !trimmed.startsWith('>')) {
      const exBody = extractExampleCue(trimmed);
      if (exBody) {
        let cleaned = exBody;
        if (rules.fixBrokenEmphasis) cleaned = transformSafeInline(cleaned, fixBrokenEmphasisInText);
        if (rules.convertArrows) cleaned = transformSafeInline(cleaned, convertArrowsInText);
        out.push('> [!example] Example');
        out.push(`> ${cleaned}`);
        counts.examples++;
        i++;
        continue;
      }
    }
    if (rules.convertImportantCue && !trimmed.startsWith('>')) {
      const impBody = extractImportantCue(trimmed);
      if (impBody) {
        let cleaned = impBody;
        if (rules.fixBrokenEmphasis) cleaned = transformSafeInline(cleaned, fixBrokenEmphasisInText);
        if (rules.convertArrows) cleaned = transformSafeInline(cleaned, convertArrowsInText);
        out.push('> [!important] Important');
        out.push(`> ${cleaned}`);
        counts.important++;
        i++;
        continue;
      }
    }

    // 5. Raw prose block structuring (converts pasted paragraphs / raw notes into your bullet outline)
    if (rules.structureProseBlocks && isPlainProseLine(line)) {
      const blockLines = [];
      let j = i;
      while (j < lines.length && isPlainProseLine(lines[j])) {
        // Stop collecting if this line is a standalone example/important cue after line 0
        if (j > i && ((rules.convertExampleCue && extractExampleCue(lines[j].trim())) || (rules.convertImportantCue && extractImportantCue(lines[j].trim())))) {
          break;
        }
        blockLines.push(lines[j].trim());
        j++;
      }

      const firstLine = blockLines[0];
      const joinedRest = blockLines.slice(1).join(' ');
      const fullJoined = blockLines.join(' ');
      const sentencesAll = splitSentencesSmart(fullJoined);

      // Case A: Short title line followed by prose paragraph(s)
      if (blockLines.length >= 2 && isShortHeadingCandidate(firstLine) && joinedRest.length > 40) {
        out.push(`### ${firstLine.replace(/^\*\*|\*\*$/g, '')}`);
        const bodySentences = splitSentencesSmart(joinedRest);
        for (const s of bodySentences) formatSentenceItem(s, out);
        counts.structured++;
        i = j;
        continue;
      }

      // Case B: Multi-line or multi-sentence raw paragraph -> bullet list
      if (sentencesAll.length >= 2 || blockLines.length >= 2 || fullJoined.length >= 110) {
        // If each line is already a distinct Term: desc or short point, process line-by-line; otherwise split sentences
        const allLinesAreShortPoints = blockLines.length >= 2 && blockLines.every(l => l.length < 115 && splitSentencesSmart(l).length <= 1);
        if (allLinesAreShortPoints) {
          for (const l of blockLines) formatSentenceItem(l, out);
        } else {
          for (const s of sentencesAll) formatSentenceItem(s, out);
        }
        counts.structured++;
        i = j;
        continue;
      }

      // Case C: Single plain line with a clear "Term: desc" or "Term -> desc" or "Term - desc"
      if (blockLines.length === 1) {
        const probe = applyLeadInFormatting(
          rules.convertArrows ? transformSafeInline(firstLine, convertArrowsInText) : firstLine,
          Object.assign({}, rules, { boldLeadIns: true })
        );
        if (probe.changed) {
          formatSentenceItem(firstLine, out);
          counts.structured++;
          i = j;
          continue;
        }
      }
    }

    // 6. Standard line-by-line inline cleanup (bullets, headings, callouts, short single lines)
    const res = formatSingleLineInline(line, rules);
    out.push(res.text);
    for (const c of res.changes) {
      if (c === 'arrows') counts.arrows++;
      else if (c === 'lead-ins') counts.leadIns++;
      else if (c === 'emphasis') counts.emphasis++;
      else if (c === 'whitespace') counts.whitespace++;
    }
    i++;
  }

  // Collapse 3+ consecutive blank lines into 2
  const collapsed = [];
  let blankRun = 0;
  for (const ln of out) {
    if (ln.trim() === '') {
      blankRun++;
      if (blankRun <= 2) collapsed.push('');
      else counts.whitespace++;
    } else {
      blankRun = 0;
      collapsed.push(ln);
    }
  }

  const output = collapsed.join('\n');
  const summary = [];
  if (counts.structured) summary.push(`${counts.structured} block${counts.structured > 1 ? 's' : ''} structured`);
  if (counts.arrows) summary.push(`${counts.arrows} arrow${counts.arrows > 1 ? 's' : ''}`);
  if (counts.leadIns) summary.push(`${counts.leadIns} bold lead-in${counts.leadIns > 1 ? 's' : ''}`);
  if (counts.emphasis) summary.push(`${counts.emphasis} emphasis fix${counts.emphasis > 1 ? 'es' : ''}`);
  if (counts.examples) summary.push(`${counts.examples} example box${counts.examples > 1 ? 'es' : ''}`);
  if (counts.important) summary.push(`${counts.important} important box${counts.important > 1 ? 'es' : ''}`);
  if (counts.whitespace && summary.length === 0) summary.push('whitespace cleaned');

  const changesCount = counts.structured + counts.arrows + counts.leadIns + counts.emphasis + counts.examples + counts.important + counts.whitespace;
  return { output, changesCount, summary, counts };
}

function analyzeStyleFromTexts(entries) {
  let unicodeArrows = 0;
  let asciiArrows = 0;
  let boldArrowLeads = 0;
  let boldDashLeads = 0;
  let boldColonLeads = 0;
  let plainLeads = 0;
  let boldCount = 0;
  let boldItalicCount = 0;
  let tabIndents = 0;
  let spaceIndents = 0;
  let brokenEmphasis = 0;
  const calloutCounts = {};
  let pinnedCount = 0;

  for (const entry of entries) {
    const w = entry.weight || 1;
    if (entry.isPinned) pinnedCount++;
    const lines = String(entry.content || '').replace(/\r\n/g, '\n').split('\n');
    let inFm = false;
    let inFence = false;
    let fenceChar = '';

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      if (i === 0 && trimmed === '---') { inFm = true; continue; }
      if (inFm) { if (trimmed === '---' || trimmed === '...') inFm = false; continue; }
      const fm = /^(`{3,}|~{3,})/.exec(trimmed);
      if (fm) {
        if (!inFence) { inFence = true; fenceChar = fm[1][0]; }
        else if (fm[1][0] === fenceChar && trimmed === fm[1]) { inFence = false; fenceChar = ''; }
        continue;
      }
      if (inFence || !trimmed) continue;

      // Indentation
      if (/^\t+[-*+]/.test(line)) tabIndents += w;
      else if (/^ {2,}[-*+]/.test(line)) spaceIndents += w;

      // Callouts
      const cm = /^>\s*\[!([a-zA-Z0-9_-]+)/.exec(trimmed);
      if (cm) {
        const type = cm[1].toLowerCase();
        calloutCounts[type] = (calloutCounts[type] || 0) + w;
      }

      // Arrows
      const uMatches = line.match(/[→←↔]/g);
      if (uMatches) unicodeArrows += uMatches.length * w;
      const aMatches = line.match(/(?<![-<])->(?!>)|(?<!<)<-(?![->])/g);
      if (aMatches) asciiArrows += aMatches.length * w;

      // Emphasis
      const biMatches = line.match(/(?<!\*)\*\*\*[^*\n]+?\*\*\*(?!\*)/g);
      if (biMatches) boldItalicCount += biMatches.length * w;
      const bMatches = line.match(/(?<!\*)\*\*[^*\n]+?\*\*(?!\*)/g);
      if (bMatches) boldCount += bMatches.length * w;
      if (/(?<!\*)\*\*[^*\n]+?\*\*\*(?!\*)|(?<!\*)\*\*\*[^*\n]+?\*\*(?!\*)/.test(line)) {
        brokenEmphasis += w;
      }

      // Bullet lead-ins
      const bm = /^\s*[-*+]\s+(.*)$/.exec(line);
      if (bm) {
        const body = bm[1].trim();
        if (/^\*\*[^*\n]+\*\*\s*→/.test(body)) boldArrowLeads += w;
        else if (/^\*\*[^*\n]+\*\*\s*[-—–]\s/.test(body)) boldDashLeads += w;
        else if (/^\*\*[^*\n]+\*\*:\s/.test(body) || /^\*\*[^*\n]+:\*\*\s/.test(body)) boldColonLeads += w;
        else if (/^[^*\n]{2,40}\s*(?:→|->|\s-\s|:)\s+\S/.test(body)) plainLeads += w;
      }
    }
  }

  const totalArrows = unicodeArrows + asciiArrows;
  const arrowRatio = totalArrows > 0 ? Math.round((unicodeArrows / totalArrows) * 100) : 100;

  const totalBoldLeads = boldArrowLeads + boldDashLeads + boldColonLeads;
  const totalLeads = totalBoldLeads + plainLeads;
  const boldLeadRatio = totalLeads > 0 ? Math.round((totalBoldLeads / totalLeads) * 100) : 85;

  let preferredSep = 'arrow';
  if (boldDashLeads > boldArrowLeads * 1.4 && unicodeArrows < boldDashLeads) {
    preferredSep = 'dash';
  }

  const topCallouts = Object.entries(calloutCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([type]) => type);

  const recommendedRules = {
    convertArrows: totalArrows === 0 ? true : unicodeArrows >= asciiArrows * 0.4,
    boldLeadIns: totalLeads === 0 ? true : totalBoldLeads >= plainLeads * 0.35,
    normalizeSep: preferredSep,
    fixBrokenEmphasis: true,
    convertExampleCue: topCallouts.includes('example') || Object.keys(calloutCounts).length === 0
  };

  const stats = {
    filesScanned: entries.length,
    pinnedCount,
    scannedAt: new Date().toISOString(),
    arrowRatio,
    boldLeadRatio,
    preferredSep,
    topCallouts,
    indentStyle: tabIndents >= spaceIndents ? 'tabs' : 'spaces',
    usesBoldItalic: boldItalicCount > 0,
    brokenEmphasisFound: brokenEmphasis
  };

  return { recommendedRules, stats };
}

function buildAiStyleSystemPrompt(styleLearner, pinnedExcerpts) {
  const rules = styleLearner.rules || DEFAULT_STYLE_LEARNER.rules;
  const stats = styleLearner.stats || {};
  const sep = rules.normalizeSep === 'dash' ? '-' : '→';
  const callouts = Array.isArray(stats.topCallouts) && stats.topCallouts.length
    ? stats.topCallouts.map(c => `[!${c}]`).join(', ')
    : '[!important], [!note], [!question], [!example], [!formula]';

  const lines = [
    'You are an Obsidian note formatter. Reformat the user\'s Markdown note or pasted text block to match their personal academic note-taking style.',
    '',
    'USER STYLE PROFILE:',
    `- Use clean ${stats.indentStyle === 'spaces' ? 'space' : 'tab'}-indented bullet outlines under concise # / ## / ### headings.`,
    rules.convertArrows ? '- Always use Unicode arrows (→, ←, ↔) instead of ASCII (->, <-).' : '- Keep arrow symbols as written.',
    rules.boldLeadIns ? `- Bold key lead-in terms before explanations using: - **Term** ${sep} explanation` : '- Keep bullet lead-ins natural.',
    stats.usesBoldItalic ? '- Use **bold** for key terms/names and ***bold-italic*** sparingly for core definitions or main takeaways.' : '- Use **bold** for key terms and concepts.',
    `- Preferred Obsidian callouts: ${callouts}. Use compact > [!example] blocks for concrete examples and > [!important] for exam-critical takeaways.`,
    rules.structureProseBlocks ? '- If given raw pasted paragraphs or walls of text, break them cleanly into structured headings, concise bullets, and bold lead-ins.' : '',
    '',
    'STRICT RULES:',
    '1. Preserve ALL factual content, numbers, names, and meaning. Do NOT invent new facts.',
    '2. Keep any YAML frontmatter, LaTeX math ($...$, $$...$$), wikilinks ([[...]]), and fenced code blocks (especially ```astrolabe-*``` or ```dsm```) completely intact.',
    '3. Return ONLY the formatted Markdown. Do NOT wrap the entire response in a ```markdown code fence or add commentary.'
  ].filter(Boolean);

  if (Array.isArray(pinnedExcerpts) && pinnedExcerpts.length > 0) {
    lines.push('', 'GOLD-STANDARD EXAMPLES OF THE USER\'S OWN NOTES (match this formatting rhythm):');
    pinnedExcerpts.forEach((ex, idx) => {
      lines.push(`--- Example ${idx + 1}: ${ex.name} ---`, ex.snippet, '--- End Example ---');
    });
  }

  return lines.join('\n');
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
    this.data.styleLearner = normalizeStyleLearnerSettings(saved && saved.styleLearner);
    this.data.aiPolish = normalizeAiPolishSettings(saved && saved.aiPolish);
    if (!this.data.fileIcons || typeof this.data.fileIcons !== 'object') this.data.fileIcons = {};
    if (typeof this.data.showFileIcons !== 'boolean') this.data.showFileIcons = true;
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
    if (!this.data._diagramsInitialized) {
      for (const id of ['flow', 'board']) {
        if (!this.data.toolbarItems.includes(id)) {
          const idx = this.data.toolbarItems.indexOf('dsm');
          if (idx >= 0) this.data.toolbarItems.splice(idx + 1, 0, id);
          else this.data.toolbarItems.unshift(id);
        }
      }
      for (const sh of [{ trigger: 'flow:', type: 'flow', title: 'Flowchart' }, { trigger: 'board:', type: 'board', title: 'Whiteboard' }]) {
        if (!this.data.shorthands.some(s => s && s.type === sh.type)) this.data.shorthands.push(sh);
      }
      this.data._diagramsInitialized = true;
      this.saveData(this.data);
    }
    if (!this.data._formulaInitialized) {
      if (!this.data.shorthands.some(s => s && s.type === 'formula')) {
        this.data.shorthands.push({ trigger: 'eq:', type: 'formula', title: 'Formula' });
      }
      this.data._formulaInitialized = true;
      this.saveData(this.data);
    }
    if (!this.data._styleLearnerInitialized) {
      if (!this.data.toolbarItems.includes('format-style')) {
        const hlIdx = this.data.toolbarItems.indexOf('highlight');
        if (hlIdx >= 0) this.data.toolbarItems.splice(hlIdx + 1, 0, 'format-style');
        else this.data.toolbarItems.push('format-style');
      }
      this.data._styleLearnerInitialized = true;
      this.saveData(this.data);
    }
    this._lastSpaceAt = 0;
    this._lastEnterAt = 0;
    this._expandingShorthand = false;
    this._liveCleaning = false;
    this.popoverEl = null;
    this.barEl = null;
    this.contextBtnEl = null;
    this.observer = null;
    this.openAdjustKeys = new Set();
    this.studyDsmKeys = new Set();
    this.flowState = new Map();
    this.boardState = new Map();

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

    for (const lang of ['astrolabe-flow', 'aster-flow']) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const widget = new AstrolabeFlowWidget(this, source, el, ctx);
        const child = new MarkdownRenderChild(el);
        child.register(() => widget.destroy());
        ctx.addChild(child);
        widget.render();
      });
    }

    for (const lang of ['astrolabe-board', 'aster-board']) {
      this.registerMarkdownCodeBlockProcessor(lang, (source, el, ctx) => {
        const widget = new AstrolabeBoardWidget(this, source, el, ctx);
        const child = new MarkdownRenderChild(el);
        child.register(() => widget.destroy());
        ctx.addChild(child);
        widget.render();
      });
    }

    this.registerView(BOARD_VIEW_TYPE, (leaf) => new AstrolabeBoardView(leaf, this));
    this.registerExtensions(['board'], BOARD_VIEW_TYPE);
    this.registerView(AI_SIDEBAR_VIEW_TYPE, (leaf) => new AstrolabeAiSidebarView(leaf, this));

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

    // Ribbon button opens Astrolabe AI Study & Revision Sidebar
    this.addRibbonIcon('bot', 'Open Astrolabe AI Study Sidebar', () => {
      this.openAiSidebar();
    });

    this.addCommand({
      id: 'open-ai-sidebar',
      name: 'Open Astrolabe AI Study Sidebar',
      callback: () => this.openAiSidebar()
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
      id: 'format-with-style',
      name: 'Format note / selection with my style',
      callback: () => this.openFormatStyleModal()
    });

    this.addCommand({
      id: 'rescan-vault-style',
      name: 'Rescan vault to update my style profile',
      callback: () => this.analyzeVaultStyle(false)
    });

    this.addCommand({
      id: 'insert-flow',
      name: 'Insert flowchart (builder)',
      callback: () => this.openInsertFlowPopover()
    });

    this.addCommand({
      id: 'insert-board',
      name: 'Insert whiteboard (builder)',
      callback: () => this.openInsertBoardPopover()
    });

    this.addCommand({
      id: 'new-board-file',
      name: 'New whiteboard file (opens in a tab)',
      callback: async () => {
        const view = this.getActiveMarkdownView();
        const f = view && view.file;
        const folder = (this.data.boardFolder || '').trim() || (f && f.parent && f.parent.path !== '/' ? f.parent.path : '');
        const file = await this.createBoardFile(folder, 'Whiteboard');
        this.app.workspace.getLeaf('tab').openFile(file);
      }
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
      id: 'quick-flow',
      name: 'Callout: Flowchart (editable diagram)',
      editorCallback: (editor) => this.insertQuickFlow(editor)
    });

    this.addCommand({
      id: 'quick-board',
      name: 'Callout: Whiteboard (freeform canvas)',
      editorCallback: (editor) => this.insertQuickBoard(editor)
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
      this.updateBarVisibility();
      this.refreshContextChip();
      this.positionStudioBar();
      this.scheduleScan();
    }));
    this.registerEvent(this.app.workspace.on('layout-change', () => {
      this.updateBarVisibility();
      this.positionStudioBar();
      this.scheduleScan();
      this.scheduleExplorerDecorate();
    }));
    this.registerEvent(this.app.workspace.on('editor-change', (editor) => {
      this.tryExpandShorthand(editor);
      this.tryLiveCleanOnEnter(editor);
      this.refreshContextChip();
      this.scheduleScan();
    }));

    this.registerEvent(this.app.workspace.on('file-menu', (menu, file) => {
      if (!file || !file.path) return;
      menu.addItem((item) => {
        item
          .setTitle('Astrolabe: Icon & color…')
          .setIcon('sparkles')
          .onClick(() => this.openFileIconPicker(file));
      });
    }));

    this.registerEvent(this.app.vault.on('rename', (file, oldPath) => {
      if (!file || !oldPath || !this.data.fileIcons) return;
      const map = this.data.fileIcons;
      let changed = false;
      if (map[oldPath]) {
        map[file.path] = map[oldPath];
        delete map[oldPath];
        changed = true;
      }
      const oldPrefix = oldPath + '/';
      for (const key of Object.keys(map)) {
        if (key.startsWith(oldPrefix)) {
          map[file.path + key.slice(oldPath.length)] = map[key];
          delete map[key];
          changed = true;
        }
      }
      if (changed) {
        this.saveData(this.data);
        this.scheduleExplorerDecorate();
      }
    }));

    this.registerEvent(this.app.vault.on('create', () => {
      this.scheduleExplorerDecorate();
    }));

    this.registerEvent(this.app.vault.on('delete', (file) => {
      if (!file || !file.path || !this.data.fileIcons) return;
      if (this.data.fileIcons[file.path]) {
        delete this.data.fileIcons[file.path];
        this.saveData(this.data);
      }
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
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        this._lastEnterAt = Date.now();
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
      this._mutatingDom = false;
      this._iconSvgCache = new Map();
      this.positionStudioBar();
      this.scanAndDecorateBlocks();
      this.decorateFileExplorer();
      this.refreshContextChip();
      this.observer = new MutationObserver((mutations) => {
        if (this._mutatingDom) return;
        let needBlocks = false;
        let needExplorer = false;
        for (let i = 0; i < mutations.length; i++) {
          const t = mutations[i].target;
          if (!t || t.nodeType !== 1) continue;
          // Ignore our own UI, SVG canvas strokes, and CodeMirror cursor/selection churn
          if (t.closest && t.closest('.aster-board, .aster-flow, .aster-studio-bar, .aster-popover, .aster-nav-icon, .cm-cursorLayer, .cm-selectionLayer')) {
            continue;
          }
          if (!needExplorer && t.closest && t.closest('.workspace-leaf-content[data-type="file-explorer"], .nav-files-container')) {
            needExplorer = true;
          } else if (!needBlocks && t.closest && t.closest('.workspace-split.mod-root .view-content')) {
            needBlocks = true;
          }
          if (needBlocks && needExplorer) break;
        }
        if (needBlocks) this.scheduleScan();
        if (needExplorer) this.scheduleExplorerDecorate();
      });
      this.observer.observe(document.body, { childList: true, subtree: true });
      window.setTimeout(() => { this.positionStudioBar(); this.scheduleExplorerDecorate(); }, 500);
      window.setTimeout(() => { this.positionStudioBar(); this.scheduleExplorerDecorate(); }, 1500);
    });
  }

  onunload() {
    this.closePopover();
    if (this._scanTimer) { window.clearTimeout(this._scanTimer); this._scanTimer = null; }
    if (this._expTimer) { window.clearTimeout(this._expTimer); this._expTimer = null; }
    document.body.classList.remove('astrolabe-bar-top');
    if (this.barEl) this.barEl.remove();
    if (this.observer) this.observer.disconnect();
    document.querySelectorAll('.aster-inline-trigger, .aster-resize-badge, .aster-nav-icon').forEach(el => el.remove());
  }

  scheduleScan() {
    if (this._scanTimer) return;
    this._scanTimer = window.setTimeout(() => {
      this._scanTimer = null;
      this._mutatingDom = true;
      try {
        this.positionStudioBar();
        this.scanAndDecorateBlocks();
      } finally {
        this._mutatingDom = false;
        if (this.observer) this.observer.takeRecords();
      }
    }, 220);
  }

  scheduleExplorerDecorate() {
    if (this._expTimer) return;
    this._expTimer = window.setTimeout(() => {
      this._expTimer = null;
      this.decorateFileExplorer();
    }, 220);
  }

  // =========================================================================
  // File Explorer Icons & Custom Colors
  // =========================================================================

  getDefaultExplorerIcon(path, isFolder, isCollapsed) {
    if (isFolder) return isCollapsed ? 'folder' : 'folder-open';
    const ext = (path.split('.').pop() || '').toLowerCase();
    if (ext === 'md') return 'file-text';
    if (ext === 'board') return 'pencil-ruler';
    if (ext === 'base') return 'table';
    if (ext === 'canvas') return 'layout-dashboard';
    if (ext === 'pdf') return 'book-open';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'].includes(ext)) return 'image';
    if (['mp3', 'wav', 'm4a', 'ogg', 'flac'].includes(ext)) return 'file-audio';
    if (['mp4', 'mov', 'webm', 'mkv'].includes(ext)) return 'file-video';
    return 'file';
  }

  getCachedIconSvg(iconName, fallback) {
    if (!this._iconSvgCache) this._iconSvgCache = new Map();
    if (this._iconSvgCache.has(iconName)) return this._iconSvgCache.get(iconName);
    const tmp = document.createElement('span');
    setIcon(tmp, iconName);
    if (!tmp.querySelector('svg') && fallback) setIcon(tmp, fallback);
    const html = tmp.innerHTML;
    this._iconSvgCache.set(iconName, html);
    return html;
  }

  findInheritedExplorerStyle(path, customMap) {
    if (!path || !customMap) return null;
    let idx = path.lastIndexOf('/');
    while (idx > 0) {
      const parent = path.slice(0, idx);
      const entry = customMap[parent];
      if (entry && entry.inheritChildren && entry.color) return entry;
      idx = parent.lastIndexOf('/');
    }
    return null;
  }

  decorateFileExplorer() {
    const enabled = this.data.showFileIcons !== false;
    const explorers = document.querySelectorAll('.workspace-leaf-content[data-type="file-explorer"]');
    if (!explorers.length) return;

    const customMap = this.data.fileIcons || {};
    const globalColor = (this.data.fileIconColor || '').trim();
    const globalFill = this.data.fileIconFill || 'soft';
    const globalBg = this.data.fileBgStyle || 'pill';

    this._mutatingDom = true;
    try {
      explorers.forEach((exp) => {
        // Skip hidden/closed sidebar panes on mobile so we never waste CPU offscreen
        if (exp.offsetWidth === 0 && exp.offsetHeight === 0) return;
        const titles = exp.querySelectorAll('.nav-folder-title[data-path], .nav-file-title[data-path]');
        for (let i = 0; i < titles.length; i++) {
          const titleEl = titles[i];
          const path = titleEl.getAttribute('data-path');
          if (!path) continue;
          const contentEl = titleEl.querySelector('.nav-folder-title-content, .nav-file-title-content');
          if (!contentEl) continue;

          const custom = customMap[path] || null;
          const inherited = (!custom || !custom.color) ? this.findInheritedExplorerStyle(path, customMap) : null;
          let iconEl = titleEl.querySelector(':scope > .aster-nav-icon');
          const isFolder = titleEl.classList.contains('nav-folder-title');
          const folderWrap = isFolder ? titleEl.parentElement : null;

          if (!enabled && !custom && !inherited) {
            if (iconEl) iconEl.remove();
            contentEl.style.removeProperty('color');
            titleEl.classList.remove('aster-has-pill');
            titleEl.style.removeProperty('--aster-item-color');
            if (folderWrap) {
              folderWrap.classList.remove('aster-has-group');
              folderWrap.style.removeProperty('--aster-item-color');
            }
            continue;
          }

          const isCollapsed = isFolder && folderWrap && folderWrap.classList.contains('is-collapsed');
          const iconName = (custom && custom.icon) || this.getDefaultExplorerIcon(path, isFolder, isCollapsed);
          const ownColor = (custom && custom.color) || '';
          const color = ownColor || (inherited && inherited.color) || globalColor || '';
          const fillMode = (custom && custom.fill) || (inherited && inherited.fill) || globalFill || 'outline';
          const bgMode = ownColor ? ((custom && custom.bgStyle) || globalBg || 'none') : 'none';
          const colorLabel = !!(custom && custom.colorLabel && ownColor);
          const showGroup = !!(isFolder && !isCollapsed && ownColor && bgMode === 'group');
          const showPill = !!(ownColor && (bgMode === 'pill' || (bgMode === 'group' && (!isFolder || isCollapsed))));
          const sig = `${iconName}|${color}|${fillMode}|${colorLabel ? 1 : 0}|${showPill ? 1 : 0}|${showGroup ? 1 : 0}`;

          if (iconEl && iconEl.dataset.asterSig === sig) continue;

          if (!iconEl) {
            iconEl = document.createElement('span');
            iconEl.className = 'aster-nav-icon';
            titleEl.insertBefore(iconEl, contentEl);
          }

          iconEl.dataset.asterSig = sig;
          iconEl.classList.toggle('is-colored', !!color);
          iconEl.classList.toggle('is-fill-outline', fillMode === 'outline');
          iconEl.classList.toggle('is-fill-soft', fillMode === 'soft');
          iconEl.classList.toggle('is-fill-solid', fillMode === 'solid');

          if (color) iconEl.style.color = color;
          else iconEl.style.removeProperty('color');

          if (/^[a-z0-9-]+$/i.test(iconName)) {
            iconEl.classList.remove('is-emoji');
            iconEl.innerHTML = this.getCachedIconSvg(iconName, isFolder ? 'folder' : 'file-text');
          } else {
            iconEl.textContent = iconName;
            iconEl.classList.add('is-emoji');
          }

          if (colorLabel) contentEl.style.color = ownColor;
          else contentEl.style.removeProperty('color');

          if (showPill) {
            titleEl.style.setProperty('--aster-item-color', ownColor);
            titleEl.classList.add('aster-has-pill');
          } else {
            titleEl.classList.remove('aster-has-pill');
            titleEl.style.removeProperty('--aster-item-color');
          }

          if (folderWrap) {
            if (showGroup) {
              folderWrap.style.setProperty('--aster-item-color', ownColor);
              folderWrap.classList.add('aster-has-group');
            } else {
              folderWrap.classList.remove('aster-has-group');
              folderWrap.style.removeProperty('--aster-item-color');
            }
          }
        }
      });
    } finally {
      this._mutatingDom = false;
      if (this.observer) this.observer.takeRecords();
    }
  }

  openFileIconPicker(file) {
    new AstrolabeIconPickerModal(this.app, this, file).open();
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
      } else if (match.type === 'flow') {
        const block = this.flowBlockText('Flowchart', 'basic') + '\n';
        editor.replaceRange(block, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + block.split('\n').length - 1, ch: 0 });
      } else if (match.type === 'board') {
        const block = this.boardBlockText() + '\n';
        editor.replaceRange(block, rangeFrom, rangeTo);
        editor.setCursor({ line: from.line + block.split('\n').length - 1, ch: 0 });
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
  // Personal Style Learner: Live Cleaner, Vault Analyzer & Optional AI Polish
  // =========================================================================

  tryLiveCleanOnEnter(editor) {
    const sl = this.data.styleLearner;
    if (!editor || !sl || !sl.liveOnEnter || this._liveCleaning || this._expandingShorthand) return;
    // Only trigger immediately after a genuine Enter keystroke so Ctrl+Z undo never re-triggers
    if (Date.now() - this._lastEnterAt > 180) return;

    const cursor = editor.getCursor();
    if (!cursor || cursor.line <= 0) return;
    const prevLineIdx = cursor.line - 1;
    if (this.isInsideCodeOrFrontmatter(editor, prevLineIdx)) return;

    const prevLine = editor.getLine(prevLineIdx);
    if (!prevLine || !prevLine.trim()) return;

    const fastRules = Object.assign({}, sl.rules, {
      structureProseBlocks: false,
      convertExampleCue: false,
      convertImportantCue: false
    });
    const res = formatSingleLineInline(prevLine, fastRules);
    if (res.text === prevLine) return;

    this._liveCleaning = true;
    this._lastEnterAt = 0;
    try {
      editor.replaceRange(
        res.text,
        { line: prevLineIdx, ch: 0 },
        { line: prevLineIdx, ch: prevLine.length }
      );
    } finally {
      window.setTimeout(() => { this._liveCleaning = false; }, 35);
    }
  }

  async analyzeVaultStyle(silent) {
    const sl = this.data.styleLearner;
    const folderPrefix = (sl.folder || '').trim().replace(/^\/+|\/+$/g, '');
    const pinnedSet = new Set(Array.isArray(sl.pinnedNotes) ? sl.pinnedNotes : []);

    const allMd = this.app.vault.getMarkdownFiles();
    const candidates = allMd.filter(f => {
      if (pinnedSet.has(f.path)) return true;
      if (!folderPrefix) return true;
      return f.path === folderPrefix || f.path.startsWith(folderPrefix + '/');
    });

    if (candidates.length === 0) {
      if (!silent) new Notice(folderPrefix ? `No Markdown notes found in "${folderPrefix}".` : 'No Markdown notes found in vault.');
      return null;
    }

    // Cap scan to 120 most recently modified notes + all pinned notes so it stays instant
    candidates.sort((a, b) => {
      const ap = pinnedSet.has(a.path) ? 1 : 0;
      const bp = pinnedSet.has(b.path) ? 1 : 0;
      if (ap !== bp) return bp - ap;
      return (b.stat && b.stat.mtime || 0) - (a.stat && a.stat.mtime || 0);
    });
    const selected = candidates.slice(0, 120);

    const entries = [];
    for (const file of selected) {
      try {
        const content = await this.app.vault.cachedRead(file);
        const isPinned = pinnedSet.has(file.path);
        entries.push({ path: file.path, content, weight: isPinned ? 3 : 1, isPinned });
      } catch (_) {}
    }

    const { recommendedRules, stats } = analyzeStyleFromTexts(entries);
    const locked = sl.lockedRules || {};
    for (const [key, val] of Object.entries(recommendedRules)) {
      if (!locked[key]) sl.rules[key] = val;
    }
    sl.stats = stats;
    await this.saveData(this.data);

    if (!silent) {
      new Notice(`Astrolabe learned your style from ${stats.filesScanned} notes${stats.pinnedCount ? ` (${stats.pinnedCount} pinned)` : ''}.`);
    }
    return stats;
  }

  async readPinnedNoteExcerpts() {
    const sl = this.data.styleLearner;
    const pinned = Array.isArray(sl.pinnedNotes) ? sl.pinnedNotes.slice(0, 2) : [];
    const excerpts = [];
    for (const path of pinned) {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!file || file.children) continue;
      try {
        let raw = await this.app.vault.cachedRead(file);
        // Strip YAML frontmatter for cleaner few-shot examples
        raw = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
        if (raw) {
          excerpts.push({
            name: file.basename || path,
            snippet: raw.slice(0, 900)
          });
        }
      } catch (_) {}
    }
    return excerpts;
  }

  async fetchAvailableAiModels() {
    const ai = this.data.aiPolish || DEFAULT_AI_POLISH;
    const provider = ai.provider || 'gemini';
    const apiKey = (ai.apiKey || '').trim();
    const baseUrl = (ai.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    const isLocalOllama = provider === 'openai-compatible' && /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(baseUrl);

    if (!apiKey && !isLocalOllama) {
      throw new Error('Enter your API key first before fetching models.');
    }

    if (provider === 'gemini') {
      const resp = await requestUrl({
        url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey },
        throw: false
      });
      if (resp.status >= 400) {
        const msg = (resp.json && resp.json.error && resp.json.error.message) || `Gemini ListModels error (${resp.status})`;
        throw new Error(msg);
      }
      const list = (resp.json && Array.isArray(resp.json.models)) ? resp.json.models : [];
      const ids = list
        .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => String(m.name || '').replace(/^models\//, ''))
        .filter(id => id && !/(?:embedding|imagen|veo|tts|audio|live|aqa|robotics|computer-use)/i.test(id));
      // Sort newest Gemini versions first (3.x -> 2.5 -> 2.0 -> others)
      ids.sort((a, b) => {
        const score = (s) => (/gemini-3/i.test(s) ? 300 : /gemini-2\.5/i.test(s) ? 250 : /gemini-2/i.test(s) ? 200 : 100) + (/flash/i.test(s) ? 10 : 0);
        const diff = score(b) - score(a);
        return diff !== 0 ? diff : a.localeCompare(b);
      });
      return ids;
    }

    const headers = {};
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    const resp = await requestUrl({
      url: `${baseUrl}/models`,
      method: 'GET',
      headers,
      throw: false
    });
    if (resp.status >= 400) {
      const msg = (resp.json && resp.json.error && resp.json.error.message) || `List models error (${resp.status})`;
      throw new Error(msg);
    }
    const raw = (resp.json && (resp.json.data || resp.json.models)) || [];
    return raw
      .map(m => (typeof m === 'string' ? m : (m.id || m.name || '')))
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
  }

  async formatMarkdownWithAI(text, onProgress, customInstruction) {
    const emit = (pct, msg) => {
      if (typeof onProgress === 'function') {
        try { onProgress(pct, msg); } catch (_) {}
      }
    };
    const ai = this.data.aiPolish || DEFAULT_AI_POLISH;
    const provider = ai.provider || 'gemini';
    const apiKey = (ai.apiKey || '').trim();
    const model = (ai.model || (provider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini')).trim();
    const baseUrl = (ai.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
    const steer = String(customInstruction || '').trim();

    emit(10, `Preparing ${text.split('\n').length} lines (${text.length.toLocaleString()} chars) for ${provider} · ${model}`);
    if (steer) emit(15, `Custom instruction: "${steer}"`);

    const isLocalOllama = provider === 'openai-compatible' && /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(baseUrl);
    if (!apiKey && !isLocalOllama) {
      emit(0, 'ERROR: Missing API key in Settings → Astrolabe → Optional AI Polish.');
      throw new Error('Add your API key in Settings → Astrolabe → Personal Style Learner to use AI Polish.');
    }

    emit(22, 'Reading pinned reference notes for style examples…');
    const pinnedExcerpts = await this.readPinnedNoteExcerpts();
    emit(30, pinnedExcerpts.length
      ? `Loaded ${pinnedExcerpts.length} pinned example(s): ${pinnedExcerpts.map(e => e.name).join(', ')}`
      : 'No pinned reference notes set — using learned style rules only.');

    let systemPrompt = buildAiStyleSystemPrompt(this.data.styleLearner, pinnedExcerpts);
    if (steer) {
      systemPrompt += `\n\nUSER CUSTOM INSTRUCTION (follow this carefully while preserving all facts):\n- ${steer}`;
    }
    const t0 = Date.now();
    let output = '';

    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      emit(38, `POST generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`);
      const resp = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: { temperature: 0.2 }
        }),
        throw: false
      });
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      emit(90, `HTTP ${resp.status} received in ${sec}s`);
      if (resp.status >= 400) {
        const msg = (resp.json && resp.json.error && resp.json.error.message) || `Gemini API error (${resp.status})`;
        emit(0, `ERROR (${resp.status}): ${msg}`);
        throw new Error(msg);
      }
      const cands = resp.json && resp.json.candidates;
      output = (cands && cands[0] && cands[0].content && cands[0].content.parts)
        ? cands[0].content.parts.map(p => p.text || '').join('')
        : '';
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
      emit(38, `POST ${baseUrl}/chat/completions (model: ${model})`);
      const resp = await requestUrl({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: text }
          ]
        }),
        throw: false
      });
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      emit(90, `HTTP ${resp.status} received in ${sec}s`);
      if (resp.status >= 400) {
        const msg = (resp.json && resp.json.error && resp.json.error.message) || `API error (${resp.status})`;
        emit(0, `ERROR (${resp.status}): ${msg}`);
        throw new Error(msg);
      }
      const choices = resp.json && resp.json.choices;
      output = (choices && choices[0] && choices[0].message && choices[0].message.content) || '';
    }

    emit(96, `Parsing output (${output.length.toLocaleString()} chars)…`);
    output = output.trim();
    // Unwrap accidental outer ```markdown ... ``` fence if model added one
    const fenced = /^```(?:markdown|md)?\r?\n([\s\S]*?)\r?\n```$/i.exec(output);
    if (fenced) output = fenced[1];
    if (!output) {
      emit(0, 'ERROR: Model returned an empty response.');
      throw new Error('AI returned an empty response.');
    }
    const totalSec = ((Date.now() - t0) / 1000).toFixed(1);
    emit(100, `Done! Formatted ${output.split('\n').length} lines in ${totalSec}s.`);
    return output;
  }

  async openAiSidebar() {
    const existing = this.app.workspace.getLeavesOfType(AI_SIDEBAR_VIEW_TYPE);
    if (existing.length > 0) {
      this.app.workspace.revealLeaf(existing[0]);
      return existing[0];
    }
    const leaf = this.app.workspace.getRightLeaf(false);
    if (!leaf) return null;
    await leaf.setViewState({ type: AI_SIDEBAR_VIEW_TYPE, active: true });
    this.app.workspace.revealLeaf(leaf);
    return leaf;
  }

  async chatWithAI(messages, opts) {
    const options = opts || {};
    const ai = this.data.aiPolish || DEFAULT_AI_POLISH;
    const provider = ai.provider || 'gemini';
    const apiKey = (ai.apiKey || '').trim();
    const model = (ai.model || (provider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini')).trim();
    const baseUrl = (ai.baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');

    const isLocalOllama = provider === 'openai-compatible' && /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(baseUrl);
    if (!apiKey && !isLocalOllama) {
      throw new Error('Add your API key in Settings → Astrolabe → Optional AI Polish to use the AI Sidebar.');
    }

    const pinnedExcerpts = await this.readPinnedNoteExcerpts();
    const sl = this.data.styleLearner || DEFAULT_STYLE_LEARNER;
    const sep = (sl.rules && sl.rules.normalizeSep === 'dash') ? '-' : '→';
    const sysLines = [
      'You are Astrolabe AI, a warm, concise, and sharp academic study & note-revision assistant inside Obsidian.',
      '',
      'CORE BEHAVIORS:',
      `- When shortening, revising, or formatting notes, match the user's personal Obsidian style: clean bullet outlines, **Term** ${sep} explanation lead-ins, **bold** for key concepts, ***bold-italic*** sparingly for core takeaways, Unicode arrows (→, ←), and compact callouts (> [!example], > [!important], > [!formula], > [!note]).`,
      '- When explaining something the user does not understand, give a clear, friendly ELI5-style step-by-step explanation with a concrete real-world example.',
      '- When quizzing, provide concise active-recall questions with clear answers.',
      '- Preserve all factual accuracy and keep LaTeX ($...$, $$...$$) and Markdown clean. Output clean Markdown ready to insert directly into Obsidian.'
    ];

    if (pinnedExcerpts.length > 0) {
      sysLines.push('', 'USER STYLE REFERENCE EXCERPT (match this rhythm when writing notes):');
      sysLines.push(pinnedExcerpts[0].snippet.slice(0, 650));
    }

    if (options.contextText && options.contextText.trim()) {
      const capped = options.contextText.trim().slice(0, 18000);
      const label = options.contextLabel || 'Active Note';
      sysLines.push('', `ATTACHED NOTE CONTEXT (${label}):`, '```markdown', capped, '```');
    }

    const systemPrompt = sysLines.join('\n');
    const cleanMsgs = (Array.isArray(messages) ? messages : [])
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-16);

    let output = '';
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const contents = cleanMsgs.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }));
      const resp = await requestUrl({
        url,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: { temperature: 0.35 }
        }),
        throw: false
      });
      if (resp.status >= 400) {
        const msg = (resp.json && resp.json.error && resp.json.error.message) || `Gemini API error (${resp.status})`;
        throw new Error(msg);
      }
      const cands = resp.json && resp.json.candidates;
      output = (cands && cands[0] && cands[0].content && cands[0].content.parts)
        ? cands[0].content.parts.map(p => p.text || '').join('')
        : '';
    } else {
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
      const apiMsgs = [{ role: 'system', content: systemPrompt }].concat(
        cleanMsgs.map(m => ({ role: m.role, content: m.content }))
      );
      const resp = await requestUrl({
        url: `${baseUrl}/chat/completions`,
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          temperature: 0.35,
          messages: apiMsgs
        }),
        throw: false
      });
      if (resp.status >= 400) {
        const msg = (resp.json && resp.json.error && resp.json.error.message) || `API error (${resp.status})`;
        throw new Error(msg);
      }
      const choices = resp.json && resp.json.choices;
      output = (choices && choices[0] && choices[0].message && choices[0].message.content) || '';
    }

    output = output.trim();
    if (!output) throw new Error('AI returned an empty response.');
    return output;
  }

  openFormatStyleModal() {
    const mv = this.getActiveMarkdownView();
    if (!mv || !mv.editor) {
      new Notice('Open a Markdown note to format with your style.');
      return;
    }
    const editor = mv.editor;
    const selection = editor.getSelection();
    const isSelection = !!selection && selection.trim().length > 0;
    const sourceText = isSelection ? selection : editor.getValue();
    if (!sourceText.trim()) {
      new Notice('Note is empty — nothing to format.');
      return;
    }

    const modal = new AstrolabeFormatModal(this.app, this, {
      isSelection,
      sourceText,
      onApply: (formatted) => {
        if (isSelection) {
          editor.replaceSelection(formatted);
        } else {
          const lastLine = editor.lineCount() - 1;
          const lastCh = editor.getLine(lastLine).length;
          editor.replaceRange(formatted, { line: 0, ch: 0 }, { line: lastLine, ch: lastCh });
        }
        new Notice(isSelection ? 'Formatted selection with your style (Ctrl+Z to undo).' : 'Formatted note with your style (Ctrl+Z to undo).');
      }
    });
    modal.open();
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
      const tip = tool.desc ? `${tool.label} — ${tool.desc}` : tool.label;
      b.setAttribute('aria-label', tip);
      b.title = tip;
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
          const altIcons = {
            'columns-2': 'columns',
            'workflow': 'git-branch',
            'pencil-ruler': 'pen-tool',
            'clipboard-list': 'list-checks',
            'square-sigma': 'braces',
            'wand-sparkles': 'wand-2',
            'bot': 'sparkles'
          };
          if (altIcons[tool.icon]) setIcon(iconWrap, altIcons[tool.icon]);
        }
        if (!iconWrap.querySelector('svg')) {
          const fallbacks = {
            'superscript': 'x²',
            'subscript': 'x₂',
            'math-block': '∑',
            'inline-math': 'fx',
            'clear-format': 'Tx',
            'format-style': '✦',
            'ai-sidebar': 'AI'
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

      const rightClick =
        tool.id === 'text-color' ? () => this.applyTextColor(this.data.lastTextColor) :
        tool.id === 'bg-color'   ? () => this.applyBgColor(this.data.lastBgColor) :
        null;
      bar.appendChild(mkIconBtn(tool, (b) => this.runToolbarTool(tool.id, b), rightClick));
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

    this.updateBarVisibility();
    this.refreshContextChip();
    this.positionStudioBar();
  }

  positionStudioBar() {
    if (!this.barEl || this.barEl.classList.contains('is-hidden')) return;

    // Never anchor to a left/right sidebar leaf — always anchor to the main editor root!
    const rootEl = document.querySelector('.workspace-split.mod-root');
    const activeRootLeaf =
      document.querySelector('.workspace-split.mod-root .workspace-leaf.mod-active .view-content') ||
      (this.getActiveMarkdownView() && this.getActiveMarkdownView().contentEl) ||
      rootEl;
    const lr = activeRootLeaf ? activeRootLeaf.getBoundingClientRect() : null;
    const rr = rootEl ? rootEl.getBoundingClientRect() : null;

    const barWidth = this.barEl.offsetWidth || 420;
    const halfW = barWidth / 2;
    const minLeft = Math.max(halfW + 10, rr ? rr.left + halfW + 10 : halfW + 10);
    const maxLeft = Math.min(window.innerWidth - halfW - 10, rr ? rr.right - halfW - 10 : window.innerWidth - halfW - 10);
    const clampX = (x) => {
      if (minLeft > maxLeft) return Math.round((minLeft + maxLeft) / 2);
      return Math.round(Math.max(minLeft, Math.min(maxLeft, x)));
    };

    const rawCenter = lr && lr.width > 120 ? lr.left + lr.width / 2 : (rr ? rr.left + rr.width / 2 : window.innerWidth / 2);

    if (this.data.toolbarPosition === 'bottom') {
      this.barEl.style.top = 'auto';
      this.barEl.style.bottom = '36px';
      this.barEl.style.left = `${clampX(rawCenter)}px`;
      return;
    }

    this.barEl.style.bottom = 'auto';
    // If Editing Toolbar is also enabled at top, dock snugly below it; otherwise top-center of active editor pane!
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
      this.barEl.style.left = `${clampX(centerX)}px`;
      return;
    }
    if (lr && lr.width > 120) {
      this.barEl.style.top = `${Math.round(lr.top + 8)}px`;
      this.barEl.style.left = `${clampX(rawCenter)}px`;
    } else {
      this.barEl.style.top = '88px';
      this.barEl.style.left = `${clampX(window.innerWidth / 2)}px`;
    }
  }

  isActiveRootMarkdown() {
    if (this.app.workspace.getActiveViewOfType(MarkdownView)) return true;
    const rootLeaf = document.querySelector('.workspace-split.mod-root .workspace-leaf.mod-active .workspace-leaf-content');
    if (rootLeaf) return rootLeaf.getAttribute('data-type') === 'markdown';
    return false;
  }

  updateBarVisibility() {
    if (!this.barEl) return;
    const shouldShow = !!this.data.showBar && this.isActiveRootMarkdown();
    this.barEl.classList.toggle('is-hidden', !shouldShow);
    document.body.classList.toggle('astrolabe-bar-top', shouldShow && this.data.toolbarPosition !== 'bottom');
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
      case 'flow':          return this.openInsertFlowPopover(anchorEl);
      case 'board':         return this.openInsertBoardPopover(anchorEl);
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
      case 'format-style':  return this.openFormatStyleModal();
      case 'ai-sidebar':    return this.openAiSidebar();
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
  // Flowchart & Whiteboard Builders + Standalone .board File Helper
  // =========================================================================

  flowBlockText(title, template, dir) {
    const d = dir === 'LR' ? 'LR' : 'TB';
    const t = (title || 'Flowchart').trim() || 'Flowchart';
    if (template === 'linear') {
      return [
        '```astrolabe-flow',
        `title: ${t}`,
        `dir: ${d}`,
        '---',
        'n1 | terminal | Start',
        'n2 | process | Step 1',
        'n3 | process | Step 2',
        'n4 | terminal | End',
        'n1 -> n2',
        'n2 -> n3',
        'n3 -> n4',
        '```'
      ].join('\n');
    }
    if (template === 'blank') {
      return [
        '```astrolabe-flow',
        `title: ${t}`,
        `dir: ${d}`,
        '---',
        'n1 | process | First step',
        '```'
      ].join('\n');
    }
    return [
      '```astrolabe-flow',
      `title: ${t}`,
      `dir: ${d}`,
      '---',
      'n1 | terminal | Start',
      'n2 | process | Assess',
      'n3 | decision | Criteria met?',
      'n4 | process | Action A',
      'n5 | process | Action B',
      'n1 -> n2',
      'n2 -> n3',
      'n3 -> n4 | yes',
      'n3 -> n5 | no',
      '```'
    ].join('\n');
  }

  boardBlockText(height, filePath) {
    const id = shortId();
    const h = height || 420;
    if (filePath) {
      return [
        '```astrolabe-board',
        `id: ${id}`,
        `file: ${filePath}`,
        `height: ${h}`,
        '```'
      ].join('\n');
    }
    return [
      '```astrolabe-board',
      `id: ${id}`,
      `height: ${h}`,
      'view: 40,40,1',
      '---',
      '```'
    ].join('\n');
  }

  insertQuickFlow(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    editor.replaceSelection(lead + this.flowBlockText('Flowchart', 'decision', 'TB') + '\n\n');
    editor.focus();
  }

  insertQuickBoard(editor) {
    const cursor = editor.getCursor('from');
    const needLead = editor.getLine(cursor.line).trim().length > 0;
    const lead = needLead ? '\n\n' : '';
    editor.replaceSelection(lead + this.boardBlockText(420) + '\n\n');
    editor.focus();
  }

  async createBoardFile(folder, baseName, initialContent) {
    const cleanFolder = (folder || '').trim().replace(/^\/+|\/+$/g, '');
    if (cleanFolder && !this.app.vault.getAbstractFileByPath(normalizePath(cleanFolder))) {
      await this.app.vault.createFolder(normalizePath(cleanFolder));
    }
    const cleanBase = (baseName || 'Whiteboard').replace(/[\\/:*?"<>|]/g, '').trim() || 'Whiteboard';
    let idx = 1;
    let candidate = cleanFolder ? `${cleanFolder}/${cleanBase}.board` : `${cleanBase}.board`;
    while (this.app.vault.getAbstractFileByPath(normalizePath(candidate))) {
      idx++;
      candidate = cleanFolder ? `${cleanFolder}/${cleanBase} ${idx}.board` : `${cleanBase} ${idx}.board`;
    }
    const content = initialContent || 'height: 600\nview: 40,40,1\n---\n';
    return await this.app.vault.create(normalizePath(candidate), content);
  }

  openInsertFlowPopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Flowchart / Diagram', anchorEl);
    const state = { title: 'Flowchart', template: 'decision', dir: 'TB' };

    const tSec = this.makeSection(pop, 'Title');
    const inp = document.createElement('input');
    inp.className = 'aster-input';
    inp.value = state.title;
    inp.addEventListener('keydown', (e) => e.stopPropagation());
    inp.addEventListener('input', () => { state.title = inp.value; });
    tSec.appendChild(inp);

    const tplSec = this.makeSection(pop, 'Starter Layout');
    this.makePillRow(tplSec, [
      { id: 'decision', label: 'Decision Tree' },
      { id: 'linear',   label: 'Linear Steps' },
      { id: 'blank',    label: 'Single Node' }
    ], state.template, (v) => { state.template = v; });

    const dirSec = this.makeSection(pop, 'Flow Direction');
    this.makePillRow(dirSec, [
      { id: 'TB', label: '↓ Top to Bottom' },
      { id: 'LR', label: '→ Left to Right' }
    ], state.dir, (v) => { state.dir = v; });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.textContent = 'Insert Interactive Flowchart';
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
    btn.addEventListener('click', () => {
      this.insertSnippet(this.flowBlockText(state.title, state.template, state.dir));
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl);
  }

  openInsertBoardPopover(anchorEl) {
    const pop = this.createPopover('✦ Insert Freeform Whiteboard', anchorEl);
    const state = { mode: 'inline', height: 420, name: 'Whiteboard' };

    const mSec = this.makeSection(pop, 'Where should it live?');
    this.makePillRow(mSec, [
      { id: 'inline',     label: 'Inline in note' },
      { id: 'file-embed', label: '.board file + embed' },
      { id: 'file-tab',   label: 'New .board tab' }
    ], state.mode, (v) => { state.mode = v; nameSec.style.display = v === 'inline' ? 'none' : ''; });

    const nameSec = this.makeSection(pop, 'Board File Name');
    nameSec.style.display = 'none';
    const nameInp = document.createElement('input');
    nameInp.className = 'aster-input';
    nameInp.value = state.name;
    nameInp.addEventListener('keydown', (e) => e.stopPropagation());
    nameInp.addEventListener('input', () => { state.name = nameInp.value; });
    nameSec.appendChild(nameInp);

    const hSec = this.makeSection(pop, 'Inline Height (can drag bottom edge or expand fullscreen)');
    this.makePillRow(hSec, [
      { id: '320', label: 'Compact (320px)' },
      { id: '420', label: 'Standard (420px)' },
      { id: '580', label: 'Tall (580px)' }
    ], '420', (v) => { state.height = parseInt(v, 10) || 420; });

    const hint = document.createElement('div');
    hint.className = 'aster-empty-hint';
    hint.textContent = 'Supports pressure pen + palm rejection, highlighter, eraser, shapes, arrows, and draggable LaTeX ($...$) / chemistry ($\\ce{...}$) text blocks.';
    pop.appendChild(hint);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'aster-action-btn';
    btn.style.width = '100%';
    btn.style.marginTop = '8px';
    btn.textContent = 'Create Whiteboard';
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); });
    btn.addEventListener('click', async () => {
      if (state.mode === 'inline') {
        this.insertSnippet(this.boardBlockText(state.height));
        return;
      }
      const view = this.getActiveMarkdownView();
      const f = view && view.file;
      const folder = (this.data.boardFolder || '').trim() || (f && f.parent && f.parent.path !== '/' ? f.parent.path : '');
      const file = await this.createBoardFile(folder, state.name);
      if (state.mode === 'file-embed') {
        this.insertSnippet(this.boardBlockText(state.height, file.path));
        new Notice(`Created ${file.path} and embedded it!`);
      } else {
        this.closePopover();
        this.app.workspace.getLeaf('tab').openFile(file);
      }
    });
    pop.appendChild(btn);
    this.positionPopover(pop, anchorEl);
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
// Before / After Style Formatter Preview Modal (Local Instant + AI Polish)
// ===========================================================================

class AstrolabeFormatModal extends Modal {
  constructor(app, plugin, opts) {
    super(app);
    this.plugin = plugin;
    this.isSelection = !!opts.isSelection;
    this.sourceText = String(opts.sourceText || '').replace(/\r\n/g, '\n');
    this.onApply = opts.onApply;
    this.mode = 'local'; // 'local' | 'ai'
    this.rules = Object.assign({}, plugin.data.styleLearner.rules);
    this.aiOutput = null;
    this.aiLoading = false;
    this.aiError = null;
    this.aiProgress = 0;
    this.aiStartMs = 0;
    this.aiTimer = null;
    this.showTerminal = false;
    this.aiLogs = [];
    this.customInstruction = '';
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass('aster-style-modal');
    contentEl.empty();
    this.render();
  }

  onClose() {
    this.stopProgressTimer();
    this.contentEl.empty();
  }

  stopProgressTimer() {
    if (this.aiTimer) {
      window.clearInterval(this.aiTimer);
      this.aiTimer = null;
    }
  }

  pushLog(msg) {
    const now = new Date();
    const ts = [now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0')).join(':');
    this.aiLogs.push(`[${ts}] ${msg}`);
    if (this.aiLogs.length > 80) this.aiLogs.shift();
    if (this.termBodyEl) {
      const line = this.termBodyEl.createDiv({ cls: 'aster-sm-term-line', text: `[${ts}] ${msg}` });
      if (/ERROR/i.test(msg)) line.addClass('is-err');
      else if (/Done!|HTTP 200/i.test(msg)) line.addClass('is-ok');
      this.termBodyEl.scrollTop = this.termBodyEl.scrollHeight;
    }
  }

  updateProgressDom() {
    const pct = Math.max(0, Math.min(100, Math.round(this.aiProgress)));
    if (this.progFillEl) this.progFillEl.style.width = `${pct}%`;
    if (this.progPctEl) {
      const elapsed = this.aiLoading && this.aiStartMs ? ` · ${((Date.now() - this.aiStartMs) / 1000).toFixed(1)}s` : '';
      this.progPctEl.textContent = `${pct}%${elapsed}`;
    }
    if (this.runBtnEl && this.aiLoading) {
      this.runBtnEl.textContent = `Polishing… ${pct}%`;
    }
  }

  getActiveOutput() {
    if (this.mode === 'ai') {
      return this.aiOutput !== null ? this.aiOutput : this.sourceText;
    }
    return formatMarkdownLocal(this.sourceText, this.rules).output;
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();

    const localRes = formatMarkdownLocal(this.sourceText, this.rules);
    const activeOutput = this.mode === 'ai'
      ? (this.aiOutput !== null ? this.aiOutput : this.sourceText)
      : localRes.output;
    const hasChanges = activeOutput !== this.sourceText;

    // Header
    const head = contentEl.createDiv({ cls: 'aster-sm-head' });
    const titleWrap = head.createDiv({ cls: 'aster-sm-title-wrap' });
    titleWrap.createEl('h3', { text: this.isSelection ? 'Format Selection with My Style' : 'Format Note with My Style' });
    const lineCount = this.sourceText.split('\n').length;
    titleWrap.createSpan({
      cls: 'aster-sm-badge',
      text: `${this.isSelection ? 'Selection' : 'Full Note'} · ${lineCount} line${lineCount === 1 ? '' : 's'}`
    });

    // Mode Switcher
    const modeSwitch = head.createDiv({ cls: 'aster-sm-modes' });
    const localBtn = modeSwitch.createEl('button', {
      type: 'button',
      cls: 'aster-sm-mode-btn' + (this.mode === 'local' ? ' is-active' : ''),
      text: 'Local Instant'
    });
    localBtn.addEventListener('click', () => {
      this.mode = 'local';
      this.render();
    });
    const aiBtn = modeSwitch.createEl('button', {
      type: 'button',
      cls: 'aster-sm-mode-btn' + (this.mode === 'ai' ? ' is-active' : ''),
      text: '✦ AI Polish'
    });
    aiBtn.addEventListener('click', () => {
      this.mode = 'ai';
      this.render();
    });

    // Controls Strip (Rules for Local, or Run AI button for AI)
    if (this.mode === 'local') {
      const ruleBar = contentEl.createDiv({ cls: 'aster-sm-rules' });
      const ruleDefs = [
        { key: 'structureProseBlocks', label: 'Structure text blocks' },
        { key: 'convertArrows',        label: '→ Arrows' },
        { key: 'boldLeadIns',          label: '**Bold** lead-ins' },
        { key: 'fixBrokenEmphasis',    label: 'Fix **…***' },
        { key: 'convertExampleCue',    label: 'ex. → [!example]' },
        { key: 'convertImportantCue',  label: '!! → [!important]' }
      ];
      for (const rd of ruleDefs) {
        const pill = ruleBar.createEl('button', {
          type: 'button',
          cls: 'aster-sm-rule-pill' + (this.rules[rd.key] ? ' is-on' : ''),
          text: rd.label
        });
        pill.addEventListener('click', () => {
          this.rules[rd.key] = !this.rules[rd.key];
          this.render();
        });
      }
    } else {
      const aiBar = contentEl.createDiv({ cls: 'aster-sm-aibar' });
      const aiCfg = this.plugin.data.aiPolish || DEFAULT_AI_POLISH;
      const info = aiBar.createDiv({ cls: 'aster-sm-aiinfo' });
      const provLabel = aiCfg.provider === 'gemini' ? 'Gemini' : 'OpenAI';
      info.createSpan({ text: provLabel });

      const fallbackModels = aiCfg.provider === 'gemini'
        ? ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-3.6-flash', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-2.5-pro', 'gemini-3.1-pro-preview']
        : ['gpt-4o-mini', 'gpt-4o', 'llama3.1'];
      const cached = Array.isArray(aiCfg.cachedModels) && aiCfg.cachedModels.length ? aiCfg.cachedModels : fallbackModels;
      const modelList = Array.from(new Set([aiCfg.model, ...cached].filter(Boolean)));

      const sel = info.createEl('select', { cls: 'aster-sm-model-select', attr: { title: 'Switch AI model' } });
      for (const m of modelList) {
        const opt = sel.createEl('option', { value: m, text: m });
        if (m === aiCfg.model) opt.selected = true;
      }
      sel.addEventListener('change', async () => {
        aiCfg.model = sel.value;
        this.aiError = null;
        await this.plugin.saveData(this.plugin.data);
        this.render();
      });

      const refreshBtn = info.createEl('button', {
        type: 'button',
        cls: 'aster-sm-mini-btn',
        text: this.fetchingModels ? '…' : '↻',
        attr: { title: 'Fetch available models from your API key' }
      });
      refreshBtn.disabled = !!this.fetchingModels;
      refreshBtn.addEventListener('click', async () => {
        this.fetchingModels = true;
        this.aiError = null;
        this.render();
        try {
          const models = await this.plugin.fetchAvailableAiModels();
          if (models.length > 0) {
            aiCfg.cachedModels = models;
            if (!models.includes(aiCfg.model)) aiCfg.model = models[0];
            await this.plugin.saveData(this.plugin.data);
            new Notice(`Loaded ${models.length} models.`);
          } else {
            new Notice('No compatible models returned.');
          }
        } catch (err) {
          this.aiError = err && err.message ? err.message : 'Failed to fetch models.';
        } finally {
          this.fetchingModels = false;
          this.render();
        }
      });

      const pinnedCount = (this.plugin.data.styleLearner.pinnedNotes || []).length;
      if (pinnedCount > 0) {
        info.createSpan({ cls: 'aster-sm-badge', text: `${Math.min(2, pinnedCount)} pinned example${pinnedCount === 1 ? '' : 's'}` });
      }

      const rightControls = aiBar.createDiv({ cls: 'aster-sm-aiactions' });

      const termBtn = rightControls.createEl('button', {
        type: 'button',
        cls: 'aster-sm-mini-btn' + (this.showTerminal ? ' is-active' : ''),
        text: '>_',
        attr: { title: 'Toggle background activity log' }
      });
      termBtn.addEventListener('click', () => {
        this.showTerminal = !this.showTerminal;
        this.render();
      });

      const runAiPolish = async () => {
        if (this.aiLoading) return;
        this.aiLoading = true;
        this.aiError = null;
        this.aiProgress = 6;
        this.aiStartMs = Date.now();
        this.stopProgressTimer();
        this.pushLog(`Starting AI Polish (${aiCfg.provider} · ${aiCfg.model})…`);
        this.render();

        this.aiTimer = window.setInterval(() => {
          if (!this.aiLoading) return;
          if (this.aiProgress < 91) {
            const step = this.aiProgress < 50 ? 2.5 : this.aiProgress < 75 ? 1.4 : 0.6;
            this.aiProgress = Math.min(91, this.aiProgress + step);
          }
          this.updateProgressDom();
        }, 350);

        try {
          this.aiOutput = await this.plugin.formatMarkdownWithAI(
            this.sourceText,
            (pct, msg) => {
              if (pct > this.aiProgress) this.aiProgress = pct;
              if (msg) this.pushLog(msg);
              this.updateProgressDom();
            },
            this.customInstruction
          );
          this.aiProgress = 100;
        } catch (err) {
          this.aiError = err && err.message ? err.message : String(err);
          this.aiProgress = 0;
        } finally {
          this.stopProgressTimer();
          this.aiLoading = false;
          this.render();
        }
      };

      const runBtn = rightControls.createEl('button', {
        type: 'button',
        cls: 'aster-sm-btn is-primary',
        text: this.aiLoading ? `Polishing… ${Math.round(this.aiProgress)}%` : (this.aiOutput ? '✦ Re-run AI Polish' : '✦ Run AI Polish')
      });
      this.runBtnEl = runBtn;
      runBtn.disabled = this.aiLoading;
      runBtn.addEventListener('click', runAiPolish);

      // Custom Instruction / Refine Box + Quick Steer Chips
      const steerWrap = contentEl.createDiv({ cls: 'aster-sm-steer' });
      const steerInput = steerWrap.createEl('input', {
        type: 'text',
        cls: 'aster-sm-steer-input',
        attr: {
          placeholder: 'Optional refine instruction (e.g. "keep all details", "make comparisons a table", "put examples in [!example]") — press Enter to run'
        }
      });
      steerInput.value = this.customInstruction || '';
      steerInput.disabled = this.aiLoading;
      steerInput.addEventListener('input', () => {
        this.customInstruction = steerInput.value;
      });
      steerInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !this.aiLoading) {
          e.preventDefault();
          runAiPolish();
        }
      });

      const chipRow = steerWrap.createDiv({ cls: 'aster-sm-rules' });
      const quickSteers = [
        'Keep all details (do not shorten)',
        'Make it more concise',
        'Put examples in [!example] boxes',
        'Use a comparison table where helpful',
        'Keep my existing headings'
      ];
      for (const qs of quickSteers) {
        const active = (this.customInstruction || '').toLowerCase().includes(qs.toLowerCase());
        const chip = chipRow.createEl('button', {
          type: 'button',
          cls: 'aster-sm-rule-pill' + (active ? ' is-on' : ''),
          text: qs
        });
        chip.disabled = this.aiLoading;
        chip.addEventListener('click', () => {
          const cur = (this.customInstruction || '').trim();
          if (cur.toLowerCase().includes(qs.toLowerCase())) {
            this.customInstruction = cur
              .replace(new RegExp(`(?:;\\s*)?${qs.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s*;)?`, 'i'), '')
              .replace(/^;\s*|;\s*$/g, '')
              .trim();
          } else {
            this.customInstruction = cur ? `${cur}; ${qs}` : qs;
          }
          this.render();
        });
      }

      // Progress bar (visible while loading or right after completing)
      this.progFillEl = null;
      this.progPctEl = null;
      if (this.aiLoading || this.aiProgress === 100) {
        const progRow = contentEl.createDiv({ cls: 'aster-sm-prog-row' });
        const track = progRow.createDiv({ cls: 'aster-sm-prog-track' });
        this.progFillEl = track.createDiv({ cls: 'aster-sm-prog-fill' + (this.aiLoading ? ' is-anim' : '') });
        this.progFillEl.style.width = `${Math.round(this.aiProgress)}%`;
        this.progPctEl = progRow.createSpan({ cls: 'aster-sm-prog-pct' });
        this.updateProgressDom();
      }

      // Collapsible Activity Terminal
      this.termBodyEl = null;
      if (this.showTerminal) {
        const term = contentEl.createDiv({ cls: 'aster-sm-term' });
        const tHead = term.createDiv({ cls: 'aster-sm-term-head' });
        tHead.createSpan({ text: 'Background Activity Log' });
        const clrBtn = tHead.createEl('button', { type: 'button', cls: 'aster-sm-term-clr', text: 'Clear' });
        clrBtn.addEventListener('click', () => { this.aiLogs = []; this.render(); });
        this.termBodyEl = term.createDiv({ cls: 'aster-sm-term-body' });
        if (this.aiLogs.length === 0) {
          this.termBodyEl.createDiv({ cls: 'aster-sm-term-empty', text: 'No activity yet — click "✦ Run AI Polish" to trace requests here.' });
        } else {
          for (const entry of this.aiLogs) {
            const ln = this.termBodyEl.createDiv({ cls: 'aster-sm-term-line', text: entry });
            if (/ERROR/i.test(entry)) ln.addClass('is-err');
            else if (/Done!|HTTP 200/i.test(entry)) ln.addClass('is-ok');
          }
          this.termBodyEl.scrollTop = this.termBodyEl.scrollHeight;
        }
      }

      if (this.aiError) {
        const errBox = contentEl.createDiv({ cls: 'aster-sm-error', text: this.aiError });
        errBox.setAttribute('role', 'alert');
      }
    }

    // Summary Strip
    const sumBar = contentEl.createDiv({ cls: 'aster-sm-summary' });
    if (this.mode === 'local') {
      if (hasChanges) {
        sumBar.createSpan({ cls: 'aster-sm-sum-pill is-ok', text: `${localRes.changesCount} improvement${localRes.changesCount === 1 ? '' : 's'}` });
        for (const s of localRes.summary) {
          sumBar.createSpan({ cls: 'aster-sm-sum-pill', text: s });
        }
      } else {
        sumBar.createSpan({ cls: 'aster-sm-sum-pill', text: 'Already matches your style — no changes needed.' });
      }
    } else if (this.aiOutput !== null) {
      sumBar.createSpan({ cls: 'aster-sm-sum-pill is-ok', text: hasChanges ? 'AI Polish ready — review below before applying' : 'AI returned identical text' });
    } else if (!this.aiLoading) {
      sumBar.createSpan({ cls: 'aster-sm-sum-pill', text: 'Click "Run AI Polish" to restructure with your pinned note examples.' });
    }

    // Side-by-Side Before / After Preview
    const panes = contentEl.createDiv({ cls: 'aster-sm-panes' });

    const beforePane = panes.createDiv({ cls: 'aster-sm-pane' });
    beforePane.createDiv({ cls: 'aster-sm-pane-head', text: 'Before' });
    const beforePre = beforePane.createDiv({ cls: 'aster-sm-code' });

    const afterPane = panes.createDiv({ cls: 'aster-sm-pane' });
    afterPane.createDiv({ cls: 'aster-sm-pane-head', text: this.mode === 'ai' ? 'After (✦ AI Polish)' : 'After (Local Instant)' });
    const afterPre = afterPane.createDiv({ cls: 'aster-sm-code' });

    const beforeLines = this.sourceText.split('\n');
    const afterLines = activeOutput.split('\n');
    const beforeSet = new Set(beforeLines);
    const afterSet = new Set(afterLines);

    beforeLines.forEach((ln, idx) => {
      const row = beforePre.createDiv({ cls: 'aster-sm-line' + (!afterSet.has(ln) && hasChanges ? ' is-removed' : '') });
      row.createSpan({ cls: 'aster-sm-ln', text: String(idx + 1) });
      row.createSpan({ cls: 'aster-sm-txt', text: ln || ' ' });
    });

    afterLines.forEach((ln, idx) => {
      const row = afterPre.createDiv({ cls: 'aster-sm-line' + (!beforeSet.has(ln) && hasChanges ? ' is-added' : '') });
      row.createSpan({ cls: 'aster-sm-ln', text: String(idx + 1) });
      row.createSpan({ cls: 'aster-sm-txt', text: ln || ' ' });
    });

    // Footer
    const foot = contentEl.createDiv({ cls: 'aster-sm-foot' });
    const liveLabel = foot.createEl('label', { cls: 'aster-sm-live-toggle' });
    const liveCb = liveLabel.createEl('input', { type: 'checkbox' });
    liveCb.checked = !!this.plugin.data.styleLearner.liveOnEnter;
    liveCb.addEventListener('change', async () => {
      this.plugin.data.styleLearner.liveOnEnter = liveCb.checked;
      await this.plugin.saveData(this.plugin.data);
    });
    liveLabel.createSpan({ text: 'Live cleanup on Enter' });

    const actions = foot.createDiv({ cls: 'aster-sm-actions' });
    const cancelBtn = actions.createEl('button', { type: 'button', cls: 'aster-sm-btn', text: 'Cancel' });
    cancelBtn.addEventListener('click', () => this.close());

    const applyBtn = actions.createEl('button', {
      type: 'button',
      cls: 'aster-sm-btn is-primary',
      text: this.isSelection ? 'Apply to Selection' : 'Apply to Note'
    });
    applyBtn.disabled = !hasChanges || this.aiLoading;
    applyBtn.addEventListener('click', () => {
      if (typeof this.onApply === 'function') this.onApply(activeOutput);
      this.close();
    });
  }
}

// ===========================================================================
// Astrolabe AI Study & Revision Sidebar (Right-Pane ItemView)
// ===========================================================================

const AI_SIDEBAR_VIEW_TYPE = 'astrolabe-ai-sidebar';

class AstrolabeAiSidebarView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.messages = []; // { role: 'user'|'assistant', content: string }
    this.attachContext = true;
    this.loading = false;
    this.loadingStartMs = 0;
    this.loadingTimer = null;
    this.fetchingModels = false;
    this.error = null;
    this.renderComp = new Component();
    this.draft = '';
  }

  getViewType() { return AI_SIDEBAR_VIEW_TYPE; }
  getDisplayText() { return 'Astrolabe AI'; }
  getIcon() { return 'bot'; }

  async onOpen() {
    this.renderComp.load();
    this.contentEl.empty();
    this.contentEl.addClass('aster-ai-sidebar');

    this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.refreshContextPill()));
    this.registerDomEvent(document, 'selectionchange', () => this.refreshContextPill());
    this.render();
  }

  async onClose() {
    this.stopLoadingTimer();
    this.renderComp.unload();
    this.contentEl.empty();
  }

  stopLoadingTimer() {
    if (this.loadingTimer) {
      window.clearInterval(this.loadingTimer);
      this.loadingTimer = null;
    }
  }

  getActiveContextInfo() {
    const mv = this.plugin.getActiveMarkdownView();
    if (!mv || !mv.editor) return null;
    const name = (mv.file && mv.file.basename) || 'Active Note';
    const sel = mv.editor.getSelection();
    if (sel && sel.trim()) {
      return { name, isSelection: true, text: sel, label: `${name} (Selected text)`, path: (mv.file && mv.file.path) || '' };
    }
    const full = mv.editor.getValue();
    return { name, isSelection: false, text: full, label: `${name} (Full note)`, path: (mv.file && mv.file.path) || '' };
  }

  refreshContextPill() {
    if (!this.ctxLabelEl || !this.ctxPillEl) return;
    const info = this.getActiveContextInfo();
    if (!this.attachContext) {
      this.ctxLabelEl.textContent = 'Paste-only (no note attached)';
      this.ctxPillEl.classList.remove('is-on');
    } else if (info) {
      this.ctxLabelEl.textContent = `${info.name} · ${info.isSelection ? 'Selection' : 'Full note'}`;
      this.ctxPillEl.classList.add('is-on');
    } else {
      this.ctxLabelEl.textContent = 'No active Markdown note';
      this.ctxPillEl.classList.remove('is-on');
    }
  }

  insertReplyIntoEditor(text, replaceSelection) {
    const mv = this.plugin.getActiveMarkdownView();
    if (!mv || !mv.editor) {
      new Notice('Open a Markdown note first to insert text.');
      return;
    }
    const editor = mv.editor;
    if (replaceSelection && editor.getSelection()) {
      editor.replaceSelection(text);
      new Notice('Replaced selection (Ctrl+Z to undo).');
    } else {
      editor.replaceSelection(text);
      new Notice('Inserted at cursor (Ctrl+Z to undo).');
    }
  }

  async saveChatToNote() {
    if (!this.messages.length) {
      new Notice('No chat messages to save yet.');
      return;
    }
    const mv = this.plugin.getActiveMarkdownView();
    const folder = (mv && mv.file && mv.file.parent && mv.file.parent.path !== '/') ? mv.file.parent.path : '';
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
    const baseName = `AI Study Chat ${stamp}`;
    const rawPath = folder ? `${folder}/${baseName}.md` : `${baseName}.md`;
    const filePath = normalizePath(rawPath);

    const lines = [`# ${baseName}`, ''];
    for (const m of this.messages) {
      lines.push(m.role === 'user' ? '## You' : '## ✦ Astrolabe AI', '', m.content, '');
    }
    try {
      const created = await this.app.vault.create(filePath, lines.join('\n'));
      new Notice(`Saved chat to ${created.path}`);
    } catch (err) {
      new Notice(err && err.message ? err.message : 'Could not save chat note.');
    }
  }

  async sendPrompt(userText) {
    const text = String(userText || '').trim();
    if (!text || this.loading) return;

    this.draft = '';
    this.error = null;
    this.messages.push({ role: 'user', content: text });
    this.loading = true;
    this.loadingStartMs = Date.now();
    this.render();

    this.stopLoadingTimer();
    this.loadingTimer = window.setInterval(() => {
      if (this.elapsedEl && this.loading) {
        this.elapsedEl.textContent = `Thinking… ${((Date.now() - this.loadingStartMs) / 1000).toFixed(1)}s`;
      }
    }, 250);

    try {
      const ctx = this.attachContext ? this.getActiveContextInfo() : null;
      const reply = await this.plugin.chatWithAI(this.messages, {
        contextText: ctx ? ctx.text : '',
        contextLabel: ctx ? ctx.label : ''
      });
      this.messages.push({ role: 'assistant', content: reply });
    } catch (err) {
      this.error = err && err.message ? err.message : String(err);
    } finally {
      this.stopLoadingTimer();
      this.loading = false;
      this.render();
    }
  }

  runQuickAction(kind) {
    if (this.loading) return;
    const pasted = (this.inputEl && this.inputEl.value || this.draft || '').trim();
    const ctx = this.attachContext ? this.getActiveContextInfo() : null;
    const hasInput = !!pasted;

    if (!hasInput && (!ctx || !ctx.text.trim())) {
      new Notice('Paste text into the box or open/select text in a note first.');
      return;
    }

    let prompt = '';
    if (kind === 'shorten') {
      prompt = hasInput
        ? `Shorten and condense the following text into crisp, exam-ready bullets in my note style (keep all key facts):\n\n${pasted}`
        : `Shorten and condense the attached ${ctx.isSelection ? 'selection' : 'note'} into crisp, exam-ready bullets in my note style (keep all key facts).`;
    } else if (kind === 'eli5') {
      prompt = hasInput
        ? `Explain this clearly step-by-step (ELI5 style) with a concrete real-world example:\n\n${pasted}`
        : `Explain the attached ${ctx.isSelection ? 'selection' : 'note'} clearly step-by-step (ELI5 style) with a concrete real-world example.`;
    } else if (kind === 'style') {
      prompt = hasInput
        ? `Reformat the following text into my personal Obsidian note style (headings, **Term** → explanation bullets, compact callouts where helpful):\n\n${pasted}`
        : `Reformat the attached ${ctx.isSelection ? 'selection' : 'note'} into my personal Obsidian note style.`;
    } else if (kind === 'quiz') {
      prompt = hasInput
        ? `Create 5 concise active-recall quiz questions (with short answers underneath) based on this text:\n\n${pasted}`
        : `Create 5 concise active-recall quiz questions (with short answers underneath) based on the attached ${ctx.isSelection ? 'selection' : 'note'}.`;
    }
    this.sendPrompt(prompt);
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();

    const aiCfg = this.plugin.data.aiPolish || DEFAULT_AI_POLISH;

    // 1. Header with inline Model Selector + Refresh + Save + Clear
    const head = contentEl.createDiv({ cls: 'aster-ai-head' });
    const headTop = head.createDiv({ cls: 'aster-ai-head-row' });
    headTop.createSpan({ cls: 'aster-ai-title', text: '✦ Astrolabe AI' });

    const headBtns = headTop.createDiv({ cls: 'aster-ai-head-btns' });
    const saveBtn = headBtns.createEl('button', { type: 'button', cls: 'aster-ai-tiny-btn', text: 'Save', attr: { title: 'Save chat as a Markdown note' } });
    saveBtn.disabled = !this.messages.length;
    saveBtn.addEventListener('click', () => this.saveChatToNote());

    const clearBtn = headBtns.createEl('button', { type: 'button', cls: 'aster-ai-tiny-btn', text: 'Clear', attr: { title: 'Clear chat history' } });
    clearBtn.disabled = !this.messages.length && !this.error;
    clearBtn.addEventListener('click', () => {
      this.messages = [];
      this.error = null;
      this.render();
    });

    const modelRow = head.createDiv({ cls: 'aster-ai-model-row' });
    const fallbackModels = aiCfg.provider === 'gemini'
      ? ['gemini-2.5-flash', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro', 'gemini-3.1-pro-preview']
      : ['gpt-4o-mini', 'gpt-4o', 'llama3.1'];
    const cached = Array.isArray(aiCfg.cachedModels) && aiCfg.cachedModels.length ? aiCfg.cachedModels : fallbackModels;
    const modelList = Array.from(new Set([aiCfg.model, ...cached].filter(Boolean)));

    const sel = modelRow.createEl('select', { cls: 'aster-ai-model-select', attr: { title: 'Switch AI model' } });
    for (const m of modelList) {
      const opt = sel.createEl('option', { value: m, text: m });
      if (m === aiCfg.model) opt.selected = true;
    }
    sel.addEventListener('change', async () => {
      aiCfg.model = sel.value;
      this.error = null;
      await this.plugin.saveData(this.plugin.data);
      this.render();
    });

    const refBtn = modelRow.createEl('button', {
      type: 'button',
      cls: 'aster-sm-mini-btn',
      text: this.fetchingModels ? '…' : '↻',
      attr: { title: 'Fetch available models from your API key' }
    });
    refBtn.disabled = this.fetchingModels;
    refBtn.addEventListener('click', async () => {
      this.fetchingModels = true;
      this.error = null;
      this.render();
      try {
        const models = await this.plugin.fetchAvailableAiModels();
        if (models.length > 0) {
          aiCfg.cachedModels = models;
          if (!models.includes(aiCfg.model)) aiCfg.model = models[0];
          await this.plugin.saveData(this.plugin.data);
          new Notice(`Loaded ${models.length} models.`);
        }
      } catch (err) {
        this.error = err && err.message ? err.message : 'Failed to fetch models.';
      } finally {
        this.fetchingModels = false;
        this.render();
      }
    });

    // 2. Context Pill Bar
    const ctxRow = contentEl.createDiv({ cls: 'aster-ai-ctx-row' });
    this.ctxPillEl = ctxRow.createEl('button', { type: 'button', cls: 'aster-ai-ctx-pill', attr: { title: 'Toggle attaching your active note / selection' } });
    this.ctxPillEl.createSpan({ text: '📄' });
    this.ctxLabelEl = this.ctxPillEl.createSpan();
    this.ctxPillEl.addEventListener('click', () => {
      this.attachContext = !this.attachContext;
      this.refreshContextPill();
    });
    this.refreshContextPill();

    // 3. Message Feed
    const feed = contentEl.createDiv({ cls: 'aster-ai-feed' });
    const mv = this.plugin.getActiveMarkdownView();
    const sourcePath = (mv && mv.file && mv.file.path) || '';

    if (this.messages.length === 0 && !this.loading) {
      const empty = feed.createDiv({ cls: 'aster-ai-empty' });
      empty.createDiv({ cls: 'aster-ai-empty-title', text: 'Paste text to shorten, or ask anything about your notes' });
      empty.createDiv({
        cls: 'aster-ai-empty-desc',
        text: 'Select text in your note or paste a block below, then click Shorten, Explain (ELI5), My Note Style, or Quiz Me.'
      });
    } else {
      for (const msg of this.messages) {
        if (msg.role === 'user') {
          const row = feed.createDiv({ cls: 'aster-ai-msg is-user' });
          row.createDiv({ cls: 'aster-ai-bubble', text: msg.content });
        } else {
          const card = feed.createDiv({ cls: 'aster-ai-msg is-ai' });
          const body = card.createDiv({ cls: 'aster-ai-md markdown-rendered' });
          MarkdownRenderer.render(this.app, msg.content, body, sourcePath, this.renderComp);

          const actions = card.createDiv({ cls: 'aster-ai-reply-actions' });
          const insBtn = actions.createEl('button', { type: 'button', cls: 'aster-ai-act-btn', text: 'Insert at Cursor' });
          insBtn.addEventListener('click', () => this.insertReplyIntoEditor(msg.content, false));

          const repBtn = actions.createEl('button', { type: 'button', cls: 'aster-ai-act-btn', text: 'Replace Selection' });
          repBtn.addEventListener('click', () => this.insertReplyIntoEditor(msg.content, true));

          const cpBtn = actions.createEl('button', { type: 'button', cls: 'aster-ai-act-btn', text: 'Copy' });
          cpBtn.addEventListener('click', () => {
            if (navigator.clipboard) navigator.clipboard.writeText(msg.content).catch(() => {});
            new Notice('Copied reply to clipboard.');
          });
        }
      }
    }

    this.elapsedEl = null;
    if (this.loading) {
      const loadBox = feed.createDiv({ cls: 'aster-ai-loading' });
      this.elapsedEl = loadBox.createSpan({ text: `Thinking… ${((Date.now() - this.loadingStartMs) / 1000).toFixed(1)}s` });
      const bar = loadBox.createDiv({ cls: 'aster-sm-prog-track' });
      bar.createDiv({ cls: 'aster-ai-indet' });
    }

    if (this.error) {
      const errEl = feed.createDiv({ cls: 'aster-sm-error', text: this.error });
      errEl.setAttribute('role', 'alert');
    }

    window.requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });

    // 4. Quick Action Chips + Input Composer
    const comp = contentEl.createDiv({ cls: 'aster-ai-composer' });
    const chips = comp.createDiv({ cls: 'aster-ai-chips' });
    for (const ch of [
      { id: 'shorten', label: '✂ Shorten' },
      { id: 'eli5',    label: '💡 Explain (ELI5)' },
      { id: 'style',   label: '✦ My Note Style' },
      { id: 'quiz',    label: '📝 Quiz Me' }
    ]) {
      const b = chips.createEl('button', { type: 'button', cls: 'aster-sm-rule-pill', text: ch.label });
      b.disabled = this.loading;
      b.addEventListener('click', () => this.runQuickAction(ch.id));
    }

    const inputRow = comp.createDiv({ cls: 'aster-ai-input-row' });
    const ta = inputRow.createEl('textarea', {
      cls: 'aster-ai-textarea',
      attr: { rows: '2', placeholder: 'Paste text to shorten/revise or ask a question… (Enter to send)' }
    });
    this.inputEl = ta;
    ta.value = this.draft || '';
    ta.disabled = this.loading;
    ta.addEventListener('input', () => { this.draft = ta.value; });
    ta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendPrompt(ta.value);
      }
    });

    const sendBtn = inputRow.createEl('button', {
      type: 'button',
      cls: 'aster-sm-btn is-primary aster-ai-send',
      text: this.loading ? '…' : 'Send'
    });
    sendBtn.disabled = this.loading;
    sendBtn.addEventListener('click', () => this.sendPrompt(ta.value));
  }
}

// ===========================================================================
// File Explorer Icon & Color Picker Modal
// ===========================================================================

class AstrolabeIconPickerModal extends Modal {
  constructor(app, plugin, file) {
    super(app);
    this.plugin = plugin;
    this.file = file;
    this.isFolder = !!(file && file.children);
    const existing = (plugin.data.fileIcons && plugin.data.fileIcons[file.path]) || {};
    this.icon = existing.icon || '';
    this.color = existing.color || '';
    this.colorLabel = !!existing.colorLabel;
    this.fill = existing.fill || '';
    this.bgStyle = existing.bgStyle || '';
    this.inheritChildren = !!existing.inheritChildren;
    const isMistMatch = this.color && EXPLORER_COLOR_SETS.mist.some(s => s.value && s.value.toLowerCase() === this.color.toLowerCase());
    this.palette = isMistMatch ? 'mist' : (plugin.data.fileColorPalette || 'gleam');
    this.query = '';
  }

  onOpen() {
    this.modalEl.addClass('aster-icon-modal');
    this.render();
  }

  onClose() {
    this.contentEl.empty();
  }

  render() {
    const { contentEl } = this;
    contentEl.empty();

    const head = contentEl.createDiv({ cls: 'aster-sm-head' });
    head.createEl('h3', { text: `Icon & Color — ${this.file.name || this.file.path}` });

    // Live Preview Strip
    const effFill = this.fill || this.plugin.data.fileIconFill || 'soft';
    const effBg = this.bgStyle || this.plugin.data.fileBgStyle || 'pill';
    const preview = contentEl.createDiv({ cls: 'aster-ip-preview' });
    if (this.color && effBg !== 'none') {
      preview.style.setProperty('--aster-item-color', this.color);
      preview.classList.add('aster-has-pill');
    }
    const prevIcon = preview.createSpan({ cls: `aster-nav-icon is-fill-${effFill}` });
    const shownIcon = this.icon || this.plugin.getDefaultExplorerIcon(this.file.path, this.isFolder, true);
    const shownColor = this.color || this.plugin.data.fileIconColor || '';
    if (shownColor) prevIcon.style.color = shownColor;
    if (/^[a-z0-9-]+$/i.test(shownIcon)) {
      setIcon(prevIcon, shownIcon);
      if (!prevIcon.querySelector('svg')) setIcon(prevIcon, this.isFolder ? 'folder' : 'file-text');
    } else {
      prevIcon.textContent = shownIcon;
    }
    const prevName = preview.createSpan({ cls: 'aster-ip-name', text: this.file.name || this.file.path });
    if (this.colorLabel && this.color) prevName.style.color = this.color;

    // Color Swatches (Aster Gleam / Mist Palette) + Custom Color Picker
    const colHead = contentEl.createDiv({ cls: 'aster-sm-head' });
    colHead.createDiv({ cls: 'aster-ip-label', text: 'Aster Palette' });
    const palSwitch = colHead.createDiv({ cls: 'aster-sm-modes' });
    for (const p of [{ id: 'gleam', label: 'Gleam' }, { id: 'mist', label: 'Mist' }]) {
      const pb = palSwitch.createEl('button', {
        type: 'button',
        cls: 'aster-sm-mode-btn' + (this.palette === p.id ? ' is-active' : ''),
        text: p.label
      });
      pb.addEventListener('click', () => {
        this.palette = p.id;
        this.plugin.data.fileColorPalette = p.id;
        this.plugin.saveData(this.plugin.data);
        this.render();
      });
    }

    const swatches = EXPLORER_COLOR_SETS[this.palette] || EXPLORER_COLOR_SETS.gleam;
    const colorRow = contentEl.createDiv({ cls: 'aster-ip-colors' });
    for (const sw of swatches) {
      const b = colorRow.createEl('button', {
        type: 'button',
        cls: 'aster-ip-swatch' + (this.color.toLowerCase() === sw.value.toLowerCase() ? ' is-active' : ''),
        attr: { title: sw.label }
      });
      if (sw.value) {
        b.style.backgroundColor = sw.value;
      } else {
        b.classList.add('is-default');
        b.textContent = '×';
      }
      b.addEventListener('click', () => {
        this.color = sw.value;
        this.render();
      });
    }
    const customCol = colorRow.createEl('input', { type: 'color', cls: 'aster-ip-color-input', attr: { title: 'Pick any custom color' } });
    customCol.value = /^#[0-9a-f]{6}$/i.test(this.color) ? this.color : '#c0567f';
    customCol.addEventListener('input', () => {
      this.color = customCol.value;
      this.render();
    });

    // Icon Fill Style (Default / Outline / Soft Fill / Solid Fill)
    contentEl.createDiv({ cls: 'aster-ip-label', text: 'Icon Style' });
    const fillRow = contentEl.createDiv({ cls: 'aster-sm-rules' });
    for (const opt of [
      { id: '', label: 'Default' },
      { id: 'outline', label: 'Outline' },
      { id: 'soft', label: 'Soft Fill' },
      { id: 'solid', label: 'Solid Fill' }
    ]) {
      const b = fillRow.createEl('button', {
        type: 'button',
        cls: 'aster-sm-rule-pill' + (this.fill === opt.id ? ' is-on' : ''),
        text: opt.label
      });
      b.addEventListener('click', () => { this.fill = opt.id; this.render(); });
    }

    // Background Shade (Default / None / Title Pill / Folder Group)
    contentEl.createDiv({ cls: 'aster-ip-label', text: 'Background Shade' });
    const bgRow = contentEl.createDiv({ cls: 'aster-sm-rules' });
    const bgOpts = [
      { id: '', label: 'Default' },
      { id: 'none', label: 'None' },
      { id: 'pill', label: 'Title Pill' }
    ];
    if (this.isFolder) bgOpts.push({ id: 'group', label: 'Folder Group' });
    for (const opt of bgOpts) {
      const b = bgRow.createEl('button', {
        type: 'button',
        cls: 'aster-sm-rule-pill' + (this.bgStyle === opt.id ? ' is-on' : ''),
        text: opt.label
      });
      b.addEventListener('click', () => { this.bgStyle = opt.id; this.render(); });
    }

    // Toggles
    const tintLabel = contentEl.createEl('label', { cls: 'aster-sm-live-toggle' });
    const tintCb = tintLabel.createEl('input', { type: 'checkbox' });
    tintCb.checked = this.colorLabel;
    tintCb.addEventListener('change', () => {
      this.colorLabel = tintCb.checked;
      this.render();
    });
    tintLabel.createSpan({ text: 'Also tint file/folder name with this color' });

    if (this.isFolder) {
      const inhLabel = contentEl.createEl('label', { cls: 'aster-sm-live-toggle' });
      const inhCb = inhLabel.createEl('input', { type: 'checkbox' });
      inhCb.checked = this.inheritChildren;
      inhCb.addEventListener('change', () => {
        this.inheritChildren = inhCb.checked;
      });
      inhLabel.createSpan({ text: 'Inherit color on notes inside this folder' });
    }

    // Search / Custom Lucide ID or Emoji
    contentEl.createDiv({ cls: 'aster-ip-label', text: 'Icon (search Lucide icons or type an emoji)' });
    const search = contentEl.createEl('input', {
      type: 'text',
      cls: 'aster-ip-search',
      attr: { placeholder: 'Search icons (e.g. brain, book, flask) or paste emoji…' }
    });
    search.value = this.query;
    const grid = contentEl.createDiv({ cls: 'aster-ip-grid' });

    const renderGrid = () => {
      grid.empty();
      const q = this.query.trim().toLowerCase();
      const matches = q
        ? EXPLORER_ICON_CHOICES.filter(id => id.includes(q))
        : EXPLORER_ICON_CHOICES;

      if (q && !matches.includes(q)) {
        const customBtn = grid.createEl('button', {
          type: 'button',
          cls: `aster-ip-icon-btn is-fill-${effFill}` + (this.icon === this.query.trim() ? ' is-active' : ''),
          attr: { title: `Use "${this.query.trim()}"` }
        });
        if (/^[a-z0-9-]+$/i.test(this.query.trim())) {
          setIcon(customBtn, this.query.trim());
          if (!customBtn.querySelector('svg')) customBtn.textContent = this.query.trim().slice(0, 2);
        } else {
          customBtn.textContent = this.query.trim();
        }
        customBtn.addEventListener('click', () => {
          this.icon = this.query.trim();
          this.render();
        });
      }

      for (const id of matches) {
        const b = grid.createEl('button', {
          type: 'button',
          cls: `aster-ip-icon-btn is-fill-${effFill}` + (this.icon === id ? ' is-active' : ''),
          attr: { title: id }
        });
        setIcon(b, id);
        if (this.color) b.style.color = this.color;
        b.addEventListener('click', () => {
          this.icon = id;
          this.render();
        });
      }
    };
    renderGrid();

    search.addEventListener('input', () => {
      this.query = search.value;
      renderGrid();
    });

    // Footer
    const foot = contentEl.createDiv({ cls: 'aster-sm-foot' });
    const resetBtn = foot.createEl('button', { type: 'button', cls: 'aster-sm-btn', text: 'Reset to Default' });
    resetBtn.addEventListener('click', async () => {
      if (this.plugin.data.fileIcons) delete this.plugin.data.fileIcons[this.file.path];
      await this.plugin.saveData(this.plugin.data);
      this.plugin.decorateFileExplorer();
      this.close();
    });

    const actions = foot.createDiv({ cls: 'aster-sm-actions' });
    const cancelBtn = actions.createEl('button', { type: 'button', cls: 'aster-sm-btn', text: 'Cancel' });
    cancelBtn.addEventListener('click', () => this.close());

    const saveBtn = actions.createEl('button', { type: 'button', cls: 'aster-sm-btn is-primary', text: 'Save' });
    saveBtn.addEventListener('click', async () => {
      if (!this.plugin.data.fileIcons) this.plugin.data.fileIcons = {};
      if (!this.icon && !this.color && !this.fill && !this.bgStyle) {
        delete this.plugin.data.fileIcons[this.file.path];
      } else {
        this.plugin.data.fileIcons[this.file.path] = {
          icon: this.icon,
          color: this.color,
          colorLabel: this.colorLabel,
          fill: this.fill,
          bgStyle: this.bgStyle,
          inheritChildren: this.inheritChildren
        };
      }
      await this.plugin.saveData(this.plugin.data);
      this.plugin.decorateFileExplorer();
      this.close();
    });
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
        sh.type === 'flow' ? 'Interactive Flowchart' :
        sh.type === 'board' ? 'Interactive Whiteboard' :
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
      dd.addOption('flow', 'Interactive Flowchart');
      dd.addOption('board', 'Interactive Whiteboard');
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
          draft.type === 'flow' ? 'Flowchart' :
          draft.type === 'board' ? 'Whiteboard' :
          (calloutMeta ? calloutMeta.label : draft.type)
        );
        const entry = { trigger: draft.trigger, type: draft.type, title: defaultTitle };
        if (existingIdx >= 0) this.plugin.data.shorthands[existingIdx] = entry;
        else this.plugin.data.shorthands.push(entry);
        await this.plugin.saveData(this.plugin.data);
        this.display();
      })
    );

    // File Explorer Icons & Colors
    containerEl.createEl('h2', { text: 'File Explorer Icons & Colors' });

    new Setting(containerEl)
      .setName('Show icons beside files & folders')
      .setDesc('Display clean icons in the File Explorer. Right-click any file or folder → "Astrolabe: Icon & color…" to customize individually.')
      .addToggle(t => t
        .setValue(this.plugin.data.showFileIcons !== false)
        .onChange(async (val) => {
          this.plugin.data.showFileIcons = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.decorateFileExplorer();
        })
      );

    new Setting(containerEl)
      .setName('Default icon fill style')
      .setDesc('Choose Outline, Soft Fill (tinted inside + crisp outline), or Solid Fill (can also be set per file/folder).')
      .addDropdown(dd => dd
        .addOption('outline', 'Outline')
        .addOption('soft', 'Soft Fill (duotone)')
        .addOption('solid', 'Solid Fill')
        .setValue(this.plugin.data.fileIconFill || 'soft')
        .onChange(async (val) => {
          this.plugin.data.fileIconFill = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.decorateFileExplorer();
        })
      );

    new Setting(containerEl)
      .setName('Default background shade for colored items')
      .setDesc('Add a subtle lighter shade behind color-coded files & folders (can also be overridden per item).')
      .addDropdown(dd => dd
        .addOption('none', 'None')
        .addOption('pill', 'Title Pill (behind title row)')
        .addOption('group', 'Folder Group (wraps expanded folder)')
        .setValue(this.plugin.data.fileBgStyle || 'pill')
        .onChange(async (val) => {
          this.plugin.data.fileBgStyle = val;
          await this.plugin.saveData(this.plugin.data);
          this.plugin.decorateFileExplorer();
        })
      );

    new Setting(containerEl)
      .setName('Aster color palette mood')
      .setDesc('Switch between Gleam (bright Aster Planet & Callout Hues) and Mist (soft faded Aster tones).')
      .addDropdown(dd => dd
        .addOption('gleam', 'Gleam (bright)')
        .addOption('mist', 'Mist (faded)')
        .setValue(this.plugin.data.fileColorPalette || 'gleam')
        .onChange(async (val) => {
          this.plugin.data.fileColorPalette = val;
          await this.plugin.saveData(this.plugin.data);
          this.display();
        })
      );

    const defColSetting = new Setting(containerEl)
      .setName('Default icon color')
      .setDesc('Choose a default color for all File Explorer icons (individual file/folder colors override this).');
    const swWrap = defColSetting.controlEl.createDiv({ cls: 'aster-ip-colors' });
    const activeSwatches = EXPLORER_COLOR_SETS[this.plugin.data.fileColorPalette || 'gleam'] || EXPLORER_COLOR_SETS.gleam;
    for (const sw of activeSwatches) {
      const b = swWrap.createEl('button', {
        type: 'button',
        cls: 'aster-ip-swatch' + ((this.plugin.data.fileIconColor || '') === sw.value ? ' is-active' : ''),
        attr: { title: sw.label }
      });
      if (sw.value) b.style.backgroundColor = sw.value;
      else { b.classList.add('is-default'); b.textContent = '×'; }
      b.addEventListener('click', async () => {
        this.plugin.data.fileIconColor = sw.value;
        await this.plugin.saveData(this.plugin.data);
        this.plugin.decorateFileExplorer();
        this.display();
      });
    }

    // DSM-5-TR Vault Library Folder & Whiteboard Folder
    containerEl.createEl('h2', { text: 'DSM-5-TR & Whiteboard Folders' });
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

    new Setting(containerEl)
      .setName('Whiteboard (.board) folder (optional)')
      .setDesc('Folder where standalone .board whiteboard files are saved. Leave blank to save beside the active note.')
      .addText(txt => txt
        .setPlaceholder('e.g. Whiteboards (or leave blank)')
        .setValue(this.plugin.data.boardFolder || '')
        .onChange(async (val) => {
          this.plugin.data.boardFolder = val.trim();
          await this.plugin.saveData(this.plugin.data);
        })
      );

    // Personal Style Learner & Optional AI Polish
    const sl = this.plugin.data.styleLearner;
    const ai = this.plugin.data.aiPolish;
    containerEl.createEl('h2', { text: 'Personal Style Learner & AI Polish' });

    new Setting(containerEl)
      .setName('Learning folder')
      .setDesc('Folder of notes Astrolabe learns your formatting habits from (leave blank to scan your entire vault).')
      .addText(txt => txt
        .setPlaceholder('e.g. SCHOOL')
        .setValue(sl.folder || '')
        .onChange(async (val) => {
          sl.folder = val.trim();
          await this.plugin.saveData(this.plugin.data);
        })
      )
      .addButton(btn => btn
        .setButtonText('Rescan My Style')
        .setCta()
        .onClick(async () => {
          await this.plugin.analyzeVaultStyle(false);
          this.display();
        })
      );

    // Learned Stats Summary Card
    if (sl.stats) {
      const card = containerEl.createDiv({ cls: 'aster-style-stats' });
      const s = sl.stats;
      const calloutTxt = Array.isArray(s.topCallouts) && s.topCallouts.length
        ? s.topCallouts.map(c => `[!${c}]`).join(', ')
        : 'None detected yet';
      card.createDiv({
        cls: 'aster-style-stats-title',
        text: `Learned from ${s.filesScanned} note${s.filesScanned === 1 ? '' : 's'}${s.pinnedCount ? ` (${s.pinnedCount} pinned 3×)` : ''}`
      });
      const pills = card.createDiv({ cls: 'aster-style-stats-pills' });
      pills.createSpan({ cls: 'aster-sm-sum-pill', text: `Arrows: ${s.arrowRatio}% Unicode (→)` });
      pills.createSpan({ cls: 'aster-sm-sum-pill', text: `Bold lead-ins: ${s.boldLeadRatio}%` });
      pills.createSpan({ cls: 'aster-sm-sum-pill', text: `Indent: ${s.indentStyle}` });
      pills.createSpan({ cls: 'aster-sm-sum-pill', text: `Top callouts: ${calloutTxt}` });
    }

    // Pinned Gold-Standard Reference Notes
    const folderPrefix = (sl.folder || '').trim().replace(/^\/+|\/+$/g, '');
    const mdFiles = this.app.vault.getMarkdownFiles()
      .filter(f => !folderPrefix || f.path.startsWith(folderPrefix + '/'))
      .sort((a, b) => a.path.localeCompare(b.path));
    let selectedPin = mdFiles.length ? mdFiles[0].path : '';

    const pinSetting = new Setting(containerEl)
      .setName('Pinned reference notes')
      .setDesc('Pin 2–3 favorite notes to weight 3× during local learning and use as few-shot examples in AI Polish.');
    if (mdFiles.length > 0) {
      pinSetting.addDropdown(dd => {
        for (const f of mdFiles.slice(0, 200)) dd.addOption(f.path, f.path);
        dd.setValue(selectedPin);
        dd.onChange(val => { selectedPin = val; });
      });
      pinSetting.addButton(btn => btn
        .setButtonText('Pin')
        .onClick(async () => {
          if (selectedPin && !sl.pinnedNotes.includes(selectedPin)) {
            sl.pinnedNotes.push(selectedPin);
            await this.plugin.saveData(this.plugin.data);
            this.display();
          }
        })
      );
    }

    if (sl.pinnedNotes.length > 0) {
      const chips = containerEl.createDiv({ cls: 'aster-settings-order' });
      chips.style.marginBottom = '12px';
      sl.pinnedNotes.forEach((p, idx) => {
        const chip = chips.createDiv({ cls: 'aster-order-chip' });
        chip.createSpan({ text: p });
        const rm = chip.createEl('button', { cls: 'aster-order-btn is-rm', text: '×', title: 'Unpin note' });
        rm.type = 'button';
        rm.addEventListener('click', async () => {
          sl.pinnedNotes.splice(idx, 1);
          await this.plugin.saveData(this.plugin.data);
          this.display();
        });
      });
    }

    const addRuleToggle = (key, name, desc) => {
      new Setting(containerEl)
        .setName(name)
        .setDesc(desc)
        .addToggle(t => t
          .setValue(!!sl.rules[key])
          .onChange(async (val) => {
            sl.rules[key] = val;
            sl.lockedRules[key] = true;
            await this.plugin.saveData(this.plugin.data);
          })
        );
    };

    new Setting(containerEl)
      .setName('Live cleanup while typing (on Enter)')
      .setDesc('Automatically clean arrows, bold lead-ins, and mismatched stars on the line you just finished. Undoable with Ctrl+Z.')
      .addToggle(t => t
        .setValue(!!sl.liveOnEnter)
        .onChange(async (val) => {
          sl.liveOnEnter = val;
          await this.plugin.saveData(this.plugin.data);
        })
      );

    addRuleToggle('structureProseBlocks', 'Structure pasted text blocks', 'Break raw pasted paragraphs into bullet outlines, headings, and bold lead-ins.');
    addRuleToggle('convertArrows', 'Convert ASCII arrows (-> / <-)', 'Replace -> with →, <- with ←, and <-> with ↔ outside code/math.');
    addRuleToggle('boldLeadIns', 'Bold bullet lead-in terms', 'Format "- Term → explanation" as "- **Term** → explanation".');
    addRuleToggle('fixBrokenEmphasis', 'Fix mismatched bold/italic stars', 'Repair typos like **Term*** or ***Term** cleanly.');
    addRuleToggle('convertExampleCue', 'Convert example cues to [!example]', 'Turn standalone "ex. ..." / "Example: ..." / "For example, ..." lines into compact [!example] boxes.');
    addRuleToggle('convertImportantCue', 'Convert "!! ..." / "Important:" to [!important]', 'Turn standalone important cues into [!important] callouts.');

    new Setting(containerEl)
      .setName('Lead-in separator style')
      .setDesc('Choose the separator used between bold lead-in terms and their explanations.')
      .addDropdown(dd => dd
        .addOption('arrow', 'Unicode Arrow (→)')
        .addOption('dash', 'Dash (-)')
        .addOption('keep', 'Keep original')
        .setValue(sl.rules.normalizeSep || 'arrow')
        .onChange(async (val) => {
          sl.rules.normalizeSep = val;
          sl.lockedRules.normalizeSep = true;
          await this.plugin.saveData(this.plugin.data);
        })
      );

    containerEl.createEl('h3', { text: 'Optional AI Polish' });
    new Setting(containerEl)
      .setName('AI provider')
      .setDesc('Used ONLY when you click "✦ AI Polish" inside the Format Preview modal.')
      .addDropdown(dd => dd
        .addOption('gemini', 'Google Gemini API')
        .addOption('openai-compatible', 'OpenAI-compatible (OpenAI, OpenRouter, Ollama)')
        .setValue(ai.provider || 'gemini')
        .onChange(async (val) => {
          ai.provider = val;
          this._fetchedModels = null;
          ai.cachedModels = [];
          if (val === 'gemini' && (!ai.model || ai.model.startsWith('gpt-'))) ai.model = 'gemini-3.8-flash';
          if (val === 'openai-compatible' && (!ai.model || ai.model.startsWith('gemini-'))) ai.model = 'gpt-4o-mini';
          await this.plugin.saveData(this.plugin.data);
          this.display();
        })
      );

    new Setting(containerEl)
      .setName('API key')
      .setDesc('Stored locally in your vault plugin data.json. Leave blank if using local Ollama.')
      .addText(txt => {
        txt.inputEl.type = 'password';
        txt.setPlaceholder(ai.provider === 'gemini' ? 'AIza...' : 'sk-...');
        txt.setValue(ai.apiKey || '');
        txt.onChange(async (val) => {
          ai.apiKey = val.trim();
          await this.plugin.saveData(this.plugin.data);
        });
      });

    if (ai.provider === 'openai-compatible') {
      new Setting(containerEl)
        .setName('Base URL')
        .setDesc('OpenAI-compatible endpoint (e.g. https://api.openai.com/v1, https://openrouter.ai/api/v1, or http://localhost:11434/v1).')
        .addText(txt => txt
          .setPlaceholder('https://api.openai.com/v1')
          .setValue(ai.baseUrl || '')
          .onChange(async (val) => {
            ai.baseUrl = val.trim();
            await this.plugin.saveData(this.plugin.data);
          })
        );
    }

    new Setting(containerEl)
      .setName('Model name')
      .setDesc(ai.provider === 'gemini' ? 'e.g. gemini-3.8-flash or gemini-2.5-flash — or click Fetch Models to pick from your account.' : 'e.g. gpt-4o-mini, claude-3-5-sonnet, llama3.1 — or click Fetch Models.')
      .addText(txt => txt
        .setPlaceholder(ai.provider === 'gemini' ? 'gemini-3.8-flash' : 'gpt-4o-mini')
        .setValue(ai.model || '')
        .onChange(async (val) => {
          ai.model = val.trim();
          await this.plugin.saveData(this.plugin.data);
        })
      )
      .addButton(btn => btn
        .setButtonText(this._fetchingModels ? 'Fetching…' : 'Fetch Models')
        .setDisabled(!!this._fetchingModels)
        .onClick(async () => {
          this._fetchingModels = true;
          this.display();
          try {
            const models = await this.plugin.fetchAvailableAiModels();
            this._fetchedModels = models;
            if (models.length === 0) {
              new Notice('No compatible text models returned by this endpoint.');
            } else {
              ai.cachedModels = models;
              if (!models.includes(ai.model)) {
                ai.model = models[0];
              }
              await this.plugin.saveData(this.plugin.data);
              new Notice(`Loaded ${models.length} available model${models.length === 1 ? '' : 's'}.`);
            }
          } catch (err) {
            new Notice(err && err.message ? err.message : 'Failed to fetch models.');
          } finally {
            this._fetchingModels = false;
            this.display();
          }
        })
      );

    if (Array.isArray(this._fetchedModels) && this._fetchedModels.length > 0) {
      new Setting(containerEl)
        .setName('Available models')
        .setDesc(`Picked from your ${ai.provider === 'gemini' ? 'Gemini API' : 'OpenAI-compatible'} account (${this._fetchedModels.length} found).`)
        .addDropdown(dd => {
          for (const id of this._fetchedModels) dd.addOption(id, id);
          if (ai.model && this._fetchedModels.includes(ai.model)) dd.setValue(ai.model);
          dd.onChange(async (val) => {
            ai.model = val;
            await this.plugin.saveData(this.plugin.data);
            this.display();
          });
        });
    }
  }
}

module.exports = AstrolabePlugin;
