import Image from 'next/image';
import Link from 'next/link';

const footerLinks = {
    Company: [
        { label: 'About Us', href: '/about' },
        { label: 'Shop', href: '/products' },
        { label: 'Contact', href: '/contact' },
    ],
    Support: [
        { label: 'My Account', href: '/my-account' },
        { label: 'Cart', href: '/cart' },
        { label: 'Checkout', href: '/checkout' },
    ],
};

export default function Footer() {
    return (
        <footer className="mt-auto bg-slate-950 text-slate-200">
            <div className="container px-4 py-12 md:px-6 lg:px-8">
                <div className="grid gap-10 border-b border-slate-800 pb-10 md:grid-cols-2 lg:grid-cols-4">
                    <div className="lg:col-span-1">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-950">
                                <Image src="/logo.webp" alt="AS Enterprise Logo" width={30} height={30} />
                            </div>
                            <div>
                                <p className="text-lg font-semibold tracking-wide text-white">AS Enterprise</p>
                                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Smart Living</p>
                            </div>
                        </div>

                        <p className="max-w-sm text-sm leading-6 text-slate-300">
                            Powering modern homes with reliable electronics, everyday essentials, and curated solutions built for comfort, performance, and value.
                        </p>

                        <div className="mt-6 flex items-center gap-3 text-sm text-slate-300">
                            <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1">Fast Delivery</span>
                            <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1">Secure Shopping</span>
                        </div>
                    </div>

                    {Object.entries(footerLinks).map(([title, links]) => (
                        <div key={title}>
                            <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-white">{title}</h3>
                            <ul className="space-y-3 text-sm text-slate-300">
                                {links.map((link) => (
                                    <li key={link.label}>
                                        <Link href={link.href} className="transition hover:text-white">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}

                    <div>
                        <h3 className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-white">Contact</h3>
                        <ul className="space-y-3 text-sm text-slate-300">
                            <li>Ashulia, Dhaka, Bangladesh</li>
                            <li>01922503689</li>
                            <li>01909261518</li>
                            <li>yousuf01865452954@gmail.com</li>
                            <li>Fir - Sat: 24 Hours - 30 Days</li>
                        </ul>
                    </div>
                </div>

                <div className="flex flex-col gap-4 py-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between">
                    <p>&copy; {new Date().getFullYear()} AS Enterprise. All rights reserved.</p>
                    <div className="flex items-center gap-5">
                        <Link href="/privacy-policy" className="transition hover:text-white">Privacy Policy</Link>
                        <Link href="/terms-of-service" className="transition hover:text-white">Terms of Service</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}