"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";

export default function AdminReviews() {
  const [reviews, setReviews] = useState<any[] | null>(null);

  const load = () =>
    axios.get("/api/admin/reviews").then((res) => setReviews(res.data.data)).catch(() => toast.error("Failed to load reviews"));

  useEffect(() => {
    load();
  }, []);

  const act = async (request: Promise<unknown>) => {
    try {
      await request;
      await load();
    } catch {
      toast.error("That did not work");
    }
  };

  return (
    <div className="max-w-3xl text-neutral-900">
      <h1 className="text-2xl font-bold">Reviews</h1>
      {reviews?.length === 0 && <p className="py-16 text-center text-neutral-500">No reviews yet.</p>}
      <div className="mt-4 space-y-3">
        {reviews?.map((r) => (
          <article key={r._id} className="border border-neutral-200 bg-white p-4 text-sm">
            <p><b>{r.name}</b> · {r.rating}/5 · {r.productId?.name ?? "Deleted product"}</p>
            {r.text && <p className="my-2 break-words">{r.text}</p>}
            <div className="mt-2 flex gap-4">
              <button className="font-semibold underline" onClick={() => act(axios.patch("/api/admin/reviews", { id: r._id, approved: !r.approved }))}>
                {r.approved ? "Hide" : "Approve"}
              </button>
              <button className="text-red-600 underline" onClick={() => confirm("Delete this review?") && act(axios.delete(`/api/admin/reviews?id=${r._id}`))}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
