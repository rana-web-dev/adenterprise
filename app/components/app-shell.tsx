'use client';

import { usePathname } from 'next/navigation';
import Footer from './footer';
import Header from './header';
import TopProgress from './top-progress';

interface AppShellProps {
    children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
    const pathname = usePathname();
    const isProductDetail = /^\/products\/[^\/]+$/.test(pathname || '');
    const shouldHideShell = isProductDetail || pathname.startsWith('/dashboard') || pathname === '/admin' || pathname.startsWith('/admin/');

    return (
        <>
            {/* Top global progress bar for App Router navigations */}
            <TopProgress />
            {!shouldHideShell ? <Header /> : null}
            {children}
            {!shouldHideShell ? <Footer /> : null}
        </>
    );
}
