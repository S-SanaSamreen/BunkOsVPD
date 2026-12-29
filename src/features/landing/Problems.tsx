import {
  Wallet,
  ChevronRight,
  Fuel,
  Clock,
  BookOpen,
  Truck,
  Gauge,
  Droplet,
  MessageSquare,
  ChevronLeft,
  ArrowRight,
  CircleCheck,
} from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { animatePaper, bindScrollGuide } from "./paper";
const examples = [
  {
    q: "Why are payments |₹500 short?",
    intro: "Ravi sold ₹12,000 worth of fuel. He recorded only ₹11,500 in payments.",
    before: [
      "Did a payment go missing?",
      "The manager counts the cash and checks each UPI receipt against Ravi’s notes.",
      "The numbers don’t match. Did someone pay too little, or did Ravi forget to write down a payment?",
    ],
    paper: "Fuel sales|₹12,000|Cash|₹7,500|UPI|₹4,000|Total payments|₹11,500",
    note: "₹500 short?",
    after: [
      "See the gap at shift end",
      "Ravi enters his pump readings and payments. BunkOS compares the totals and shows the difference.",
      "The manager sends the entry back. Ravi finds a ₹500 UPI receipt he missed and submits the corrected amount.",
    ],
    panel: "Shift review",
    data: "Fuel sales|₹12,000|Payments recorded|₹11,500|Difference|₹500",
    result: [
      "The manager can now verify the shift.",
      "₹7,500 in cash plus ₹4,500 in UPI payments matches the ₹12,000 in sales.",
    ],
  },
  {
    q: "How much fuel is |in the tank?",
    intro: "The station started with 4,000 litres, received 2,000 more and sold 1,500.",
    before: [
      "Several books, one total",
      "The manager checks the delivery slips and sales book to work out how much fuel should be left.",
      "The numbers suggest 4,500 litres. The manager still needs to measure the fuel in the tank.",
    ],
    paper: "At the start|4,000 L|Delivered|2,000 L|Sold|1,500 L|Expected|4,500 L",
    note: "How much is left?",
    after: [
      "Compare the two amounts",
      "The manager measures the fuel in the tank and enters the reading in BunkOS.",
      "BunkOS shows that the tank holds 50 litres less than expected. The manager can check the measurement and records.",
    ],
    panel: "Tank check",
    data: "Expected fuel|4,500 L|Measured fuel|4,450 L|Difference|50 L",
    result: [
      "The manager knows what to check.",
      "A 50-litre gap needs a closer look. It does not tell us why the fuel is missing.",
    ],
  },
  {
    q: "Who starts work |at 4 PM?",
    intro: "The evening shift changes after the manager prints the schedule.",
    before: [
      "The schedule is out of date",
      "The manager crosses out a name and calls the person taking over.",
      "Ravi may still be looking at an old copy. He has to call the manager to check when to arrive.",
    ],
    paper: "Shift|Evening|Starts|4 PM|Ends|Midnight|Assigned to|?",
    note: "Who starts?",
    after: [
      "See the latest shift",
      "The manager assigns the evening shift to Ravi in BunkOS.",
      "Ravi opens My Shifts to see when he starts and finishes. The manager can check who is due to work.",
    ],
    panel: "My Shifts",
    data: "Attendant|Ravi|Starts|4 PM|Ends|Midnight",
    result: ["Ravi knows when to arrive.", "He can check his own schedule before leaving for work."],
  },
  {
    q: "How much does the customer |still owe?",
    intro: "A customer buys fuel worth ₹3,000 and pays ₹1,200 a few days later.",
    before: [
      "A bill and a separate receipt",
      "The manager looks for the original bill in the credit book and finds the payment slip.",
      "If the slip is missed, the customer may be asked to pay the full bill again.",
    ],
    paper: "Fuel bill|₹3,000|Paid later|₹1,200|Customer|Asha|Still due|?",
    note: "Paid in full?",
    after: [
      "Keep payments with the bill",
      "The manager records the ₹1,200 payment in Asha’s customer account.",
      "The owner can see the sale, the payment and the amount left to collect in one place.",
    ],
    panel: "Customer credit",
    data: "Fuel bill|₹3,000|Paid|₹1,200|Still owed|₹1,800",
    result: [
      "Asha has ₹1,800 left to pay.",
      "The team can check her payment history before asking for the rest.",
    ],
  },
  {
    q: "Did all |5,000 litres arrive?",
    intro: "The delivery slip lists 5,000 litres, but the station received only 4,950.",
    before: [
      "Two amounts to check",
      "The manager writes the fuel received in a notebook and files the supplier’s slip separately.",
      "If only the amount on the slip is copied into the stock book, it shows more fuel than the station received.",
    ],
    paper: "Ordered|5,000 L|Received|4,950 L|Tank|2|Difference|?",
    note: "Short delivery?",
    after: [
      "Record what actually arrived",
      "The manager enters both the expected amount and the amount received.",
      "BunkOS shows a 50-litre difference. The manager can check the delivery with the supplier.",
    ],
    panel: "Fuel delivery",
    data: "Expected|5,000 L|Received|4,950 L|Short by|50 L",
    result: [
      "Both amounts are on record.",
      "The manager has the figures needed to follow up on the missing 50 litres.",
    ],
  },
  {
    q: "Was the fuel |sold or used for testing?",
    intro: "The pump counted 650 litres. The team used 5 of those litres to test the pump.",
    before: [
      "The pump counts every litre",
      "Ravi writes down the pump counter at the start and end of his shift.",
      "If he forgets to subtract the test fuel, the manager will expect payment for five litres nobody bought.",
    ],
    paper: "Start|10,000 L|End|10,650 L|Pumped|650 L|Test fuel|5 L",
    note: "650 L sold?",
    after: [
      "Count only fuel sold",
      "Ravi enters both pump readings and the five litres used for testing.",
      "BunkOS subtracts the test fuel before working out how much money the station should receive.",
    ],
    panel: "Pump readings",
    data: "Pumped|650 L|Used for tests|5 L|Sold|645 L",
    result: [
      "The manager checks payments for 645 litres.",
      "The five litres used for testing are left out of sales.",
    ],
  },
  {
    q: "Did the team count |engine oil sales?",
    intro: "The shelf held 24 bottles at the start of the shift. Only 19 remain.",
    before: [
      "Oil sales are easy to miss",
      "Ravi counts the bottles and checks the price of each one. He writes the sale on a separate sheet.",
      "The fuel pump only counts fuel. If the sheet gets lost, the manager may miss the oil sales.",
    ],
    paper: "Start|24 bottles|End|19 bottles|Price each|₹300|Total|?",
    note: "How much sold?",
    after: [
      "Include oil in shift sales",
      "Ravi records the bottle counts at the start and end of his shift.",
      "BunkOS works out that five bottles sold at ₹300 each and includes ₹1,500 in the expected shift total.",
    ],
    panel: "Oil sales",
    data: "Bottles sold|5|Price each|₹300|Oil sales|₹1,500",
    result: [
      "The manager checks fuel and oil sales together.",
      "The five bottles add ₹1,500 to the amount expected for the shift.",
    ],
  },
  {
    q: "Did the manager |see the complaint?",
    intro: "A customer waited a long time for fuel and wants the station manager to know.",
    before: [
      "A message can get lost",
      "The customer tells an attendant about the wait. The attendant writes a quick note.",
      "The shift ends before the manager sees the note. The next team may never hear about the queue.",
    ],
    paper: "Time|9 AM|Issue|Long wait|Station|Highway|Seen by|?",
    note: "Who saw it?",
    after: [
      "Send feedback to the station",
      "The customer scans the station’s QR code with a phone and writes a comment.",
      "The manager opens Customer Feedback for that station, reads the comment and marks it as reviewed.",
    ],
    panel: "Feedback",
    data: "Station|Highway|Comment|Long wait|Status|Reviewed",
    result: [
      "The manager can follow up.",
      "The comment is saved with the station, so the team can discuss what caused the wait.",
    ],
  },
];
function Rows({ data }: { data: string }) {
  const fields = data.split("|");
  return fields.map((label, index) =>
    index % 2 === 0 ? (
      <div className="row" key={index}>
        {label}
        <b>{fields[index + 1]}</b>
      </div>
    ) : null,
  );
}
export function Problems() {
  const root = useRef<HTMLElement>(null);
  const [{ current, revision }, setProblem] = useState({ current: 0, revision: 0 });
  const example = examples[current];
  const [question, highlight] = example.q.split("|");
  function choose(index: number) {
    setProblem((old) => ({
      current: (index + examples.length) % examples.length,
      revision: old.revision + 1,
    }));
  }
  useLayoutEffect(() => {
    const section = root.current!;
    return bindScrollGuide(section.querySelector(".list"), section.querySelector(".scroll-guide"));
  }, []);
  useLayoutEffect(() => {
    const section = root.current!;
    const list = section.querySelector<HTMLElement>(".list")!;
    const tab = list.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    if (
      list.scrollHeight > list.clientHeight &&
      (tab.offsetTop < list.scrollTop ||
        tab.offsetTop + tab.offsetHeight > list.scrollTop + list.clientHeight)
    )
      list.scrollTo({ top: tab.offsetTop - (list.clientHeight - tab.offsetHeight) / 2, behavior: "smooth" });
    const paper = section.querySelector(".paper")!;
    section.classList.remove("telling");
    let cancel: (() => void) | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        section.classList.add("telling");
        cancel = animatePaper(paper);
      },
      { rootMargin: "-8% 0px" },
    );
    observer.observe(paper);
    return () => {
      observer.disconnect();
      cancel?.();
    };
  }, [revision]);
  return (
    <section ref={root} id="problems" aria-labelledby="problem-title">
      <header>
        <div>
          <h2 id="problem-title">
            Problems <em>we solve</em>
          </h2>
          <p>Choose a problem to compare the paper method with BunkOS.</p>
        </div>
      </header>
      <div className="compare-wrap">
        <aside className="problem-menu" aria-label="Station problems">
          <h3>Station problems</h3>
          <div className="list">
            <button aria-pressed={current === 0} onClick={() => choose(0)}>
              <Wallet className="icon" aria-hidden="true" />
              Payments don’t match
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 1} onClick={() => choose(1)}>
              <Fuel className="icon" aria-hidden="true" />
              Fuel stock is unclear
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 2} onClick={() => choose(2)}>
              <Clock className="icon" aria-hidden="true" />
              Shift changes get missed
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 3} onClick={() => choose(3)}>
              <BookOpen className="icon" aria-hidden="true" />
              Unpaid bills are hard to track
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 4} onClick={() => choose(4)}>
              <Truck className="icon" aria-hidden="true" />
              Fuel deliveries fall short
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 5} onClick={() => choose(5)}>
              <Gauge className="icon" aria-hidden="true" />
              Test fuel gets counted as sales
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 6} onClick={() => choose(6)}>
              <Droplet className="icon" aria-hidden="true" />
              Oil sales get missed
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
            <button aria-pressed={current === 7} onClick={() => choose(7)}>
              <MessageSquare className="icon" aria-hidden="true" />
              Customer feedback gets lost
              <ChevronRight className="icon" aria-hidden="true" />
            </button>
          </div>
          <div className="scroll-guide" aria-hidden="true"></div>
        </aside>
        <div className="comparison">
          <div className="case-heading">
            <div className="switch">
              <div className="controls">
                <button aria-label="Previous problem" onClick={() => choose(current - 1)}>
                  <ChevronLeft className="icon" aria-hidden="true" />
                </button>
                <span>0{current + 1} / 08</span>
                <button aria-label="Next problem" onClick={() => choose(current + 1)}>
                  <ChevronRight className="icon" aria-hidden="true" />
                </button>
              </div>
              <small className="example-note">Examples only</small>
            </div>
            <h3 className="question">
              {question}
              <em>{highlight}</em>
            </h3>
            <p className="situation">{example.intro}</p>
          </div>
          <div className="split">
            <section>
              <small>Before · On paper</small>
              <h4>{example.before[0]}</h4>
              <p>{example.before[1]}</p>
              <div className="object">
                <div className="paper">
                  <div className="notes">
                    <Rows data={example.paper} />
                  </div>
                  <strong>
                    <span>{example.note}</span>
                    <svg viewBox="0 0 210 48" preserveAspectRatio="none" aria-hidden="true">
                      <path
                        d="M163 7C118 -2 6 7 4 24S199 58 206 24Q212 4 57 11"
                        fill="none"
                        stroke="#c44b33"
                        strokeWidth="2"
                        pathLength="1"
                      ></path>
                    </svg>
                  </strong>
                  <svg aria-hidden="true" className="writing-pen" viewBox="0 0 16 103">
                    <defs>
                      <linearGradient id="penBody">
                        <stop stopColor="#041c27"></stop>
                        <stop offset=".38" stopColor="#107f79"></stop>
                        <stop offset=".58" stopColor="#005750"></stop>
                        <stop offset="1" stopColor="#032436"></stop>
                      </linearGradient>
                      <linearGradient id="penTrim">
                        <stop stopColor="#856134"></stop>
                        <stop offset=".48" stopColor="#fff3bf"></stop>
                        <stop offset="1" stopColor="#bb8943"></stop>
                      </linearGradient>
                    </defs>
                    <rect x="1" y="2" width="14" height="78" rx="6" fill="url(#penBody)"></rect>
                    <path d="M1 75h14L13 89H3Z" fill="#102c35"></path>
                    <path d="M3 89h10l-5 13Z" fill="url(#penTrim)"></path>
                    <path d="M8 96v7" stroke="#102c35" strokeWidth="1.4"></path>
                    <path d="M2 6h12M1 38h14M1 76h14M3 88h10" stroke="url(#penTrim)" strokeWidth="3"></path>
                    <path d="M11 7q4 2 2 24" fill="none" stroke="#ffe5a9" strokeWidth="2"></path>
                  </svg>
                </div>
              </div>
              <p>{example.before[2]}</p>
            </section>
            <section>
              <small>After · With BunkOS</small>
              <h4>{example.after[0]}</h4>
              <p>{example.after[1]}</p>
              <div className="object">
                <div className="review-card">
                  <div className="row">
                    <div className="productName">
                      <Fuel className="icon" aria-hidden="true" />
                      BunkOS
                    </div>
                    <span>{example.panel}</span>
                  </div>
                  <div className="values">
                    <Rows data={example.data} />
                  </div>
                </div>
              </div>
              <p>{example.after[2]}</p>
            </section>
            <div className="go" aria-hidden="true">
              <ArrowRight className="icon" aria-hidden="true" />
            </div>
          </div>
          <div className="result">
            <CircleCheck className="icon" aria-hidden="true" />
            <div>
              <b>{example.result[0]}</b>
              <p>{example.result[1]}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
