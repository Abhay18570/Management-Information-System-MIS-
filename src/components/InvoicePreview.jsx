export default function InvoicePreview() {
  return (
    <figure className="product-preview" aria-label="Illustrative invoice and payment overview">
      <div className="preview-toolbar"><span className="preview-app-icon" aria-hidden="true">▦</span><span>Invoice overview</span><span className="preview-sample">Sample workspace</span></div>
      <div className="preview-document">
        <div className="preview-heading"><div><span className="preview-label">INVOICE</span><h2>#CB-2026-0148</h2></div><span className="preview-paid">✓ Paid</span></div>
        <div className="preview-client"><span className="preview-company-icon" aria-hidden="true">CB</span><div><strong>Code-B Business Solutions</strong><span>Client billing · September 2026</span></div></div>
        <dl className="preview-amounts">
          <div><dt>Estimate Approved</dt><dd>₹1,84,000</dd></div>
          <div><dt>GST <span>@ 18%</span></dt><dd>₹33,120</dd></div>
          <div><dt>Payment Received</dt><dd>₹2,17,120</dd></div>
          <div className="preview-total"><dt>Total Settled</dt><dd>₹2,17,120</dd></div>
        </dl>
        <div className="preview-progress"><span>Payment complete</span><strong>100%</strong><div aria-hidden="true" /></div>
      </div>
      <figcaption className="preview-workflow"><span>✓ Estimate approved</span><span aria-hidden="true">→</span><span>✓ Invoice settled</span></figcaption>
    </figure>
  )
}
