"use client";

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Paintbrush, ArrowRight, Loader2, LayoutDashboard, LogOut, ImagePlus, Move, RotateCw, CloudUpload } from 'lucide-react';

export default function HomePage() {
	const { isAuthenticated, isLoading, logoutUser } = useAuth();

	return (
		<div className="min-h-screen bg-slate-50 flex flex-col">
			{/* HEADER */}
			<header className="bg-white border-b border-slate-200 sticky top-0 z-40">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
					<div className="flex items-center gap-2.5">
						<div className="h-9 w-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-100">
							<Paintbrush className="h-5 w-5" />
						</div>
						<span className="font-bold text-xl tracking-tight text-slate-900">Whiteboard<span className="text-indigo-600">.</span></span>
					</div>

					<nav className="flex items-center gap-4">
						{isLoading ? (
							<Loader2 className="h-5 w-5 text-slate-400 animate-spin" />
						) : isAuthenticated ? (
							<>
								<Link
									href="/dashboard"
									className="flex items-center gap-1.5 text-sm font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition-all"
								>
									<LayoutDashboard className="h-4 w-4" />
									Go to Dashboard
								</Link>
								<button
									onClick={logoutUser}
									className="text-sm font-medium text-slate-600 hover:text-slate-900 p-2 flex items-center gap-1"
								>
									<LogOut className="h-4 w-4" />
								</button>
							</>
						) : (
							<>
								<Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
									Sign In
								</Link>
								<Link href="/register" className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-xl shadow-sm shadow-indigo-100 transition-all">
									Get Started
								</Link>
							</>
						)}
					</nav>
				</div>
			</header>

			{/* HERO */}
			<main className="flex-1 flex items-center justify-center max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16">
				<div className="text-center max-w-3xl space-y-6">
					<div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full text-xs font-semibold text-indigo-700 mb-2">
						<span>Infinite Canvas · Image Workspace</span>
					</div>

					<h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 leading-[1.15]">
						Arrange and compose{' '}
						<span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
							images your way
						</span>
					</h1>

					<p className="text-base sm:text-xl text-slate-600 font-medium max-w-2xl mx-auto leading-relaxed">
						Upload images onto an infinite canvas, then freely move, resize, and rotate them. Your workspace is saved to the cloud and restored exactly as you left it.
					</p>

					{/* Feature pills */}
					<div className="flex flex-wrap items-center justify-center gap-3 pt-2">
						{[
							{ icon: <ImagePlus className="h-3.5 w-3.5" />, label: "Upload PNG, JPEG, WebP" },
							{ icon: <Move className="h-3.5 w-3.5" />, label: "Drag & resize freely" },
							{ icon: <RotateCw className="h-3.5 w-3.5" />, label: "Rotate with snapping" },
							{ icon: <CloudUpload className="h-3.5 w-3.5" />, label: "Auto-saved to cloud" },
						].map(({ icon, label }) => (
							<span key={label} className="inline-flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-full text-xs font-medium text-slate-600 shadow-sm">
								{icon}{label}
							</span>
						))}
					</div>

					<div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
						{isLoading ? (
							<div className="h-12 flex items-center justify-center">
								<Loader2 className="h-6 w-6 text-indigo-600 animate-spin" />
							</div>
						) : isAuthenticated ? (
							<Link
								href="/dashboard"
								className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-indigo-500 shadow-xl shadow-indigo-100 transition-all group"
							>
								Open My Canvas
								<ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
							</Link>
						) : (
							<>
								<Link
									href="/register"
									className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white hover:bg-indigo-500 shadow-xl shadow-indigo-100 transition-all group"
								>
									Get Started Free
									<ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
								</Link>
								<Link
									href="/login"
									className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-white border border-slate-300 px-6 py-3.5 text-base font-semibold text-slate-700 hover:bg-slate-50 transition-all"
								>
									Sign In
								</Link>
							</>
						)}
					</div>
				</div>
			</main>

			{/* FOOTER */}
			<footer className="bg-white border-t border-slate-200 py-6">
				<div className="max-w-7xl mx-auto px-4 text-center text-xs text-slate-400 font-medium">
					&copy; {new Date().getFullYear()} Whiteboard App. Built with Fastify, Next.js, and Zod.
				</div>
			</footer>
		</div>
	);
}
