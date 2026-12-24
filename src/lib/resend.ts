// Server only: keeps Resend's contact list the same as our "Send me offers" answers, so its Broadcasts reach the right people.
// Needs RESEND_API_KEY with full access. Without it nothing happens here and the automatic emails still work.
import Customer from "@/models/Customer";

const api = (path: string, method = "GET", body?: object) =>
  fetch(`${process.env.RESEND_API_URL || "https://api.resend.com"}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });

type Answer = { email: string; firstName: string; offers: boolean; offersAt?: Date };

// Never throws: the daily job tries again while offersSynced is false.
export async function pushContact({ email, firstName, offers, offersAt }: Answer) {
  if (!process.env.RESEND_API_KEY) return;
  try {
    const answer = { first_name: firstName, unsubscribed: !offers };
    let res = await api(`/contacts/${encodeURIComponent(email)}`, "PATCH", answer);
    if (res.status === 404) res = offers ? await api("/contacts", "POST", { email, ...answer }) : new Response(); // never added, so nothing to remove
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
    // offersAt: a newer answer given meanwhile still has to be sent
    await Customer.updateOne({ email, offersAt }, { offersSynced: true });
  } catch (error) {
    console.error("Resend contact failed:", error);
  }
}

// People who unsubscribed from a Broadcast. Throws, because sending without knowing them would be wrong.
export async function pullUnsubscribed() {
  if (!process.env.RESEND_API_KEY) return;
  for (let after = ""; ; ) {
    const res = await api(`/contacts?limit=100${after && `&after=${after}`}`);
    if (!res.ok) throw new Error(`Resend answered ${res.status}`);
    const { data, has_more } = await res.json();
    const gone = data.filter((c: any) => c.unsubscribed).map((c: any) => c.email.toLowerCase());
    // not synced means they answered on our site after that, so ours is newer
    await Customer.updateMany({ email: { $in: gone }, offers: true, offersSynced: { $ne: false } }, { offers: false, offersAt: new Date(), $unset: { bag: 1, bagAt: 1 } });
    if (!has_more || !data.length) return;
    after = data[data.length - 1].id;
  }
}

// Saves a yes or no and tells Resend. Null when there is no account.
export async function setOffers(email: string, offers: boolean) {
  const customer = await Customer.findOneAndUpdate(
    { email },
    { offers, offersAt: new Date(), offersSynced: false, ...(!offers && { $unset: { bag: 1, bagAt: 1 } }) },
    { returnDocument: "after" },
  );
  if (customer) await pushContact(customer);
  return customer;
}
