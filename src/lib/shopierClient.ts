export async function startShopierCheckout(courierId: string, email?: string) {
  const res = await fetch('/api/shopier/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courierId, email }),
  });

  const data = await res.json();
  if (!res.ok || !data.actionUrl || !data.fields) {
    // في حال عدم ضبط مفاتيح API بعد، نفتح رابط المنتج المباشر كخيار احتياطي
    window.open(
      process.env.NEXT_PUBLIC_SHOPIER_PRODUCT_URL || 'https://www.shopier.com/sanad2026/53504496',
      '_blank',
      'noopener,noreferrer'
    );
    return;
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = data.actionUrl;

  Object.entries(data.fields as Record<string, string>).forEach(([key, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = key;
    input.value = value;
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}