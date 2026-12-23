import { getBaseURL } from "@lib/util/env"
import { Metadata } from "next"
import "styles/globals.css"
import { ThemeProvider } from "@modules/common/components/theme-provider"

export const metadata: Metadata = {
  metadataBase: new URL(getBaseURL()),
}

const THEME_INIT_SCRIPT = `(function(){try{var k="sware-theme";var s=localStorage.getItem(k);var p=s==="light"||s==="dark"||s==="system"?s:"system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.dataset.mode=d?"dark":"light";r.style.colorScheme=d?"dark":"light";}catch(e){}})();`

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="ucp" href="/.well-known/ucp" />
      </head>
      <body>
        <ThemeProvider>
          <main className="relative min-h-screen">{props.children}</main>
        </ThemeProvider>
      </body>
    </html>
  )
}
