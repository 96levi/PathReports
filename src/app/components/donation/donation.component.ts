import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';

@Component({
  selector: 'app-donation',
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
      aria-labelledby="donation-title"
      (click)="onBackdropClick($event)"
    >
      <div class="donation-card">
        <div class="card-header">
          <h2 id="donation-title">Ủng hộ dự án PathReports</h2>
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
          PathReports là dự án phi lợi nhuận hỗ trợ bác sĩ Giải phẫu bệnh trả kết quả theo quy chuẩn. Mọi đóng góp giúp duy trì máy chủ và cập nhật thêm mẫu báo cáo mới.
        </p>

        <div class="qr-frame">
          <img
            src="bank.jpg"
            alt="Mã VietQR ủng hộ dự án PathReports - Ngân hàng ACB, chủ tài khoản LE VI, số tài khoản 4123427"
            class="qr-image"
          />
        </div>

        <div class="bank-summary">
          <div class="bank-info">
            <span class="bank-label">ACB · LE VI</span>
            <strong class="bank-account">4123427</strong>
          </div>
          <button type="button" class="copy-btn" (click)="copyAccountNumber()">
            {{ copied() ? 'Đã sao chép!' : 'Sao chép STK' }}
          </button>
        </div>

        <p class="thanks-note">
          Xin chân thành cảm ơn sự đồng hành của bạn! Liên hệ:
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

      .donation-card {
        width: 100%;
        max-width: 420px;
        max-height: 92vh;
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
        margin: 0 0 0.85rem;
        font-size: 0.86rem;
        line-height: 1.5;
        color: var(--text-muted, #64748b);
      }

      .qr-frame {
        display: flex;
        justify-content: center;
        padding: 0.5rem;
        background: #ffffff;
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 10px;
        margin-bottom: 0.85rem;
      }

      .qr-image {
        display: block;
        width: 100%;
        max-width: 280px;
        height: auto;
        border-radius: 6px;
      }

      .bank-summary {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.6rem 0.8rem;
        background: var(--surface-input, #f8fafc);
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 8px;
        margin-bottom: 0.75rem;
      }

      .bank-info {
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
      }

      .bank-label {
        font-size: 0.76rem;
        color: var(--text-muted, #64748b);
      }

      .bank-account {
        font-size: 0.96rem;
        color: var(--text-primary, #0f172a);
        letter-spacing: 0.03em;
      }

      .copy-btn,
      .done-btn {
        padding: 0.4rem 0.8rem;
        font-family: inherit;
        font-size: 0.82rem;
        font-weight: 600;
        border-radius: 7px;
        cursor: pointer;
      }

      .copy-btn {
        color: var(--accent, #2563eb);
        background: var(--accent-soft, #eff6ff);
        border: 1px solid var(--accent-border, #93c5fd);
      }

      .copy-btn:hover {
        background: var(--accent, #2563eb);
        color: #ffffff;
      }

      .thanks-note {
        margin: 0 0 0.9rem;
        font-size: 0.8rem;
        text-align: center;
        color: var(--text-muted, #64748b);
      }

      .thanks-note a {
        color: var(--accent, #2563eb);
        text-decoration: none;
      }

      .thanks-note a:hover {
        text-decoration: underline;
      }

      .card-footer {
        display: flex;
        justify-content: flex-end;
      }

      .done-btn {
        background: var(--accent, #2563eb);
        color: #ffffff;
        border: 1px solid transparent;
      }

      .done-btn:hover {
        background: var(--accent-hover, #1d4ed8);
      }
    `,
  ],
})
export class DonationComponent {
  readonly close = output<void>();
  protected readonly copied = signal(false);

  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close.emit();
    }
  }

  protected async copyAccountNumber(): Promise<void> {
    try {
      await navigator.clipboard.writeText('4123427');
      this.copied.set(true);
      if (this.copyTimer !== null) {
        clearTimeout(this.copyTimer);
      }
      this.copyTimer = setTimeout(() => {
        this.copied.set(false);
        this.copyTimer = null;
      }, 2000);
    } catch {
      // Ignore if clipboard API is restricted
    }
  }
}
