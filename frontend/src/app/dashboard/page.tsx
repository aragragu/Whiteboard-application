"use client";

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Loader2, LogOut, Paintbrush, ShieldCheck } from 'lucide-react';
import dynamic from 'next/dynamic';

// Dynamically load the modernized Whiteboard component with SSR disabled
const Whiteboard = dynamic(() => import('@/components/Whiteboard'), {
	ssr: false,
	loading: () => (
		<div className="w-full h-full flex items-center justify-center bg-slate-50/50">
			<div className="text-center space-y-3">
				<Loader2 className="h-6 w-6 text-indigo-600 animate-spin mx-auto" />
				<p className="text-xs font-medium text-slate-500">Initializing vector workspace layers...</p>
			</div>
		</div>
	)
});

export default function DashboardPage() {
	const router = useRouter();
	const { user, isAuthenticated, isLoading, logoutUser } = useAuth();

	// Protect application routes via context token validation
	useEffect(() => {
		if (!isLoading && !isAuthenticated) {
			router.push('/login');
		}
	}, [isAuthenticated, isLoading, router]);

	if (isLoading || !isAuthenticated) {
		return (
			<div className="min-h-screen w-full flex items-center justify-center bg-slate-50">
				<div className="text-center space-y-3">
					<Loader2 className="h-6 w-6 text-indigo-600 animate-spin mx-auto" />
					<p className="text-sm font-semibold text-slate-500">Verifying security credentials...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 overflow-hidden select-none">

			{/* MINIMALIST FLAT HEADER */}
			<header className="h-14 bg-white border-b border-slate-200/80 flex items-center justify-between px-6 z-40 relative shadow-sm shadow-slate-100/40">
				<div className="flex items-center gap-3">
					<div className="h-7 w-7 bg-indigo-600 rounded-lg flex items-center justify-center text-white shadow-sm shadow-indigo-200">
						<Paintbrush className="h-4 w-4" />
					</div>
					<span className="font-bold text-sm tracking-tight text-slate-900">
						Workspace <span className="text-indigo-600 font-medium">/</span> Project Canvas
					</span>
					<span className="hidden sm:inline-block text-[11px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-mono border border-slate-200/60">
						{user?.email || "active-session"}
					</span>
				</div>

				<div className="flex items-center gap-3">
					<div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-lg">
						<ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
						Authenticated Session
					</div>

					<div className="w-px h-4 bg-slate-200 mx-1" />

					<button
						onClick={logoutUser}
						className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600 transition-all bg-slate-50 hover:bg-rose-50 px-3 py-1.5 rounded-xl border border-slate-200/60 hover:border-rose-200/60"
						title="Sign Out"
					>
						<LogOut className="h-3.5 w-3.5" />
						<span className="hidden sm:inline">Sign Out</span>
					</button>
				</div>
			</header>

			{/* RENDER BOUNDARY FOR THE WHITEBOARD CANVAS */}
			<div className="flex-1 relative w-full h-full bg-slate-50">
				{/* Embedded infinite canvas engine */}
				<Whiteboard />
			</div>
		</div>
	);
}
