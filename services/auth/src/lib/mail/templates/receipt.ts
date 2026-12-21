interface ReceiptItem {
  description: string;
  quantity:    number;
  unitPrice:   number;
  total:       number;
}

interface ReceiptEmailProps {
  firstName:     string;
  receiptNumber: string;
  orderNumber:   string;
  tenantName:    string;
  tenantLogo?:   string | null;
  items:         ReceiptItem[];
  subtotal:      number;
  tax:           number;
  total:         number;
  currency:      string;
  paidAt:        string;
  orderUrl:      string;
  appName:       string;
}

function fmt(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function receiptEmail(p: ReceiptEmailProps): string {
  const itemRows = p.items.map((item) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333;">
        <span style="font-weight:600;">${item.description}</span>
        ${item.quantity > 1 ? `<span style="color:#888;font-size:12px;"> ×${item.quantity}</span>` : ''}
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333;text-align:right;white-space:nowrap;">
        ${fmt(item.total, p.currency)}
      </td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt ${p.receiptNumber}</title>
</head>
<body style="margin:0;padding:0;background:#f6f9fc;font-family:Arial,sans-serif;">
  <div style="max-width:560px;margin:32px auto;padding:0 16px 40px;">

    <!-- Logo / brand -->
    <div style="text-align:center;margin-bottom:24px;">
      ${p.tenantLogo
        ? `<img src="${p.tenantLogo}" alt="${p.tenantName}" style="height:48px;width:auto;border-radius:10px;" />`
        : `<div style="display:inline-block;background:#1a1a1a;color:#fff;font-size:18px;font-weight:900;padding:12px 20px;border-radius:12px;letter-spacing:-0.5px;">${p.tenantName}</div>`
      }
    </div>

    <!-- Card -->
    <div style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">

      <!-- Green header -->
      <div style="background:#16a34a;padding:28px 32px;text-align:center;">
        <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.75);">Payment confirmed</p>
        <p style="margin:8px 0 0;font-size:28px;font-weight:900;color:#fff;letter-spacing:-0.5px;">${fmt(p.total, p.currency)}</p>
        <p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.8);">${p.paidAt}</p>
      </div>

      <!-- Receipt meta -->
      <div style="padding:20px 32px;border-bottom:1px solid #f0f0f0;display:flex;gap:24px;">
        <div>
          <p style="margin:0;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#aaa;">Receipt</p>
          <p style="margin:4px 0 0;font-size:14px;font-weight:700;color:#111;">${p.receiptNumber}</p>
        </div>
        <div>
          <p style="margin:0;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#aaa;">Order</p>
          <p style="margin:4px 0 0;font-size:14px;font-weight:700;color:#111;">${p.orderNumber}</p>
        </div>
        <div>
          <p style="margin:0;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#aaa;">From</p>
          <p style="margin:4px 0 0;font-size:14px;font-weight:700;color:#111;">${p.tenantName}</p>
        </div>
      </div>

      <!-- Greeting -->
      <div style="padding:20px 32px 4px;">
        <p style="margin:0;font-size:15px;color:#333;">Hi <strong>${p.firstName}</strong>, your payment was received successfully. Here's your receipt.</p>
      </div>

      <!-- Items -->
      <div style="padding:4px 32px 0;">
        <table style="width:100%;border-collapse:collapse;">
          <tbody>${itemRows}</tbody>
        </table>
      </div>

      <!-- Totals -->
      <div style="padding:12px 32px 24px;">
        ${p.tax > 0 ? `
        <div style="display:flex;justify-content:space-between;font-size:13px;color:#888;margin-bottom:6px;">
          <span>Subtotal</span><span>${fmt(p.subtotal, p.currency)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:13px;color:#888;margin-bottom:10px;">
          <span>Tax (VAT)</span><span>${fmt(p.tax, p.currency)}</span>
        </div>` : ''}
        <div style="display:flex;justify-content:space-between;border-top:2px solid #111;padding-top:12px;">
          <span style="font-size:15px;font-weight:700;color:#111;">Total paid</span>
          <span style="font-size:16px;font-weight:900;color:#111;">${fmt(p.total, p.currency)}</span>
        </div>
      </div>

      <!-- CTA -->
      <div style="padding:0 32px 32px;text-align:center;">
        <a href="${p.orderUrl}"
          style="display:inline-block;background:#111;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:13px 28px;border-radius:10px;">
          View order details →
        </a>
      </div>

    </div>

    <!-- Footer -->
    <p style="text-align:center;font-size:12px;color:#aaa;margin-top:24px;">
      You're receiving this because you placed an order on ${p.appName}.<br/>
      Keep this email as your proof of payment.
    </p>

  </div>
</body>
</html>
  `.trim();
}
