import { Box } from "lucide-react";
import Button from "./ui/Button";

const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "Pricing", href: "#pricing" },
  { label: "Community", href: "#community" },
  { label: "Enterprise", href: "#enterprise" },
];

const Navbar = () => {
  const isSignedIn = false;
  const username = "John Doe";

  const handleAuthClick = async () => {};

  return (
    <header className="navbar">
      <nav className="inner" aria-label="Main navigation">
        <div className="left">
          <a href="/" className="brand" aria-label="Planora home">
            <span className="logo-mark" aria-hidden="true">
              <Box className="logo" strokeWidth={1.75} />
            </span>
            <span className="name">Planora</span>
          </a>

          <span className="divider" aria-hidden="true" />

          <ul className="links">
            {NAV_LINKS.map(({ label, href }) => (
              <li key={label}>
                <a href={href}>{label}</a>
              </li>
            ))}
          </ul>
        </div>

        <div className="actions">
          {isSignedIn ? (
            <>
              <span className="greeting">
                {username ? `Hi, ${username}` : "Signed in"}
              </span>

              <Button size="sm" onClick={handleAuthClick}>
                Log Out
              </Button>
            </>
          ) : (
            <>
              <Button onClick={handleAuthClick} size="sm" variant="ghost">
                Log In
              </Button>

              <a href="#upload" className="cta">
                Get Started
              </a>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
