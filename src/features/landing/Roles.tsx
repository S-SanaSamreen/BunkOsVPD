/* eslint-disable @next/next/no-img-element -- Preserve the local artwork and original responsive sizing. */
import {
  Building,
  ClipboardCheck,
  Fuel,
  Store,
  Users,
  ChartColumn,
  Wallet,
  CalendarDays,
  Truck,
  Clock,
  Gauge,
  Send,
} from "lucide-react";
import { useRef, useState } from "react";
import { useReveal } from "./useReveal";

export function Roles() {
  const root = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useReveal(root, "seen");
  function choose(id: string) {
    if (id === selected) return;
    root.current?.style.setProperty("--role-slide", Number(id) > Number(selected) ? "24px" : "-24px");
    root.current?.style.setProperty("--role-index", id);
    setSelected(id);
  }
  return (
    <section ref={root} id="solutions" className="roles" aria-labelledby="role-heading">
      <h2 id="role-heading">
        Who uses <span>BunkOS?</span>
      </h2>
      <p>Choose a role to see how each person helps run the station.</p>
      <div className="role-options" role="group" aria-label="Choose a role">
        <button
          type="button"
          aria-pressed={selected === "0"}
          aria-controls="role-0"
          onClick={() => choose("0")}
        >
          <span>
            <img alt="" src="/landing/50f2c4d285937d.webp" />
            <img alt="" src="/landing/4185f5d3d61707.webp" />
            <i>
              <Building className="icon" aria-hidden="true" />
            </i>
          </span>
          Dealer / Owner
        </button>
        <button
          type="button"
          aria-pressed={selected === "1"}
          aria-controls="role-1"
          onClick={() => choose("1")}
        >
          <span>
            <img alt="" src="/landing/88d343b215091c.webp" />
            <img alt="" src="/landing/b077fa24d4992e.webp" />
            <i>
              <ClipboardCheck className="icon" aria-hidden="true" />
            </i>
          </span>
          Station Manager
        </button>
        <button
          type="button"
          aria-pressed={selected === "2"}
          aria-controls="role-2"
          onClick={() => choose("2")}
        >
          <span>
            <img alt="" src="/landing/846a454c362e5b.webp" />
            <img alt="" src="/landing/bc66c40268db50.webp" />
            <i>
              <Fuel className="icon" aria-hidden="true" />
            </i>
          </span>
          Pump Attendant
        </button>
      </div>
      <div className="role-info" aria-live="polite">
        <div className="role-panel" id="role-0" hidden={selected !== null && selected !== "0"}>
          <img loading="lazy" alt="" src="/landing/16d0375678ce2c.webp" />
          <div>
            <h3>What can the owner do?</h3>
            <p>See how each station is doing and decide where the team needs support.</p>
            <ul>
              <li>
                <Store className="icon" aria-hidden="true" />
                <div>
                  <strong>Manage stations</strong>
                  <p>Add a new station or update the details of an existing one.</p>
                </div>
              </li>
              <li>
                <Users className="icon" aria-hidden="true" />
                <div>
                  <strong>Build the team</strong>
                  <p>Add staff and choose a manager for each station.</p>
                </div>
              </li>
              <li>
                <ChartColumn className="icon" aria-hidden="true" />
                <div>
                  <strong>Compare sales</strong>
                  <p>See how much fuel each station sold and how much money it collected.</p>
                </div>
              </li>
              <li>
                <Wallet className="icon" aria-hidden="true" />
                <div>
                  <strong>Track customer credit</strong>
                  <p>Check who still owes money and review recent repayments.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
        <div className="role-panel" id="role-1" hidden={selected !== "1"}>
          <img loading="lazy" alt="" src="/landing/38402a10ac24c6.webp" />
          <div>
            <h3>What can the station manager do?</h3>
            <p>Organise daily work and check that the station has enough fuel.</p>
            <ul>
              <li>
                <CalendarDays className="icon" aria-hidden="true" />
                <div>
                  <strong>Plan shifts</strong>
                  <p>Choose who works each shift and when they start.</p>
                </div>
              </li>
              <li>
                <Truck className="icon" aria-hidden="true" />
                <div>
                  <strong>Check deliveries</strong>
                  <p>Compare the fuel received with the amount on the delivery slip.</p>
                </div>
              </li>
              <li>
                <Fuel className="icon" aria-hidden="true" />
                <div>
                  <strong>Monitor fuel levels</strong>
                  <p>Compare tank measurements with the stock on record.</p>
                </div>
              </li>
              <li>
                <ClipboardCheck className="icon" aria-hidden="true" />
                <div>
                  <strong>Review payments</strong>
                  <p>Check sales against payments and ask staff to correct any mistakes.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
        <div className="role-panel" id="role-2" hidden={selected !== "2"}>
          <img loading="lazy" alt="" src="/landing/afff870cc5ca14.webp" />
          <div>
            <h3>What can the pump attendant do?</h3>
            <p>Keep track of fuel sold and payments collected during a shift.</p>
            <ul>
              <li>
                <Clock className="icon" aria-hidden="true" />
                <div>
                  <strong>Check shift times</strong>
                  <p>See when to work and which station to report to.</p>
                </div>
              </li>
              <li>
                <Gauge className="icon" aria-hidden="true" />
                <div>
                  <strong>Record pump readings</strong>
                  <p>Enter the meter readings at the start and end of the shift.</p>
                </div>
              </li>
              <li>
                <Wallet className="icon" aria-hidden="true" />
                <div>
                  <strong>Record payments</strong>
                  <p>Enter cash, card and UPI totals separately.</p>
                </div>
              </li>
              <li>
                <Send className="icon" aria-hidden="true" />
                <div>
                  <strong>Hand over the shift</strong>
                  <p>Send the totals to the manager and correct any entries sent back.</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
