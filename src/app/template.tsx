// A template is rebuilt on every page change, so each page fades in as it opens.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
