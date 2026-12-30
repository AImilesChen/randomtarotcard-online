import {
  areas,
  categories,
  areaFor,
  minLength,
  maxLength,
} from "../lib/feedback.mjs";
import {
  access,
  call,
  errorText,
  options,
  tag,
  type Access,
} from "./support-api";
import { signedIn } from "./account";
import "../styles/feedback.css";
let live: HTMLDialogElement | undefined;
export function compose(trigger: HTMLElement) {
  if (live?.open) return;
  const box = tag("dialog", "fbDialog");
  live = box;
  box.dataset.clarityMask = "true";
  box.setAttribute("aria-labelledby", "fbTitle");
  box.innerHTML = `<button type="button" class="fbX" aria-label="Close">×</button>
 <div class="fbKicker">✦ &nbsp; RANDOM TAROT CARD</div><h2 id="fbTitle">Share feedback</h2>
 <form autocomplete="off"><fieldset>
 <div class="fbFields"><label>Feedback type<select name="category"></select></label>
 <label>About<select name="area"></select></label></div>
 <small class="fbHelp" hidden>Missing a report? <a href="/my-reports#recover" target="_blank" rel="noopener noreferrer">Find your order ↗</a></small>
 <label>What would you like us to know?<textarea name="message" rows="4" required autofocus></textarea></label>
 <div class="fbHint"><small>Leave out private questions, report links and payment details.</small><small class="fbLength"></small></div>
 <label class="fbMail">Reply email <span>(optional)</span><input type="email" name="email" placeholder="you@example.com" maxlength="254" autocomplete="email"></label>
 <small class="fbChannel"></small>
 <input type="text" name="website" tabindex="-1" aria-hidden="true" class="fbTrap" autocomplete="off">
 <div class="fbError" role="alert"></div>
 <button class="btn primary" type="submit">Send feedback</button>
 </fieldset></form>`;
  const form = box.querySelector("form")!,
    field = form.querySelector("fieldset")!;
  const type = field.querySelector<HTMLSelectElement>("[name=category]")!,
    area = field.querySelector<HTMLSelectElement>("[name=area]")!;
  const body = field.querySelector("textarea")!,
    email = field.querySelector<HTMLInputElement>("[name=email]")!;
  const button = field.querySelector("button")!,
    error = field.querySelector<HTMLElement>(".fbError")!;
  const mail = field.querySelector<HTMLElement>(".fbMail")!,
    channel = field.querySelector<HTMLElement>(".fbChannel")!;
  const help = field.querySelector<HTMLElement>(".fbHelp")!;
  const feature = trigger.dataset.area || areaFor(location.pathname);
  options(
    type,
    categories,
    trigger.dataset.feedback ||
      (feature === "reports" ? "report" : "suggestion"),
  );
  options(area, areas, feature);
  body.minLength = minLength;
  body.maxLength = maxLength;
  let request = crypto.randomUUID(),
    session: Access | undefined,
    busy = false;
  const sync = () => {
    help.hidden = type.value !== "report";
    body.placeholder =
      type.value === "meaning"
        ? "Which card or meaning should we check?"
        : type.value === "bug"
          ? "What did you try, and what happened?"
          : type.value === "report"
            ? "What went wrong with your report or payment?"
            : "What would make your experience better?";
    field.querySelector(".fbLength")!.textContent =
      body.value.length < minLength
        ? "Min. " + minLength + " characters"
        : body.value.length + " / " + maxLength;
    button.disabled = body.value.trim().length < minLength;
  };
  const showChannel = (member: boolean) => {
    mail.hidden = member;
    email.disabled = member;
    channel.textContent = member
      ? "Replies will appear in My Feedback."
      : "Leave an email if you’d like a reply.";
  };
  sync();
  showChannel(signedIn());
  form.oninput = () => {
    request = crypto.randomUUID();
    error.textContent = "";
    sync();
  };
  const closer = box.querySelector<HTMLButtonElement>(".fbX")!;
  closer.onclick = () => box.close();
  box.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  box.onclose = () => {
    box.remove();
    if (live === box) live = undefined;
    if (trigger.closest("[popover]"))
      document.getElementById("menu")?.focus({ preventScroll: true });
    else if (trigger.isConnected) trigger.focus({ preventScroll: true });
  };
  document.body.append(box);
  box.showModal();
  const expected = signedIn();
  const initial = access()
    .then((a) => {
      session = a;
      if (a.member === expected) showChannel(a.member);
    })
    .catch(() => {});
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (busy || button.disabled) return;
    busy = field.disabled = closer.disabled = true;
    button.textContent = "Sending…";
    error.textContent = "";
    try {
      await initial;
      const auth = session ?? (await access());
      if (expected !== auth.member || signedIn() !== expected)
        throw Error("session");
      const saved = await call<{ ref: string; linked: boolean }>(
        "feedback/new",
        {
          stamp: auth.stamp,
          request,
          area: area.value,
          category: type.value,
          message: body.value.trim(),
          email: auth.member ? "" : email.value.trim(),
          website:
            field.querySelector<HTMLInputElement>("[name=website]")!.value,
          previous: trigger.dataset.previous,
        },
      );
      form.remove();
      box.querySelector("h2")!.textContent = "Thank you!";
      const success = tag("div", "fbSuccess");
      success.setAttribute("role", "status");
      success.append(
        tag("p", "", "We received your feedback. Reference #" + saved.ref),
      );
      if (saved.linked) {
        const a = tag("a", "", "View my feedback →");
        a.href = "/my-account#feedback";
        a.onclick = () => box.close();
        success.append(a);
      }
      const done = tag("button", "btn primary", "Done");
      done.onclick = () => box.close();
      success.append(done);
      box.append(success);
      done.focus();
      window.dispatchEvent(new Event("rtc-feedback-saved"));
    } catch (err) {
      error.textContent = errorText(err);
    } finally {
      busy = field.disabled = closer.disabled = false;
      button.textContent = "Send feedback";
    }
  };
}
window.addEventListener("rtc-account-change", () => live?.close());
window.addEventListener("pagehide", () => live?.close());
