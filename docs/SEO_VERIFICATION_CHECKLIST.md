# SEO & Business Verification Checklist

Before enabling live `Hotel` / `LocalBusiness` JSON-LD structured data in `client/index.html`, confirm every item below directly with the property owner:

- [ ] Official registered business name (`Siree Grand Hotel` or amended)
- [ ] Complete verified street address in Mangalam, Tirupati, Andhra Pradesh, 517501
- [ ] Owner-supplied Google Maps link and exact latitude / longitude coordinates
- [ ] Verified reception phone number and official email address
- [ ] Verified room categories, nightly tariffs, occupancy rules, and check-in/out times
- [ ] Owner-approved exterior, bedroom, reception, and facility photography
- [ ] Approved production domain to replace `sireegrandhotel.example` in `robots.txt` and `sitemap.xml`

## Ready-to-Enable JSON-LD Template (Add ONLY After Verification)

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Hotel",
  "name": "Siree Grand Hotel",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "REPLACE_WITH_VERIFIED_STREET_ADDRESS",
    "addressLocality": "Mangalam, Tirupati",
    "addressRegion": "Andhra Pradesh",
    "postalCode": "517501",
    "addressCountry": "IN"
  },
  "telephone": "REPLACE_WITH_VERIFIED_PHONE",
  "url": "https://REPLACE_WITH_VERIFIED_DOMAIN",
  "image": "https://REPLACE_WITH_VERIFIED_DOMAIN/images/hero-twilight.jpg"
}
</script>
```
