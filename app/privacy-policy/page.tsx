import Link from 'next/link';

const policies = [
  {
    title: 'Information We Collect',
    text: 'We may collect personal information such as your name, email address, phone number, shipping details, and order information when you register, place an order, contact us, or interact with our website.',
  },
  {
    title: 'How We Use Your Information',
    text: 'We use your information to process orders, deliver products, improve customer support, communicate updates, prevent fraud, and personalize your shopping experience.',
  },
  {
    title: 'Cookies and Tracking',
    text: 'Our website may use cookies and similar tracking technologies to improve site performance, remember your preferences, and understand how visitors use the platform.',
  },
  {
    title: 'Sharing Your Information',
    text: 'We do not sell your personal data. We may share information with trusted service providers only when necessary to operate the website, process payments, deliver orders, or provide customer support.',
  },
  {
    title: 'Security',
    text: 'We use reasonable security measures to protect personal data from unauthorized access, alteration, disclosure, or destruction.',
  },
  {
    title: 'Your Rights',
    text: 'You may request access to, correction of, or deletion of your personal information by contacting us through the details provided on this website.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Privacy Policy</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-950 md:text-5xl">Your privacy matters to us.</h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-slate-600">
            At AS Enterprise, we respect your privacy and are committed to protecting your personal information. This policy explains how we collect, use, and protect data when you visit our website or make a purchase.
          </p>
        </div>

        <div className="mt-10 space-y-6">
          {policies.map((policy) => (
            <div key={policy.title} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900 md:text-2xl">{policy.title}</h2>
              <p className="mt-3 text-base leading-8 text-slate-600">{policy.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-[1.75rem] border border-slate-200 bg-slate-900 p-6 text-slate-100 shadow-sm md:p-8">
          <h2 className="text-xl font-semibold text-white">Contact us</h2>
          <p className="mt-3 text-base leading-8 text-slate-300">
            If you have any questions about this Privacy Policy or how we handle your information, please contact us through our contact page or reach out to our support team.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/contact" className="rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300">
              Contact Support
            </Link>
            <Link href="/about" className="rounded-full border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700">
              Back to About
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
