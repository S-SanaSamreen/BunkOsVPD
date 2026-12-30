import { Store, Fuel, Wallet } from "lucide-react";
import { useState } from "react";

export function Faq() {
  const [topic, setTopic] = useState("0");
  return (
    <section id="faq" aria-labelledby="faq-heading">
      <div className="faq-sky" aria-hidden="true">
        <i>?</i>
        <i>?</i>
        <i>?</i>
      </div>
      <div className="faq-intro">
        <span>FAQ</span>
        <h2 id="faq-heading">
          Frequently asked <em>questions</em>
        </h2>
        <div className="faq-topics" role="group" aria-label="Question topics">
          <button aria-pressed={topic === "0"} aria-controls="topic-0" onClick={() => setTopic("0")}>
            <Store className="icon" aria-hidden="true" />
            Getting started
          </button>
          <button aria-pressed={topic === "1"} aria-controls="topic-1" onClick={() => setTopic("1")}>
            <Fuel className="icon" aria-hidden="true" />
            Shifts &amp; fuel
          </button>
          <button aria-pressed={topic === "2"} aria-controls="topic-2" onClick={() => setTopic("2")}>
            <Wallet className="icon" aria-hidden="true" />
            Payments &amp; credit
          </button>
        </div>
      </div>
      <div>
        <div className="faq-list" id="topic-0" hidden={topic !== "0"}>
          <details name="faq-0" open>
            <summary>What does BunkOS do?</summary>
            <p>
              BunkOS helps fuel station teams record sales, check payments and track fuel stock. Owners can
              see how their stations are doing in one place.
            </p>
          </details>
          <details name="faq-0">
            <summary>Who can use it?</summary>
            <p>
              The owner manages stations and staff. The station manager plans shifts and checks the work. Pump
              attendants record readings and payments.
            </p>
          </details>
          <details name="faq-0">
            <summary>Can I manage more than one station?</summary>
            <p>Yes. You can assign managers to different stations and compare sales across locations.</p>
          </details>
          <details name="faq-0">
            <summary>Can every employee see the same information?</summary>
            <p>
              Access depends on the person’s role and assigned stations. For example, an attendant sees their
              own shift, while a manager reviews the team’s submissions.
            </p>
          </details>
          <details name="faq-0">
            <summary>Are these prices and sales figures final?</summary>
            <p>
              The prices and plan features shown here are examples. The sales figures on this page are also
              examples, not live station records.
            </p>
          </details>
        </div>
        <div className="faq-list" id="topic-1" hidden={topic !== "1"}>
          <details name="faq-1" open>
            <summary>What is a shift?</summary>
            <p>
              A shift is the time someone is scheduled to work. The manager assigns it, and the attendant can
              see when and where to work.
            </p>
          </details>
          <details name="faq-1">
            <summary>How do pump readings show fuel sold?</summary>
            <p>
              A pump has a running counter. If it starts at 1,000 litres and ends at 1,500, the pump dispensed
              500 litres. If 5 litres were used for testing, 495 litres count as sales.
            </p>
          </details>
          <details name="faq-1">
            <summary>How do I check fuel in a tank?</summary>
            <p>
              Measure the fuel level with a marked rod. This is called a tank dip. Record the reading and
              compare it with the stock shown in BunkOS.
            </p>
          </details>
          <details name="faq-1">
            <summary>What if a fuel delivery is short?</summary>
            <p>
              Enter the amount on the delivery slip and the amount received. A 5,000-litre delivery that
              arrives with 4,950 litres leaves 50 litres to check.
            </p>
          </details>
          <details name="faq-1">
            <summary>How are oil sales recorded?</summary>
            <p>
              The attendant records oil sales separately from fuel sales. The manager can review the amounts
              during the shift handover.
            </p>
          </details>
        </div>
        <div className="faq-list" id="topic-2" hidden={topic !== "2"}>
          <details name="faq-2" open>
            <summary>Which payments can my team record?</summary>
            <p>
              Attendants can enter cash, UPI and card totals separately. This helps the manager check how
              customers paid.
            </p>
          </details>
          <details name="faq-2">
            <summary>What happens if payments don’t match sales?</summary>
            <p>
              The manager checks the difference and can return the entry. The attendant checks the receipts,
              corrects the amount and sends it back for review.
            </p>
          </details>
          <details name="faq-2">
            <summary>What is customer credit, or Khata?</summary>
            <p>
              A customer takes fuel now and pays later. Record the sale against their name, then record each
              repayment to see what they still owe.
            </p>
          </details>
          <details name="faq-2">
            <summary>Can a customer pay part of a bill?</summary>
            <p>Yes. If a customer owes ₹3,000 and pays ₹1,200, the remaining balance is ₹1,800.</p>
          </details>
          <details name="faq-2">
            <summary>Who verifies a shift?</summary>
            <p>
              The station manager reviews pump readings, sales and payments. Checking a payment and closing a
              shift are separate steps.
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
