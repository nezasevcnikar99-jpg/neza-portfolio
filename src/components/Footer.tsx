import { getSettings } from "@/lib/settings";

/**
 * The page's foot. On a desktop, under the quiet bar, it is set like that bar:
 * one line, the name on the left, the address in the middle, the year on the
 * right, with the same room around it and no rule over it.
 */
export default async function Footer() {
  const settings = await getSettings();
  return (
    <footer className="site-foot">
      <div className="site-foot-name">{settings.name}</div>
      <div className="site-foot-mail">{settings.email}</div>
      <div className="site-foot-year">© {new Date().getFullYear()}</div>
    </footer>
  );
}
