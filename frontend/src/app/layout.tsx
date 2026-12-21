import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

export const metadata: Metadata = {
  title: "FlashGuard AI | Command Center",
  description: "Predict the Risk. Understand the Impact. Decide What Happens Next.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`dark bg-zinc-950 text-zinc-50 overflow-hidden`}>
        <div role="note" style={{position:"fixed",bottom:4,left:"50%",transform:"translateX(-50%)",zIndex:9999,background:"#392208",color:"#ffdf95",fontSize:12,padding:"5px 12px",borderRadius:8,pointerEvents:"none",width:"max-content",maxWidth:"95vw"}}>Simulation only · Never use for alerts, navigation or emergency decisions</div>
        <div className="flex h-screen w-full">
          <Sidebar />
          <div className="flex flex-col flex-1 min-w-0">
            <Topbar />
            <main className="flex-1 overflow-auto bg-zinc-900/50">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
