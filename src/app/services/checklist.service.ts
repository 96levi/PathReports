import { Injectable, computed, signal } from '@angular/core';
import { TEMPLATE_CATALOG, TemplateCatalogItem } from '../data/template-catalog';
import { ChecklistInputType, ChecklistNode, OutputLine } from '../models/checklist.model';

export const DEFAULT_TEMPLATE_NAME = 'sample-pathology-report.txt';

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
 * Parses a pure-indentation .txt template into a recursive tree of ChecklistNode items.
 *
 * Rules:
 * 1. Top-level nodes (indent === 0) start directly as top-level items (no reserved title line).
 * 2. Leading whitespace (tabs normalized to 8 spaces) defines parent-child hierarchy at unlimited depth.
 * 3. Lines ending with trailing ':___' strip ':___' and attach a multi-line textarea.
 *    Lines ending with trailing ':' strip ':' and attach an inline text input.
 *    Colons inside the middle of a label are ignored.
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

    let inputType: ChecklistInputType = 'none';
    let label = trimmed;
    if (/:_{3,}$/.test(trimmed)) {
      inputType = 'textarea';
      label = trimmed.replace(/:_{3,}$/, '').trimEnd();
    } else if (trimmed.endsWith(':')) {
      inputType = 'text';
      label = trimmed.slice(0, -1).trimEnd();
    }
    const hasInput = inputType !== 'none';

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) {
      stack.pop();
    }

    const parent = stack.length > 0 ? stack[stack.length - 1].node : null;
    const node: ChecklistNode = {
      id: `node-${++idCounter}`,
      label,
      indent,
      rawIndent,
      depth: parent ? parent.depth + 1 : 0,
      hasInput,
      inputType,
      checked: false,
      value: '',
      children: [],
    };

    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }

    stack.push({ node, indent });
  }

  return roots;
}

@Injectable({
  providedIn: 'root',
})
export class ChecklistService {
  readonly catalogTemplates: readonly TemplateCatalogItem[] = TEMPLATE_CATALOG;
  readonly activeTemplateId = signal<string | null>(null);
  readonly isLoadingTemplate = signal<boolean>(false);

  readonly rawTemplate = signal<string>(DEFAULT_SAMPLE_TEMPLATE);
  readonly templateName = signal<string>(DEFAULT_TEMPLATE_NAME);
  readonly nodes = signal<ChecklistNode[]>(parseChecklistText(DEFAULT_SAMPLE_TEMPLATE));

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
      .map((line) => `${line.rawIndent}${line.text.replace(/\r?\n/g, `\n${line.rawIndent}`)}`)
      .join('\n')
  );

  readonly htmlOutput = computed<string>(() => {
    const lines = this.activeOutputLines();
    if (lines.length === 0) {
      return '';
    }
    const htmlLines = lines.map((line) => {
      const nbspIndent = '&nbsp;'.repeat(line.rawIndent.length);
      const boldPart = line.boldText ? `<strong>${escapeHtml(line.boldText)}</strong>` : '';
      const normalPart = line.normalText
        ? escapeHtml(line.normalText).replace(/\r?\n/g, `<br>${nbspIndent}`)
        : '';
      return `<div>${nbspIndent}${boldPart}${normalPart}</div>`;
    });
    return `<div>${htmlLines.join('')}</div>`;
  });

  loadTemplate(rawText: string, fileName?: string, templateId: string | null = null): void {
    this.rawTemplate.set(rawText);
    if (fileName !== undefined) {
      this.templateName.set(fileName);
    }
    this.activeTemplateId.set(templateId);
    this.nodes.set(parseChecklistText(rawText));
  }

  async loadCatalogTemplate(item: TemplateCatalogItem): Promise<void> {
    this.isLoadingTemplate.set(true);
    try {
      const text = await item.load();
      this.loadTemplate(text, `${item.category} / ${item.name}`, item.id);
    } finally {
      this.isLoadingTemplate.set(false);
    }
  }

  loadSampleTemplate(): void {
    this.loadTemplate(DEFAULT_SAMPLE_TEMPLATE, DEFAULT_TEMPLATE_NAME, null);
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

  resetSelections(): void {
    this.nodes.update((tree) => this.resetTree(tree));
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
          // Fall through to plain-text or legacy rich-text fallback below
        }
      }

      if (navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(plain);
          return true;
        } catch {
          // Fall through to legacy DOM fallback
        }
      }
    }

    return this.legacyRichCopy(html);
  }

  private collectActiveLines(nodes: ChecklistNode[], acc: OutputLine[]): void {
    for (const node of nodes) {
      if (!node.checked) {
        continue;
      }

      const trimmedVal = node.value.trim();
      const text = node.hasInput
        ? trimmedVal
          ? `${node.label}: ${trimmedVal}`
          : `${node.label}:`
        : node.label;

      let boldText = '';
      let normalText = text;
      if (node.indent === 0) {
        if (node.hasInput) {
          boldText = `${node.label}:`;
          normalText = trimmedVal ? ` ${trimmedVal}` : '';
        } else {
          boldText = text;
          normalText = '';
        }
      }

      acc.push({
        id: node.id,
        rawIndent: node.rawIndent,
        indent: node.indent,
        text,
        boldText,
        normalText,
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

  private resetTree(nodes: ChecklistNode[]): ChecklistNode[] {
    return nodes.map((node) => ({
      ...node,
      checked: false,
      value: '',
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
