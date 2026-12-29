import { useReveal } from "./useReveal";
import {
  Fuel,
  Clock,
  Wallet,
  ArrowRight,
  CircleCheck,
  BookOpen,
  ClipboardCheck,
  Store,
  ChartColumn,
} from "lucide-react";
import { useRef, useState } from "react";

export function Pricing() {
  const preview = useRef<HTMLDialogElement>(null);
  const plans = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState("");
  useReveal(plans, "in-view", 0.12);
  function contact(e: React.MouseEvent<HTMLButtonElement>) {
    setPlan(e.currentTarget.dataset.plan ?? "");
    preview.current?.showModal();
  }
  return (
    <>
      <section id="pricing" aria-labelledby="price-title">
        <h2 id="price-title">
          BunkOS <span>pricing</span>
        </h2>
        <p>Sample plans and monthly prices. Final pricing and features may change.</p>
        <div className="price-plans" ref={plans}>
          <article className="price-plan">
            <div className="price-art" aria-hidden="true">
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
            </div>
            <h3>Starter</h3>
            <div className="price-rate">₹999</div>
            <small>Per month</small>
            <p>For a single station</p>
            <ul>
              <li>
                <Clock className="icon" aria-hidden="true" />
                Plan shifts and handovers
              </li>
              <li>
                <Fuel className="icon" aria-hidden="true" />
                Track fuel stock and deliveries
              </li>
              <li>
                <Wallet className="icon" aria-hidden="true" />
                Match sales with payments
              </li>
            </ul>
            <button
              type="button"
              className="pill solid contact"
              onClick={contact}
              data-plan="Starter"
              aria-label="Contact us about Starter"
            >
              Contact us <ArrowRight className="icon" aria-hidden="true" />
            </button>
          </article>
          <article className="price-plan">
            <div className="price-art" aria-hidden="true">
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
            </div>
            <h3>Plus</h3>
            <div className="price-rate">₹1,499</div>
            <small>Per month</small>
            <p>For a busy station</p>
            <ul>
              <li>
                <CircleCheck className="icon" aria-hidden="true" />
                Everything in Starter
              </li>
              <li>
                <BookOpen className="icon" aria-hidden="true" />
                Track customer credit
              </li>
              <li>
                <ClipboardCheck className="icon" aria-hidden="true" />
                Review payment differences
              </li>
            </ul>
            <button
              type="button"
              className="pill solid contact"
              onClick={contact}
              data-plan="Plus"
              aria-label="Contact us about Plus"
            >
              Contact us <ArrowRight className="icon" aria-hidden="true" />
            </button>
          </article>
          <article className="price-plan">
            <div className="price-art" aria-hidden="true">
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
            </div>
            <h3>Business</h3>
            <div className="price-rate">₹2,499</div>
            <small>Per month</small>
            <p>For multiple stations</p>
            <ul>
              <li>
                <CircleCheck className="icon" aria-hidden="true" />
                Everything in Plus
              </li>
              <li>
                <Store className="icon" aria-hidden="true" />
                Manage teams across stations
              </li>
              <li>
                <ChartColumn className="icon" aria-hidden="true" />
                Compare sales by station
              </li>
            </ul>
            <button
              type="button"
              className="pill solid contact"
              onClick={contact}
              data-plan="Business"
              aria-label="Contact us about Business"
            >
              Contact us <ArrowRight className="icon" aria-hidden="true" />
            </button>
          </article>
        </div>
      </section>
      <dialog ref={preview} id="contact-preview" aria-labelledby="contact-title">
        <h2 id="contact-title">Contact us{plan && " about " + plan}</h2>
        <p>This is a demo. You can explore the plans here, but enquiries aren’t being sent yet.</p>
        <form method="dialog">
          <button className="pill solid">Close</button>
        </form>
      </dialog>
    </>
  );
}
