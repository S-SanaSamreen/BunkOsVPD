import {
  Fuel,
  User,
  Menu,
  X,
  ArrowRight,
  ShieldCheck,
  ChartNoAxesCombined,
  Clock,
  TrendingUp,
  Droplet,
  Users,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ROUTES } from "@/lib/constants/routes";
function Metric({ name, children }: { name: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      className={"flip " + name}
      aria-pressed={open}
      onClick={() => setOpen(!open)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      {children}
    </button>
  );
}
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const hero = root.current!;
    const copy = hero.querySelector<HTMLElement>(".copy")!;
    function fit() {
      if (!hero.isConnected) return;
      hero.style.setProperty(
        "--compact",
        String(Math.min(1, (innerHeight - innerWidth * 0.1126) / copy.offsetHeight)),
      );
      const width = document.documentElement.clientWidth;
      hero.querySelectorAll<HTMLElement>("h1 span").forEach((el, i) => {
        const target =
          innerWidth > 850
            ? [0.312, 0.358, 0.318][i] * width
            : Math.min(570, width * 0.88) * [0.86, 1, 0.89][i];
        el.style.transform = "scaleX(" + target / el.offsetWidth + ")";
      });
    }
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  useEffect(() => {
    if (!open) return;
    const signal = new AbortController();
    const close = () => setOpen(false);
    root.current?.querySelector<HTMLElement>(".links a")?.focus({ preventScroll: true });
    document.addEventListener(
      "click",
      (e) => {
        if (!toggle.current?.contains(e.target as Node)) close();
      },
      { signal: signal.signal },
    );
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") {
          close();
          toggle.current?.focus();
        }
      },
      { signal: signal.signal },
    );
    matchMedia("(max-width:850px)").addEventListener("change", close, { signal: signal.signal });
    return () => signal.abort();
  }, [open]);
  return (
    <section ref={root} className="hero" id="home">
      <nav
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        aria-label="Main navigation"
      >
        <a className="brand" href="#home">
          <Fuel className="icon" aria-hidden="true" />
          BunkOS
        </a>
        <div className={open ? "links open" : "links"} id="links">
          <a href="#home" aria-current="location">
            Home
          </a>
          <a href="#problems">Problems we solve</a>
          <a href="#why">Why BunkOS</a>
          <a href="#features">Services</a>
          <a href="#solutions">User roles</a>
          <a href="#pricing">Pricing</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="actions">
          <Link className="pill solid" href={ROUTES.LOGIN}>
            <User className="icon" aria-hidden="true" />
            Login
          </Link>
          <button
            className="menu"
            ref={toggle}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            aria-controls="links"
          >
            <Menu className="icon" aria-hidden="true" />
            <X className="icon" aria-hidden="true" />
          </button>
        </div>
      </nav>
      <div className="copy">
        <h1>
          <span className="wordmark">
            Bunk<b>OS</b>
          </span>{" "}
          <span>The Complete Fuel Station</span> <span>Management Solution</span>
        </h1>
        <p>
          Automate operations, analyze performance, <br />
          and grow your petrol pump business with ease.
        </p>
        <div className="buttons">
          <a className="pill solid" href="#problems">
            See how it works <ArrowRight className="icon" aria-hidden="true" />
          </a>
          <a className="pill features-link" href="#features">
            Explore Features{" "}
            <span className="play">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" fill="white"></circle>
                <path fill="#007561" d="M8 5.5 19 12 8 18Z"></path>
              </svg>
            </span>
          </a>
        </div>
        <div className="benefits">
          <div>
            <span className="bubble">
              <ShieldCheck className="icon" aria-hidden="true" />
            </span>
            Complete
            <br />
            Operational
            <br />
            Control
          </div>
          <div>
            <span className="bubble">
              <ChartNoAxesCombined className="icon" aria-hidden="true" />
            </span>
            Real-Time
            <br />
            Business
            <br />
            Visibility
          </div>
          <div>
            <span className="bubble">
              <Clock className="icon" aria-hidden="true" />
            </span>
            Simplified Daily
            <br />
            Management
          </div>
        </div>
      </div>
      <div className="stage" role="group" aria-label="Explore example station figures">
        <div className="art" aria-hidden="true"></div>
        <div className="screen" aria-hidden="true"></div>
        <Metric name="sales">
          <span className="turn">
            <span className="metric sales">
              <span>
                <TrendingUp className="icon" aria-hidden="true" />
                Sales Today
              </span>
              <strong>$8,750</strong>
              <small>↑ +12%</small>
              <b className="bars" aria-hidden="true">
                <i style={{ "--h": "7%" } as React.CSSProperties}></i>
                <i style={{ "--h": "12%" } as React.CSSProperties}></i>
                <i style={{ "--h": "22%" } as React.CSSProperties}></i>
                <i style={{ "--h": "32%" } as React.CSSProperties}></i>
                <i style={{ "--h": "52%" } as React.CSSProperties}></i>
                <i style={{ "--h": "74%" } as React.CSSProperties}></i>
                <i style={{ "--h": "100%" } as React.CSSProperties}></i>
              </b>
            </span>
            <span className="back">
              <small>Example</small>Today’s sales are 12% higher than yesterday’s.
            </span>
          </span>
        </Metric>
        <Metric name="stock">
          <span className="turn">
            <span className="metric stock">
              <span>
                <Droplet className="icon" aria-hidden="true" />
                Fuel Stock
              </span>
              <strong>72%</strong>
              <i className="gauge"></i>
            </span>
            <span className="back">
              <small>Example</small>7,200 of 10,000 litres remain.
            </span>
          </span>
        </Metric>
        <Metric name="pump">
          <span className="turn">
            <span className="metric pump">
              <span>
                <Fuel className="icon" aria-hidden="true" />
                Pump Status
              </span>
              <span className="online">Online</span>
              <svg className="graph" viewBox="0 0 150 40" aria-hidden="true">
                <path
                  d="M2 37L25 31 38 24 50 28 65 20 80 23 90 16 108 18 123 7 135 10 147 2"
                  stroke="#09bfa3"
                  strokeWidth="3"
                  fill="none"
                  pathLength="100"
                ></path>
              </svg>
            </span>
            <span className="back">
              <small>Example</small>This pump is connected and reporting its status.
            </span>
          </span>
        </Metric>
        <Metric name="shift">
          <span className="turn">
            <span className="metric shift">
              <span>
                <Clock className="icon" aria-hidden="true" />
                Current Shift
              </span>
              <small>8:00 AM – 4:00 PM</small>
              <Users className="icon" aria-hidden="true" />
            </span>
            <span className="back">
              <small>Example</small>8 hours on duty. Handover at 4 PM.
            </span>
          </span>
        </Metric>
      </div>
    </section>
  );
}
