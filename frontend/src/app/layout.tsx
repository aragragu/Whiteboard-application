import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner"; // 🌟 Import Sonner Toaster
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
	title: "Interactive Canvas Workspace",
	description: "Built with Next.js and Fastify",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" className="h-full bg-slate-50 text-slate-900">
			<body className={`${inter.className} h-full antialiased`}>
				<AuthProvider>
					<main className="h-full flex flex-col">
						{children}
					</main>
				</AuthProvider>
				{/* 🌟 Sonner Toaster component placed safely at the root level */}
				<Toaster position="bottom-right" richColors closeButton />
			</body>
		</html>
	);
}
