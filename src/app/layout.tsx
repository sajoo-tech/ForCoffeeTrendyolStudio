import type { Metadata } from "next";
import "../label-studio/styles.css";
import "./globals.css";
export const metadata: Metadata = { title:"For Coffee | Store Studio", description:"For Coffee Trendyol mağaza yönetim merkezi", applicationName:"For Coffee Store Studio" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="tr"><body>{children}</body></html>; }
