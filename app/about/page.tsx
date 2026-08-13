import type { Metadata } from 'next';
import Link from 'next/link';
import { FiCheckCircle, FiHeadphones, FiPackage, FiTrendingUp } from 'react-icons/fi';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about AS Enterprise, our values, and why customers in Bangladesh choose us for trusted everyday products and dependable support.',
};

const values = [
  {
    icon: FiPackage,
    title: 'Curated Products',
    text: 'We carefully select products that bring practical value to everyday life, from home essentials to smart technology.',
  },
  {
    icon: FiHeadphones,
    title: 'Customer Support',
    text: 'Our team is ready to help with product questions, delivery guidance, and order support whenever you need it.',
  },
  {
    icon: FiTrendingUp,
    title: 'Value First',
    text: 'We focus on reliable quality, honest pricing, and a smooth buying experience that helps customers shop with confidence.',
  },
];

const stats = [
  { label: 'Customer-first service', value: '24/7' },
  { label: 'Delivery support', value: 'Fast' },
  { label: 'Product focus', value: 'Trusted' },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <div className="overflow-hidden rounded-[2rem] border border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 text-white shadow-[0_25px_80px_-35px_rgba(15,23,42,0.45)]">
          <div className="grid gap-10 px-6 py-10 md:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-14 lg:py-16">
            <div>
              <span className="inline-flex items-center rounded-full bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-200">
                About AS Enterprise
              </span>
              <h1 className="mt-6 text-4xl font-bold tracking-tight md:text-5xl">
                Built for better everyday living.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-8 text-slate-200 md:text-lg">
                AS Enterprise is a modern retail brand focused on bringing useful, dependable, and thoughtfully selected products closer to customers. We combine convenience, service, and value so every purchase feels simple and trustworthy.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
                >
                  Shop Now
                </Link>
                <Link
                  href="/contact"
                  className="rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
              <div className="space-y-5">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-white/10 bg-slate-900/40 p-4">
                    <div className="text-2xl font-bold text-amber-300">{stat.value}</div>
                    <div className="mt-1 text-sm text-slate-200">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8 lg:pb-20">
        <div className="mb-8 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Why people choose us</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
            A practical shopping experience that feels personal.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">Our promise</p>
              <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">Easy shopping, dependable service, and thoughtful products.</h3>
            </div>

            <ul className="space-y-4">
              {[
                'Quality products selected with everyday use in mind',
                'Responsive support before and after purchase',
                'Simple delivery and purchase guidance from a local team',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-slate-700">
                  <span className="mt-0.5 text-emerald-600">
                    <FiCheckCircle className="h-5 w-5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}