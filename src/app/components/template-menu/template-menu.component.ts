import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { TemplateCatalogItem } from '../../data/template-catalog';

interface TemplateGroup {
  category: string;
  items: TemplateCatalogItem[];
}

@Component({
  selector: 'app-template-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeMenu.emit()',
  },
  template: `
    <section class="menu-panel no-print" aria-label="Danh sách mẫu báo cáo">
      <div class="menu-top">
        <div class="category-tabs" role="tablist" aria-label="Nhóm mẫu báo cáo">
          @for (cat of categories(); track cat) {
            <button
              type="button"
              role="tab"
              class="cat-tab"
              [class.active]="selectedCategory() === cat"
              [attr.aria-selected]="selectedCategory() === cat"
              (click)="selectedCategory.set(cat)"
            >
              {{ formatCategoryLabel(cat) }}
              <span class="cat-count">{{ countForCategory(cat) }}</span>
            </button>
          }
        </div>

        <div class="menu-controls">
          <input
            type="search"
            class="search-input"
            placeholder="Tìm mẫu báo cáo..."
            aria-label="Tìm mẫu báo cáo"
            [value]="searchQuery()"
            (input)="onSearch($event)"
          />
          <button
            type="button"
            class="close-btn"
            aria-label="Đóng danh sách mẫu"
            (click)="closeMenu.emit()"
          >
            ✕
          </button>
        </div>
      </div>

      @if (groupedTemplates().length === 0) {
        <p class="no-results">Không tìm thấy mẫu phù hợp với "{{ searchQuery() }}".</p>
      } @else {
        <div class="groups">
          @for (group of groupedTemplates(); track group.category) {
            <div class="group-block">
              <h3 class="group-title">{{ formatCategoryLabel(group.category) }}</h3>
              <div class="template-grid">
                @for (item of group.items; track item.id) {
                  <button
                    type="button"
                    class="template-card"
                    [class.is-active]="item.id === activeId()"
                    [disabled]="loading()"
                    (click)="selectTemplate.emit(item)"
                  >
                    <span class="card-name">
                      {{ item.name }}
                      @if (item.id === activeId()) {
                        <span class="active-mark" aria-label="Đang chọn">✓</span>
                      }
                    </span>
                    <span class="card-file">{{ item.fileName }}</span>
                  </button>
                }
              </div>
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .menu-panel {
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 12px;
        padding: 1rem 1.15rem;
        margin-bottom: 1.25rem;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.07);
      }

      .menu-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-bottom: 0.9rem;
        padding-bottom: 0.75rem;
        border-bottom: 1px solid var(--border-subtle, #e2e8f0);
      }

      .category-tabs {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.4rem;
      }

      .cat-tab {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.35rem 0.7rem;
        font-family: inherit;
        font-size: 0.83rem;
        font-weight: 600;
        color: var(--text-muted, #64748b);
        background: var(--surface-muted, #f1f5f9);
        border: 1px solid transparent;
        border-radius: 999px;
        cursor: pointer;
        transition: background-color 0.15s ease, color 0.15s ease;
      }

      .cat-tab:hover {
        color: var(--text-primary, #0f172a);
      }

      .cat-tab.active {
        background: var(--accent, #2563eb);
        color: #ffffff;
      }

      .cat-count {
        font-size: 0.74rem;
        opacity: 0.8;
      }

      .menu-controls {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        flex: 1 1 200px;
        justify-content: flex-end;
      }

      .search-input {
        width: 100%;
        max-width: 240px;
        padding: 0.38rem 0.7rem;
        font-family: inherit;
        font-size: 0.85rem;
        color: var(--text-primary, #0f172a);
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-input, #cbd5e1);
        border-radius: 8px;
      }

      .search-input:focus {
        outline: none;
        background: #ffffff;
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
      }

      .close-btn {
        padding: 0.3rem 0.55rem;
        font-size: 0.85rem;
        color: var(--text-muted, #64748b);
        background: transparent;
        border: 1px solid transparent;
        border-radius: 6px;
        cursor: pointer;
      }

      .close-btn:hover {
        background: var(--surface-muted, #f1f5f9);
        color: var(--text-primary, #0f172a);
      }

      .groups {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }

      .group-title {
        margin: 0 0 0.45rem;
        font-size: 0.78rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--text-muted, #64748b);
      }

      .template-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(205px, 1fr));
        gap: 0.5rem;
      }

      .template-card {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.18rem;
        padding: 0.6rem 0.8rem;
        text-align: left;
        font-family: inherit;
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 8px;
        cursor: pointer;
        transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
      }

      .template-card:hover:not(:disabled) {
        background: #ffffff;
        border-color: var(--accent-border, #93c5fd);
        box-shadow: 0 2px 6px rgba(37, 99, 235, 0.08);
      }

      .template-card.is-active {
        background: var(--accent-soft, #eff6ff);
        border-color: var(--accent, #2563eb);
      }

      .template-card:disabled {
        opacity: 0.6;
        cursor: wait;
      }

      .card-name {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.4rem;
        width: 100%;
        font-size: 0.88rem;
        font-weight: 600;
        color: var(--text-primary, #0f172a);
      }

      .active-mark {
        color: var(--accent, #2563eb);
        font-weight: 700;
      }

      .card-file {
        font-size: 0.74rem;
        color: var(--text-muted, #64748b);
      }

      .no-results {
        margin: 0.5rem 0;
        text-align: center;
        font-size: 0.88rem;
        color: var(--text-muted, #64748b);
      }
    `,
  ],
})
export class TemplateMenuComponent {
  readonly templates = input.required<readonly TemplateCatalogItem[]>();
  readonly activeId = input<string | null>(null);
  readonly loading = input<boolean>(false);

  readonly selectTemplate = output<TemplateCatalogItem>();
  readonly closeMenu = output<void>();

  protected readonly searchQuery = signal('');
  protected readonly selectedCategory = signal('All');

  protected readonly categories = computed<string[]>(() => {
    const seen = new Set<string>();
    for (const item of this.templates()) {
      seen.add(item.category);
    }
    return ['All', ...Array.from(seen).sort((a, b) => a.localeCompare(b))];
  });

  protected readonly groupedTemplates = computed<TemplateGroup[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const activeCat = this.selectedCategory();
    const map = new Map<string, TemplateCatalogItem[]>();

    for (const item of this.templates()) {
      if (activeCat !== 'All' && item.category !== activeCat) {
        continue;
      }
      if (
        query &&
        !item.name.toLowerCase().includes(query) &&
        !item.category.toLowerCase().includes(query) &&
        !item.fileName.toLowerCase().includes(query)
      ) {
        continue;
      }
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, items]) => ({ category, items }));
  });

  protected formatCategoryLabel(category: string): string {
    switch (category) {
      case 'All':
        return 'Tất cả';
      case 'Cytology':
        return 'Tế bào học';
      case 'Histology':
        return 'Mô bệnh học';
      default:
        return category;
    }
  }

  protected countForCategory(category: string): number {
    if (category === 'All') {
      return this.templates().length;
    }
    return this.templates().filter((t) => t.category === category).length;
  }

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }
}
