/* Astrolabe — Native Interactive Case & Table Widgets + Floating Toolbar */
'use strict';

const { Plugin, MarkdownView, MarkdownRenderChild, MarkdownRenderer, Component, Menu, Notice } = require('obsidian');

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
// Main Astrolabe Plugin
// ===========================================================================

class AstrolabePlugin extends Plugin {
  async onload() {
    this._writeChain = Promise.resolve();
    this.lastMarkdownView = null;
    this.data = Object.assign({ showBar: true }, await this.loadData());
    this.popoverEl = null;
    this.barEl = null;
    this.contextBtnEl = null;
    this.observer = null;
    this.openAdjustKeys = new Set();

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
      id: 'insert-multi-column',
      name: 'Insert [!multi-column] side-by-side cards (builder)',
      callback: () => this.openInsertColumnsPopover()
    });

    // Direct Slash Commands (/) — type /important, /example, /tip, /case, /table, /columns + Enter!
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
    this.registerEvent(this.app.workspace.on('editor-change', () => {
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
      if (e.key === 'Escape' && this.popoverEl) this.closePopover();
    });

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
  // Floating Toolbar — Auto-Docked Directly Below Editing Toolbar
  // =========================================================================

  buildFloatingBar() {
    const bar = document.createElement('div');
    bar.className = 'aster-studio-bar';
    if (!this.data.showBar) bar.classList.add('is-hidden');

    const mkBtn = (label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'aster-studio-btn' + (cls ? ' ' + cls : '');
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
        onClick(b);
      });
      return b;
    };

    const mkSep = () => {
      const s = document.createElement('span');
      s.className = 'aster-studio-sep';
      return s;
    };

    this.contextBtnEl = mkBtn('✦ Adjust', 'is-primary', () => this.openContextInspector());
    this.contextBtnEl.style.display = 'none';
    this.contextSepEl = mkSep();
    this.contextSepEl.style.display = 'none';

    bar.appendChild(this.contextBtnEl);
    bar.appendChild(this.contextSepEl);

    bar.appendChild(mkBtn('✦ Callout', '', (b) => this.openInsertCalloutPopover(b)));
    bar.appendChild(mkBtn('Case', '', (b) => this.openInsertCasePopover(b)));
    bar.appendChild(mkBtn('Table', '', (b) => this.openInsertTablePopover(b)));
    bar.appendChild(mkBtn('Columns', '', (b) => this.openInsertColumnsPopover(b)));
    bar.appendChild(mkSep());
    bar.appendChild(mkBtn('×', 'is-icon-only', () => {
      this.data.showBar = false;
      this.saveData(this.data);
      this.updateBarVisibility();
      new Notice('Astrolabe bar hidden — click ✦ in the left ribbon to show again.');
    }));

    document.body.appendChild(bar);
    this.barEl = bar;
    this.positionStudioBar();
  }

  positionStudioBar() {
    if (!this.barEl || this.barEl.classList.contains('is-hidden')) return;
    // Find ALL visible Editing Toolbar bars at the top and dock snugly below the lowest one!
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
    const leaf = document.querySelector('.workspace-leaf.mod-active .view-content');
    if (leaf) {
      const lr = leaf.getBoundingClientRect();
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

module.exports = AstrolabePlugin;
