import {
  Clock,
  Fuel,
  Wallet,
  Search,
  ReceiptText,
  CircleCheck,
  Gauge,
  Droplet,
  Package,
  Tag,
  IndianRupee,
  ClipboardCheck,
  Reply,
  Pencil,
  Truck,
  Ruler,
  BookOpen,
  MessageSquare,
  QrCode,
  ArrowRight,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { animateComparison } from "./comparisonMotion";

export function Comparison() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => animateComparison(root.current), []);
  return (
    <section ref={root} id="why" aria-labelledby="why-heading">
      <div className="wc-intro">
        <div>
          <h2 id="why-heading">
            Why choose <em>BunkOS?</em>
          </h2>
          <p>From a missed payment to a wrong reading, your team can see what to fix and who checks it.</p>
        </div>
        <div className="wc-select" role="group" aria-label="Comparison topics">
          <button type="button" aria-pressed="true" aria-controls="wc-sales">
            <Clock className="icon" aria-hidden="true" /> Shifts &amp; sales
          </button>
          <button type="button" aria-pressed="false" aria-controls="wc-stock">
            <Fuel className="icon" aria-hidden="true" /> Stock &amp; customers
          </button>
        </div>
      </div>
      <div className="wc-table">
        <div className="wc-head">
          <span>Daily task</span>
          <span>A basic report shows</span>
          <span>
            <Fuel className="icon" aria-hidden="true" /> With BunkOS
          </span>
        </div>
        <div id="wc-sales">
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <Wallet className="icon" aria-hidden="true" />
              </i>
              Payments
            </span>
            <span className="wc-report">
              <b>₹500 short</b>₹12,000 in sales, but only ₹11,500 in payments.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Search className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Ravi finds a receipt
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <ReceiptText className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Adds ₹500 to payments
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <CircleCheck className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>₹12,000 verified
              </span>
              <span className="wc-note">
                The manager can ask for a correction and check the updated total in the same place.
              </span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <Gauge className="icon" aria-hidden="true" />
              </i>
              Pump readings
            </span>
            <span className="wc-report">
              <b>650 litres pumped</b>The meter counts test fuel too.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Fuel className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>650 L pumped
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <Droplet className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Subtract 5 L for testing
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <Gauge className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>645 L sold
              </span>
              <span className="wc-note">
                Staff can check sales against the fuel customers actually bought.
              </span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <Package className="icon" aria-hidden="true" />
              </i>
              Oil sales
            </span>
            <span className="wc-report">
              <b>5 bottles sold</b>24 bottles at the start, 19 left at the end.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Package className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>5 bottles
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <Tag className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>₹300 each
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <IndianRupee className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>₹1,500 in sales
              </span>
              <span className="wc-note">
                Staff can check oil sales against the bottles left on the shelf.
              </span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <ClipboardCheck className="icon" aria-hidden="true" />
              </i>
              Shift handover
            </span>
            <span className="wc-report">
              <b>Shift submitted</b>Ravi sent his sales and readings for review.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Reply className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Manager adds a note
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <Pencil className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Ravi fixes the reading
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <CircleCheck className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Manager approves
              </span>
              <span className="wc-note">
                Ravi sees exactly what to fix before the manager approves his work.
              </span>
            </span>
          </button>
        </div>
        <div id="wc-stock" hidden>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <Truck className="icon" aria-hidden="true" />
              </i>
              Fuel deliveries
            </span>
            <span className="wc-report">
              <b>5,000 litres expected</b>The delivery slip lists the amount ordered.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Truck className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>4,950 L received
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <Search className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Compare amounts
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <ClipboardCheck className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>50 L short
              </span>
              <span className="wc-note">
                The manager can check a short delivery before approving the entry.
              </span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <Fuel className="icon" aria-hidden="true" />
              </i>
              Tank levels
            </span>
            <span className="wc-report">
              <b>8,000 litres on record</b>The stock report shows how much fuel should be left.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Ruler className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Measure the tank
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <Droplet className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>7,980 L measured
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <Search className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>20 L difference
              </span>
              <span className="wc-note">
                Staff can spot a difference between the tank reading and the stock record.
              </span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <BookOpen className="icon" aria-hidden="true" />
              </i>
              Unpaid bills
            </span>
            <span className="wc-report">
              <b>₹3,000 owed</b>Asha bought fuel on credit.
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <Wallet className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Asha pays ₹1,200
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <ReceiptText className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Record her payment
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <IndianRupee className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>₹1,800 left to pay
              </span>
              <span className="wc-note">The team can see how much Asha still owes after each payment.</span>
            </span>
          </button>
          <button type="button" className="wc-row" aria-pressed="false">
            <span className="wc-name">
              <i>
                <MessageSquare className="icon" aria-hidden="true" />
              </i>
              Feedback
            </span>
            <span className="wc-report">
              <b>A customer complaint</b>“I waited 15 minutes for fuel.”
            </span>
            <span className="wc-path">
              <span className="wc-step" style={{ "--n": "0" } as React.CSSProperties}>
                <i>
                  <QrCode className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Customer scans QR
              </span>
              <span className="wc-step" style={{ "--n": "1" } as React.CSSProperties}>
                <i>
                  <MessageSquare className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Manager reads it
              </span>
              <span className="wc-step" style={{ "--n": "2" } as React.CSSProperties}>
                <i>
                  <CircleCheck className="icon" aria-hidden="true" />
                </i>
                <span className="wc-dot" aria-hidden="true"></span>Marked reviewed
              </span>
              <span className="wc-note">Each station can see which comments still need a review.</span>
            </span>
          </button>
        </div>
      </div>
      <div className="wc-foot">
        <span>Select any row to replay. · Example figures. Features vary by software.</span>
        <a href="#problems">
          See how BunkOS works <ArrowRight className="icon" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
