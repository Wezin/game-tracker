import type { Metadata } from "next"; //import next.js page metadata
import "./globals.css"; //import golbal css to apply styles
import NavBar from "./NavBar";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export const metadata: Metadata = { //exports defauly metadata(site info) for the whole app
  title: "GameTracker", //browser tab/page title
  description: "Track your backlog, progress and reviews.",

};

//Applies a saved manual theme choice (see ThemeSwitcher) to <html> before
//first paint - without this, the page would render in the system-preference
//theme for a frame and then visibly snap to the saved one once React hydrates.
const THEME_INIT_SCRIPT = `
(function () {
  try {
    var theme = localStorage.getItem("theme");
    if (theme) document.documentElement.setAttribute("data-theme", theme);
  } catch (e) {}
})();
`;

export default function RootLayout({ //App layout function
  children,

}:{
  children: React.ReactNode;
}) { //TypeScript for website

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <NavBar />
        <main>{children}</main>
        <ThemeSwitcher />
      </body>
    </html>
  );
}
