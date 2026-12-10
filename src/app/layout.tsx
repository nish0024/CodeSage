import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeSage — AI Code Review & Documentation Assistant",
  description:
    "Browse public GitHub repositories, inspect syntax-highlighted source files, run AI code reviews, and generate Markdown documentation.",
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem("codesage-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-canvas text-foreground font-sans">
        {children}
      </body>
    </html>
  );
}
