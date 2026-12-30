import { ArrowRight, ArrowUp, ChartNoAxesColumnIncreasing, Fuel, Users } from "lucide-react";

export function Footer() {
  return (
    <footer id="footer">
      <div className="station-invite">
        <div className="invite-copy">
          <h2>Ready to run a smarter fuel station?</h2>
          <p>Manage every shift, sale and station in one place.</p>
          <a href="#pricing">View plans <ArrowRight aria-hidden="true" /></a>
        </div>
        <div className="invite-photo" role="img" aria-label="Example BunkOS figures at a fuel station">
          <div className="invite-stat">
            <span><Fuel /> Today’s sales</span>
            <strong>₹8,76,420</strong>
            <small>↗ 4.8% vs yesterday</small>
          </div>
          <div className="invite-stat">
            <span><ChartNoAxesColumnIncreasing /> Stations</span>
            <strong>12</strong>
            <small>+1 this month</small>
          </div>
          <div className="invite-stat">
            <span><Users /> Active shifts</span>
            <strong>3</strong>
            <small>✓ On schedule</small>
          </div>
          <span className="invite-note">Example figures</span>
        </div>
      </div>
      <div className="night-scene">
        <svg className="hose-art" viewBox="0 0 1600 240" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
          <path d="M-10 233C130 123 395 290 502 175L551 115M885 235C1190 106 1360 294 1510 168Q1555 132 1610 128" />
          <g transform="translate(550 115) rotate(-52)" strokeLinejoin="round">
            <path d="M-12-9H48Q56-24 75-18L119-2Q130 2 137 20L148 47L134 60L102 43L80 44L60 26H-12ZM148 47Q172 62 199 111L184 119Q161 78 134 60ZM-3 26V49Q-3 61 10 61H73L80 44M9 26V48H61L48 26" />
          </g>
        </svg>
        <div className="night-copy">
          <a href="#home" className="night-brand"><Fuel aria-hidden="true" />BunkOS</a>
          <p>Fuel station management software for teams across India.</p>
        </div>
        <div className="night-links">
          <h3>Product</h3>
          <a href="#features">Services</a>
          <a href="#solutions">User roles</a>
          <a href="#pricing">Pricing</a>
        </div>
        <div className="night-links">
          <h3>Explore</h3>
          <a href="#why">Why BunkOS</a>
          <a href="#problems">Problems we solve</a>
        </div>
        <div className="night-links">
          <h3>Resources</h3>
          <a href="#faq">FAQs</a>
        </div>
      </div>
      <div className="night-bottom">
        <span>© {new Date().getFullYear()} BunkOS. All rights reserved.</span>
        <a href="#home">Back to top <ArrowUp aria-hidden="true" /></a>
      </div>
    </footer>
  );
}
