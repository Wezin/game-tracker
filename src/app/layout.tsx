import type { Metadata } from "next"; //import next.js page metadata
import "./globals.css"; //import golbal css to apply styles
import NavBar from "./NavBar";

export const metadata: Metadata = { //exports defauly metadata(site info) for the whole app
  title: "GameTracker", //browser tab/page title
  description: "Track your backlog, progress and reviews.",

};

export default function RootLayout({ //App layout function
  children,

}:{
  children: React.ReactNode;
}) { //TypeScript for website

  return (
    <html lang="en">
      <body>
        <NavBar />
        <main>{children}</main>
      </body>
    </html>
  );
}
