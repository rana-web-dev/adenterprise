import Link from 'next/link';

const terms = [
  {
    title: '1. Acceptance of Terms',
    text: 'By using the AS Enterprise website and purchasing products from us, you agree to these Terms of Service and all applicable laws and regulations.',
  },
  {
    title: '2. Product Information',
    text: 'We aim to provide accurate product details, pricing, and availability information. However, product images, specifications, and stock levels may change without prior notice.',
  },
  {
    title: '3. Orders and Payment',
    text: 'All orders are subject to acceptance and confirmation. We reserve the right to refuse or cancel any order if the product is unavailable, the details are incorrect, or the transaction appears fraudulent.',
  },
  {
    title: '4. Delivery and Shipping',
    text: 'Delivery timelines depend on product availability, location, and shipping conditions. AS Enterprise will make reasonable efforts to deliver orders on time, but we do not guarantee exact delivery dates.',
  },
  {
    title: '5. Returns and Cancellations',
    text: 'Return or cancellation policies may vary by product and situation. Please contact our support team for assistance regarding damaged items, incorrect products, or order issues.',
  },
  {
    title: '6. User Responsibility',
    text: 'You agree to use the website for lawful purposes only and not to misuse, abuse, or interfere with the operation or security of the platform.',
  },
  {
    title: '7. Intellectual Property',
    text: 'All content, branding, product images, and materials on this website are owned by AS Enterprise or used with proper permission and may not be reproduced without approval.',
  },
  {
    title: '8. Limitation of Liability',
    text: 'AS Enterprise is not liable for indirect, incidental, or consequential damages arising from the use of our website, products, or services, except where liability is required by applicable law.',
  },
];

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Terms of Service</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 md:text-5xl">Our terms for a smoother shopping experience.</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
            These Terms of Service govern your use of the AS Enterprise website and your purchase of products from us. By shopping with us, you agree to be bound by these terms.
          </p>
        </div>

        <div className="mt-10 space-y-6">
          {terms.map((term) => (
            <div key={term.title} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900 md:text-2xl">{term.title}</h2>
              <p className="mt-3 text-base leading-8 text-slate-600">{term.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-[1.75rem] border border-slate-200 bg-slate-900 p-6 text-slate-100 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold text-white">Final note</h2>
          <p className="mt-3 text-base leading-8 text-slate-300">
            We may update these terms from time to time. Continued use of the website after any update means you accept the revised terms.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/privacy-policy" className="rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">
              Privacy Policy
            </Link>
            <Link href="/contact" className="rounded-full border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
