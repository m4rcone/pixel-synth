import { SiteHeader } from "@/components/site-header";

export default function AlgorithmsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <SiteHeader current="algorithms" />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative focus:outline-hidden"
      >
        {children}
      </main>
    </>
  );
}
