import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { SavedPreset } from '../../models/checklist.model';

@Component({
  selector: 'app-preset-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="preset-bar no-print" aria-label="Prefilled versions">
      <div class="preset-header">
        <div class="preset-title-group">
          <span class="preset-title">Prefilled Versions</span>
          <span class="preset-count">{{ presets().length }} saved</span>
        </div>

        <form class="save-form" (submit)="onSubmit($event)">
          <input
            type="text"
            class="preset-input"
            placeholder="Name this prefilled version..."
            aria-label="Prefilled version name"
            [value]="nameDraft()"
            (input)="onNameInput($event)"
          />
          <button
            type="submit"
            class="save-btn"
            [disabled]="!canSave()"
          >
            {{ isUpdatingExisting() ? 'Update' : 'Save Prefilled' }}
          </button>
        </form>
      </div>

      @if (presets().length === 0) {
        <p class="preset-empty">
          Check items and fill fields below, then enter a name and click <strong>Save Prefilled</strong> to reuse it anytime for this template.
        </p>
      } @else {
        <div class="preset-chips" role="list">
          @for (preset of presets(); track preset.id) {
            <div
              class="preset-chip"
              role="listitem"
              [class.is-active]="preset.id === activePresetId()"
            >
              <button
                type="button"
                class="chip-select"
                (click)="onSelectPreset(preset)"
              >
                @if (preset.id === activePresetId()) {
                  <span class="chip-check" aria-hidden="true">✓</span>
                }
                <span>{{ preset.name }}</span>
              </button>

              @if (confirmDeleteId() === preset.id) {
                <span class="chip-confirm">
                  <button
                    type="button"
                    class="confirm-yes"
                    aria-label="Confirm delete"
                    (click)="onConfirmDelete(preset.id)"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    class="confirm-no"
                    aria-label="Cancel delete"
                    (click)="confirmDeleteId.set(null)"
                  >
                    Cancel
                  </button>
                </span>
              } @else {
                <button
                  type="button"
                  class="chip-delete"
                  [attr.aria-label]="'Delete ' + preset.name"
                  title="Delete prefilled version"
                  (click)="confirmDeleteId.set(preset.id)"
                >
                  ✕
                </button>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .preset-bar {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 12px;
        padding: 0.85rem 1.05rem;
        margin-bottom: 1rem;
      }

      .preset-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.6rem;
      }

      .preset-title-group {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }

      .preset-title {
        font-size: 0.9rem;
        font-weight: 700;
        color: var(--text-primary, #0f172a);
      }

      .preset-count {
        font-size: 0.76rem;
        color: var(--text-muted, #64748b);
        background: var(--surface-muted, #f1f5f9);
        padding: 0.12rem 0.5rem;
        border-radius: 999px;
      }

      .save-form {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        flex: 1 1 240px;
        justify-content: flex-end;
      }

      .preset-input {
        flex: 1 1 160px;
        max-width: 260px;
        padding: 0.36rem 0.65rem;
        font-family: inherit;
        font-size: 0.84rem;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 7px;
      }

      .preset-input:focus {
        outline: none;
        background: #ffffff;
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
      }

      .save-btn {
        padding: 0.38rem 0.78rem;
        font-family: inherit;
        font-size: 0.82rem;
        font-weight: 600;
        color: #ffffff;
        background: var(--accent, #2563eb);
        border: 1px solid transparent;
        border-radius: 7px;
        cursor: pointer;
        white-space: nowrap;
      }

      .save-btn:hover:not(:disabled) {
        background: var(--accent-hover, #1d4ed8);
      }

      .save-btn:disabled {
        opacity: 0.48;
        cursor: not-allowed;
      }

      .preset-empty {
        margin: 0.65rem 0 0;
        font-size: 0.82rem;
        color: var(--text-muted, #64748b);
      }

      .preset-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem;
        margin-top: 0.7rem;
        padding-top: 0.65rem;
        border-top: 1px solid var(--border-subtle, #e2e8f0);
      }

      .preset-chip {
        display: inline-flex;
        align-items: center;
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 999px;
        overflow: hidden;
        transition: border-color 0.15s ease, background-color 0.15s ease;
      }

      .preset-chip.is-active {
        background: var(--accent-soft, #eff6ff);
        border-color: var(--accent, #2563eb);
      }

      .chip-select {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        padding: 0.3rem 0.65rem;
        font-family: inherit;
        font-size: 0.83rem;
        font-weight: 600;
        color: var(--text-primary, #0f172a);
        background: transparent;
        border: none;
        cursor: pointer;
      }

      .chip-check {
        color: var(--accent, #2563eb);
        font-weight: 700;
      }

      .chip-delete {
        padding: 0.3rem 0.55rem 0.3rem 0.2rem;
        font-size: 0.74rem;
        color: var(--text-muted, #64748b);
        background: transparent;
        border: none;
        cursor: pointer;
      }

      .chip-delete:hover {
        color: #dc2626;
      }

      .chip-confirm {
        display: inline-flex;
        align-items: center;
        gap: 0.2rem;
        padding-right: 0.35rem;
      }

      .confirm-yes,
      .confirm-no {
        padding: 0.16rem 0.45rem;
        font-family: inherit;
        font-size: 0.74rem;
        font-weight: 600;
        border: none;
        border-radius: 999px;
        cursor: pointer;
      }

      .confirm-yes {
        background: #dc2626;
        color: #ffffff;
      }

      .confirm-no {
        background: var(--surface-muted, #f1f5f9);
        color: var(--text-primary, #0f172a);
      }
    `,
  ],
})
export class PresetBarComponent {
  readonly presets = input.required<readonly SavedPreset[]>();
  readonly activePresetId = input<string | null>(null);
  readonly hasSelection = input<boolean>(false);

  readonly savePreset = output<string>();
  readonly selectPreset = output<string>();
  readonly deletePreset = output<string>();

  protected readonly nameDraft = signal('');
  protected readonly confirmDeleteId = signal<string | null>(null);

  protected readonly isUpdatingExisting = computed(() => {
    const trimmed = this.nameDraft().trim().toLowerCase();
    if (!trimmed) {
      return false;
    }
    return this.presets().some((p) => p.name.toLowerCase() === trimmed);
  });

  protected readonly canSave = computed(
    () => this.nameDraft().trim().length > 0 && this.hasSelection()
  );

  protected onNameInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.nameDraft.set(target.value);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const name = this.nameDraft().trim();
    if (!name || !this.hasSelection()) {
      return;
    }
    this.savePreset.emit(name);
    this.confirmDeleteId.set(null);
  }

  protected onSelectPreset(preset: SavedPreset): void {
    this.confirmDeleteId.set(null);
    this.nameDraft.set(preset.name);
    this.selectPreset.emit(preset.id);
  }

  protected onConfirmDelete(id: string): void {
    this.confirmDeleteId.set(null);
    if (this.activePresetId() === id) {
      this.nameDraft.set('');
    }
    this.deletePreset.emit(id);
  }
}
