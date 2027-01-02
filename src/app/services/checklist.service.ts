import { Injectable, computed, signal } from '@angular/core';
import { TEMPLATE_CATALOG, TemplateCatalogItem } from '../data/template-catalog';
import {
  ChecklistInputType,
  ChecklistNode,
  NoteSegment,
  OutputLine,
  PresetNodeState,
  RomChoice,
  SavedPreset,
} from '../models/checklist.model';

export const DEFAULT_TEMPLATE_NAME = 'sample-pathology-report.txt';
export const SAMPLE_TEMPLATE_KEY = 'sample';

const OVERRIDES_STORAGE_KEY = 'pathreports:template-overrides:v1';
const PRESETS_STORAGE_KEY = 'pathreports:presets:v1';
const LAST_ACTIVE_STORAGE_KEY = 'pathreports:last-active:v1';

interface LastActiveState {
  templateKey: string;
  templateId: string | null;
  templateName: string;
  fileName: string;
}

export const DEFAULT_SAMPLE_TEMPLATE = `THÔNG TIN BỆNH PHẨM
        Loại bệnh phẩm:
        Vị trí lấy mẫu:
        Số lượng mảnh sinh thiết:
MÔ TẢ ĐẠI THỂ
        Kích thước bệnh phẩm:
        Màu sắc và mật độ
                Trắng xám, chắc
                Vàng mềm, hoại tử
                Nâu đỏ, xuất huyết
        Tổn thương u
                Ranh giới rõ
                Ranh giới không rõ, xâm lấn mô xung quanh
                Kích thước u lớn nhất:
MÔ TẢ VI THỂ
        Đặc điểm mô bệnh học
                Biểu mô tuyến tăng sản bất điển hình
                Tế bào u nhân lớn, tăng sắc, nhân chia không điển hình
                Xâm nhập mô đệm:
                Xâm nhập mạch máu / mạch bạch huyết
                        Không thấy
                        Có (ghi chú):
                Xâm nhập thần kinh
                        Không thấy
                        Có
        Bờ diện cắt phẫu thuật
                Không còn tế bào u (âm tính)
                Còn tế bào u (dương tính)
                        Vị trí diện cắt dương tính:
CHẨN ĐOÁN GIẢI PHẪU BỆNH
        Kết luận chính:
        Độ mô học
                Độ 1: Biệt hóa rõ
                Độ 2: Biệt hóa vừa
                Độ 3: Biệt hóa kém
        Ghi chú bổ sung:`;

/**
 * Escapes HTML special characters for safe rich-text clipboard serialization.
 */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Splits one or more inline '# note' segments from the end of a trimmed line
 * while ignoring '#' characters inside http(s) URLs.
 */
export function splitInlineNotes(trimmed: string): { text: string; notes: string[] } {
  const urlRanges: Array<[number, number]> = [];
  for (const match of trimmed.matchAll(/https?:\/\/(?:(?!\\n)\S)+/gi)) {
    if (match.index !== undefined) {
      urlRanges.push([match.index, match.index + match[0].length]);
    }
  }

  const hashIndices: number[] = [];
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] !== '#') {
      continue;
    }
    const insideUrl = urlRanges.some(([start, end]) => i >= start && i < end);
    if (!insideUrl) {
      hashIndices.push(i);
    }
  }

  if (hashIndices.length === 0) {
    return { text: trimmed, notes: [] };
  }

  const before = trimmed.slice(0, hashIndices[0]).trimEnd();
  if (!before) {
    return { text: trimmed, notes: [] };
  }

  const notes: string[] = [];
  for (let idx = 0; idx < hashIndices.length; idx++) {
    const start = hashIndices[idx] + 1;
    const end = idx + 1 < hashIndices.length ? hashIndices[idx + 1] : trimmed.length;
    const segment = trimmed.slice(start, end).trim();
    if (segment) {
      notes.push(segment);
    }
  }

  if (notes.length === 0) {
    return { text: trimmed, notes: [] };
  }

  return { text: before, notes };
}

/**
 * Splits a note string into plain text and clickable http(s) link segments.
 * Converts literal '\n' escape sequences into real line breaks.
 */
export function parseNoteSegments(note: string): NoteSegment[] {
  if (!note) {
    return [];
  }

  const normalized = note.replace(/\\n/g, '\n');
  const segments: NoteSegment[] = [];
  const urlPattern = /https?:\/\/[^\s<>]+/gi;
  let lastIndex = 0;

  for (const match of normalized.matchAll(urlPattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ type: 'text', text: normalized.slice(lastIndex, start) });
    }

    let url = match[0];
    let trailing = '';
    while (url.length > 0 && /[.,;:!?)]$/.test(url)) {
      if (url.endsWith(')') && (url.match(/\(/g)?.length ?? 0) >= (url.match(/\)/g)?.length ?? 0)) {
        break;
      }
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }

    if (url) {
      segments.push({ type: 'link', text: url, href: url });
    }
    if (trailing) {
      segments.push({ type: 'text', text: trailing });
    }

    lastIndex = start + match[0].length;
  }

  if (lastIndex < normalized.length) {
    segments.push({ type: 'text', text: normalized.slice(lastIndex) });
  }

  return segments;
}

/**
 * Detects a multi-option '(ROM: opt1; opt2; ...)' pattern inside a label.
 * Single-value ROM annotations without ';' return null and stay plain text.
 */
export function parseRomChoice(label: string): RomChoice | null {
  const match = /\(ROM:\s*([^()]+;[^()]+)\)/i.exec(label);
  if (!match || match.index === undefined) {
    return null;
  }

  const options = match[1]
    .split(';')
    .map((opt) => opt.trim())
    .filter((opt) => opt.length > 0);

  if (options.length < 2) {
    return null;
  }

  return {
    before: label.slice(0, match.index),
    options,
    after: label.slice(match.index + match[0].length),
  };
}

/**
 * Parses a pure-indentation .txt template into a recursive tree of ChecklistNode items.
 *
 * Rules:
 * 1. Top-level nodes (indent === 0) start directly as top-level items (no reserved title line).
 * 2. Leading whitespace (tabs normalized to 8 spaces) defines parent-child hierarchy at unlimited depth.
 * 3. Lines ending with trailing ':___' strip ':___' and attach a multi-line textarea.
 *    Lines ending with trailing ':' strip ':' and attach an inline text input.
 *    Colons inside the middle of a label are ignored.
 * 4. Inline '# note' text is stripped from the label/output and shown via an interactive (i) tooltip.
 */
export function parseChecklistText(rawText: string): ChecklistNode[] {
  const lines = rawText.split(/\r?\n/);
  const roots: ChecklistNode[] = [];
  const stack: Array<{ node: ChecklistNode; indent: number }> = [];
  let idCounter = 0;

  for (const rawLine of lines) {
    const cleanLine = rawLine.replace(/^\uFEFF/, '');
    const trimmed = cleanLine.trim();
    if (!trimmed) {
      continue;
    }

    const leadingMatch = cleanLine.match(/^[^\S\r\n]*/);
    const rawIndent = leadingMatch
      ? leadingMatch[0].replace(/\t/g, '        ').replace(/[^\S\r\n]/g, ' ')
      : '';
    const indent = rawIndent.length;

    const { text: withoutNotes, notes } = splitInlineNotes(trimmed);

    const repeatable = withoutNotes.startsWith('^');
    const mainText = repeatable ? withoutNotes.slice(1).trimStart() : withoutNotes;

    let inputType: ChecklistInputType = 'none';
    let label = mainText;
    if (/:_{3,}$/.test(mainText)) {
      inputType = 'textarea';
      label = mainText.replace(/:_{3,}$/, '').trimEnd();
    } else if (mainText.endsWith(':')) {
      inputType = 'text';
      label = mainText.slice(0, -1).trimEnd();
    }
    const hasInput = inputType !== 'none';

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    const romChoice = parseRomChoice(label);
    const parent = stack.length > 0 ? stack[stack.length - 1].node : null;
    const node: ChecklistNode = {
      id: `node-${++idCounter}`,
      pathKey: '',
      label,
      notes,
      romChoice,
      selectedRomIndex: 0,
      indent,
      rawIndent,
      depth: parent ? parent.depth + 1 : 0,
      hasInput,
      inputType,
      checked: false,
      value: '',
      repeatable,
      repeatGroupId: null,
      isClone: false,
      children: [],
    };

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }

    stack.push({ node, indent });
  }

  assignPathKeys(roots, '');
  return roots;
}

function assignPathKeys(nodes: ChecklistNode[], prefix: string): void {
  const counts = new Map<string, number>();
  for (const node of nodes) {
    const count = counts.get(node.label) ?? 0;
    counts.set(node.label, count + 1);
    const segment = count === 0 ? node.label : `${node.label}#${count}`;
    node.pathKey = prefix ? `${prefix} > ${segment}` : segment;
    if (node.repeatable && node.repeatGroupId === null) {
      node.repeatGroupId = node.pathKey;
    }
    if (node.children.length > 0) {
      assignPathKeys(node.children, node.pathKey);
    }
  }
}

let cloneUidCounter = 0;

function cloneSubtreeForRepeat(source: ChecklistNode, markRootAsClone: boolean): ChecklistNode {
  return {
    ...source,
    id: `clone-${++cloneUidCounter}`,
    checked: markRootAsClone,
    value: '',
    selectedRomIndex: 0,
    isClone: markRootAsClone,
    children: source.children
      .filter((child) => !child.isClone)
      .map((child) => cloneSubtreeForRepeat(child, false)),
  };
}

@Injectable({
  providedIn: 'root',
})
export class ChecklistService {
  readonly catalogTemplates: readonly TemplateCatalogItem[] = TEMPLATE_CATALOG;
  readonly activeTemplateKey = signal<string>(SAMPLE_TEMPLATE_KEY);
  readonly activeTemplateId = signal<string | null>(null);
  readonly activeFileName = signal<string>(DEFAULT_TEMPLATE_NAME);
  readonly isLoadingTemplate = signal<boolean>(false);

  readonly rawTemplate = signal<string>(DEFAULT_SAMPLE_TEMPLATE);
  readonly templateName = signal<string>(DEFAULT_TEMPLATE_NAME);
  readonly nodes = signal<ChecklistNode[]>(parseChecklistText(DEFAULT_SAMPLE_TEMPLATE));

  private readonly templateOverrides = signal<Record<string, string>>(this.readOverrides());
  private readonly allPresets = signal<SavedPreset[]>(this.readPresets());
  readonly activePresetId = signal<string | null>(null);

  /** Whether the active template has user-edited text saved in localStorage. */
  readonly hasTemplateOverride = computed<boolean>(
    () => this.activeTemplateKey() in this.templateOverrides()
  );

  /** Saved prefilled versions belonging to the currently active template. */
  readonly currentTemplatePresets = computed<SavedPreset[]>(() => {
    const key = this.activeTemplateKey();
    return this.allPresets()
      .filter((p) => p.templateKey === key)
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  /** Maps each repeatGroupId to the ordered list of instance node IDs currently in the tree. */
  readonly repeatGroupOrder = computed<Map<string, string[]>>(() => {
    const map = new Map<string, string[]>();
    this.collectRepeatGroupIds(this.nodes(), map);
    return map;
  });

  /** Flattened list of active output lines (omitting all unchecked nodes and inactive branches). */
  readonly activeOutputLines = computed<OutputLine[]>(() => {
    const lines: OutputLine[] = [];
    this.collectActiveLines(this.nodes(), lines);
    return lines;
  });

  readonly activeCount = computed<number>(() => this.activeOutputLines().length);

  readonly totalCount = computed<number>(() => this.countNodes(this.nodes()));

  readonly plainTextOutput = computed<string>(() =>
    this.activeOutputLines()
      .map((line) => {
        const tabIndent = '\t'.repeat(line.depth);
        const firstLine = `${tabIndent}${line.boldText}${line.normalText}`;
        if (line.extraLines.length === 0) {
          return firstLine;
        }
        const rest = line.extraLines.map((extra) => (extra ? `${tabIndent}${extra}` : ''));
        return [firstLine, ...rest].join('\n');
      })
      .join('\n')
  );

  readonly htmlOutput = computed<string>(() => {
    const lines = this.activeOutputLines();
    if (lines.length === 0) {
      return '';
    }
    const htmlLines = lines.map((line) => {
      const marginRule = line.depth > 0 ? `margin:0 0 0 ${line.depth * 24}pt;` : 'margin:0;';
      const style = `${marginRule}font-family:'Times New Roman',Times,serif;font-size:12pt;`;
      const boldPart = line.boldText ? `<strong>${escapeHtml(line.boldText)}</strong>` : '';
      const normalPart = line.normalText ? escapeHtml(line.normalText) : '';
      const extraPart = line.extraLines
        .map((extra) => `<br>${extra ? escapeHtml(extra) : ''}`)
        .join('');
      return `<p style="${style}">${boldPart}${normalPart}${extraPart}</p>`;
    });
    return `<div>${htmlLines.join('')}</div>`;
  });

  /**
   * Restores the last active template and any saved localStorage edits on startup.
   */
  async restoreSession(): Promise<boolean> {
    const last = this.readLastActive();
    if (!last) {
      const sampleOverride = this.templateOverrides()[SAMPLE_TEMPLATE_KEY];
      if (sampleOverride !== undefined) {
        this.applyLoadedState(
          sampleOverride,
          DEFAULT_TEMPLATE_NAME,
          DEFAULT_TEMPLATE_NAME,
          SAMPLE_TEMPLATE_KEY,
          null
        );
      }
      return false;
    }

    if (last.templateId) {
      const catalogItem = this.catalogTemplates.find((t) => t.id === last.templateId);
      if (catalogItem) {
        await this.loadCatalogTemplate(catalogItem);
        return true;
      }
    }

    const savedText = this.templateOverrides()[last.templateKey];
    if (savedText !== undefined) {
      this.applyLoadedState(
        savedText,
        last.templateName,
        last.fileName,
        last.templateKey,
        last.templateId
      );
      return true;
    }

    return false;
  }

  /**
   * Loads a template directly (e.g., from file upload or test) and sets its template key.
   */
  loadTemplate(
    rawText: string,
    fileName?: string,
    templateId: string | null = null,
    options?: { persistAsOverride?: boolean; templateKey?: string; displayName?: string }
  ): void {
    const resolvedFileName = fileName ?? this.activeFileName();
    const displayName = options?.displayName ?? resolvedFileName;
    const key =
      options?.templateKey ??
      (templateId ? templateId : `file:${resolvedFileName}`);

    this.applyLoadedState(rawText, displayName, resolvedFileName, key, templateId);

    if (options?.persistAsOverride) {
      this.saveOverride(key, rawText);
    }
    this.saveLastActive({
      templateKey: key,
      templateId,
      templateName: displayName,
      fileName: resolvedFileName,
    });
  }

  /**
   * Saves user edits to the currently active template in localStorage and re-parses it.
   */
  saveTemplateEdit(rawText: string): void {
    const key = this.activeTemplateKey();
    const templateId = this.activeTemplateId();
    const displayName = this.templateName();
    const fileName = this.activeFileName();

    this.saveOverride(key, rawText);
    this.applyLoadedState(rawText, displayName, fileName, key, templateId);
    this.saveLastActive({
      templateKey: key,
      templateId,
      templateName: displayName,
      fileName,
    });
  }

  /**
   * Removes any saved localStorage override for the active template and reloads its built-in default.
   */
  async restoreDefaultTemplate(): Promise<void> {
    const key = this.activeTemplateKey();
    this.removeOverride(key);

    const templateId = this.activeTemplateId();
    if (templateId) {
      const catalogItem = this.catalogTemplates.find((t) => t.id === templateId);
      if (catalogItem) {
        const text = await catalogItem.load();
        this.applyLoadedState(
          text,
          `${catalogItem.category} / ${catalogItem.name}`,
          catalogItem.fileName,
          catalogItem.id,
          catalogItem.id
        );
        return;
      }
    }

    this.applyLoadedState(
      DEFAULT_SAMPLE_TEMPLATE,
      DEFAULT_TEMPLATE_NAME,
      DEFAULT_TEMPLATE_NAME,
      SAMPLE_TEMPLATE_KEY,
      null
    );
  }

  async loadCatalogTemplate(item: TemplateCatalogItem): Promise<void> {
    this.isLoadingTemplate.set(true);
    try {
      const override = this.templateOverrides()[item.id];
      const text = override !== undefined ? override : await item.load();
      const displayName = `${item.category} / ${item.name}`;
      this.applyLoadedState(text, displayName, item.fileName, item.id, item.id);
      this.saveLastActive({
        templateKey: item.id,
        templateId: item.id,
        templateName: displayName,
        fileName: item.fileName,
      });
    } finally {
      this.isLoadingTemplate.set(false);
    }
  }

  loadSampleTemplate(): void {
    const override = this.templateOverrides()[SAMPLE_TEMPLATE_KEY];
    const text = override !== undefined ? override : DEFAULT_SAMPLE_TEMPLATE;
    this.applyLoadedState(
      text,
      DEFAULT_TEMPLATE_NAME,
      DEFAULT_TEMPLATE_NAME,
      SAMPLE_TEMPLATE_KEY,
      null
    );
    this.saveLastActive({
      templateKey: SAMPLE_TEMPLATE_KEY,
      templateId: null,
      templateName: DEFAULT_TEMPLATE_NAME,
      fileName: DEFAULT_TEMPLATE_NAME,
    });
  }

  /**
   * Saves the current checked/input state as a named prefilled version for the active template.
   * If a preset with the same name (case-insensitive) already exists for this template, updates it.
   */
  savePreset(rawName: string): SavedPreset | null {
    const name = rawName.trim();
    if (!name) {
      return null;
    }

    const templateKey = this.activeTemplateKey();
    const entries: Record<string, PresetNodeState> = {};
    this.collectPresetEntries(this.nodes(), entries);

    const repeatCounts: Record<string, number> = {};
    for (const [groupId, ids] of this.repeatGroupOrder().entries()) {
      if (ids.length > 1) {
        repeatCounts[groupId] = ids.length;
      }
    }

    const existingList = this.allPresets();
    const matchIndex = existingList.findIndex(
      (p) => p.templateKey === templateKey && p.name.toLowerCase() === name.toLowerCase()
    );

    const preset: SavedPreset =
      matchIndex >= 0
        ? {
            ...existingList[matchIndex],
            name,
            updatedAt: Date.now(),
            entries,
            repeatCounts: Object.keys(repeatCounts).length > 0 ? repeatCounts : undefined,
          }
        : {
            id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name,
            templateKey,
            updatedAt: Date.now(),
            entries,
            repeatCounts: Object.keys(repeatCounts).length > 0 ? repeatCounts : undefined,
          };

    const nextList =
      matchIndex >= 0
        ? existingList.map((p, idx) => (idx === matchIndex ? preset : p))
        : [...existingList, preset];

    this.allPresets.set(nextList);
    this.writePresets(nextList);
    this.activePresetId.set(preset.id);
    return preset;
  }

  applyPreset(presetId: string): boolean {
    const preset = this.allPresets().find(
      (p) => p.id === presetId && p.templateKey === this.activeTemplateKey()
    );
    if (!preset) {
      return false;
    }

    this.nodes.update((tree) => {
      let baseTree = this.resetTree(tree);
      if (preset.repeatCounts) {
        baseTree = this.expandRepeatCounts(baseTree, preset.repeatCounts);
      }
      assignPathKeys(baseTree, '');
      return this.applyPresetToTree(baseTree, preset.entries);
    });
    this.activePresetId.set(preset.id);
    return true;
  }

  deletePreset(presetId: string): void {
    const nextList = this.allPresets().filter((p) => p.id !== presetId);
    this.allPresets.set(nextList);
    this.writePresets(nextList);
    if (this.activePresetId() === presetId) {
      this.activePresetId.set(null);
    }
  }

  toggleNode(id: string, checked: boolean): void {
    this.nodes.update((tree) =>
      this.updateNodeById(tree, id, (node) => ({
        ...node,
        checked,
      }))
    );
  }

  updateNodeValue(id: string, value: string): void {
    this.nodes.update((tree) =>
      this.updateNodeById(tree, id, (node) => ({
        ...node,
        value,
        checked: value.length > 0 ? true : node.checked,
      }))
    );
  }

  selectRomOption(id: string, index: number): void {
    this.nodes.update((tree) =>
      this.updateNodeById(tree, id, (node) => {
        if (!node.romChoice || index < 0 || index >= node.romChoice.options.length) {
          return node;
        }
        return {
          ...node,
          selectedRomIndex: index,
          checked: true,
        };
      })
    );
  }

  duplicateNode(id: string): void {
    this.nodes.update((tree) => {
      const updated = this.insertDuplicateInList(tree, id);
      if (updated !== tree) {
        assignPathKeys(updated, '');
      }
      return updated;
    });
  }

  removeNodeInstance(id: string): void {
    this.nodes.update((tree) => {
      const updated = this.removeDuplicateInList(tree, id);
      if (updated !== tree) {
        assignPathKeys(updated, '');
      }
      return updated;
    });
  }

  resetSelections(): void {
    this.activePresetId.set(null);
    this.nodes.update((tree) => {
      const reset = this.resetTree(tree);
      assignPathKeys(reset, '');
      return reset;
    });
  }

  async copyOutputToClipboard(): Promise<boolean> {
    const plain = this.plainTextOutput();
    const html = this.htmlOutput();
    if (!plain) {
      return false;
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
        try {
          const item = new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          });
          await navigator.clipboard.write([item]);
          return true;
        } catch {
          // Fall through to legacy rich-text or plain-text fallback below
        }
      }
    }

    if (this.legacyRichCopy(html)) {
      return true;
    }

    return this.copyPlainTextToClipboard();
  }

  async copyPlainTextToClipboard(): Promise<boolean> {
    const plain = this.plainTextOutput();
    if (!plain) {
      return false;
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(plain);
        return true;
      } catch {
        // Fall through to legacy textarea copy
      }
    }

    return this.legacyPlainCopy(plain);
  }

  private applyLoadedState(
    rawText: string,
    displayName: string,
    fileName: string,
    templateKey: string,
    templateId: string | null
  ): void {
    this.rawTemplate.set(rawText);
    this.templateName.set(displayName);
    this.activeFileName.set(fileName);
    this.activeTemplateKey.set(templateKey);
    this.activeTemplateId.set(templateId);
    this.activePresetId.set(null);
    this.nodes.set(parseChecklistText(rawText));
  }

  private collectPresetEntries(
    nodes: ChecklistNode[],
    acc: Record<string, PresetNodeState>
  ): void {
    for (const node of nodes) {
      if (node.checked || node.value.length > 0 || node.selectedRomIndex !== 0) {
        acc[node.pathKey] = {
          checked: node.checked,
          value: node.value,
          ...(node.romChoice ? { selectedRomIndex: node.selectedRomIndex } : {}),
        };
      }
      if (node.children.length > 0) {
        this.collectPresetEntries(node.children, acc);
      }
    }
  }

  private applyPresetToTree(
    nodes: ChecklistNode[],
    entries: Record<string, PresetNodeState>
  ): ChecklistNode[] {
    return nodes.map((node) => {
      const saved = entries[node.pathKey];
      const maxIdx = node.romChoice ? node.romChoice.options.length - 1 : 0;
      const savedRom =
        saved?.selectedRomIndex !== undefined &&
        saved.selectedRomIndex >= 0 &&
        saved.selectedRomIndex <= maxIdx
          ? saved.selectedRomIndex
          : 0;
      return {
        ...node,
        checked: saved ? saved.checked : false,
        value: saved ? saved.value : '',
        selectedRomIndex: savedRom,
        children:
          node.children.length > 0 ? this.applyPresetToTree(node.children, entries) : [],
      };
    });
  }

  private resolveNodeLabel(node: ChecklistNode): string {
    if (!node.romChoice) {
      return node.label;
    }
    const chosen =
      node.romChoice.options[node.selectedRomIndex] ?? node.romChoice.options[0] ?? '';
    return `${node.romChoice.before}(ROM: ${chosen})${node.romChoice.after}`;
  }

  private collectActiveLines(nodes: ChecklistNode[], acc: OutputLine[]): void {
    for (const node of nodes) {
      if (!node.checked) {
        continue;
      }

      const resolvedLabel = this.resolveNodeLabel(node);
      const trimmedVal = node.value.trim();

      const isLastLevelQuestion =
        node.children.length > 0 && node.children.every((child) => child.children.length === 0);
      const checkedChildren = node.children.filter((child) => child.checked);
      const parentHasOwnValue = node.hasInput && trimmedVal.length > 0;
      const singleChild = checkedChildren.length === 1 ? checkedChildren[0] : null;
      const shouldInlineSingleAnswer =
        isLastLevelQuestion &&
        !parentHasOwnValue &&
        singleChild !== null &&
        singleChild.inputType !== 'textarea';

      if (shouldInlineSingleAnswer && singleChild) {
        const childLabel = this.resolveNodeLabel(singleChild);
        const childVal = singleChild.value.trim();
        const childText = singleChild.hasInput
          ? childVal
            ? `${childLabel}: ${childVal}`
            : `${childLabel}:`
          : childLabel;

        const firstLineText = `${resolvedLabel}: ${childText}`;
        const boldText = node.indent === 0 ? `${resolvedLabel}:` : '';
        const normalText = node.indent === 0 ? ` ${childText}` : firstLineText;

        acc.push({
          id: node.id,
          rawIndent: node.rawIndent,
          indent: node.indent,
          depth: node.depth,
          text: firstLineText,
          boldText,
          normalText,
          extraLines: [],
        });
        continue;
      }

      const valueLines = trimmedVal ? trimmedVal.split(/\r?\n/) : [];
      const firstValLine = valueLines[0] ?? '';
      const extraLines = valueLines.slice(1);

      const firstLineText = node.hasInput
        ? firstValLine
          ? `${resolvedLabel}: ${firstValLine}`
          : `${resolvedLabel}:`
        : resolvedLabel;

      const text =
        extraLines.length > 0 ? [firstLineText, ...extraLines].join('\n') : firstLineText;

      let boldText = '';
      let normalText = firstLineText;
      if (node.indent === 0) {
        if (node.hasInput) {
          boldText = `${resolvedLabel}:`;
          normalText = firstValLine ? ` ${firstValLine}` : '';
        } else {
          boldText = firstLineText;
          normalText = '';
        }
      }

      acc.push({
        id: node.id,
        rawIndent: node.rawIndent,
        indent: node.indent,
        depth: node.depth,
        text,
        boldText,
        normalText,
        extraLines,
      });

      if (node.children.length > 0) {
        this.collectActiveLines(node.children, acc);
      }
    }
  }

  private updateNodeById(
    nodes: ChecklistNode[],
    targetId: string,
    updater: (node: ChecklistNode) => ChecklistNode
  ): ChecklistNode[] {
    let changed = false;
    const next = nodes.map((node) => {
      if (node.id === targetId) {
        changed = true;
        return updater(node);
      }
      if (node.children.length > 0) {
        const updatedChildren = this.updateNodeById(node.children, targetId, updater);
        if (updatedChildren !== node.children) {
          changed = true;
          return { ...node, children: updatedChildren };
        }
      }
      return node;
    });
    return changed ? next : nodes;
  }

  private collectRepeatGroupIds(nodes: ChecklistNode[], map: Map<string, string[]>): void {
    for (const node of nodes) {
      if (node.repeatable && node.repeatGroupId) {
        const list = map.get(node.repeatGroupId) ?? [];
        list.push(node.id);
        map.set(node.repeatGroupId, list);
      }
      if (node.children.length > 0) {
        this.collectRepeatGroupIds(node.children, map);
      }
    }
  }

  private insertDuplicateInList(nodes: ChecklistNode[], targetId: string): ChecklistNode[] {
    const targetIdx = nodes.findIndex((n) => n.id === targetId);
    if (targetIdx >= 0) {
      const target = nodes[targetIdx];
      if (!target.repeatable || !target.repeatGroupId) {
        return nodes;
      }
      let insertAfter = targetIdx;
      for (let i = targetIdx + 1; i < nodes.length; i++) {
        if (nodes[i].repeatGroupId === target.repeatGroupId) {
          insertAfter = i;
        }
      }
      const clone = cloneSubtreeForRepeat(target, true);
      return [...nodes.slice(0, insertAfter + 1), clone, ...nodes.slice(insertAfter + 1)];
    }

    let changed = false;
    const next = nodes.map((node) => {
      if (node.children.length === 0) {
        return node;
      }
      const updatedChildren = this.insertDuplicateInList(node.children, targetId);
      if (updatedChildren !== node.children) {
        changed = true;
        return { ...node, children: updatedChildren };
      }
      return node;
    });
    return changed ? next : nodes;
  }

  private removeDuplicateInList(nodes: ChecklistNode[], targetId: string): ChecklistNode[] {
    const targetIdx = nodes.findIndex((n) => n.id === targetId);
    if (targetIdx >= 0) {
      const target = nodes[targetIdx];
      if (!target.repeatable || !target.repeatGroupId) {
        return nodes;
      }
      const groupMembers = nodes.filter((n) => n.repeatGroupId === target.repeatGroupId);
      if (groupMembers.length <= 1) {
        return nodes;
      }
      const remaining = nodes.filter((n) => n.id !== targetId);
      // Ensure the first remaining instance is marked as the base (non-clone) instance
      let promoted = false;
      return remaining.map((n) => {
        if (n.repeatGroupId === target.repeatGroupId && !promoted) {
          promoted = true;
          return n.isClone ? { ...n, isClone: false } : n;
        }
        return n;
      });
    }

    let changed = false;
    const next = nodes.map((node) => {
      if (node.children.length === 0) {
        return node;
      }
      const updatedChildren = this.removeDuplicateInList(node.children, targetId);
      if (updatedChildren !== node.children) {
        changed = true;
        return { ...node, children: updatedChildren };
      }
      return node;
    });
    return changed ? next : nodes;
  }

  private expandRepeatCounts(
    nodes: ChecklistNode[],
    repeatCounts: Record<string, number>
  ): ChecklistNode[] {
    const result: ChecklistNode[] = [];
    for (const node of nodes) {
      const expandedChildren =
        node.children.length > 0 ? this.expandRepeatCounts(node.children, repeatCounts) : [];
      const updatedNode = { ...node, children: expandedChildren };
      result.push(updatedNode);

      if (updatedNode.repeatable && updatedNode.repeatGroupId) {
        const desiredCount = repeatCounts[updatedNode.repeatGroupId] ?? 1;
        for (let i = 1; i < desiredCount; i++) {
          result.push(cloneSubtreeForRepeat(updatedNode, true));
        }
      }
    }
    return result;
  }

  private resetTree(nodes: ChecklistNode[]): ChecklistNode[] {
    return nodes
      .filter((node) => !node.isClone)
      .map((node) => ({
        ...node,
        checked: false,
        value: '',
        selectedRomIndex: 0,
        children: node.children.length > 0 ? this.resetTree(node.children) : [],
      }));
  }

  private countNodes(nodes: ChecklistNode[]): number {
    let total = 0;
    for (const node of nodes) {
      total += 1 + this.countNodes(node.children);
    }
    return total;
  }

  private saveOverride(key: string, rawText: string): void {
    const next = { ...this.templateOverrides(), [key]: rawText };
    this.templateOverrides.set(next);
    this.writeStorage(OVERRIDES_STORAGE_KEY, next);
  }

  private removeOverride(key: string): void {
    const current = this.templateOverrides();
    if (!(key in current)) {
      return;
    }
    const next = { ...current };
    delete next[key];
    this.templateOverrides.set(next);
    this.writeStorage(OVERRIDES_STORAGE_KEY, next);
  }

  private readOverrides(): Record<string, string> {
    const parsed = this.readStorage<Record<string, string>>(OVERRIDES_STORAGE_KEY);
    return parsed && typeof parsed === 'object' ? parsed : {};
  }

  private readPresets(): SavedPreset[] {
    const parsed = this.readStorage<SavedPreset[]>(PRESETS_STORAGE_KEY);
    return Array.isArray(parsed) ? parsed : [];
  }

  private writePresets(presets: SavedPreset[]): void {
    this.writeStorage(PRESETS_STORAGE_KEY, presets);
  }

  private readLastActive(): LastActiveState | null {
    const parsed = this.readStorage<LastActiveState>(LAST_ACTIVE_STORAGE_KEY);
    return parsed && typeof parsed.templateKey === 'string' ? parsed : null;
  }

  private saveLastActive(state: LastActiveState): void {
    this.writeStorage(LAST_ACTIVE_STORAGE_KEY, state);
  }

  private readStorage<T>(key: string): T | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: unknown): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota or storage restriction errors
    }
  }

  private legacyPlainCopy(text: string): boolean {
    if (typeof document === 'undefined') {
      return false;
    }
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    document.body.appendChild(textarea);
    try {
      textarea.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      document.body.removeChild(textarea);
    }
  }

  private legacyRichCopy(html: string): boolean {
    if (typeof document === 'undefined') {
      return false;
    }
    const container = document.createElement('div');
    container.innerHTML = html;
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.setAttribute('contenteditable', 'true');
    document.body.appendChild(container);

    try {
      const range = document.createRange();
      range.selectNodeContents(container);
      const selection = window.getSelection();
      if (!selection) {
        return false;
      }
      selection.removeAllRanges();
      selection.addRange(range);
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      window.getSelection()?.removeAllRanges();
      document.body.removeChild(container);
    }
  }
}
