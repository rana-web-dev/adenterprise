import type { Metadata } from 'next';
import { FaWhatsapp } from 'react-icons/fa';
import { FiMapPin, FiInfo, FiClock } from 'react-icons/fi';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact AS Enterprise for product questions, delivery support, and quick WhatsApp help for shopping in Bangladesh.',
};

export default function ContactPage() {
  return (
    <div className="bg-slate-50 min-h-screen text-slate-950">
      <section className="mx-auto max-w-6xl sm:py-20">
        <div className="sm:rounded-[2rem] border border-slate-200 bg-gradient-to-br from-emerald-50 via-slate-50 to-sky-50 px-2 py-10 sm:p-10 shadow-[0_25px_80px_-35px_rgba(15,23,42,0.18)]">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] items-start">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold uppercase tracking-[0.35em] text-emerald-800">
                Contact AS Enterprise
              </span>
              <h1 className="text-4xl font-bold tracking-tight text-slate-950">WhatsApp Support & Delivery Help</h1>
              <p className="max-w-xl text-lg leading-8 text-slate-600">
                For fast support, ask about product availability, inside-Dhaka delivery, or order pickup. Use WhatsApp to reach our team directly and get a quick local response.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-emerald-700">
                    <span className="rounded-2xl bg-emerald-100 p-3 text-emerald-800">
                      <FaWhatsapp className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">WhatsApp</p>
                      <p className="mt-2 text-xl font-semibold">01909261518</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3 text-slate-700">
                    <span className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                      <FiMapPin className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Location</p>
                      <p className="mt-2 text-xl font-semibold">Ashulia, Dhaka, Bangladesh</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="sm:rounded-[1.75rem] sm:border sm:border-slate-200 sm:bg-white px-2 sm:p-8 sm:shadow-sm">
              <div className="space-y-6">
                <div className="rounded-3xl bg-emerald-50 p-5">
                  <div className="flex items-center gap-3 text-emerald-700">
                    <span className="rounded-2xl bg-white p-3 shadow-sm">
                      <FiInfo className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm uppercase tracking-[0.3em] text-emerald-700">How to connect</p>
                      <p className="mt-2 text-lg font-semibold text-slate-950">WhatsApp is the fastest way to reach us.</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 p-6">
                  <div className="flex items-center gap-3 text-slate-700">
                    <FiClock className="h-5 w-5" />
                    <div>
                      <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Office hours</p>
                      <p className="mt-2 font-semibold text-slate-900">Open Fri - Thu, 24/7</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-slate-200 p-6">
                  <p className="text-sm uppercase tracking-[0.3em] text-slate-500">What we help with</p>
                  <ul className="mt-4 space-y-3 text-slate-600">
                    <li className="flex gap-3">
                      <span className="mt-1 block h-2 w-2 rounded-full bg-emerald-600" />
                      <span>Inside-Dhaka delivery guidance</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="mt-1 block h-2 w-2 rounded-full bg-emerald-600" />
                      <span>Product availability and pricing</span>
                    </li>
                    <li className="flex gap-3">
                      <span className="mt-1 block h-2 w-2 rounded-full bg-emerald-600" />
                      <span>Order tracking and support</span>
                    </li>
                  </ul>
                </div>

                <a
                  href="https://wa.me/8801909261518"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-3 rounded-3xl bg-emerald-600 px-6 py-4 text-base font-semibold text-white transition hover:bg-emerald-700"
                >
                  <FaWhatsapp className="h-5 w-5" />
                  Open WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
