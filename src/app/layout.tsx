import type { Metadata, Viewport } from "next";
import "../label-studio/styles.css";
import "./globals.css";
export const metadata: Metadata = { title:"For Coffee | Store Studio", description:"For Coffee Trendyol satıcı paneli: mağaza operasyonları, siparişler ve stok yönetimi.", applicationName:"For Coffee Store Studio" };
export const viewport: Viewport = { themeColor: "#202735", viewportFit: "cover" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="tr" className="studio-page"><body>{children}</body></html>; }
