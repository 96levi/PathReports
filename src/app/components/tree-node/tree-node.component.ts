import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { ChecklistNode } from '../../models/checklist.model';
import { ChecklistService, parseNoteSegments } from '../../services/checklist.service';

@Component({
  selector: 'app-tree-node',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="tree-node"
      [class.is-root]="node().depth === 0"
      [class.is-parent]="hasChildren()"
      [class.is-checked]="node().checked"
    >
      <div class="node-row">
        <input
          type="checkbox"
          class="node-checkbox"
          [id]="checkboxId()"
          [checked]="node().checked"
          (change)="onToggle($event)"
        />

        @if (node().romChoice; as rom) {
          @if (rom.before.trim()) {
            <label
              class="node-label"
              [for]="checkboxId()"
              [class.is-bold]="node().indent === 0"
            >
              {{ rom.before.trimEnd() }}
            </label>
          }

          <span
            class="rom-group"
            role="radiogroup"
            [attr.aria-label]="'ROM options for ' + rom.before.trim()"
          >
            <span class="rom-tag">(ROM:</span>
            @for (opt of rom.options; track $index) {
              <button
                type="button"
                role="radio"
                class="rom-opt"
                [class.is-selected]="node().checked && node().selectedRomIndex === $index"
                [attr.aria-checked]="node().checked && node().selectedRomIndex === $index"
                (click)="onSelectRom($index, $event)"
              >
                {{ opt }}
              </button>
            }
            <span class="rom-tag">)</span>
          </span>

          @if (rom.after.trim()) {
            <label
              class="node-label"
              [for]="checkboxId()"
              [class.is-bold]="node().indent === 0"
            >
              {{ rom.after }}
            </label>
          }
        } @else {
          <label
            class="node-label"
            [for]="checkboxId()"
            [class.is-bold]="node().indent === 0"
          >
            {{ node().label }}
          </label>
        }

        @if (node().repeatable && repeatCount() > 1) {
          <span class="repeat-idx">#{{ repeatIndex() }}</span>
        }

        @for (segments of parsedNotes(); track $index) {
          <span
            class="note-anchor"
            [class.is-open]="pinnedNoteIndex() === $index"
            (mouseleave)="onNoteMouseLeave($index)"
          >
            <button
              type="button"
              class="note-trigger"
              [attr.aria-label]="'Ghi chú ' + ($index + 1) + ' cho ' + node().label"
              [attr.aria-expanded]="pinnedNoteIndex() === $index"
              (click)="toggleNotePin($index, $event)"
            >
              i
            </button>
            <span class="note-popover-wrap" role="tooltip">
              <span class="note-popover">
                @for (seg of segments; track $index) {
                  @if (seg.type === 'link') {
                    <a
                      class="note-link"
                      [href]="seg.href"
                      target="_blank"
                      rel="noopener noreferrer"
                      (click)="$event.stopPropagation()"
                    >{{ seg.text }}</a>
                  } @else {
                    <span>{{ seg.text }}</span>
                  }
                }
              </span>
            </span>
          </span>
        }

        @if (node().inputType === 'text') {
          <input
            type="text"
            class="inline-input"
            [value]="node().value"
            [attr.aria-label]="node().label"
            placeholder="Nhập nội dung..."
            (input)="onValueInput($event)"
          />
        }

        @if (node().repeatable) {
          <span class="repeat-actions">
            <button
              type="button"
              class="repeat-btn repeat-add"
              [attr.aria-label]="'Thêm ' + node().label"
              title="Nhân bản câu hỏi này"
              (click)="onDuplicate($event)"
            >
              + Thêm
            </button>
            @if (repeatCount() > 1) {
              <button
                type="button"
                class="repeat-btn repeat-del"
                [attr.aria-label]="'Xóa ' + node().label + ' #' + repeatIndex()"
                title="Xóa bản sao này"
                (click)="onRemoveInstance($event)"
              >
                Xóa
              </button>
            }
          </span>
        }

        @if (hasChildren()) {
          <span class="branch-badge" [class.expanded]="node().checked" aria-hidden="true">
            {{ node().checked ? '▾' : '▸' }} {{ node().children.length }}
          </span>
        }
      </div>

      @if (node().inputType === 'textarea') {
        <textarea
          class="inline-textarea"
          rows="3"
          [value]="node().value"
          [attr.aria-label]="node().label"
          placeholder="Nhập chi tiết..."
          (input)="onValueInput($event)"
        ></textarea>
      }

      @if (node().checked && hasChildren()) {
        <div class="node-children" role="group" [attr.aria-label]="node().label">
          @for (child of node().children; track child.id) {
            <app-tree-node [node]="child" />
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .tree-node {
        display: block;
      }

      .tree-node.is-root {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 10px;
        padding: 0.7rem 0.95rem;
        margin-bottom: 0.65rem;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }

      .tree-node.is-root.is-checked {
        border-color: var(--accent-border, #93c5fd);
        box-shadow: 0 1px 4px rgba(37, 99, 235, 0.08);
      }

      .node-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.45rem;
        min-height: 1.9rem;
        padding: 0.15rem 0;
      }

      .node-checkbox {
        width: 1.05rem;
        height: 1.05rem;
        margin: 0;
        flex-shrink: 0;
        accent-color: var(--accent, #2563eb);
        cursor: pointer;
      }

      .node-label {
        font-size: 0.94rem;
        line-height: 1.4;
        color: var(--text-primary, #0f172a);
        cursor: pointer;
        user-select: none;
      }

      .tree-node.is-root > .node-row > .node-label {
        font-weight: 600;
        font-size: 0.96rem;
      }

      .node-label.is-bold {
        font-weight: 700;
      }

      .rom-group {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.28rem;
      }

      .rom-tag {
        font-size: 0.84rem;
        color: var(--text-muted, #64748b);
      }

      .rom-opt {
        padding: 0.14rem 0.5rem;
        font-family: inherit;
        font-size: 0.82rem;
        font-weight: 500;
        color: var(--text-primary, #0f172a);
        background: var(--surface-muted, #f1f5f9);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 999px;
        cursor: pointer;
      }

      .rom-opt:hover {
        border-color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
      }

      .rom-opt.is-selected {
        background: var(--accent, #2563eb);
        border-color: var(--accent, #2563eb);
        color: #ffffff;
        font-weight: 600;
      }

      .inline-input {
        flex: 1 1 180px;
        min-width: 140px;
        max-width: 420px;
        padding: 0.3rem 0.6rem;
        font-family: inherit;
        font-size: 0.9rem;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 6px;
      }

      .inline-input:focus,
      .inline-textarea:focus {
        outline: none;
        background: #ffffff;
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
      }

      .inline-textarea {
        display: block;
        width: calc(100% - 1.55rem);
        margin: 0.25rem 0 0.3rem 1.55rem;
        padding: 0.45rem 0.65rem;
        font-family: inherit;
        font-size: 0.9rem;
        line-height: 1.45;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 6px;
        resize: vertical;
        min-height: 4.5rem;
      }

      .branch-badge {
        margin-left: auto;
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--text-muted, #64748b);
        background: var(--surface-muted, #f1f5f9);
        padding: 0.1rem 0.45rem;
        border-radius: 999px;
        line-height: 1.4;
      }

      .branch-badge.expanded {
        color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
      }

      .repeat-idx {
        font-size: 0.72rem;
        font-weight: 700;
        color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
        padding: 0.08rem 0.42rem;
        border-radius: 999px;
      }

      .repeat-actions {
        display: inline-flex;
        align-items: center;
        gap: 0.28rem;
      }

      .repeat-btn {
        padding: 0.14rem 0.48rem;
        font: 600 0.74rem/1.3 inherit;
        border-radius: 999px;
        border: 1px solid var(--border-input, #cbd5e1);
        background: var(--surface-card, #ffffff);
        cursor: pointer;
      }

      .repeat-add {
        color: var(--accent, #2563eb);
        border-color: var(--accent-border, #93c5fd);
        background: var(--accent-soft, #eff6ff);
      }

      .repeat-add:hover {
        background: var(--accent, #2563eb);
        color: #ffffff;
      }

      .repeat-del {
        color: #b91c1c;
        border-color: #fecaca;
        background: #fef2f2;
      }

      .repeat-del:hover {
        background: #dc2626;
        color: #ffffff;
      }

      .node-children {
        margin-left: 0.52rem;
        padding-left: 1.05rem;
        margin-top: 0.25rem;
        border-left: 2px solid var(--border-branch, #e2e8f0);
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
      }
    `,
  ],
})
export class TreeNodeComponent {
  private readonly checklistService = inject(ChecklistService);

  readonly node = input.required<ChecklistNode>();

  readonly checkboxId = computed(() => `chk-${this.node().id}`);
  readonly hasChildren = computed(() => this.node().children.length > 0);
  readonly parsedNotes = computed(() => this.node().notes.map((n) => parseNoteSegments(n)));
  readonly repeatCount = computed(() => {
    const groupId = this.node().repeatGroupId;
    return groupId ? (this.checklistService.repeatGroupOrder().get(groupId)?.length ?? 1) : 1;
  });
  readonly repeatIndex = computed(() => {
    const groupId = this.node().repeatGroupId;
    if (!groupId) {
      return 1;
    }
    const ids = this.checklistService.repeatGroupOrder().get(groupId) ?? [];
    const idx = ids.indexOf(this.node().id);
    return idx >= 0 ? idx + 1 : 1;
  });
  protected readonly pinnedNoteIndex = signal<number | null>(null);

  toggleNotePin(index: number, event: Event): void {
    event.stopPropagation();
    this.pinnedNoteIndex.update((current) => (current === index ? null : index));
  }

  onNoteMouseLeave(index: number): void {
    if (this.pinnedNoteIndex() === index) {
      this.pinnedNoteIndex.set(null);
    }
  }

  onToggle(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.checklistService.toggleNode(this.node().id, target.checked);
  }

  onValueInput(event: Event): void {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement;
    this.checklistService.updateNodeValue(this.node().id, target.value);
  }

  onSelectRom(index: number, event: Event): void {
    event.stopPropagation();
    this.checklistService.selectRomOption(this.node().id, index);
  }

  onDuplicate(event: Event): void {
    event.stopPropagation();
    this.checklistService.duplicateNode(this.node().id);
  }

  onRemoveInstance(event: Event): void {
    event.stopPropagation();
    this.checklistService.removeNodeInstance(this.node().id);
  }
}
