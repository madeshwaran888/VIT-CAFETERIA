// apps/frontend/app/layout.tsx
import "../styles/globals.css";
import Header from "../components/Header";
import { ReactNode } from "react";

export const metadata = {
  title: "Cafeteria — VIT",
  description: "VIT campus online food ordering",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
