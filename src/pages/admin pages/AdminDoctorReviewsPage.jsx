import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, MessageSquare, Star } from "lucide-react";
import { useAdminDoctorReviews, useDoctorsQuery } from "../../repos/adminRepo";

export default function AdminDoctorReviewsPage() {
  const navigate = useNavigate();
  const { doctorId } = useParams();
  const numericDoctorId = Number(doctorId);
  const [page, setPage] = useState(1);

  const { data: doctorsData, isLoading: doctorsLoading } = useDoctorsQuery({ page: 1, search: "" });
  const { data: reviewsData, isLoading: reviewsLoading } = useAdminDoctorReviews(numericDoctorId, { page });

  const doctors = doctorsData?.data ?? [];
  const doctor = useMemo(() => doctors.find((entry) => entry.id === numericDoctorId) ?? null, [doctors, numericDoctorId]);
  const doctorUser = doctor?.relationships?.user ?? null;
  const doctorAttributes = doctor?.attributes ?? doctor;

  const reviews = reviewsData?.data ?? [];
  const meta = reviewsData?.meta ?? { page: 1, totalPages: 1, total: 0 };

  const getReviewAttributes = (review) => review.attributes ?? review;

  if (doctorsLoading) {
    return (
      <section className="rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5 text-sm font-semibold text-medics-accent">
        Loading doctor details...
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Doctor reviews</p>
          <h2 className="mt-1 text-2xl font-black text-medics-dark">
            {doctorUser ? `${doctorUser.first_name ?? ""} ${doctorUser.last_name ?? ""}`.trim() : `Doctor #${doctorId}`}
          </h2>
          <p className="mt-1 text-sm font-medium text-medics-accent">
            {doctorAttributes?.specialization ?? "Doctor reviews and feedback"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/admin/doctors")}
          className="inline-flex items-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/40 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
        >
          <ArrowLeft size={16} />
          Back to doctors
        </button>
      </div>

      <div className="overflow-hidden rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25">
        <div className="flex items-center justify-between border-b border-medics-light/40 px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-medics-secondary">Reviews</p>
            <h3 className="mt-1 text-lg font-black text-medics-dark">Patient feedback for this doctor</h3>
          </div>
          <div className="rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-2 text-sm font-semibold text-medics-accent">
            {meta.total} total reviews
          </div>
        </div>

        <table className="min-w-full divide-y divide-medics-light/50">
          <thead className="bg-medics-bg/55">
            <tr className="text-left text-xs font-bold uppercase tracking-[0.16em] text-medics-secondary">
              <th className="px-4 py-3">Reviewer</th>
              <th className="px-4 py-3">Rating</th>
              <th className="px-4 py-3">Comment</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-medics-light/40 bg-medics-bg/20">
            {reviewsLoading ? (
              <tr>
                <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  Loading reviews...
                </td>
              </tr>
            ) : reviews.length ? (
              reviews.map((review) => {
                const reviewAttributes = getReviewAttributes(review);
                const reviewerName = reviewAttributes.reviewer_name ?? "Anonymous reviewer";
                const comment = reviewAttributes.comment?.trim() || "No comment provided.";
                const createdAt = reviewAttributes.created_at ? new Date(reviewAttributes.created_at).toLocaleString() : "-";

                return (
                  <tr key={review.id} className="text-sm text-medics-dark">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-medics-primary/12 text-medics-primary">
                          <MessageSquare size={16} />
                        </div>
                        <div>
                          <p className="font-bold">{reviewerName}</p>
                          <p className="text-xs text-medics-accent">Review #{review.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="inline-flex items-center gap-1 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-3 py-2 font-bold text-medics-dark">
                        <Star size={14} className="text-amber-500" />
                        {Number(reviewAttributes.rating ?? 0).toFixed(1)} / 5
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="max-w-2xl whitespace-pre-wrap text-sm font-medium text-medics-dark">{comment}</p>
                    </td>
                    <td className="px-4 py-4 text-sm font-medium text-medics-accent">{createdAt}</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="4" className="px-4 py-8 text-center text-sm font-semibold text-medics-accent">
                  No reviews found for this doctor.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-[1.75rem] border border-medics-light/60 bg-medics-bg/25 px-5 py-4 text-sm font-semibold text-medics-accent">
        <button
          disabled={meta.page <= 1}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
        >
          Previous
        </button>
        <div>
          Page {meta.page} / {meta.totalPages}
        </div>
        <button
          disabled={meta.page >= meta.totalPages}
          onClick={() => setPage((current) => current + 1)}
          className="rounded-xl border border-medics-light/60 px-3 py-2 text-sm font-semibold text-medics-dark disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </section>
  );
}