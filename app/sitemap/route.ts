export async function GET() {
  const baseUrl = 'https://asenterprise.store';
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${baseUrl}/</loc></url>
  <url><loc>${baseUrl}/products</loc></url>
  <url><loc>${baseUrl}/about</loc></url>
  <url><loc>${baseUrl}/contact</loc></url>
  <url><loc>${baseUrl}/privacy-policy</loc></url>
  <url><loc>${baseUrl}/terms-of-service</loc></url>
  <url><loc>${baseUrl}/cart</loc></url>
  <url><loc>${baseUrl}/checkout</loc></url>
</urlset>`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}
