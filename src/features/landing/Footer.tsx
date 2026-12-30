import { Fuel, ArrowUp } from "lucide-react";

export function Footer() {
  return (
    <footer id="footer">
      <div className="night-scene">
        <div className="night-copy">
          <a href="#home" className="night-brand">
            <Fuel className="icon" aria-hidden="true" />
            BunkOS
          </a>
          <p>Manage fuel, sales and shifts across your stations.</p>
        </div>
        <div className="night-links">
          <h3>Explore</h3>
          <a href="#problems">Problems we solve</a>
          <a href="#why">Why BunkOS</a>
          <a href="#features">Services</a>
        </div>
        <div className="night-links">
          <h3>Get started</h3>
          <a href="#solutions">User roles</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="night-art" aria-hidden="true"></div>
      </div>
      <div className="night-bottom">
        <span>© BunkOS. All rights reserved.</span>
        <a href="#home">
          Back to top <ArrowUp className="icon" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
