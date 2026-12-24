import { ChangeDetectionStrategy, Component, output } from '@angular/core';

export interface Contributor {
  name: string;
  affiliation: string;
  role?: string;
}

/**
 * Danh sách cộng sự đóng góp xây dựng & biên dịch mẫu báo cáo PathReports.
 * Bạn có thể thêm cộng sự mới trực tiếp vào mảng bên dưới.
 */
export const CONTRIBUTORS: readonly Contributor[] = [
  {
    name: 'Bs. Lê Vĩ',
    affiliation: 'Bệnh viện Hùng Vương Gia Lai',
  },
  {
    name: 'ThS. BS. Nguyễn Trần Bảo Song',
    affiliation: 'Trường ĐH Y Dược - ĐH Huế',
  },
  {
    name: 'TS. BS. Nguyễn Duy Thịnh',
    affiliation: 'Trường ĐH Tây Nguyên',
  },
  {
    name: 'PGS. TS. BS. Đặng Công Thuận',
    affiliation: 'Trường ĐH Y Dược - ĐH Huế',
  },
];

@Component({
  selector: 'app-contributors',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'close.emit()',
  },
  template: `
    <div
      class="modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contributors-title"
      (click)="onBackdropClick($event)"
    >
      <div class="contributors-card">
        <div class="card-header">
          <h2 id="contributors-title">Cộng sự dự án PathReports</h2>
          <button
            type="button"
            class="close-btn"
            aria-label="Đóng"
            (click)="close.emit()"
          >
            ✕
          </button>
        </div>

        <p class="card-desc">
          Trân trọng cảm ơn các thầy cô và đồng nghiệp đã đóng góp chuyên môn, biên dịch và cập nhật các mẫu báo cáo Giải phẫu bệnh.
        </p>

        <ul class="contributor-list">
          @for (person of contributors; track person.name) {
            <li class="contributor-item">
              <div class="contributor-main">
                <strong class="contributor-name">{{ person.name }}</strong>
                <span class="contributor-affil">{{ person.affiliation }}</span>
              </div>
              @if (person.role) {
                <span class="contributor-role">{{ person.role }}</span>
              }
            </li>
          }
        </ul>

        <p class="join-note">
          Muốn tham gia đóng góp mẫu báo cáo hoặc biên dịch? Liên hệ:
          <a href="mailto:levi96.res@gmail.com">levi96.res&#64;gmail.com</a>
        </p>

        <div class="card-footer">
          <button type="button" class="done-btn" (click)="close.emit()">Đóng</button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        background: rgba(15, 23, 42, 0.55);
        backdrop-filter: blur(2px);
      }

      .contributors-card {
        width: 100%;
        max-width: 480px;
        max-height: 90vh;
        overflow-y: auto;
        background: var(--surface-card, #ffffff);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 14px;
        padding: 1.15rem 1.25rem;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
      }

      .card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 0.6rem;
      }

      .card-header h2 {
        margin: 0;
        font-size: 1.05rem;
        font-weight: 700;
        color: var(--text-primary, #0f172a);
      }

      .close-btn {
        padding: 0.25rem 0.5rem;
        font-size: 0.9rem;
        color: var(--text-muted, #64748b);
        background: transparent;
        border: none;
        border-radius: 6px;
        cursor: pointer;
      }

      .close-btn:hover {
        background: var(--surface-muted, #f1f5f9);
        color: var(--text-primary, #0f172a);
      }

      .card-desc {
        margin: 0 0 0.9rem;
        font-size: 0.86rem;
        line-height: 1.5;
        color: var(--text-muted, #64748b);
      }

      .contributor-list {
        list-style: none;
        margin: 0 0 0.9rem;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }

      .contributor-item {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
        padding: 0.65rem 0.85rem;
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 9px;
      }

      .contributor-main {
        display: flex;
        flex-direction: column;
        gap: 0.12rem;
      }

      .contributor-name {
        font-size: 0.92rem;
        color: var(--text-primary, #0f172a);
      }

      .contributor-affil {
        font-size: 0.83rem;
        color: var(--text-muted, #64748b);
      }

      .contributor-role {
        align-self: flex-start;
        margin-top: 0.15rem;
        font-size: 0.74rem;
        font-weight: 600;
        color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
        padding: 0.1rem 0.48rem;
        border-radius: 999px;
      }

      .join-note {
        margin: 0 0 0.9rem;
        font-size: 0.8rem;
        text-align: center;
        color: var(--text-muted, #64748b);
      }

      .join-note a {
        color: var(--accent, #2563eb);
        text-decoration: none;
      }

      .join-note a:hover {
        text-decoration: underline;
      }

      .card-footer {
        display: flex;
        justify-content: flex-end;
      }

      .done-btn {
        padding: 0.4rem 0.85rem;
        font-family: inherit;
        font-size: 0.82rem;
        font-weight: 600;
        border-radius: 7px;
        border: 1px solid transparent;
        background: var(--accent, #2563eb);
        color: #ffffff;
        cursor: pointer;
      }

      .done-btn:hover {
        background: var(--accent-hover, #1d4ed8);
      }
    `,
  ],
})
export class ContributorsComponent {
  readonly close = output<void>();
  protected readonly contributors = CONTRIBUTORS;

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }
}
