/* From Uiverse.io by david-mohseni - https://uiverse.io/david-mohseni/black-bobcat-14
MIT License, Copyright (c) david-mohseni (David Mohseni) */
import { useState } from "react";
const services = [
  {
    title: "Sales & Payments",
    lines: ["Sales &", "Payments"],
    summary: "Match sales with cash, UPI and card payments.",
    example: "A missed ₹500 UPI receipt explains a ₹500 gap.",
    image: "350ffeca47d0cd.webp",
  },
  {
    title: "Fuel & Oil stock",
    lines: ["Fuel &", "Oil stock"],
    summary: "Track fuel levels and oil sales.",
    example: "You start with 20 oil bottles and sell 6. You have 14 left.",
    image: "afff870cc5ca14.webp",
  },
  {
    title: "Staff & Shifts",
    lines: ["Staff &", "Shifts"],
    summary: "Assign shifts and check each handover.",
    example: "A manager spots a wrong reading. The attendant fixes it and resubmits.",
    image: "9fc448523b3393.webp",
  },
  {
    title: "Deliveries",
    lines: ["Deliveries"],
    summary: "Compare fuel received with the delivery slip.",
    example: "The slip says 5,000 L. You receive 4,950 L and record a 50 L shortage.",
    image: "38402a10ac24c6.webp",
  },
  {
    title: "Customer Credit",
    lines: ["Customer", "Credit"],
    summary: "Track credit sales, repayments and unpaid bills.",
    example: "A customer pays ₹1,200 of a ₹3,000 bill and still owes ₹1,800.",
    image: "a91da6734f828b.webp",
  },
  {
    title: "Reports & Alerts",
    lines: ["Reports &", "Alerts"],
    summary: "Compare sales by date and review alerts.",
    example: "Sales are down. Check litres sold against last Monday.",
    image: "9d90661890b1d6.webp",
  },
  {
    title: "Station Management",
    lines: ["Station", "Management"],
    summary: "Assign managers and compare stations.",
    example: "An owner checks which of two stations sold more fuel this week.",
    image: "16d0375678ce2c.webp",
  },
  {
    title: "Maintenance & Compliance",
    lines: ["Maintenance &", "Compliance"],
    summary: "Track repairs and document expiry dates.",
    example: "A licence expires next month. The owner checks when to renew it.",
    image: "6952f48d6e7ac0.webp",
  },
  {
    title: "Fuel Prices & Meter Readings",
    lines: ["Fuel Prices &", "Meter Readings"],
    summary: "Set fuel prices and check litres sold.",
    example: "The meter goes from 1,000 L to 1,500 L. After a 5 L test, sales are 495 L.",
    image: "f6a7b1b3a8b430.webp",
  },
  {
    title: "Feedback & Activity",
    lines: ["Feedback &", "Activity"],
    summary: "Read customer feedback and see who changed records.",
    example: "A driver reports a faulty pump. The manager reads the complaint.",
    image: "27b3a738c85268.webp",
  },
];
function FlipIcon() {
  return (
    <svg
      aria-hidden="true"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10a8 8 0 0 0-14-3L4 9m0-5v5h5M4 14a8 8 0 0 0 14 3l2-2m0 5v-5h-5"></path>
    </svg>
  );
}
function ServiceCard({ service, index }: { service: (typeof services)[number]; index: number }) {
  const [pinned, setPinned] = useState(false);
  const [preview, setPreview] = useState(false);
  const open = pinned || preview;
  const id = "svc-info-" + index;
  return (
    <button
      type="button"
      className="svc-card"
      aria-expanded={open}
      aria-controls={id}
      aria-label={service.title}
      aria-describedby={open ? id : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setPreview(true);
      }}
      onPointerLeave={() => setPreview(false)}
      onClick={() => {
        setPreview(false);
        setPinned(!pinned);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setPreview(false);
      }}
    >
      <span className="svc-turn">
        <span className="svc-front" aria-hidden="true">
          <img alt="" loading="lazy" src={"/landing/" + service.image} />
          <span>
            <FlipIcon />
          </span>
          <b>
            {service.lines[0]}
            {service.lines[1] && (
              <>
                <br />
                {service.lines[1]}
              </>
            )}
          </b>
        </span>
        <span className="svc-back" id={id} aria-hidden={!open}>
          <b>{service.title}</b>
          <span>{service.summary}</span>
          <span className="svc-example">
            <strong>Example</strong> {service.example}
          </span>
        </span>
      </span>
    </button>
  );
}
export function Services() {
  return (
    <section id="features" className="services" aria-label="Station services">
      <div className="svc-bg" aria-hidden="true"></div>
      <div className="svc-head">
        <div>
          <strong>Services</strong>
          <h2>
            Your station. <span>One place to manage it.</span>
          </h2>
        </div>
        <div className="svc-hint">
          <FlipIcon /> Click to pin or close a card
        </div>
      </div>
      <div className="svc-grid">
        {services.map((service, index) => (
          <ServiceCard key={service.title} service={service} index={index} />
        ))}
      </div>
    </section>
  );
}
